use std::sync::Mutex;
use tauri::{AppHandle, Emitter, Manager, PhysicalPosition, State};

use crate::{config::try_save_settings, AppState, WEBVIEW_BROWSER_ARGS};

#[derive(Clone, serde::Serialize, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DiagramFrame {
    pub state: serde_json::Value,
    pub gamepad_shell_color: Option<String>,
    pub gamepad_pressed_color: Option<String>,
}

static FRAME: Mutex<Option<DiagramFrame>> = Mutex::new(None);

#[tauri::command]
pub async fn sync_gamepad_diagram(app: AppHandle, frame: Option<DiagramFrame>) -> Result<bool, String> {
    #[cfg(windows)]
    if crate::win_needs_win7_ulw() {
        return Ok(false);
    }

    let (locked, position, visible) = {
        let state = app.state::<AppState>();
        let settings = state.settings.lock().unwrap();
        (settings.gamepad_diagram_locked, settings.gamepad_diagram_position,
         (settings.desktop_gamepad_only || (settings.show_gamepad_diagram && settings.show_desktop_gamepad_diagram)) &&
             !crate::capture_hides_desktop(&settings) && !settings.manual_privacy)
    };
    let frame = frame.filter(|_| visible);
    *FRAME.lock().unwrap() = frame.clone();
    let existing = app.get_webview_window("gamepad-diagram");
    let Some(frame) = frame else {
        if let Some(window) = existing {
            window.hide().map_err(|err| err.to_string())?;
        }
        return Ok(true);
    };

    let window = match existing {
        Some(window) => window,
        None => {
            let window = tauri::WebviewWindowBuilder::new(
                &app, "gamepad-diagram", tauri::WebviewUrl::App("gamepad-overlay.html".into()),
            )
            .title("cell.z · Gamepad")
            .inner_size(190.0, 125.0)
            .resizable(false)
            .decorations(false)
            .transparent(true)
            .shadow(false)
            .skip_taskbar(true)
            .focused(false)
            .always_on_top(true)
            .visible(false)
            .additional_browser_args(WEBVIEW_BROWSER_ARGS)
            .build()
            .map_err(|err| err.to_string())?;

            let saved = position.filter(|[x, y]| {
                app.monitor_from_point(f64::from(*x) + 30.0, f64::from(*y) + 20.0)
                    .ok().flatten().is_some()
            });
            let initial = saved.or_else(|| {
                let main = app.get_webview_window("main")?;
                let origin = main.outer_position().ok()?;
                let size = main.outer_size().ok()?;
                let overlay = window.outer_size().ok()?;
                Some([origin.x + (size.width as i32 - overlay.width as i32).max(0),
                      origin.y + (size.height as i32 - overlay.height as i32).max(0)])
            });
            if let Some([x, y]) = initial {
                let _ = window.set_position(PhysicalPosition::new(x, y));
            }
            window
        }
    };
    window.set_ignore_cursor_events(locked).map_err(|err| err.to_string())?;
    window.emit("kuro-gamepad-diagram", frame).map_err(|err| err.to_string())?;
    if !window.is_visible().unwrap_or(false) {
        window.show().map_err(|err| err.to_string())?;
    }
    Ok(true)
}

#[tauri::command]
pub fn get_gamepad_diagram() -> Option<DiagramFrame> {
    FRAME.lock().unwrap().clone()
}

#[tauri::command]
pub fn save_gamepad_diagram_position(window: tauri::WebviewWindow, state: State<'_, AppState>) -> Result<(), String> {
    if window.label() != "gamepad-diagram" {
        return Ok(());
    }
    let point = window.outer_position().map_err(|err| err.to_string())?;
    let mut settings = state.settings.lock().unwrap();
    if !settings.gamepad_diagram_locked && settings.gamepad_diagram_position != Some([point.x, point.y]) {
        let mut updated = settings.clone();
        updated.gamepad_diagram_position = Some([point.x, point.y]);
        try_save_settings(&updated).map_err(|err| err.to_string())?;
        *settings = updated;
    }
    Ok(())
}
