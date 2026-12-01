# Guía Definitiva de Despliegue — MoonWalker (Android Google Play + iOS)

Esta guía está preparada **específicamente para tu PC Windows sin necesidad de instalar Android Studio ni tener un Mac**: todo el empaquetado nativo firmado se genera gratis en la nube con **GitHub Actions** y queda 100% sellado dentro del `.aab` / `.apk`.

---

## Paso 1 — Subir el proyecto a un repositorio privado en GitHub (3 minutos)

1. Entra en https://github.com/new y crea un repositorio **Private** llamado `moonwalker` (sin README ni `.gitignore`, porque ya están creados en tu carpeta).
2. Abre PowerShell en `C:\Users\AlvarVaillo\Desktop\Gemini\Programas\MoonWalker` y ejecuta:

```powershell
git init -b main
git add .
git commit -m "MoonWalker v1.0.0 ready for Google Play and iOS"
git remote add origin https://github.com/<TU_USUARIO>/moonwalker.git
git push -u origin main
```

---

## Paso 2 — Generar tu Keystore de firma de Google Play (solo 1 vez en la vida)

Google Play exige que todas las versiones de MoonWalker estén firmadas con tu clave privada (`keystore`):

1. En tu repositorio de GitHub entra en **Actions → Generate Android Upload Keystore (Run Once) → Run workflow**.
2. Introduce una **contraseña segura** (apúntala bien, **no la pierdas nunca**), deja `key_alias = moonwalker` y pulsa **Run workflow**.
3. Al terminar (~30 s), descarga el archivo `moonwalker-upload-keystore-KEEP-PRIVATE.zip`, guárdalo en un sitio seguro (Google Drive privado / USB) y **borra el artifact de GitHub Actions**.
4. Dentro del ZIP verás `ANDROID_KEYSTORE_BASE64.txt`. Copia todo su contenido (una línea larga de texto).
5. En tu repo de GitHub ve a **Settings → Secrets and variables → Actions → New repository secret** y crea estos **4 secrets**:
   - `ANDROID_KEYSTORE_BASE64` → el texto completo de `ANDROID_KEYSTORE_BASE64.txt`
   - `ANDROID_KEYSTORE_PASSWORD` → tu contraseña del paso 2
   - `ANDROID_KEY_ALIAS` → `moonwalker`
   - `ANDROID_KEY_PASSWORD` → la misma contraseña del paso 2

---

## Paso 3 — Generar tu `.aab` firmado para Google Play y tu `.apk` instalable

1. En GitHub entra en **Actions → Build MoonWalker Mobile (Android & iOS) → Run workflow**.
2. Selecciona:
   - `platform`: `android`
   - `version_code`: `1` *(para futuras actualizaciones: `2`, `3`, `4`…)*
   - `version_name`: `1.0.0` *(para futuras actualizaciones: `1.0.1`, `1.1.0`…)*
3. Espera ~3 minutos y descarga el ZIP `moonwalker-android-v1.0.0-b1`:
   - **`app-release.aab`** → archivo **firmado y sellado** listo para subir a **Google Play Console**.
   - **`app-release.apk`** → instalable directamente en tu teléfono Android para probar la versión nativa sellada hoy mismo (100% desconectada de `workers.dev`).

---

## Paso 4 — Subir a Google Play Console (Prueba Cerrada 14 días → Producción)

1. Crea tu cuenta en https://play.google.com/console (~23 € / \$25 USD pago único) y completa la verificación de identidad.
2. Pulsa **Crear aplicación**:
   - Nombre: `MoonWalker`
   - Idioma predeterminado: `Español (España)`
   - Tipo: `Aplicación` · `Gratis`
3. En **Política de la aplicación → Contenido de la aplicación**, rellena los formularios siguiendo [ASO_TEXTS_4_LANGUAGES.md](./ASO_TEXTS_4_LANGUAGES.md) (Privacidad `https://moonwalker.alvarvaillo.workers.dev/privacy.html`, Seguridad de Datos y Clasificación PEGI 3).
4. En **Presencia en Google Play → Ficha de Play Store principal**, añade los 4 idiomas (`es-ES`, `en-US`, `fr-FR`, `de-DE`) y sube:
   - Icono: `store_assets/google_play/app_icon_512x512.png`
   - Gráfico de funciones: `store_assets/google_play/feature_graphic_1024x500_<idioma>.png`
   - 5 capturas de móvil: `store_assets/google_play/screenshots/<idioma>/01..05.png`
   - Textos ASO de [ASO_TEXTS_4_LANGUAGES.md](./ASO_TEXTS_4_LANGUAGES.md).
5. En **Pruebas → Prueba cerrada (Closed testing)**:
   - Crea versión y sube **`app-release.aab`**.
   - Añade al menos **12 testers** (recomendado 18–20 usando las plantillas de invitación en [ASO_TEXTS_4_LANGUAGES.md](./ASO_TEXTS_4_LANGUAGES.md)).
   - Tras **14 días consecutivos**, pulsa **Solicitar acceso a producción** → revisión de Google (2–5 días) → **¡publicada en todo el mundo!**

---

## Flujo de actualizaciones futuras (en 2 minutos)

- **Para probar cambios rápidos contigo en tu móvil:**
  ```powershell
  npm run deploy
  ```
  *(Actualiza `moonwalker.alvarvaillo.workers.dev` en 10 segundos).*
- **Cuando cierres una nueva versión para Google Play:**
  ```powershell
  git add .
  git commit -m "Release v1.1.0"
  git push
  ```
  Y en GitHub Actions lanzas `Build MoonWalker Mobile` subiendo `version_code` a `2` y `version_name` a `1.1.0`.
