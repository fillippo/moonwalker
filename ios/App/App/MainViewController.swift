import UIKit
import Capacitor

/// Controlador raíz personalizado para registrar `MoonWalkerNativePlugin` en Capacitor 9 (SPM).
class MainViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(MoonWalkerNativePlugin())
    }
}
