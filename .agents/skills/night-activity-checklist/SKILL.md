---
name: night-activity-checklist
description: >-
  Enforces MoonWalker's single-set mw:night-v1 metadata standard, cross-activity
  consistency, icons, 8-language translations, documentation, and contract tests
  whenever creating, modifying, or auditing night activities (hiking, trail_running,
  mushing_snow, stars_aurora, or any new activity) or mw:night-v1 GPX metadata.
---

# MoonWalker — Checklist de Actividades Nocturnas y `mw:night-v1`

Usa siempre esta guía al **crear, modificar o auditar** una actividad nocturna o un campo de metadatos GPX (`mw:night-v1`).

## Principios de arquitectura (obligatorios)

1. **Un único set `mw:night-v1` (sparse XML):**
   - **No** crear esquemas XML separados por actividad.
   - **No** añadir atributos `appliesTo="..."` en cada etiqueta XML del `.gpx`. La aplicabilidad por actividad («Aplica a») se documenta en las tablas de la especificación (`docs/GPX_NIGHT_STANDARD_V1.md` y `public/gpx/night-v1/index.html`).
   - Los campos específicos de una actividad son siempre **opcionales** y se omiten cuando no aplican.
2. **Revisión cruzada entre todas las actividades:**
   - Antes de añadir un campo nuevo, comprobar si **aplica también** a las demás actividades (p. ej. `apparentWindChillC` en `mushing_snow` y `trail_running`, `snowCover` en invierno).
   - Detectar **choques semánticos**: si un campo significa lo contrario en alguna actividad (como `optimalPotential` o `recommendedMinGroundLightPct` en `stars_aurora` frente a actividades de desplazamiento), resolverlo en la etiqueta de UI y documentarlo en la spec, manteniendo el mismo tag XML.
3. **Paridad de seguridad (0 distinción Free vs Pro):**
   - Cualquier alerta de seguridad o radio dinámico debe funcionar igual en plan Básico y Pro.
   - En perfiles rápidos (`hazardReactionSeconds > 0`), definir `fallbackSpeedMs` conservador por si el GPS omite temporalmente `speedMs`.
4. **Unidades e i18n:**
   - XML siempre en unidades SI fijas (`°C`, `km/h`, `m`, `%`).
   - UI siempre con `formatTemperature(..., settings.temperatureUnit)` y traducciones completas en los 8 idiomas (`es`, `ca`, `en`, `no`, `fr`, `de`, `zh`, `ja`).

## Archivos que deben mantenerse sincronizados

Al añadir o editar un `NightActivityId`:
1. `src/core/utils/nightActivityProfiles.ts` (`NightActivityId`, `isNightActivityId`, `NIGHT_ACTIVITY_PROFILES` con `typicalSpeedMs`, `hazardReactionSeconds`, `fallbackSpeedMs`, `scoreMode`, `thermalProfile`)
2. `src/core/i18n/activityProfilesStrings.ts` (título, descripción y avisos en los **8 idiomas**)
3. `src/design_system/NightActivityIcon.tsx` (icono monocromo `currentColor`, válido en modo normal y Rojo OLED)
4. `src/design_system/ActivityProfilePickerModal.tsx`
5. `src/design_system/StartActivityModal.tsx`
6. `src/design_system/EditGpxMetadataModal.tsx`
7. `src/design_system/NightAdvisoryStrip.tsx`
8. `src/core/utils/gpxNightProfile.ts` (`buildNightProfileDescription`)
9. `src/features/home/HomeScreen.tsx` (cálculo/etiqueta de ventana, `activeActivityName`, toast y consistencia de `cardWindow` en zoom/compartir/agendar/simulador)
10. `src/features/settings/SettingsScreen.tsx` (`activeActivityLabel`)
11. `src/design_system/ActivityRadarModal.tsx` (alertas y ETA en segundos si aplica)
12. `docs/GPX_NIGHT_STANDARD_V1.md` y `public/gpx/night-v1/index.html` (enum `mw:activity`, columna «Aplica a» y reglas de interpretación)

## Verificación automática obligatoria

Ejecutar siempre:
1. `npm.cmd test -- --run` (incluye `src/core/utils/__tests__/activityContract.test.ts`, que falla automáticamente si falta algún archivo, idioma o documentación para una actividad registrada)
2. `npx.cmd tsc -b`
3. `npx.cmd vite build`

Si se tocó `public/gpx/night-v1/index.html`, recordar al usuario que la web pública se actualiza al redesplegar el Worker de Cloudflare.
