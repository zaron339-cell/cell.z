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

#[cfg(cellz_gameinput)]
mod background {
    use super::Sample;
    use std::{ffi::{c_char, c_void, CStr}, ptr::NonNull};

    type Receive = unsafe extern "C" fn(*mut c_void, u32, u16, *const c_char, *const u8, *const f32);

    extern "C" {
        fn cellz_open_background_gamepads() -> *mut c_void;
        fn cellz_read_background_gamepads(handle: *mut c_void, context: *mut c_void, receive: Receive);
        fn cellz_close_background_gamepads(handle: *mut c_void);
    }

    pub(super) struct Gamepads(NonNull<c_void>);

    impl Gamepads {
        pub(super) fn open() -> Option<Self> {
            NonNull::new(unsafe { cellz_open_background_gamepads() }).map(Self)
        }

        pub(super) fn read(&self, samples: &mut Vec<Sample>) {
            unsafe { cellz_read_background_gamepads(self.0.as_ptr(), (samples as *mut Vec<Sample>).cast(), receive) };
        }
    }

    impl Drop for Gamepads {
        fn drop(&mut self) {
            unsafe { cellz_close_background_gamepads(self.0.as_ptr()) };
        }
    }

    unsafe extern "C" fn receive(context: *mut c_void, id: u32, vendor: u16,
        name: *const c_char, buttons: *const u8, axes: *const f32) {
        // The C++ reader passes a standard-layout sample synchronously.
        let samples = unsafe { &mut *context.cast::<Vec<Sample>>() };
        let buttons = unsafe { *buttons.cast::<[u8; 16]>() };
        let axes = unsafe { *axes.cast::<[f32; 4]>() };
        let name = if name.is_null() { "".into() } else { unsafe { CStr::from_ptr(name) }.to_string_lossy() };
        samples.push(Sample {
            key: format!("gameinput-{id}"),
            device: format!("{name} VID {vendor:04x}"),
            buttons: buttons.map(|button| button != 0),
            axes: axes.map(|axis| (f64::from(axis) * 20.0).round() / 20.0),
            standard: true,
        });
    }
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
    #[cfg(cellz_gameinput)]
    let background = background::Gamepads::open();
    let mut previous = Vec::new();
    let mut devices: Vec<(Gamepad, String, String)> = Vec::new();
    let mut next_id = 0u64;
    while app.get_webview_window("main").is_some() {
        let mut samples = Vec::new();
        #[cfg(cellz_gameinput)]
        if let Some(background) = &background {
            background.read(&mut samples);
        }
        if samples.is_empty() {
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
        } else {
            devices.clear();
        }
        if samples != previous {
            crate::obs::publish_native_capture_gamepads(app, &samples);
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
            poll_pads(&app);
            unsafe { CoUninitialize() };
        }
        STARTED.store(false, Ordering::Release);
    });
}
