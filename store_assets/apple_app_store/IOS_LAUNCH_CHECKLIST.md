# Guía de lanzamiento iOS — MoonWalker (App Store Connect)

Estado actual del repo (`v1.2.2` · build `16`):
- **Completado en código:** `Info.plist` (`arm64`, 8 idiomas, soporte `.gpx` con `com.topografix.gpx`, `org.topografix.gpx` y `public.xml`), `SceneDelegate.swift` (lectura de `.gpx` security-scoped, limpieza de `Documents/Inbox/`, límite 4 MB, aviso nativo `UIAlertController` en 8 idiomas, detección de app origen y envío `mw-open-gpx` al WebView), `InfoPlist.strings` (8 idiomas), `PrivacyInfo.xcprivacy` (`CA92.1` + sin tracking), `MainViewController.swift` (registro de `MoonWalkerNativePlugin`), `MoonWalkerTorchIntent.swift` (Atajos / Toque trasero / Botón de Acción), `MoonWalkerNativePlugin.swift` (4 giros ~90° en 1,2 s en primer plano), `Package.swift` (`.iOS(.v16)` + `CapgoNativePurchases`), `ExportOptions.plist`, pipeline firmado opcional en `.github/workflows/build-mobile.yml`, ocultación de barra/widgets Android en iOS, enlace a Privacidad + EULA de Apple en Paywall e icono `1024×1024` RGB sin transparencia.
- **Pendiente (requiere cuenta Apple Developer / Xcode):** inscripción, certificados, alta de productos IAP, subida de capturas y **Share Extension + App Group (`group.com.alvarvaillo.moonwalker`)** para recibir enlaces/texto de rutas (paridad completa con `ACTION_SEND text/plain` de Android desde Wikiloc, Komoot, Strava, AllTrails, Apple Maps, Google Maps, etc.).

---

## 1. Alta en Apple Developer (`99 $/año`)
1. Registrarse en https://developer.apple.com/programs/ (persona física o empresa).
2. En **Certificates, Identifiers & Profiles**:
   - Confirmar App ID **`com.alvarvaillo.moonwalker`** con la capacidad **In-App Purchase**.
   - Crear certificado **Apple Distribution** y exportarlo como `.p12` (con contraseña).
   - Crear **Provisioning Profile** tipo *App Store Connect* vinculado a ese App ID y certificado (`.mobileprovision`).
   - Anotar tu **Team ID** (10 caracteres).

---

## 2. Secrets en GitHub Actions (compilación y firma `.ipa` automática)
En GitHub → *Settings → Secrets and variables → Actions*:

| Secret | Contenido |
| :--- | :--- |
| `APPLE_CERT_P12_BASE64` | Certificado `.p12` codificado en Base64 |
| `APPLE_CERT_PASSWORD` | Contraseña del archivo `.p12` |
| `APPLE_PROVISIONING_PROFILE_BASE64` | Archivo `.mobileprovision` codificado en Base64 |
| `APPLE_TEAM_ID` | Team ID de 10 caracteres |
| `ASC_API_KEY_ID` *(opcional)* | Key ID de App Store Connect API (para subir directo a TestFlight) |
| `ASC_ISSUER_ID` *(opcional)* | Issuer ID de App Store Connect API |
| `ASC_API_KEY_P8_BASE64` *(opcional)* | Archivo `AuthKey_XXXX.p8` en Base64 |

Al ejecutar el workflow `Build MoonWalker Mobile` con `platform: ios` (o `both`):
- **Sin secrets:** ejecuta compilación Release sin firma (`CODE_SIGNING_ALLOWED=NO`) para validar Xcode/Swift.
- **Con secrets:** genera y sube el artefacto **`.ipa` firmado** (y si existen los 3 secrets `ASC_*`, lo sube directamente a TestFlight).

---

## 3. Configuración en App Store Connect
1. Crear la app nueva con Bundle ID **`com.alvarvaillo.moonwalker`**, nombre **MoonWalker: Caminatas Lunares** y SKU `moonwalker-ios`.
2. **Compras dentro de la app (StoreKit 2)** — usar **exactamente** estos IDs (ya definidos en `src/core/entitlements/products.ts`):
   - `moonwalker_pro_annual`: Suscripción auto-renovable (**4,99 € / año**), grupo `MoonWalker Pro`.
   - `moonwalker_pro_lifetime`: Compra no consumible (**14,99 € pago único**).
   - Adjuntar captura de la pantalla de Paywall en *Review Information* de ambos productos.
3. **App Privacy** (alineado con `ios/App/App/PrivacyInfo.xcprivacy`):
   - **Tracking:** No.
   - **Data Used to Track You:** Ninguno.
   - **Data Linked to You:** Ninguno.
   - **Data Not Linked to You:** *Coarse Location* → solo *App Functionality* (previsión meteorológica redondeada a 2 decimales / ~1,1 km).
4. **URLs obligatorias:**
   - **Privacy Policy:** `https://moonwalker.alvarvaillo.workers.dev/privacy.html`
   - **Support URL:** `https://moonwalker.alvarvaillo.workers.dev` (o correo de soporte `alvarvaillo@gmail.com`)
   - **Terms of Use (EULA):** Apple Standard EULA (`https://www.apple.com/legal/internet-services/itunes/dev/stdeula/`) — ya enlazada en `ProPaywallModal.tsx` en iOS.
5. **Clasificación de edad:** `4+` (sin contenido sensible).
6. **Cifrado de exportación:** ya marcado `ITSAppUsesNonExemptEncryption = false` en `Info.plist`.

---

## 4. Capturas y decisión iPhone vs iPad
- `project.pbxproj` tiene actualmente `TARGETED_DEVICE_FAMILY = "1,2"` (iPhone + iPad).
  - Si quieres lanzar **solo iPhone** primero (más rápido, sin crear capturas de iPad), cambia `TARGETED_DEVICE_FAMILY` a `"1"` antes de archivar.
- Tamaños obligatorios iPhone en App Store Connect:
  - **6.9"** (`1320 × 2868` px) o **6.7"** (`1290 × 2796` px)
  - **6.5"** (`1242 × 2688` px) *(opcional si subes 6.9"/6.7" y escalas en ASC)*

---

## 5. Textos listos para copiar (App Store Connect)

### `es-ES`
- **Nombre (≤30):** `MoonWalker: Caminatas Lunares`
- **Subtítulo (≤30):** `Luna, clima y rutas nocturnas`
- **Texto promocional (≤170):** `Planifica salidas bajo la luna con puntuación real por hora, previsión por capas de nubes, modo rojo OLED y alertas solares de seguridad ocular.`
- **Palabras clave (≤100):** `luna,senderismo nocturno,fases lunares,eclipses,astronomia,gpx,brujula,visibilidad,montaña,clima`

### `ca`
- **Nom (≤30):** `MoonWalker: Rutes Lunars`
- **Subtítol (≤30):** `Lluna, clima i rutes nocturnes`
- **Text promocional (≤170):** `Planifica sortides sota la lluna amb puntuació real per hora, capes de núvols, mode vermell OLED i avisos solars de seguretat ocular.`
- **Paraules clau (≤100):** `lluna,senderisme nocturn,fases lunars,eclipsis,astronomia,gpx,bruixola,visibilitat,muntanya,clima`

### `en-US` / `en-GB`
- **Name (≤30):** `MoonWalker: Night Hiking`
- **Subtitle (≤30):** `Moonlight, weather & GPX`
- **Promotional Text (≤170):** `Plan moonlit hikes with hourly walking scores, layered cloud & precipitation physics, OLED red vision, solar eye-safety alerts, and offline astronomy.`
- **Keywords (≤100):** `moon,night hike,moon phase,eclipse,astronomy,gpx,compass,stargazing,visibility,outdoor,weather`

---

## 6. Nota de prueba antes de enviar a revisión
- Probar en **TestFlight / Sandbox** de un iPhone real:
  1. Compra, cancelación y **Restaurar compras** (`moonwalker_pro_annual` y `moonwalker_pro_lifetime`).
  2. Rechazo del permiso GPS (la app sigue operando con búsqueda manual).
  3. Atajo **Toque trasero / Botón de Acción** → `Linterna MoonWalker` con pantalla bloqueada.
  4. Abrir un fichero `.gpx` desde Archivos / Wikiloc / Komoot / Gaia GPS / WhatsApp con *"Copiar a MoonWalker"* o *"Abrir en MoonWalker"* y verificar que queda guardado en **Mis rutas .GPX guardadas** con fecha, hora y origen (y que un `.xml` que no sea GPX muestra alerta limpia).
  5. Confirmar en Ajustes que no aparecen controles de Android (barra persistente / widgets Android).
  6. *(Tras añadir Share Extension en Xcode)* Probar compartir enlace de ruta desde Wikiloc / Komoot / Strava / Apple Maps.
