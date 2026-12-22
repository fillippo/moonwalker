import Capacitor
import CoreMotion
import Foundation
import UIKit
import UserNotifications

/// Plugin nativo iOS equivalente a `MoonWalkerNativePlugin.java` (Android).
/// Ofrece linterna regulable hardware (AVCaptureDevice), gesto de doble giro en primer plano
/// (CMMotionManager), respaldo de configuración (UserDefaults) y tarjeta nativa de compartir.
@objc(MoonWalkerNativePlugin)
public class MoonWalkerNativePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "MoonWalkerNativePlugin"
    public let jsName = "MoonWalkerNative"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "getBuildInfo", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "saveAppConfig", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "loadAppConfig", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "shareCard", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "shareFile", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openIcsFile", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "requestNotificationPermission", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setTorchGestureEnabled", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setTorchBrightness", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "toggleTorch", returnType: CAPPluginReturnPromise),
    ]

    private static let configKey = "moonwalker_app_state_v1"
    private let motionManager = CMMotionManager()
    private var lastGyroSampleTime: TimeInterval = 0
    private var activeSwingSign: Double = 0
    private var activeSwingAngleRad: Double = 0
    private var activeSwingPeakRadS: Double = 0
    private var lastActiveSampleTime: TimeInterval = 0
    private var lastPeakSign: Double = 0
    private var lastPeakTime: TimeInterval = 0
    private var gestureStartTime: TimeInterval = 0
    private var reversalCount: Int = 0
    private var totalGestureAngleRad: Double = 0
    private var lastToggleTime: TimeInterval = 0
    private var proximityNearSince: TimeInterval = 0
    private var isProximityNear: Bool = false
    private var lifecycleObserversRegistered: Bool = false

    deinit {
        motionManager.stopGyroUpdates()
        UIDevice.current.isProximityMonitoringEnabled = false
        NotificationCenter.default.removeObserver(self)
    }

    private func ensureLifecycleObservers() {
        guard !lifecycleObserversRegistered else { return }
        lifecycleObserversRegistered = true
        NotificationCenter.default.addObserver(
            self,
            selector: #selector(handleProximityChanged),
            name: UIDevice.proximityStateDidChangeNotification,
            object: nil
        )
        NotificationCenter.default.addObserver(
            self,
            selector: #selector(handleWillResignActive),
            name: UIApplication.willResignActiveNotification,
            object: nil
        )
    }

    @objc private func handleProximityChanged() {
        let now = CACurrentMediaTime()
        if UIDevice.current.proximityState {
            if !isProximityNear {
                proximityNearSince = now
            }
            isProximityNear = true
        } else {
            isProximityNear = false
            proximityNearSince = 0
        }
    }

    @objc private func handleWillResignActive() {
        // En iOS CoreMotion no opera en segundo plano; liberar proximidad y estado transitorio
        resetGestureState()
        UIDevice.current.isProximityMonitoringEnabled = false
    }

    private func resetGestureState() {
        activeSwingSign = 0
        activeSwingAngleRad = 0
        activeSwingPeakRadS = 0
        lastPeakSign = 0
        lastPeakTime = 0
        gestureStartTime = 0
        reversalCount = 0
        totalGestureAngleRad = 0
    }

    @objc func getBuildInfo(_ call: CAPPluginCall) {
        #if DEBUG
        let isDebug = true
        #else
        let isDebug = false
        #endif
        call.resolve([
            "isDebuggable": isDebug,
            "platform": "ios",
        ])
    }

    @objc func saveAppConfig(_ call: CAPPluginCall) {
        if let json = call.getString("json"), !json.isEmpty {
            UserDefaults.standard.set(json, forKey: Self.configKey)
        }
        call.resolve(["saved": true])
    }

    @objc func loadAppConfig(_ call: CAPPluginCall) {
        let json = UserDefaults.standard.string(forKey: Self.configKey) ?? ""
        call.resolve(["json": json])
    }

    @objc func setTorchBrightness(_ call: CAPPluginCall) {
        let pct = call.getInt("brightnessPercent") ?? 100
        MoonWalkerTorchController.shared.updateBrightnessIfOn(pct)
        call.resolve(["maxStrengthLevel": 10])
    }

    @objc func toggleTorch(_ call: CAPPluginCall) {
        let pct = call.getInt("brightnessPercent") ?? MoonWalkerTorchController.shared.savedBrightnessPercent
        let isOn = MoonWalkerTorchController.shared.toggleTorch(brightnessPercent: pct)
        call.resolve(["on": isOn, "maxStrengthLevel": 10])
    }

    /// Doble giro de muñeca en PRIMER PLANO (iOS permite CoreMotion en primer plano;
    /// con pantalla apagada iOS usa `ToggleMoonWalkerTorchIntent` vía Back Tap / Botón de Acción).
    @objc func setTorchGestureEnabled(_ call: CAPPluginCall) {
        let enabled = call.getBool("enabled") ?? false
        let pct = call.getInt("brightnessPercent") ?? 100
        let ctrl = MoonWalkerTorchController.shared
        ctrl.savedBrightnessPercent = pct
        if let onlyDuring = call.getBool("onlyDuringActivity") {
            ctrl.onlyDuringActivity = onlyDuring
        }
        if let actActive = call.getBool("activityActive") {
            ctrl.activityActive = actActive
        }

        let effectiveEnabled = enabled && (!ctrl.onlyDuringActivity || ctrl.activityActive)
        if !effectiveEnabled {
            motionManager.stopGyroUpdates()
            UIDevice.current.isProximityMonitoringEnabled = false
            call.resolve(["active": false, "maxStrengthLevel": 10])
            return
        }

        guard motionManager.isGyroAvailable else {
            call.resolve(["active": false, "maxStrengthLevel": 10])
            return
        }

        ensureLifecycleObservers()
        DispatchQueue.main.async {
            UIDevice.current.isProximityMonitoringEnabled = true
        }
        resetGestureState()
        lastGyroSampleTime = 0
        motionManager.gyroUpdateInterval = 0.035
        motionManager.startGyroUpdates(to: .main) { [weak self] data, _ in
            guard let self = self, let rate = data?.rotationRate else { return }
            let now = CACurrentMediaTime()
            if now - self.lastToggleTime < 1.15 { return }

            // Guardia de bolsillo (250 ms) solo para impedir encender por error (permite apagar)
            let blockedByPocket = !MoonWalkerTorchController.shared.isTorchOn
                && self.isProximityNear
                && self.proximityNearSince > 0
                && (now - self.proximityNearSince) >= 0.25
            if blockedByPocket {
                self.resetGestureState()
                return
            }

            // Detector clásico v1 (−20% más sutil en v1.2.6, paridad Android): Y ≥ 3.8 rad/s, 3 alternancias en 75–650 ms
            let wy = rate.y
            guard abs(wy) >= 3.8 else { return }

            let sign: Double = wy > 0 ? 1 : -1
            let gap = now - self.lastPeakTime
            if self.lastPeakSign == 0 || gap > 0.65 {
                self.lastPeakSign = sign
                self.lastPeakTime = now
                self.reversalCount = 1
                return
            }
            if sign != self.lastPeakSign && gap >= 0.075 {
                self.lastPeakSign = sign
                self.lastPeakTime = now
                self.reversalCount += 1
                if self.reversalCount >= 3 {
                    self.resetGestureState()
                    self.lastToggleTime = now
                    _ = MoonWalkerTorchController.shared.toggleTorch()
                }
            }
        }
        call.resolve(["active": true, "maxStrengthLevel": 10])
    }

    @objc func shareCard(_ call: CAPPluginCall) {
        let text = call.getString("text") ?? ""
        let imageBase64 = call.getString("imageBase64") ?? ""
        var items: [Any] = []
        if !imageBase64.isEmpty, let data = Data(base64Encoded: imageBase64), let img = UIImage(data: data) {
            items.append(img)
        }
        if !text.isEmpty {
            items.append(text)
        }
        guard !items.isEmpty else {
            call.resolve(["shared": false])
            return
        }
        DispatchQueue.main.async { [weak self] in
            guard let presenter = self?.bridge?.viewController else {
                call.resolve(["shared": false])
                return
            }
            let vc = UIActivityViewController(activityItems: items, applicationActivities: nil)
            if let popover = vc.popoverPresentationController {
                popover.sourceView = presenter.view
                popover.sourceRect = CGRect(x: presenter.view.bounds.midX, y: presenter.view.bounds.midY, width: 1, height: 1)
                popover.permittedArrowDirections = []
            }
            presenter.present(vc, animated: true)
            call.resolve(["shared": true])
        }
    }

    @objc func shareFile(_ call: CAPPluginCall) {
        let rawName = (call.getString("fileName") ?? "moonwalker_route.gpx")
            .replacingOccurrences(of: "/", with: "_")
            .replacingOccurrences(of: "\\", with: "_")
        let content = call.getString("content") ?? ""
        let text = call.getString("text") ?? ""
        guard !content.isEmpty, let data = content.data(using: .utf8) else {
            call.resolve(["shared": false])
            return
        }
        let tempUrl = FileManager.default.temporaryDirectory.appendingPathComponent(rawName)
        do {
            try data.write(to: tempUrl, options: .atomic)
        } catch {
            call.resolve(["shared": false])
            return
        }
        var items: [Any] = [tempUrl]
        if !text.isEmpty {
            items.append(text)
        }
        DispatchQueue.main.async { [weak self] in
            guard let presenter = self?.bridge?.viewController else {
                call.resolve(["shared": false])
                return
            }
            let vc = UIActivityViewController(activityItems: items, applicationActivities: nil)
            if let popover = vc.popoverPresentationController {
                popover.sourceView = presenter.view
                popover.sourceRect = CGRect(x: presenter.view.bounds.midX, y: presenter.view.bounds.midY, width: 1, height: 1)
                popover.permittedArrowDirections = []
            }
            presenter.present(vc, animated: true)
            call.resolve(["shared": true])
        }
    }

    @objc func openIcsFile(_ call: CAPPluginCall) {
        let rawName = (call.getString("fileName") ?? "moonwalker-calendar.ics")
            .replacingOccurrences(of: "/", with: "_")
            .replacingOccurrences(of: "\\", with: "_")
        let safeName = rawName.lowercased().hasSuffix(".ics") ? rawName : "\(rawName).ics"
        let icsContent = call.getString("icsContent") ?? ""
        guard !icsContent.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty,
              let data = icsContent.data(using: .utf8) else {
            call.resolve(["opened": false])
            return
        }
        let tempUrl = FileManager.default.temporaryDirectory.appendingPathComponent(safeName)
        do {
            try data.write(to: tempUrl, options: .atomic)
        } catch {
            call.resolve(["opened": false])
            return
        }
        DispatchQueue.main.async { [weak self] in
            guard let presenter = self?.bridge?.viewController else {
                call.resolve(["opened": false])
                return
            }
            let vc = UIActivityViewController(activityItems: [tempUrl], applicationActivities: nil)
            if let popover = vc.popoverPresentationController {
                popover.sourceView = presenter.view
                popover.sourceRect = CGRect(x: presenter.view.bounds.midX, y: presenter.view.bounds.midY, width: 1, height: 1)
                popover.permittedArrowDirections = []
            }
            presenter.present(vc, animated: true)
            call.resolve(["opened": true])
        }
    }

    @objc func requestNotificationPermission(_ call: CAPPluginCall) {
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge]) { granted, _ in
            call.resolve(["granted": granted])
        }
    }
}
