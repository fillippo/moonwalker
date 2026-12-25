import UIKit
import Capacitor

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    private static let maxGpxBytes = 4 * 1024 * 1024 // 4 MB max (paridad con Android)

    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        window = UIWindow(windowScene: windowScene)
        window?.rootViewController = MainViewController()
        window?.makeKeyAndVisible()

        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)

        if !connectionOptions.urlContexts.isEmpty {
            handleIncomingUrlContexts(connectionOptions.urlContexts, initialDelay: 0.75)
        }
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
        handleIncomingUrlContexts(URLContexts, initialDelay: 0.45)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }

    // MARK: - Recepción nativa de rutas .gpx en iOS (paridad con MainActivity.java en Android)

    private func handleIncomingUrlContexts(_ urlContexts: Set<UIOpenURLContext>, initialDelay: TimeInterval) {
        for context in urlContexts {
            let url = context.url
            guard url.isFileURL else { continue }
            let sourceApp = resolveSourceAppLabel(sourceBundleId: context.options.sourceApplication, fileName: url.lastPathComponent)
            processIncomingGpxFile(url: url, sourceApp: sourceApp, initialDelay: initialDelay)
            break
        }
    }

    private func processIncomingGpxFile(url: URL, sourceApp: String, initialDelay: TimeInterval) {
        let fileName = url.lastPathComponent.isEmpty ? "ruta.gpx" : url.lastPathComponent
        let receivedAtUtcMs = Int64(Date().timeIntervalSince1970 * 1000.0)

        DispatchQueue.global(qos: .userInitiated).async { [weak self] in
            guard let self else { return }
            let needsStopAccessing = url.startAccessingSecurityScopedResource()
            defer {
                if needsStopAccessing {
                    url.stopAccessingSecurityScopedResource()
                }
                self.cleanupInboxCopyIfNeeded(url: url)
            }

            do {
                let values = try url.resourceValues(forKeys: [.fileSizeKey])
                if let fileSize = values.fileSize, fileSize > Self.maxGpxBytes {
                    self.presentGpxAlert(message: self.localizedGpxTooLargeMessage())
                    return
                }

                let data = try Data(contentsOf: url, options: .mappedIfSafe)
                if data.count > Self.maxGpxBytes {
                    self.presentGpxAlert(message: self.localizedGpxTooLargeMessage())
                    return
                }

                let previewData = data.prefix(8192)
                let preview = String(decoding: previewData, as: UTF8.self)
                    .replacingOccurrences(of: "\u{FEFF}", with: "")
                    .lowercased()
                guard preview.contains("<gpx") else {
                    self.presentGpxAlert(message: self.localizedGpxOnlyMessage())
                    return
                }

                let nameB64 = Data(fileName.utf8).base64EncodedString()
                let xmlB64 = data.base64EncodedString()
                let sourceB64 = Data(sourceApp.utf8).base64EncodedString()

                let js =
                    "(function(){"
                        + "try{"
                        + "if(location.href==='about:blank')return 'wait';"
                        + "var dec=function(b){var bin=atob(b);var a=new Uint8Array(bin.length);"
                        + "for(var i=0;i<bin.length;i++){a[i]=bin.charCodeAt(i);}"
                        + "return new TextDecoder('utf-8').decode(a);};"
                        + "var p={name:dec('\(nameB64)'),xml:dec('\(xmlB64)'),"
                        + "sourceApp:dec('\(sourceB64)'),receivedAtUtcMs:\(receivedAtUtcMs)};"
                        + "if(window.__mwGpxBridgeReady===true){"
                        + "window.dispatchEvent(new CustomEvent('mw-open-gpx',{detail:p}));"
                        + "return 'dispatched';"
                        + "}"
                        + "if(!window.__mwPendingGpx){window.__mwPendingGpx=p;}"
                        + "return 'stored';"
                        + "}catch(e){return 'wait';}"
                        + "})();"

                self.evaluateWhenWebViewReady(js: js, delay: initialDelay, attemptsLeft: 10)
            } catch {
                self.presentGpxAlert(message: self.localizedGpxOnlyMessage())
            }
        }
    }

    private func evaluateWhenWebViewReady(js: String, delay: TimeInterval, attemptsLeft: Int) {
        DispatchQueue.main.asyncAfter(deadline: .now() + delay) { [weak self] in
            guard let self else { return }
            if let vc = self.window?.rootViewController as? CAPBridgeViewController,
               let webView = vc.bridge?.webView ?? vc.webView {
                webView.evaluateJavaScript(js) { [weak self] result, _ in
                    if let status = result as? String, status == "dispatched" || status == "stored" {
                        return
                    }
                    if attemptsLeft > 0 {
                        self?.evaluateWhenWebViewReady(js: js, delay: 0.35, attemptsLeft: attemptsLeft - 1)
                    }
                }
                return
            }
            if attemptsLeft > 0 {
                self.evaluateWhenWebViewReady(js: js, delay: 0.35, attemptsLeft: attemptsLeft - 1)
            }
        }
    }

    private func cleanupInboxCopyIfNeeded(url: URL) {
        let path = url.path
        if path.contains("/Documents/Inbox/") {
            try? FileManager.default.removeItem(at: url)
        }
    }

    private func resolveSourceAppLabel(sourceBundleId: String?, fileName: String) -> String {
        let lower = (sourceBundleId ?? "").lowercased()
        let fn = fileName.lowercased()
        let hay = "\(lower) \(fn)"
        if hay.contains("wikiloc") { return "Wikiloc" }
        if hay.contains("komoot") { return "Komoot" }
        if hay.contains("strava") { return "Strava" }
        if hay.contains("alltrails") { return "AllTrails" }
        if hay.contains("gaia") { return "Gaia GPS" }
        if hay.contains("outdooractive") { return "Outdooractive" }
        if hay.contains("gurumaps") || hay.contains("guru_maps") { return "Guru Maps" }
        if hay.contains("footpath") { return "Footpath" }
        if hay.contains("orux") { return "OruxMaps" }
        if hay.contains("osmand") { return "OsmAnd" }
        if hay.contains("garmin") { return "Garmin" }
        if hay.contains("suunto") { return "Suunto" }
        if hay.contains("polar") { return "Polar" }
        if hay.contains("coros") { return "COROS" }
        if hay.contains("twonav") { return "TwoNav" }
        if hay.contains("alpinequest") { return "AlpineQuest" }
        if lower.contains("whatsapp") { return "WhatsApp" }
        if lower.contains("telegram") { return "Telegram" }
        if lower.contains("signal") { return "Signal" }
        if lower.contains("apple.mobilemail") { return "Mail" }
        if lower.contains("google.gmail") { return "Gmail" }
        if lower.contains("outlook") { return "Outlook" }
        if lower.contains("google.drive") { return "Google Drive" }
        if lower.contains("apple.documentsapp") { return "Files" }
        if lower.contains("icloud") { return "iCloud Drive" }
        return ""
    }

    private func presentGpxAlert(message: String) {
        DispatchQueue.main.async { [weak self] in
            guard let presenter = self?.topViewController() else { return }
            let alert = UIAlertController(title: "MoonWalker", message: message, preferredStyle: .alert)
            alert.addAction(UIAlertAction(title: "OK", style: .default))
            presenter.present(alert, animated: true)
        }
    }

    private func topViewController() -> UIViewController? {
        var current = window?.rootViewController
        while let presented = current?.presentedViewController {
            current = presented
        }
        return current
    }

    private func localizedGpxOnlyMessage() -> String {
        let lang = (Locale.preferredLanguages.first ?? "en").lowercased()
        if lang.hasPrefix("es") { return "MoonWalker solo admite archivos de ruta .gpx." }
        if lang.hasPrefix("ca") { return "MoonWalker només admet fitxers de ruta .gpx." }
        if lang.hasPrefix("fr") { return "MoonWalker accepte uniquement les fichiers de parcours .gpx." }
        if lang.hasPrefix("de") { return "MoonWalker unterstützt nur .gpx-Routendateien." }
        if lang.hasPrefix("nb") || lang.hasPrefix("no") { return "MoonWalker støtter kun .gpx-rutefiler." }
        if lang.hasPrefix("zh") { return "MoonWalker 仅支持 .gpx 路线文件。" }
        if lang.hasPrefix("ja") { return "MoonWalker は .gpx ルートファイルのみ対応しています。" }
        return "MoonWalker only supports .gpx route files."
    }

    private func localizedGpxTooLargeMessage() -> String {
        let lang = (Locale.preferredLanguages.first ?? "en").lowercased()
        if lang.hasPrefix("es") { return "El archivo .gpx supera el límite de 4 MB." }
        if lang.hasPrefix("ca") { return "El fitxer .gpx supera el límit de 4 MB." }
        if lang.hasPrefix("fr") { return "Le fichier .gpx dépasse la limite de 4 Mo." }
        if lang.hasPrefix("de") { return "Die .gpx-Datei überschreitet das Limit von 4 MB." }
        if lang.hasPrefix("nb") || lang.hasPrefix("no") { return ".gpx-filen overskrider grensen på 4 MB." }
        if lang.hasPrefix("zh") { return ".gpx 文件超过 4 MB 限制。" }
        if lang.hasPrefix("ja") { return ".gpx ファイルが 4 MB の上限を超えています。" }
        return "The .gpx file exceeds the 4 MB limit."
    }
}
