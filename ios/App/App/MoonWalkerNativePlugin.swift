import Capacitor
import CoreMotion
import Foundation
import UIKit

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
        MoonWalkerTorchController.shared.savedBrightnessPercent = pct

        if !enabled {
            motionManager.stopGyroUpdates()
            call.resolve(["active": false, "maxStrengthLevel": 10])
            return
        }

        guard motionManager.isGyroAvailable else {
            call.resolve(["active": false, "maxStrengthLevel": 10])
            return
        }

        resetGestureState()
        lastGyroSampleTime = 0
        motionManager.gyroUpdateInterval = 0.035
        motionManager.startGyroUpdates(to: .main) { [weak self] data, _ in
            guard let self = self, let rate = data?.rotationRate else { return }
            let now = Date().timeIntervalSince1970
            if now - self.lastToggleTime < 1.15 { return }

            let dt: Double
            if self.lastGyroSampleTime > 0 && now > self.lastGyroSampleTime {
                dt = max(0.005, min(0.12, now - self.lastGyroSampleTime))
            } else {
                dt = 0.035
            }
            self.lastGyroSampleTime = now

            let absWy = abs(rate.y)
            let crossMax = max(abs(rate.x), abs(rate.z))

            if self.reversalCount > 0 && (now - self.gestureStartTime) > 1.2 {
                self.resetGestureState()
            }

            if absWy < 2.0 {
                if self.activeSwingSign != 0 && (now - self.lastActiveSampleTime) > 0.48 {
                    self.activeSwingSign = 0
                    self.activeSwingAngleRad = 0
                    self.activeSwingPeakRadS = 0
                }
                return
            }

            if crossMax > 2.8 && absWy < crossMax * 1.10 { return }

            self.lastActiveSampleTime = now
            let sign: Double = rate.y > 0 ? 1 : -1

            if sign != self.activeSwingSign {
                self.activeSwingSign = sign
                self.activeSwingAngleRad = absWy * dt
                self.activeSwingPeakRadS = absWy
            } else {
                self.activeSwingAngleRad += absWy * dt
                if absWy > self.activeSwingPeakRadS {
                    self.activeSwingPeakRadS = absWy
                }
            }

            // 4 movimientos alternos en < 1,2 s proyectando ~90° (mín. cómodo 65°/giro, ≥259° total)
            if self.activeSwingAngleRad >= 1.13 && self.activeSwingPeakRadS >= 3.6 {
                if self.lastPeakSign == 0 || (now - self.gestureStartTime) > 1.2 {
                    self.lastPeakSign = sign
                    self.lastPeakTime = now
                    self.gestureStartTime = now
                    self.reversalCount = 1
                    self.totalGestureAngleRad = self.activeSwingAngleRad
                } else if sign != self.lastPeakSign && (now - self.lastPeakTime) >= 0.065 {
                    self.lastPeakSign = sign
                    self.lastPeakTime = now
                    self.reversalCount += 1
                    self.totalGestureAngleRad += self.activeSwingAngleRad
                }

                self.activeSwingAngleRad = 0
                self.activeSwingPeakRadS = 0

                if self.reversalCount >= 4 && (now - self.gestureStartTime) <= 1.2 && self.totalGestureAngleRad >= 4.52 {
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
            let vc = UIActivityViewController(activityItems: items, applicationActivities: nil)
            self?.bridge?.viewController?.present(vc, animated: true)
            call.resolve(["shared": true])
        }
    }
}
