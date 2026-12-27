---
name: release-notes-lifecycle
description: >-
  Manages MoonWalker release notes for Android (Google Play PLAY_RELEASE_NOTES.txt)
  and iOS (App Store What's New) across edits within the same version and version bumps.
  Use whenever modifying user-facing behavior or bumping versionName/versionCode.
---

# MoonWalker — Ciclo de vida de notas de versión (Android & iOS)

## Reglas obligatorias

1. **Modificaciones dentro de la misma versión (`vX.Y.Z`):**
   - Cada vez que se apliquen cambios visibles para el usuario dentro de la versión en curso, **actualizar `PLAY_RELEASE_NOTES.txt`** (los 6 idiomas: `es-ES`, `ca`, `de-DE`, `en-GB`, `en-US`, `fr-FR`) para que reflejen los cambios listos para subir a **Android y iOS** (si se pide publicar en App Store, derivar el *What's New* equivalente de las mismas notas).
   - Mantener **≤ 500 caracteres exactos por idioma** en Google Play y verificarlo con script.
2. **Al incrementar la versión (`vX.Y.Z` → `vX.Y.Z+1`):**
   - **Vaciar primero** los puntos de la versión anterior en `PLAY_RELEASE_NOTES.txt` (dejando las etiquetas de idioma limpias) para ir añadiendo **únicamente los deltas** de la nueva versión.
   - Nunca arrastrar ni mezclar novedades de versiones ya publicadas en las notas de la nueva versión.
3. **Sincronía de versión Android ↔ iOS ↔ Web:**
   - Al incrementar versión, actualizar a la vez:
     - `package.json` (`version`)
     - `android/app/build.gradle` (`versionCode`, `versionName`)
     - `ios/App/App.xcodeproj/project.pbxproj` (`CURRENT_PROJECT_VERSION`, `MARKETING_VERSION`)
     - `.github/workflows/build-mobile.yml` (`default` de `version_code` y `version_name`)
     - `src/features/settings/SettingsScreen.tsx` (versión en el cuerpo del `mailto:` de soporte)
   - Nota: nunca ejecutar push, bump ni compilación remota sin la confirmación interactiva del usuario.

## Verificación de longitud (`PLAY_RELEASE_NOTES.txt`)

```powershell
$raw = [System.IO.File]::ReadAllText((Resolve-Path 'PLAY_RELEASE_NOTES.txt'), [System.Text.Encoding]::UTF8)
[regex]::Matches($raw, '<([^>]+)>\r?\n([\s\S]*?)\r?\n</\1>') | ForEach-Object {
  "$($_.Groups[1].Value) : $($_.Groups[2].Value.Length) chars"
}
```
Todos los bloques deben quedar estrictamente `≤ 500` caracteres.
