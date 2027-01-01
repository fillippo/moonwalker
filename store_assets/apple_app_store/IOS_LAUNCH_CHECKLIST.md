# Guía de lanzamiento iOS — MoonWalker (App Store Connect)

Estado actual del repo (**`v1.2.13` · build `27`**):
- **Completado en código:** `Info.plist` (`arm64`, 8 idiomas, soporte `.gpx` con `com.topografix.gpx`, `org.topografix.gpx` y `public.xml`), `SceneDelegate.swift` (lectura de `.gpx` security-scoped, limpieza de `Documents/Inbox/`, límite 4 MB, aviso nativo `UIAlertController` en 8 idiomas, detección de app origen y envío `mw-open-gpx` al WebView), `InfoPlist.strings` (8 idiomas), `PrivacyInfo.xcprivacy` (`CA92.1` + sin tracking), `MainViewController.swift` (registro de `MoonWalkerNativePlugin`), `MoonWalkerTorchIntent.swift` (Atajos / Toque trasero / Botón de Acción), `MoonWalkerNativePlugin.swift` (gesto de muñeca + respaldo selectivo `UserDefaults` + `NSUbiquitousKeyValueStore` iCloud KVS), `Package.swift` (`.iOS(.v16)` + `CapgoNativePurchases`), `ExportOptions.plist`, pipeline firmado opcional en `.github/workflows/build-mobile.yml`, ocultación de barra/widgets Android en iOS, enlace a Privacidad + EULA de Apple en Paywall e icono `1024×1024` RGB sin transparencia.
- **Pendiente (requiere cuenta Apple Developer / Xcode):** inscripción, certificados, activar *capability* **iCloud → Key-value storage** (`NSUbiquitousKeyValueStore`), alta de productos IAP, subida de capturas/App Preview y **Share Extension + App Group (`group.com.alvarvaillo.moonwalker`)** para recibir enlaces/texto de rutas (paridad completa con `ACTION_SEND text/plain` de Android desde Wikiloc, Komoot, Strava, AllTrails, Apple Maps, Google Maps, etc.).

---

## 1. Alta en Apple Developer (`99 $/año`)
1. Registrarse en https://developer.apple.com/programs/ (persona física o empresa).
2. En **Certificates, Identifiers & Profiles**:
   - Confirmar App ID **`com.alvarvaillo.moonwalker`** con las capacidades:
     - **In-App Purchase**
     - **iCloud → Key-value storage** *(para que el respaldo automático selectivo de preferencias sobreviva a reinstalaciones y cruce entre iPhone/iPad; sin ella, iOS hace fallback silencioso a `UserDefaults` local).*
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
1. Crear la app nueva con Bundle ID **`com.alvarvaillo.moonwalker`**, nombre **MoonWalker: Guía Nocturna** y SKU `moonwalker-ios`.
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

## 4. Capturas y **App Preview** (paridad con Google Play)
- **Mismo orden de 8 capturas que Google Play** (ver `store_assets/google_play/GUIA_FASE_B_TIENDAS_Y_VIDEO.md`):
  1. Inicio en **Modo Sencillo** (*¿Merece la pena salir hoy?*)
  2. **Meteo nocturna hora a hora** (Simulador 24 h)
  3. **Sencillo o Detallado, tú eliges** *(imagen dividida)*
  4. **Estrellas y próximas noches mágicas** (Calendario / Radar)
  5. **Eclipses y efemérides locales**
  6. **Se adapta a tu actividad** (Tierra · Nieve · Mar)
  7. **Modo Rojo OLED y rutas offline (.gpx)**
  8. **Gratis sin anuncios · Pro opcional**
- **App Preview (vídeo en App Store, 20–25 s):** usar **grabación real de pantalla de la app** (Apple rechaza vídeos mayormente *lifestyle* con actores/paisajes sin pantalla real). El vídeo promocional con personas/actividades (38 s) se reserva para **Google Play / YouTube / Web**.
- `project.pbxproj` tiene `TARGETED_DEVICE_FAMILY = "1,2"` (iPhone + iPad). Para lanzar solo iPhone primero, cambiar a `"1"` antes de archivar.
- Tamaños iPhone obligatorios: **6.9"** (`1320 × 2868` px) o **6.7"** (`1290 × 2796` px); **6.5"** (`1242 × 2688` px) opcional.

---

## 5. Textos alineados con Google Play (App Store Connect)

*(Usar siempre **Sencillo / Detallado**, nunca «Básico / Avanzado» para el modo visual.)*

### `es-ES`
- **Nombre (≤30):** `MoonWalker: Guía Nocturna`
- **Subtítulo (≤30):** `Luna, estrellas y meteo noche`
- **Texto promocional (≤170):** `Conoce si esta noche merece la pena salir, a qué hora y cuánto frontal necesitarás. Modo Sencillo o Detallado, presión hPa, Tierra/Nieve/Mar y respaldo iCloud.`
- **Palabras clave (≤100):** `luna,estrellas,clima nocturno,senderismo,eclipses,astronomia,kayak,esqui,gpx,brujula,aurora`

### `ca`
- **Nom (≤30):** `MoonWalker: Guia Nocturna`
- **Subtítol (≤30):** `Lluna, estrelles i meteo nit`
- **Text promocional (≤170):** `Coneix si aquesta nit val la pena sortir, a quina hora i quant frontal necessitaràs. Mode Senzill o Detallat, pressió hPa, Terra/Neu/Mar i còpia iCloud.`
- **Paraules clau (≤100):** `lluna,estrelles,clima nocturn,senderisme,eclipsis,astronomia,caiac,esqui,gpx,bruixola,aurora`

### `en-US` / `en-GB`
- **Name (≤30):** `MoonWalker: Night Guide`
- **Subtitle (≤30):** `Moon, stars & night weather`
- **Promotional Text (≤170):** `Know if tonight is worth going out, what time to go, and how much headlamp you need. Simple or Detailed mode, hPa pressure, Land/Snow/Sea & iCloud backup.`
- **Keywords (≤100):** `moon,stargazing,night weather,hiking,eclipse,astronomy,kayak,ski,gpx,compass,aurora,headlamp`

---

## 6. Lista de pruebas antes de enviar a revisión
- Probar en **TestFlight / Sandbox** de un iPhone real:
  1. Compra, cancelación y **Restaurar compras** (`moonwalker_pro_annual` y `moonwalker_pro_lifetime`).
  2. Rechazo del permiso GPS (la app sigue operando con búsqueda manual).
  3. Atajo **Toque trasero / Botón de Acción** → `Linterna MoonWalker` con pantalla bloqueada.
  4. Abrir un fichero `.gpx` desde Archivos / Wikiloc / Komoot / Gaia GPS / WhatsApp y verificar que se guarda correctamente (y que un `.xml` no GPX muestra alerta limpia).
  5. Confirmar que **Ajustes** muestra la tarjeta agrupada inferior (sin controles Android de barra persistente / widgets Android) y que el respaldo en iCloud KVS restaura preferencias tras reinstalar.
  6. *(Tras añadir Share Extension en Xcode)* Probar compartir enlace de ruta desde Wikiloc / Komoot / Strava / Apple Maps.
