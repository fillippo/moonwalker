import Capacitor
import CoreLocation
import CoreMotion
import Foundation
import QuartzCore
import UIKit
import UserNotifications

/// Plugin nativo iOS equivalente a `MoonWalkerNativePlugin.java` (Android).
/// Cubre:
/// - Linterna regulable hardware (AVCaptureDevice) + gesto de doble giro en primer plano (CMMotionManager)
/// - Superficie en vivo y alertas de score / efemérides / recordatorios (UNUserNotificationCenter + UserDefaults para WidgetKit)
/// - Seguimiento GPS en segundo plano con búfer persistente y eventos `mw-activity-gps`
/// - Precisión real de brújula (CLHeading → `mw-compass-accuracy`)
/// - Nivel de batería real (UIDevice → `mw-battery-level`)
/// - Ubicación bajo demanda (`getCurrentLocation` + CLGeocoder)
/// - Respaldo selectivo de preferencias (UserDefaults + NSUbiquitousKeyValueStore iCloud) y compartir tarjetas/GPX/ICS
@objc(MoonWalkerNativePlugin)
public class MoonWalkerNativePlugin: CAPPlugin, CAPBridgedPlugin, CLLocationManagerDelegate {
    public let identifier = "MoonWalkerNativePlugin"
    public let jsName = "MoonWalkerNative"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "getBuildInfo", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "saveAppConfig", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "loadAppConfig", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "shareCard", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "shareFile", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openIcsFile", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openCalendarEvent", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "scheduleWalkReminders", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "requestNotificationPermission", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "syncLiveSurface", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "syncEphemerisNotification", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "syncScoreAlertNotification", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openBatterySettings", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pinWidget", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setTorchGestureEnabled", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setTorchBrightness", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "toggleTorch", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getCurrentLocation", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "startCompassAccuracyMonitor", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stopCompassAccuracyMonitor", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "startActivityTracking", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stopActivityTracking", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "showActivityHazardAlert", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "dismissActivityHazardAlert", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "moveAppToBackground", returnType: CAPPluginReturnPromise),
    ]

    private static let configKey = "moonwalker_app_state_v1"
    private static let liveSurfaceKey = "moonwalker_live_surface_v1"
    private static let liveSurfaceSigKey = "moonwalker_live_surface_sig_v1"
    private static let scoreAlertSigKey = "moonwalker_score_alert_sig_v1"
    private static let ephemerisSigKey = "moonwalker_ephemeris_sig_v1"
    private static let pendingGpsKey = "moonwalker_pending_gps_v1"
    private static let maxBufferedGps = 2000

    private static let liveSurfaceNotifId = "moonwalker_live_surface"
    private static let scoreAlertNotifId = "moonwalker_score_alert"
    private static let ephemerisNotifId = "moonwalker_ephemeris_alert"
    private static let hazardNotifId = "moonwalker_activity_hazard"
    private static let reminderPrefix = "moonwalker_walk_reminder_"

    private let motionManager = CMMotionManager()
    private let locationManager = CLLocationManager()
    private let geocoder = CLGeocoder()

    private var pendingLocationCall: CAPPluginCall?
    private var activityTrackingActive = false
    private var compassMonitorActive = false
    private var lastReportedHeadingBucket = -1
    private var lastBatteryPct = -1
    private var lastBatteryCharging = false

    private var lastPeakSign: Double = 0
    private var lastPeakTime: TimeInterval = 0
    private var reversalCount: Int = 0
    private var lastToggleTime: TimeInterval = 0
    private var proximityNearSince: TimeInterval = 0
    private var isProximityNear: Bool = false
    private var lifecycleObserversRegistered: Bool = false

    public override func load() {
        super.load()
        locationManager.delegate = self
        ensureLifecycleObservers()
        DispatchQueue.main.async { [weak self] in
            UIDevice.current.isBatteryMonitoringEnabled = true
            self?.dispatchBatteryStatus(force: true)
            self?.flushBufferedGps()
        }
    }

    deinit {
        motionManager.stopGyroUpdates()
        locationManager.stopUpdatingLocation()
        locationManager.stopUpdatingHeading()
        UIDevice.current.isProximityMonitoringEnabled = false
        NotificationCenter.default.removeObserver(self)
    }

    // MARK: - Observadores de ciclo de vida y batería

    private func ensureLifecycleObservers() {
        guard !lifecycleObserversRegistered else { return }
        lifecycleObserversRegistered = true
        let nc = NotificationCenter.default
        nc.addObserver(self, selector: #selector(handleProximityChanged), name: UIDevice.proximityStateDidChangeNotification, object: nil)
        nc.addObserver(self, selector: #selector(handleWillResignActive), name: UIApplication.willResignActiveNotification, object: nil)
        nc.addObserver(self, selector: #selector(handleDidBecomeActive), name: UIApplication.didBecomeActiveNotification, object: nil)
        nc.addObserver(self, selector: #selector(handleBatteryChanged), name: UIDevice.batteryLevelDidChangeNotification, object: nil)
        nc.addObserver(self, selector: #selector(handleBatteryChanged), name: UIDevice.batteryStateDidChangeNotification, object: nil)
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
        resetGestureState()
        UIDevice.current.isProximityMonitoringEnabled = false
    }

    @objc private func handleDidBecomeActive() {
        dispatchBatteryStatus(force: true)
        flushBufferedGps()
    }

    @objc private func handleBatteryChanged() {
        dispatchBatteryStatus(force: false)
    }

    private func evalWindowEvent(name: String, detailJson: String) {
        let js = "window.dispatchEvent(new CustomEvent('\(name)',{detail:\(detailJson)}));"
        DispatchQueue.main.async { [weak self] in
            self?.bridge?.webView?.evaluateJavaScript(js, completionHandler: nil)
        }
    }

    private func dispatchBatteryStatus(force: Bool) {
        let rawLevel = UIDevice.current.batteryLevel
        guard rawLevel >= 0 else { return }
        let pct = max(0, min(100, Int((rawLevel * 100.0).rounded())))
        let state = UIDevice.current.batteryState
        let charging = (state == .charging || state == .full)
        if !force && pct == lastBatteryPct && charging == lastBatteryCharging {
            return
        }
        lastBatteryPct = pct
        lastBatteryCharging = charging
        evalWindowEvent(name: "mw-battery-level", detailJson: "{levelPct:\(pct),charging:\(charging)}")
    }

    // MARK: - Build info & configuración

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
            // Sincroniza preferencias portables con iCloud Key-Value Store (si la capability iCloud está activa)
            if json.utf8.count <= 250_000 {
                let kv = NSUbiquitousKeyValueStore.default
                kv.set(json, forKey: Self.configKey)
                kv.synchronize()
            }
        }
        call.resolve(["saved": true])
    }

    @objc func loadAppConfig(_ call: CAPPluginCall) {
        if let local = UserDefaults.standard.string(forKey: Self.configKey), !local.isEmpty {
            call.resolve(["json": local])
            return
        }
        let kv = NSUbiquitousKeyValueStore.default
        kv.synchronize()
        let cloud = kv.string(forKey: Self.configKey) ?? ""
        if !cloud.isEmpty {
            UserDefaults.standard.set(cloud, forKey: Self.configKey)
        }
        call.resolve(["json": cloud])
    }

    @objc func openBatterySettings(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let url = URL(string: UIApplication.openSettingsURLString),
                  UIApplication.shared.canOpenURL(url) else {
                call.resolve(["opened": false])
                return
            }
            UIApplication.shared.open(url, options: [:]) { ok in
                call.resolve(["opened": ok])
            }
        }
    }

    @objc func pinWidget(_ call: CAPPluginCall) {
        // En iOS los widgets de WidgetKit se fijan manualmente desde la pantalla de inicio
        call.resolve(["supported": false, "requested": false])
    }

    @objc func moveAppToBackground(_ call: CAPPluginCall) {
        // Las políticas de iOS no permiten minimizar una app programáticamente
        call.resolve(["moved": false])
    }

    // MARK: - Superficie en vivo y notificaciones (paridad Android)

    @objc func requestNotificationPermission(_ call: CAPPluginCall) {
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge]) { granted, _ in
            call.resolve(["granted": granted])
        }
    }

    @objc func syncLiveSurface(_ call: CAPPluginCall) {
        let line1 = call.getString("line1") ?? ""
        let line2 = call.getString("line2") ?? ""
        let locationName = call.getString("locationName") ?? ""
        let moonEmoji = call.getString("moonEmoji") ?? "🌙"
        let windowRange = call.getString("windowRange") ?? ""
        let riseSet = call.getString("riseSet") ?? ""
        let score = call.getInt("score") ?? 0
        let persistentEnabled = call.getBool("persistentEnabled") ?? false

        // Persistir snapshot en UserDefaults (consumible por futura extensión WidgetKit/Live Activity)
        let snapshot: [String: Any] = [
            "line1": line1,
            "line2": line2,
            "locationName": locationName,
            "moonEmoji": moonEmoji,
            "windowRange": windowRange,
            "riseSet": riseSet,
            "score": score,
            "updatedAtMs": Int64(Date().timeIntervalSince1970 * 1000.0),
        ]
        UserDefaults.standard.set(snapshot, forKey: Self.liveSurfaceKey)

        let center = UNUserNotificationCenter.current()
        if !persistentEnabled || line1.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
            center.removePendingNotificationRequests(withIdentifiers: [Self.liveSurfaceNotifId])
            center.removeDeliveredNotifications(withIdentifiers: [Self.liveSurfaceNotifId])
            call.resolve(["synced": true])
            return
        }

        let signature = "\(line1)|\(line2)|\(locationName)|\(score)"
        let prevSig = UserDefaults.standard.string(forKey: Self.liveSurfaceSigKey)
        if prevSig != signature {
            UserDefaults.standard.set(signature, forKey: Self.liveSurfaceSigKey)
            let content = UNMutableNotificationContent()
            content.title = locationName.isEmpty ? "\(moonEmoji) MoonWalker" : "\(moonEmoji) \(locationName)"
            content.body = [line1, line2].filter { !$0.isEmpty }.joined(separator: "\n")
            content.sound = nil
            let req = UNNotificationRequest(
                identifier: Self.liveSurfaceNotifId,
                content: content,
                trigger: UNTimeIntervalNotificationTrigger(timeInterval: 1, repeats: false)
            )
            center.add(req, withCompletionHandler: nil)
        }
        call.resolve(["synced": true])
    }

    @objc func syncEphemerisNotification(_ call: CAPPluginCall) {
        scheduleDeduplicatedAlert(
            call: call,
            notifId: Self.ephemerisNotifId,
            sigKey: Self.ephemerisSigKey,
            silent: true
        )
    }

    @objc func syncScoreAlertNotification(_ call: CAPPluginCall) {
        scheduleDeduplicatedAlert(
            call: call,
            notifId: Self.scoreAlertNotifId,
            sigKey: Self.scoreAlertSigKey,
            silent: false
        )
    }

    private func scheduleDeduplicatedAlert(call: CAPPluginCall, notifId: String, sigKey: String, silent: Bool) {
        let enabled = call.getBool("enabled") ?? false
        let title = call.getString("title") ?? "MoonWalker"
        let body = call.getString("body") ?? ""
        let signature = call.getString("signature") ?? ""

        let center = UNUserNotificationCenter.current()
        if !enabled || body.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
            center.removePendingNotificationRequests(withIdentifiers: [notifId])
            center.removeDeliveredNotifications(withIdentifiers: [notifId])
            if !enabled {
                UserDefaults.standard.removeObject(forKey: sigKey)
            }
            call.resolve(["synced": true])
            return
        }

        if !signature.isEmpty && UserDefaults.standard.string(forKey: sigKey) == signature {
            call.resolve(["synced": true])
            return
        }

        UserDefaults.standard.set(signature, forKey: sigKey)
        let content = UNMutableNotificationContent()
        content.title = title
        content.body = body
        if !silent {
            content.sound = .default
        }
        let req = UNNotificationRequest(
            identifier: notifId,
            content: content,
            trigger: UNTimeIntervalNotificationTrigger(timeInterval: 1, repeats: false)
        )
        center.add(req, withCompletionHandler: nil)
        call.resolve(["synced": true])
    }

    @objc func scheduleWalkReminders(_ call: CAPPluginCall) {
        let reminders = call.getArray("reminders", JSObject.self) ?? []
        let center = UNUserNotificationCenter.current()
        let nowMs = Date().timeIntervalSince1970 * 1000.0
        var scheduled = 0

        for (idx, item) in reminders.enumerated() {
            let triggerMs = item["triggerAtUtcMs"] as? Double ?? 0
            let deltaSec = (triggerMs - nowMs) / 1000.0
            guard deltaSec > 5 else { continue }
            let content = UNMutableNotificationContent()
            content.title = (item["title"] as? String) ?? "MoonWalker"
            content.body = (item["body"] as? String) ?? ""
            content.sound = .default
            let req = UNNotificationRequest(
                identifier: "\(Self.reminderPrefix)\(idx)_\(Int64(triggerMs))",
                content: content,
                trigger: UNTimeIntervalNotificationTrigger(timeInterval: deltaSec, repeats: false)
            )
            center.add(req, withCompletionHandler: nil)
            scheduled += 1
        }
        call.resolve(["scheduled": scheduled])
    }

    @objc func showActivityHazardAlert(_ call: CAPPluginCall) {
        let title = call.getString("title") ?? "MoonWalker"
        let subtitle = call.getString("subtitle") ?? ""
        let isDanger = call.getBool("isDanger") ?? false

        DispatchQueue.main.async {
            let gen = UINotificationFeedbackGenerator()
            gen.notificationOccurred(isDanger ? .error : .warning)
        }

        let content = UNMutableNotificationContent()
        content.title = title
        content.body = subtitle
        content.sound = .default
        if #available(iOS 15.0, *) {
            content.interruptionLevel = isDanger ? .timeSensitive : .active
        }
        let req = UNNotificationRequest(
            identifier: Self.hazardNotifId,
            content: content,
            trigger: UNTimeIntervalNotificationTrigger(timeInterval: 0.2, repeats: false)
        )
        UNUserNotificationCenter.current().add(req, withCompletionHandler: nil)
        call.resolve(["shown": true])
    }

    @objc func dismissActivityHazardAlert(_ call: CAPPluginCall) {
        let center = UNUserNotificationCenter.current()
        center.removePendingNotificationRequests(withIdentifiers: [Self.hazardNotifId])
        center.removeDeliveredNotifications(withIdentifiers: [Self.hazardNotifId])
        call.resolve(["dismissed": true])
    }

    // MARK: - Brújula CoreLocation (`mw-compass-accuracy`) & ubicación puntual

    @objc func startCompassAccuracyMonitor(_ call: CAPPluginCall) {
        guard CLLocationManager.headingAvailable() else {
            call.resolve(["started": false])
            return
        }
        compassMonitorActive = true
        lastReportedHeadingBucket = -1
        DispatchQueue.main.async { [weak self] in
            self?.locationManager.headingFilter = kCLHeadingFilterNone
            self?.locationManager.startUpdatingHeading()
        }
        call.resolve(["started": true])
    }

    @objc func stopCompassAccuracyMonitor(_ call: CAPPluginCall) {
        compassMonitorActive = false
        DispatchQueue.main.async { [weak self] in
            self?.locationManager.stopUpdatingHeading()
        }
        call.resolve(["stopped": true])
    }

    public func locationManager(_ manager: CLLocationManager, didUpdateHeading newHeading: CLHeading) {
        guard compassMonitorActive else { return }
        let deg = newHeading.headingAccuracy
        // Mismo contrato 0..3 que Android SensorManager: <0 o >35° = baja (calibrar), 15..35 = media, <=15 = alta
        let bucket: Int
        if deg < 0 {
            bucket = 0
        } else if deg > 35 {
            bucket = 1
        } else if deg > 15 {
            bucket = 2
        } else {
            bucket = 3
        }
        if bucket != lastReportedHeadingBucket {
            lastReportedHeadingBucket = bucket
            evalWindowEvent(name: "mw-compass-accuracy", detailJson: "{accuracy:\(bucket)}")
        }
    }

    @objc func getCurrentLocation(_ call: CAPPluginCall) {
        let status = locationManager.authorizationStatus
        if status == .denied || status == .restricted {
            call.resolve(["ok": false, "reason": "denied"])
            return
        }
        pendingLocationCall = call
        DispatchQueue.main.async { [weak self] in
            guard let self = self else { return }
            if status == .notDetermined {
                self.locationManager.requestWhenInUseAuthorization()
            } else {
                self.locationManager.requestLocation()
            }
        }
    }

    // MARK: - Seguimiento GPS en segundo plano con búfer persistente (`mw-activity-gps`)

    private var hasBackgroundLocationMode: Bool {
        let modes = Bundle.main.object(forInfoDictionaryKey: "UIBackgroundModes") as? [String] ?? []
        return modes.contains("location")
    }

    @objc func startActivityTracking(_ call: CAPPluginCall) {
        let status = locationManager.authorizationStatus
        if status == .denied || status == .restricted {
            call.resolve(["active": false, "reason": "denied"])
            return
        }
        activityTrackingActive = true
        DispatchQueue.main.async { [weak self] in
            guard let self = self else { return }
            self.locationManager.desiredAccuracy = kCLLocationAccuracyBest
            self.locationManager.distanceFilter = 8
            self.locationManager.pausesLocationUpdatesAutomatically = false
            if self.hasBackgroundLocationMode {
                self.locationManager.allowsBackgroundLocationUpdates = true
                self.locationManager.showsBackgroundLocationIndicator = true
            }
            if status == .notDetermined {
                self.locationManager.requestWhenInUseAuthorization()
            } else if status == .authorizedWhenInUse && self.hasBackgroundLocationMode {
                self.locationManager.requestAlwaysAuthorization()
            }
            self.locationManager.startUpdatingLocation()
        }
        call.resolve(["active": true])
    }

    @objc func stopActivityTracking(_ call: CAPPluginCall) {
        activityTrackingActive = false
        MoonWalkerTorchController.shared.activityActive = false
        UNUserNotificationCenter.current().removeDeliveredNotifications(withIdentifiers: [Self.hazardNotifId])
        UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: [Self.hazardNotifId])
        DispatchQueue.main.async { [weak self] in
            guard let self = self else { return }
            self.locationManager.stopUpdatingLocation()
            if self.hasBackgroundLocationMode {
                self.locationManager.allowsBackgroundLocationUpdates = false
                self.locationManager.showsBackgroundLocationIndicator = false
            }
        }
        call.resolve(["active": false])
    }

    private func enqueuePendingGps(_ json: String) {
        var list = UserDefaults.standard.stringArray(forKey: Self.pendingGpsKey) ?? []
        list.append(json)
        if list.count > Self.maxBufferedGps {
            list.removeFirst(list.count - Self.maxBufferedGps)
        }
        UserDefaults.standard.set(list, forKey: Self.pendingGpsKey)
    }

    private func flushBufferedGps() {
        let list = UserDefaults.standard.stringArray(forKey: Self.pendingGpsKey) ?? []
        guard !list.isEmpty else { return }
        UserDefaults.standard.removeObject(forKey: Self.pendingGpsKey)
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.6) { [weak self] in
            guard let self = self, self.bridge?.webView != nil else {
                UserDefaults.standard.set(list, forKey: Self.pendingGpsKey)
                return
            }
            for item in list {
                self.evalWindowEvent(name: "mw-activity-gps", detailJson: item)
            }
        }
    }

    public func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        let status = manager.authorizationStatus
        if let call = pendingLocationCall {
            if status == .authorizedWhenInUse || status == .authorizedAlways {
                manager.requestLocation()
            } else if status == .denied || status == .restricted {
                pendingLocationCall = nil
                call.resolve(["ok": false, "reason": "denied"])
            }
        }
        if activityTrackingActive && (status == .authorizedWhenInUse || status == .authorizedAlways) {
            manager.startUpdatingLocation()
        }
    }

    public func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        guard let loc = locations.last else { return }

        if let call = pendingLocationCall {
            pendingLocationCall = nil
            geocoder.reverseGeocodeLocation(loc) { placemarks, _ in
                let place = placemarks?.first
                let city = place?.locality ?? place?.subAdministrativeArea ?? ""
                let region = [place?.administrativeArea, place?.country]
                    .compactMap { $0 }
                    .filter { !$0.isEmpty && $0 != city }
                    .joined(separator: ", ")
                call.resolve([
                    "ok": true,
                    "latitude": loc.coordinate.latitude,
                    "longitude": loc.coordinate.longitude,
                    "city": city,
                    "region": region,
                ])
            }
        }

        if activityTrackingActive {
            let lat = loc.coordinate.latitude
            let lon = loc.coordinate.longitude
            let acc = max(0, loc.horizontalAccuracy)
            let eleJs = loc.verticalAccuracy >= 0 ? String(format: "%.1f", loc.altitude) : "null"
            let bearingJs = loc.course >= 0 ? String(format: "%.1f", loc.course) : "null"
            let speedJs = loc.speed >= 0 ? String(format: "%.2f", loc.speed) : "null"
            let tsMs = Int64(loc.timestamp.timeIntervalSince1970 * 1000.0)
            let json = String(
                format: "{lat:%.6f,lon:%.6f,accuracyM:%.1f,ele:%@,bearingDeg:%@,speedMs:%@,tsUtcMs:%lld}",
                lat, lon, acc, eleJs, bearingJs, speedJs, tsMs
            )
            if UIApplication.shared.applicationState == .active && bridge?.webView != nil {
                evalWindowEvent(name: "mw-activity-gps", detailJson: json)
            } else {
                enqueuePendingGps(json)
            }
        }
    }

    public func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        if let call = pendingLocationCall {
            pendingLocationCall = nil
            call.resolve(["ok": false, "reason": "unavailable"])
        }
    }

    // MARK: - Linterna y gesto de doble giro en primer plano

    private func resetGestureState() {
        lastPeakSign = 0
        lastPeakTime = 0
        reversalCount = 0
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
        motionManager.gyroUpdateInterval = 0.035
        motionManager.startGyroUpdates(to: .main) { [weak self] data, _ in
            guard let self = self, let rate = data?.rotationRate else { return }
            let now = CACurrentMediaTime()
            if now - self.lastToggleTime < 1.15 { return }

            let blockedByPocket = !MoonWalkerTorchController.shared.isTorchOn
                && self.isProximityNear
                && self.proximityNearSince > 0
                && (now - self.proximityNearSince) >= 0.25
            if blockedByPocket {
                self.resetGestureState()
                return
            }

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

    // MARK: - Compartir tarjetas, GPX y calendario (.ics)

    @objc func shareCard(_ call: CAPPluginCall) {
        let text = call.getString("text") ?? ""
        let rawBase64 = call.getString("imageBase64") ?? ""
        let cleanBase64: String
        if let commaIdx = rawBase64.firstIndex(of: ","), rawBase64.hasPrefix("data:") {
            cleanBase64 = String(rawBase64[rawBase64.index(after: commaIdx)...])
        } else {
            cleanBase64 = rawBase64
        }
        var items: [Any] = []
        if !cleanBase64.isEmpty,
           let data = Data(base64Encoded: cleanBase64, options: .ignoreUnknownCharacters),
           let img = UIImage(data: data) {
            items.append(img)
        }
        if !text.isEmpty {
            items.append(text)
        }
        guard !items.isEmpty else {
            call.resolve(["shared": false])
            return
        }
        presentShareSheet(items: items, call: call, resultKey: "shared")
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
        presentShareSheet(items: items, call: call, resultKey: "shared")
    }

    @objc func openCalendarEvent(_ call: CAPPluginCall) {
        let title = call.getString("title") ?? "MoonWalker"
        let desc = call.getString("description") ?? ""
        let location = call.getString("location") ?? ""
        let startMs = call.getDouble("startUtcMs") ?? (Date().timeIntervalSince1970 * 1000.0)
        let endMs = call.getDouble("endUtcMs") ?? (startMs + 7200_000.0)

        let fmt = DateFormatter()
        fmt.locale = Locale(identifier: "en_US_POSIX")
        fmt.timeZone = TimeZone(secondsFromGMT: 0)
        fmt.dateFormat = "yyyyMMdd'T'HHmmss'Z'"
        let esc: (String) -> String = { s in
            s.replacingOccurrences(of: "\\", with: "\\\\")
                .replacingOccurrences(of: ";", with: "\\;")
                .replacingOccurrences(of: ",", with: "\\,")
                .replacingOccurrences(of: "\n", with: "\\n")
        }
        let ics = [
            "BEGIN:VCALENDAR",
            "VERSION:2.0",
            "PRODID:-//MoonWalker//iOS//EN",
            "BEGIN:VEVENT",
            "UID:\(UUID().uuidString)@moonwalker.app",
            "DTSTAMP:\(fmt.string(from: Date()))",
            "DTSTART:\(fmt.string(from: Date(timeIntervalSince1970: startMs / 1000.0)))",
            "DTEND:\(fmt.string(from: Date(timeIntervalSince1970: endMs / 1000.0)))",
            "SUMMARY:\(esc(title))",
            "DESCRIPTION:\(esc(desc))",
            "LOCATION:\(esc(location))",
            "END:VEVENT",
            "END:VCALENDAR",
        ].joined(separator: "\r\n")

        guard let data = ics.data(using: .utf8) else {
            call.resolve(["opened": false])
            return
        }
        let tempUrl = FileManager.default.temporaryDirectory.appendingPathComponent("moonwalker-event.ics")
        do {
            try data.write(to: tempUrl, options: .atomic)
        } catch {
            call.resolve(["opened": false])
            return
        }
        presentShareSheet(items: [tempUrl], call: call, resultKey: "opened")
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
        presentShareSheet(items: [tempUrl], call: call, resultKey: "opened")
    }

    private func presentShareSheet(items: [Any], call: CAPPluginCall, resultKey: String) {
        DispatchQueue.main.async { [weak self] in
            guard let presenter = self?.bridge?.viewController else {
                call.resolve([resultKey: false])
                return
            }
            let vc = UIActivityViewController(activityItems: items, applicationActivities: nil)
            if let popover = vc.popoverPresentationController {
                popover.sourceView = presenter.view
                popover.sourceRect = CGRect(x: presenter.view.bounds.midX, y: presenter.view.bounds.midY, width: 1, height: 1)
                popover.permittedArrowDirections = []
            }
            presenter.present(vc, animated: true)
            call.resolve([resultKey: true])
        }
    }
}
