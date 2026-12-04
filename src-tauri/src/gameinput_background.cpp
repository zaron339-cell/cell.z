// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Copyright (c) 2026 zaron339-cell
#include <windows.h>
#include <GameInput.h>
#include <wrl/client.h>
#include <algorithm>
#include <mutex>
#include <vector>

using Microsoft::WRL::ComPtr;

struct Device {
    ComPtr<IGameInputDevice> input;
    uint32_t id;
};

struct BackgroundGamepads {
    HMODULE library;
    ComPtr<IGameInput> input;
    GameInputCallbackToken callback = 0;
    std::mutex mutex;
    std::vector<Device> devices;
    uint32_t next_id = 0;

    explicit BackgroundGamepads(HMODULE module) : library(module) {}

    ~BackgroundGamepads() {
        if (callback) input->UnregisterCallback(callback, UINT64_MAX);
        devices.clear();
        input.Reset();
        FreeLibrary(library);
    }
};

static void CALLBACK device_changed(GameInputCallbackToken, void* context,
    IGameInputDevice* device, uint64_t, GameInputDeviceStatus status, GameInputDeviceStatus) {
    auto& state = *static_cast<BackgroundGamepads*>(context);
    std::lock_guard<std::mutex> lock(state.mutex);
    auto found = std::find_if(state.devices.begin(), state.devices.end(),
        [device](const Device& item) { return item.input.Get() == device; });
    if (status & GameInputDeviceConnected) {
        if (found == state.devices.end()) {
            state.devices.push_back({ComPtr<IGameInputDevice>(device), state.next_id++});
        }
    } else if (found != state.devices.end()) {
        state.devices.erase(found);
    }
}

extern "C" BackgroundGamepads* cellz_open_background_gamepads() {
    HMODULE library = LoadLibraryExW(L"GameInput.dll", nullptr, LOAD_LIBRARY_SEARCH_SYSTEM32);
    if (!library) return nullptr;

    auto create = reinterpret_cast<decltype(&GameInputCreate)>(GetProcAddress(library, "GameInputCreate"));
    auto state = new BackgroundGamepads(library);
    if (!create || FAILED(create(state->input.GetAddressOf()))) {
        delete state;
        return nullptr;
    }

    // GameInputEnableBackgroundInput is absent from some Windows SDK v0 headers.
    state->input->SetFocusPolicy(static_cast<GameInputFocusPolicy>(0x40));
    if (FAILED(state->input->RegisterDeviceCallback(nullptr, GameInputKindGamepad,
        GameInputDeviceConnected, GameInputBlockingEnumeration, state, device_changed, &state->callback))) {
        delete state;
        return nullptr;
    }
    return state;
}

using SampleCallback = void (*)(void*, uint32_t, uint16_t, const char*, const uint8_t*, const float*);

extern "C" void cellz_read_background_gamepads(BackgroundGamepads* state, void* context, SampleCallback receive) {
    std::vector<Device> devices;
    {
        std::lock_guard<std::mutex> lock(state->mutex);
        devices = state->devices;
    }
    for (const auto& device : devices) {
        ComPtr<IGameInputReading> reading;
        if (FAILED(state->input->GetCurrentReading(GameInputKindGamepad, device.input.Get(), reading.GetAddressOf()))) continue;
        GameInputGamepadState sample{};
        if (!reading->GetGamepadState(&sample)) continue;
        const auto* info = device.input->GetDeviceInfo();
        const auto down = [&sample](GameInputGamepadButtons button) -> uint8_t { return (sample.buttons & button) != 0; };
        const uint8_t buttons[] = {
            down(GameInputGamepadA), down(GameInputGamepadB), down(GameInputGamepadX), down(GameInputGamepadY),
            down(GameInputGamepadLeftShoulder), down(GameInputGamepadRightShoulder),
            sample.leftTrigger >= 0.5f, sample.rightTrigger >= 0.5f,
            down(GameInputGamepadView), down(GameInputGamepadMenu),
            down(GameInputGamepadLeftThumbstick), down(GameInputGamepadRightThumbstick),
            down(GameInputGamepadDPadUp), down(GameInputGamepadDPadDown),
            down(GameInputGamepadDPadLeft), down(GameInputGamepadDPadRight),
        };
        const float axes[] = {sample.leftThumbstickX, -sample.leftThumbstickY, sample.rightThumbstickX, -sample.rightThumbstickY};
        const char* name = info && info->displayName ? info->displayName->data : nullptr;
        receive(context, device.id, info ? info->vendorId : 0, name, buttons, axes);
    }
}

extern "C" void cellz_close_background_gamepads(BackgroundGamepads* state) {
    delete state;
}
