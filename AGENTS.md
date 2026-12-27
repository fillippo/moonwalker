# MoonWalker — Reglas del proyecto

## Actividades nocturnas y estándar GPX `mw:night-v1`
Cuando se cree, modifique o audite cualquier actividad nocturna (`NightActivityId`) o cualquier metadato del estándar GPX `mw:night-v1`:
1. **Leer y seguir obligatoriamente** `.agents/skills/night-activity-checklist/SKILL.md`.
2. Mantener **un único set `mw:night-v1`** (campos opcionales, sin esquemas separados por actividad y sin metaatributos `appliesTo` repetidos en cada etiqueta XML). La aplicabilidad por actividad va documentada en las tablas de `docs/GPX_NIGHT_STANDARD_V1.md` y `public/gpx/night-v1/index.html`.
3. Revisar siempre si los atributos o avisos nuevos afectan al **resto de actividades existentes** o presentan semántica invertida (ej. `stars_aurora` vs actividades de desplazamiento).
4. Ejecutar `npm.cmd test -- --run` (el contrato automático `src/core/utils/__tests__/activityContract.test.ts` valida código, 8 idiomas y documentación), `npx.cmd tsc -b` y `npx.cmd vite build`.

## Notas de versión (Android & iOS)
Cuando se hagan cambios de código dentro de la misma versión o al incrementar versión, **leer y seguir obligatoriamente** `.agents/skills/release-notes-lifecycle/SKILL.md`:
- **Misma versión:** ir actualizando `PLAY_RELEASE_NOTES.txt` (6 locales `≤ 500` car.) y las notas equivalentes para iOS con las mejoras de esta versión.
- **Al incrementar versión:** **vaciar primero** las notas de la versión anterior para que la nueva versión incluya **solo sus deltas** (nunca arrastrar notas viejas).

## Archivos privados
No subir nunca a Git:
- `store_assets/google_play/CAPTACION_TESTERS.md`
- `store_assets/google_play/GESTOR_LICENCIAS_Y_CORREOS.html`
- `store_assets/google_play/LAUNCH_KIT_PRODUCCION.md`
