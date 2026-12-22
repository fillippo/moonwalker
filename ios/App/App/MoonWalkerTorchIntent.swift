import AVFoundation
import Foundation
import UIKit

#if canImport(AppIntents)
import AppIntents
#endif

/// Controlador hardware de linterna regulable para iPhone (`AVCaptureDevice.setTorchModeOn(level:)`).
/// Compatible con todos los iPhone con flash LED (10% - 100%).
final class MoonWalkerTorchController {
    static let shared = MoonWalkerTorchController()
    static let brightnessKey = "mw_torch_brightness_percent"
    static let onlyDuringActivityKey = "mw_torch_only_during_activity"
    static let activityActiveKey = "mw_activity_active"

    private init() {}

    var onlyDuringActivity: Bool {
        get { UserDefaults.standard.bool(forKey: Self.onlyDuringActivityKey) }
        set { UserDefaults.standard.set(newValue, forKey: Self.onlyDuringActivityKey) }
    }

    var activityActive: Bool {
        get { UserDefaults.standard.bool(forKey: Self.activityActiveKey) }
        set { UserDefaults.standard.set(newValue, forKey: Self.activityActiveKey) }
    }

    var isTorchOn: Bool {
        guard let device = AVCaptureDevice.default(for: .video), device.hasTorch else {
            return false
        }
        return device.torchMode == .on
    }

    var savedBrightnessPercent: Int {
        get {
            let val = UserDefaults.standard.integer(forKey: Self.brightnessKey)
            return val >= 10 && val <= 100 ? val : 100
        }
        set {
            let clamped = max(10, min(100, newValue))
            UserDefaults.standard.set(clamped, forKey: Self.brightnessKey)
        }
    }

    @discardableResult
    func toggleTorch(brightnessPercent: Int? = nil) -> Bool {
        if let pct = brightnessPercent {
            savedBrightnessPercent = pct
        }
        guard let device = AVCaptureDevice.default(for: .video), device.hasTorch else {
            return false
        }
        do {
            try device.lockForConfiguration()
            defer { device.unlockForConfiguration() }

            if device.torchMode == .on {
                device.torchMode = .off
                triggerHaptic()
                return false
            } else {
                let rawLevel = Float(savedBrightnessPercent) / 100.0
                let clamped = max(0.05, min(AVCaptureDevice.maxAvailableTorchLevel, rawLevel))
                try device.setTorchModeOn(level: clamped)
                triggerHaptic()
                return true
            }
        } catch {
            return false
        }
    }

    func updateBrightnessIfOn(_ percent: Int) {
        savedBrightnessPercent = percent
        guard let device = AVCaptureDevice.default(for: .video),
              device.hasTorch,
              device.torchMode == .on else {
            return
        }
        do {
            try device.lockForConfiguration()
            defer { device.unlockForConfiguration() }
            let rawLevel = Float(savedBrightnessPercent) / 100.0
            let clamped = max(0.05, min(AVCaptureDevice.maxAvailableTorchLevel, rawLevel))
            try device.setTorchModeOn(level: clamped)
        } catch {
            // ignore
        }
    }

    private func triggerHaptic() {
        DispatchQueue.main.async {
            let generator = UIImpactFeedbackGenerator(style: .medium)
            generator.impactOccurred()
        }
    }
}

#if canImport(AppIntents)
/// AppIntent nativo de Apple (iOS 16+) para encender/apagar la linterna suave de MoonWalker
/// mediante Doble o Triple Toque Trasero (Back Tap), Botón de Acción o Siri sin desbloquear el iPhone.
@available(iOS 16.0, *)
struct ToggleMoonWalkerTorchIntent: AppIntent {
    static var title: LocalizedStringResource = "MoonWalker Flashlight"
    static var description = IntentDescription(
        "Toggles the MoonWalker dimmable night-hiking flashlight without unlocking your iPhone (works with Back Tap, Action Button, and Siri)."
    )
    static var openAppWhenRun: Bool = false

    func perform() async throws -> some IntentResult {
        let ctrl = MoonWalkerTorchController.shared
        // Si está activado "Solo durante una actividad", impedir encender fuera de actividad (permite apagar siempre).
        if ctrl.onlyDuringActivity && !ctrl.activityActive && !ctrl.isTorchOn {
            return .result()
        }
        _ = ctrl.toggleTorch()
        return .result()
    }
}

@available(iOS 16.0, *)
struct MoonWalkerShortcuts: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(
            intent: ToggleMoonWalkerTorchIntent(),
            phrases: [
                "Toggle \(.applicationName) flashlight",
                "\(.applicationName) flashlight",
                "Linterna \(.applicationName)"
            ],
            shortTitle: "MoonWalker Flashlight",
            systemImageName: "flashlight.on.fill"
        )
    }
}
#endif
