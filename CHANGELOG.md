# Changelog — MoonWalker

Todas las versiones y notas de lanzamiento listas para copiar/automatizar en Google Play Console y App Store Connect.

---

## [1.0.1] — Próxima actualización (en `main`)
### Novedades y mejoras
- **Linterna regulable en intensidad (Pro · Android 13+):** nuevo deslizador `10% – 100%` visible al activar *Linterna rápida por giro de muñeca* (usa `CameraManager.turnOnTorchWithStrengthLevel` en vivo).
- **Barra fija superior gráfica e icono monocromo Android:** rediseño oscuro y limpio con Luna, Score dorado, ventana horaria y salida/puesta apiladas sin cortes + icono vectorial nítido de luna creciente en la barra de estado.
- **Sincronización exacta de duración de ruta:** tanto la barra fija superior como los widgets Android (`4×1` y `2×2`) respetan la duración elegida por el usuario (ej. `2h`) igual que la pantalla principal.
- **Memoria de vista `7 días / Mes` + Zoom interactivo de eventos del mes:** la pestaña recuerda tu última selección y tocar la tarjeta de eventos del mes abre un zoom en letra grande desde el que puedes saltar directamente a cualquier evento.
- **Correcciones de Visión Nocturna Roja OLED:** solucionado el atasco del filtro rojo cuando *Automático al anochecer* estaba activo (ahora respeta siempre tu apagado manual esa noche) y corregido el color del botón *Ahora / En Vivo* para eliminar cualquier brillo blanco/azul en modo rojo OLED.

### Notas cortas para Google Play (`<es-ES>`)
```
• Regulador de intensidad de linterna (10%–100%) en Android 13+ al activar el giro de muñeca (Pro).
• Nueva barra fija superior gráfica con icono lunar monocromo y sincronización exacta de tu duración de ruta (widgets + barra).
• La pestaña 7d/Mes recuerda tu última vista y añade zoom interactivo para los eventos del mes.
• Correcciones en Visión Nocturna Roja OLED (botón Ahora y respeto total al apagado manual).
```

### Release notes for Google Play (`<en-US>`)
```
• Variable flashlight intensity slider (10%–100%) on Android 13+ for wrist-twist torch (Pro).
• Redesigned graphical persistent top bar with crisp monochrome crescent status icon and exact route duration sync across widgets & bar.
• 7d/Month tab now remembers your last view and adds interactive zoom for monthly celestial events.
• OLED Red Night Vision fixes (Live button red tint & manual-off override respected).
```

---

## [1.0.0] — 2026-12-03 (Build 1 · Lanzamiento inicial en Prueba Cerrada)
- Motor astronómico local de precisión + Meteorología oficial MET Norway + Relieve real DEM 30 m (Pro).
- Moon Walking Score 2.0 (0–100) con desglose físico día/noche y Ventana Óptima Lunar™.
- Simulador 24h/72h (con prueba gratuita de 30 s) con Luna HD viva, nubes, lluvia, nieve, niebla y simulación en tiempo real de eclipses lunares 2025–2030 (Luna de Sangre) + Zoom protagonista de la Luna.
- Tarjeta interactiva de Compartir (Ventana Óptima o propuesta 1h–4h con Luna real y mini arco lunar).
- Brújula 3D + Inclinómetro, Visión Nocturna Roja OLED (#000), Linterna por doble giro de muñeca (Pro), Radar Próxima Noche Mágica, Diario Lunar, Widgets Android (`4×1` y `2×2`), facturación nativa Google Play (`moonwalker_pro_annual` & `moonwalker_pro_lifetime`) y 8 idiomas completos (`ES, CA, EN, FR, DE, NO, ZH, JA`).
