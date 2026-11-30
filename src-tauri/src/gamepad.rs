use std::{
    sync::atomic::{AtomicBool, Ordering},
    thread,
    time::Duration,
};
use tauri::{AppHandle, Emitter, Manager};
use windows::{
    Gaming::Input::{Gamepad, GamepadButtons as Button, RawGameController},
    Win32::System::Com::{CoInitializeEx, CoUninitialize, COINIT_MULTITHREADED},
};

#[derive(PartialEq, serde::Serialize)]
struct Sample {
    key: String,
    device: String,
    buttons: [bool; 16],
    axes: [f64; 4],
    standard: bool,
}

fn read_pad(pad: &Gamepad, key: String, device: String) -> Option<Sample> {
    let reading = pad.GetCurrentReading().ok()?;
    let down = |button: Button| reading.Buttons.0 & button.0 != 0;
    // Match the browser's standard button order and Y-axis direction.
    Some(Sample {
        key,
        device,
        buttons: [
            down(Button::A),
            down(Button::B),
            down(Button::X),
            down(Button::Y),
            down(Button::LeftShoulder),
            down(Button::RightShoulder),
            reading.LeftTrigger >= 0.5,
            reading.RightTrigger >= 0.5,
            down(Button::View),
            down(Button::Menu),
            down(Button::LeftThumbstick),
            down(Button::RightThumbstick),
            down(Button::DPadUp),
            down(Button::DPadDown),
            down(Button::DPadLeft),
            down(Button::DPadRight),
        ],
        axes: [
            reading.LeftThumbstickX,
            -reading.LeftThumbstickY,
            reading.RightThumbstickX,
            -reading.RightThumbstickY,
        ]
        .map(|axis| (axis * 20.0).round() / 20.0),
        standard: true,
    })
}

fn device_description(pad: &Gamepad) -> String {
    let Ok(raw) = RawGameController::FromGameController(pad) else {
        return String::new();
    };
    let name = raw.DisplayName().unwrap_or_default();
    let vendor = raw.HardwareVendorId().unwrap_or_default();
    format!("{name} VID {vendor:04x}")
}

fn poll_pads(app: &AppHandle) {
    let mut previous = Vec::new();
    let mut devices: Vec<(Gamepad, String, String)> = Vec::new();
    let mut next_id = 0u64;
    while app.get_webview_window("main").is_some() {
        let mut samples = Vec::new();
        if let Ok(pads) = Gamepad::Gamepads() {
            let current: Vec<_> = (0..pads.Size().unwrap_or_default())
                .filter_map(|index| pads.GetAt(index).ok())
                .collect();
            devices.retain(|(pad, _, _)| current.contains(pad));
            for pad in current {
                if devices.iter().all(|(known, _, _)| *known != pad) {
                    let device = device_description(&pad);
                    devices.push((pad, format!("native-{next_id}"), device));
                    next_id += 1;
                }
            }
            samples.extend(devices.iter().filter_map(|(pad, key, device)| {
                read_pad(pad, key.clone(), device.clone())
            }));
        }
        if samples != previous {
            let _ = app.emit_to("main", "kuro-gamepads", &samples);
            previous = samples;
        }
        let interval_ms = if previous.is_empty() { 150 } else { 16 };
        thread::sleep(Duration::from_millis(interval_ms));
    }
}

pub fn start(app: AppHandle) {
    static STARTED: AtomicBool = AtomicBool::new(false);
    if STARTED.swap(true, Ordering::AcqRel) {
        return;
    }
    thread::spawn(move || {
        // This worker owns the WinRT controller objects and its COM apartment.
        if unsafe { CoInitializeEx(None, COINIT_MULTITHREADED) }.is_ok() {
            if Gamepad::Gamepads().is_ok() {
                poll_pads(&app);
            }
            unsafe { CoUninitialize() };
        }
        STARTED.store(false, Ordering::Release);
    });
}
