# Guía Definitiva de Despliegue — MoonWalker (Android Google Play + Pro Billing + iOS)

Esta guía está preparada **específicamente para tu PC Windows sin necesidad de instalar Android Studio ni tener un Mac**: todo el empaquetado nativo firmado se genera gratis en la nube con **GitHub Actions** y queda 100% sellado dentro del `.aab` / `.apk`.

---

## Paso 1 — Repositorio y Keystore (ya completado)

Tu repositorio privado ya está activo en `https://github.com/fillippo/moonwalker` y los 4 secrets de firma de Android (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`) ya están configurados.

---

## Paso 2 — Generar `.aab` firmado para Google Play y `.apk` de pruebas

1. En GitHub entra en **Actions → Build MoonWalker Mobile (Android & iOS) → Run workflow**.
2. Selecciona:
   - `platform`: `android` (o `both`)
   - `version_code`: incrementa siempre en `+1` respecto a la versión anterior subida a Google Play (`1`, `2`, `3`…)
   - `version_name`: ej. `1.1.0`
3. Descarga el artifact `moonwalker-android-v…`:
   - **`app-release.aab`** → archivo firmado listo para subir a **Google Play Console**.
   - **`app-release.apk`** → instalable directamente en tu móvil Android para pruebas locales.

---

## Paso 3 — Configurar Compras Integradas (MoonWalker Pro: Anual y Vitalicio)

MoonWalker ya incluye facturación nativa con **`@capgo/native-purchases` (v9)** (Google Play Billing en Android y StoreKit 2 en iOS, sin servidores externos ni comisiones de terceros).

### Requisitos previos en Google Play Console
1. **Verificación de identidad y teléfono** aprobadas.
2. **Perfil de pagos / Comerciante (Merchant Profile):** en *Configuración → Perfil de pagos*, vincula tu cuenta bancaria para recibir cobros.
3. **Declaración de comerciante (DSA UE):** al activar compras integradas en Europa, Google solicitará confirmar estatus de comerciante en *Detalles de la cuenta*.
4. **API meteorológica 100% apta para uso comercial (0 €/mes):** MoonWalker ya consume **MET Norway Locationforecast 2.0 (`api.met.no`, licencia CC BY 4.0)** a través de tu proxy perimetral con caché en Cloudflare Workers (`/api/weather`), con atribución integrada en la app y coste **0 €/mes** incluso con cobros activos.

### Crear los 2 productos exactos en Google Play Console
*(Debes subir primero al menos una versión `.aab` con el permiso de facturación — ya incluido en la build con `@capgo/native-purchases` — a Prueba Interna o Prueba Cerrada para que Play Console habilite la pestaña Monetizar).*

1. **Suscripción Anual (`Monetizar con Play → Productos → Suscripciones → Crear suscripción`):**
   - **ID de producto:** `moonwalker_pro_annual` *(exacto)*
   - **Nombre:** `MoonWalker Pro Anual`
   - **Plan base → ID del plan base:** `annual-base` *(exacto)*
   - **Período de facturación:** `Anual` · Renovación automática
   - **Precio recomendado:** `4,99 €` (IVA incluido en España/UE)
   - Pulsa **Activar** en el plan base.

2. **Compra Única Vitalicia (`Monetizar con Play → Productos → Productos integrados en la aplicación → Crear producto`):**
   - **ID de producto:** `moonwalker_pro_lifetime` *(exacto)*
   - **Nombre:** `MoonWalker Pro Vitalicio`
   - **Descripción:** `Desbloqueo permanente de todas las funciones de MoonWalker Pro.`
   - **Precio recomendado:** `9,99 €` (o `5,99 €` en oferta de lanzamiento)
   - Pulsa **Activar**.

3. **Probar compras sin gastar dinero real (License Testing):**
   - En Play Console → *Configuración → Pruebas de licencia*, añade tu Gmail (`alvarvaillo@gmail.com`) como **Tester de licencia**.
   - Instala la app desde el enlace de **Prueba interna** de Google Play y prueba comprar Anual, Vitalicio y **Restaurar compras** con la tarjeta de prueba gratuita de Google Play.

---

## Paso 4 — Subir Ficha y Assets a Google Play Console

1. En **Presencia en Google Play → Ficha de Play Store principal**, añade los 4 idiomas (`es-ES`, `en-US`, `fr-FR`, `de-DE`) y sube:
   - Icono: `store_assets/google_play/app_icon_512x512.png`
   - Gráfico de funciones: `store_assets/google_play/feature_graphic_1024x500_<idioma>.png`
   - 5 capturas actualizadas (`1080×1920`): `store_assets/google_play/screenshots/<idioma>/01..05.png`
   - Textos ASO actualizados de [ASO_TEXTS_4_LANGUAGES.md](./ASO_TEXTS_4_LANGUAGES.md).
2. En **Política de la aplicación → Contenido de la aplicación**:
   - Política de privacidad: `https://moonwalker.alvarvaillo.workers.dev/privacy.html`
   - Seguridad de datos y clasificación IARC (PEGI 3 + Compras digitales = Sí).
3. En **Pruebas → Prueba cerrada (Closed testing)**:
   - Sube `app-release.aab` e invita a ≥12 testers durante 14 días consecutivos → **Solicitar acceso a producción**.

---

## Flujo de actualizaciones futuras

- **Web instantánea (Cloudflare Workers):**
  ```powershell
  npm run deploy
  ```
- **Nueva versión móvil (Google Play / iOS):**
  ```powershell
  git add .
  git commit -m "Release v1.1.0"
  git push
  ```
  Y lanza `Build MoonWalker Mobile` en GitHub Actions incrementando `version_code`.
