# Changelog — MoonWalker

Todas las versiones y notas de lanzamiento listas para copiar o automatizar en Google Play Console y App Store Connect.

> **Formato estándar obligatorio para Google Play Console (≤ 500 caracteres por idioma):**
> Cada versión incluye siempre el bloque unificado con las 6 etiquetas exactas de la ficha de Play Store en este orden:
> `<es-ES>`, `<ca>`, `<de-DE>`, `<en-GB>`, `<en-US>`, `<fr-FR>`.

---

## [1.0.2] — 2026-12-04 (Build 3)
### Novedades y mejoras
- **Confirmación automática (`acknowledge`) de códigos promocionales externos:** cualquier código de MoonWalker Pro canjeado desde un enlace externo (`play.google.com/redeem`) o desde Google Play Store se confirma automáticamente al abrir la app para garantizar la licencia vitalicia permanente.
- **Sincronización instantánea al volver a la app:** re-sincronización silenciosa de compras al regresar a primer plano sin necesidad de reiniciar ni pulsar *Restaurar compras*.
- **Protección de licencia Pro sin cobertura:** un fallo transitorio u offline al consultar Google Play Billing nunca revoca temporalmente el modo Pro de un usuario ya verificado.

### Notas de la versión para Google Play Console (copiar y pegar)
```xml
<es-ES>
• Confirmación automática y permanente de códigos promocionales Pro canjeados desde enlaces de Google Play.
• Activación instantánea de MoonWalker Pro al volver a la app tras canjear un código o compra.
• Mayor fiabilidad sin cobertura: los fallos puntuales de red nunca desactivan tu acceso Pro en montaña.
</es-ES>
<ca>
• Confirmació automàtica i permanent dels codis promocionals Pro bescanviats des d'enllaços de Google Play.
• Activació instantània de MoonWalker Pro en tornar a l'app després de bescanviar un codi o compra.
• Més fiabilitat sense cobertura: els errors puntuals de xarxa mai desactiven el teu accés Pro a la muntanya.
</ca>
<de-DE>
• Automatische dauerhafte Bestätigung von Pro-Gutscheincodes, die über Google-Play-Links eingelöst wurden.
• Sofortige Aktivierung von MoonWalker Pro beim Zurückkehren in die App nach Code-Einlösung oder Kauf.
• Höhere Offline-Zuverlässigkeit: Vorübergehende Netzwerkfehler deaktivieren deinen Pro-Zugang in den Bergen nie.
</de-DE>
<en-GB>
• Automatic permanent acknowledgement of Pro promo codes redeemed via external Google Play links.
• Instant MoonWalker Pro activation when returning to the app after redeeming a code or purchase.
• Improved offline reliability: transient network errors never revoke your Pro access out on the trail.
</en-GB>
<en-US>
• Automatic permanent acknowledgment of Pro promo codes redeemed via external Google Play links.
• Instant MoonWalker Pro activation when returning to the app after redeeming a code or purchase.
• Improved offline reliability: transient network errors never revoke your Pro access out on the trail.
</en-US>
<fr-FR>
• Confirmation automatique et permanente des codes promo Pro utilisés via les liens Google Play.
• Activation instantanée de MoonWalker Pro au retour dans l'application après l'utilisation d'un code.
• Fiabilité hors ligne renforcée : les coupures réseau en montagne ne désactivent jamais votre accès Pro.
</fr-FR>
```

---

## [1.0.1] — 2026-12-04 (Build 2)
### Novedades y mejoras
- **Linterna regulable en intensidad (Pro · Android 13+):** nuevo deslizador `10% – 100%` visible al activar *Linterna rápida por giro de muñeca* (usa `CameraManager.turnOnTorchWithStrengthLevel` en vivo).
- **Barra fija superior gráfica e icono monocromo Android:** rediseño oscuro y limpio con Luna, Score dorado, ventana horaria y salida/puesta apiladas sin cortes + icono vectorial nítido de luna creciente en la barra de estado.
- **Sincronización exacta de duración de ruta:** tanto la barra fija superior como los widgets Android (`4×1` y `2×2`) respetan la duración elegida por el usuario (ej. `2h`) igual que la pantalla principal.
- **Memoria de vista `7 días / Mes` + Zoom interactivo de eventos del mes:** la pestaña recuerda tu última selección y tocar la tarjeta de eventos del mes abre un zoom en letra grande desde el que puedes saltar directamente a cualquier evento.
- **Correcciones de Visión Nocturna Roja OLED:** solucionado el atasco del filtro rojo cuando *Automático al anochecer* estaba activo (ahora respeta siempre tu apagado manual esa noche) y corregido el color del botón *Ahora / En Vivo* para eliminar cualquier brillo blanco/azul en modo rojo OLED.

### Notas de la versión para Google Play Console (copiar y pegar)
```xml
<es-ES>
• Regulador de intensidad de linterna (10%–100%) en Android 13+ al activar el giro de muñeca (Pro).
• Nueva barra fija superior gráfica con icono lunar monocromo y sincronización exacta de tu duración de ruta en widgets y barra.
• La pestaña 7d/Mes recuerda tu última vista y añade zoom interactivo en los eventos del mes.
• Mejoras en Visión Nocturna Roja OLED (botón Ahora y respeto total al apagado manual).
</es-ES>
<ca>
• Regulador d'intensitat de la llanterna (10%–100%) a Android 13+ en activar el gir de canell (Pro).
• Nova barra fixa superior gràfica amb icona lunar monocroma i sincronització exacta de la durada de ruta als ginys i la barra.
• La pestanya 7d/Mes recorda l'última vista i afegeix zoom interactiu als esdeveniments del mes.
• Correccions en Visió Nocturna Vermella OLED (botó Ara i respecte total a l'apagat manual).
</ca>
<de-DE>
• Helligkeitsregler für die Taschenlampe (10 %–100 %) ab Android 13 bei Handgelenkdrehung (Pro).
• Neu gestaltete grafische Statusleiste mit klarem Mondsichel-Symbol und exakter Routendauer-Synchronisierung für Widgets & Leiste.
• Der Tab 7T/Monat merkt sich deine letzte Ansicht und bietet einen interaktiven Zoom für Monatsevents.
• Korrekturen im OLED-Rotlicht-Nachtsichtmodus (Jetzt-Taste und manuelles Ausschalten).
</de-DE>
<en-GB>
• Variable torch brightness slider (10%–100%) on Android 13+ when wrist-twist torch is enabled (Pro).
• Redesigned graphical persistent top bar with crisp monochrome crescent icon and exact route-duration sync across widgets and bar.
• The 7d/Month tab now remembers your last view and adds interactive zoom for monthly events.
• OLED Red Night Vision fixes (Now/Live button tint and manual-off override respected).
</en-GB>
<en-US>
• Variable flashlight brightness slider (10%–100%) on Android 13+ when wrist-twist flashlight is enabled (Pro).
• Redesigned graphical persistent top bar with crisp monochrome crescent icon and exact route-duration sync across widgets and bar.
• The 7d/Month tab now remembers your last view and adds interactive zoom for monthly events.
• OLED Red Night Vision fixes (Now/Live button tint and manual-off override respected).
</en-US>
<fr-FR>
• Curseur d'intensité de lampe torche (10 %–100 %) sur Android 13+ avec la rotation du poignet (Pro).
• Nouvelle barre supérieure graphique avec icône croissant monochrome et synchronisation exacte de la durée de sortie (widgets et barre).
• L'onglet 7j/Mois mémorise votre dernière vue et ajoute un zoom interactif sur les événements du mois.
• Corrections du mode Vision Nocturne Rouge OLED (bouton Maintenant et arrêt manuel).
</fr-FR>
```

---

## [1.0.0] — 2026-12-03 (Build 1 · Lanzamiento inicial en Prueba Cerrada)
- Motor astronómico local de precisión + Meteorología oficial MET Norway + Relieve real DEM 30 m (Pro).
- Moon Walking Score 2.0 (0–100) con desglose físico día/noche y Ventana Óptima Lunar™.
- Simulador 24h/72h (con prueba gratuita de 30 s) con Luna HD viva, nubes, lluvia, nieve, niebla y simulación en tiempo real de eclipses lunares 2025–2030 (Luna de Sangre) + Zoom protagonista de la Luna.
- Tarjeta interactiva de Compartir (Ventana Óptima o propuesta 1h–4h con Luna real y mini arco lunar).
- Brújula 3D + Inclinómetro, Visión Nocturna Roja OLED (#000), Linterna por doble giro de muñeca (Pro), Radar Próxima Noche Mágica, Diario Lunar, Widgets Android (`4×1` y `2×2`), facturación nativa Google Play (`moonwalker_pro_annual` & `moonwalker_pro_lifetime`) y 8 idiomas completos (`ES, CA, EN, FR, DE, NO, ZH, JA`).

### Notas de la versión para Google Play Console
```xml
<es-ES>
Lanzamiento inicial de MoonWalker: Caminatas Lunares. Planifica tus rutas nocturnas con Moon Score 2.0, simulador 24h/72h con Luna HD y eclipses, brújula 3D, visión nocturna roja OLED, linterna por giro de muñeca y widgets Android.
</es-ES>
<ca>
Llançament inicial de MoonWalker: Caminades Lunars. Planifica les teves rutes nocturnes amb Moon Score 2.0, simulador 24h/72h amb Lluna HD i eclipsis, brúixola 3D, visió nocturna vermella OLED, llanterna per gir de canell i ginys Android.
</ca>
<de-DE>
Erstveröffentlichung von MoonWalker: Mondwanderungen. Plane Nachtwanderungen mit Moon Score 2.0, 24h/72h-Simulator mit HD-Mond & Finsternissen, 3D-Kompass, OLED-Rotlicht-Nachtsicht, Handgelenk-Taschenlampe und Android-Widgets.
</de-DE>
<en-GB>
Initial release of MoonWalker: Lunar Walks. Plan night hikes with Moon Score 2.0, 24h/72h simulator with HD Moon & eclipses, 3D compass, OLED red night vision, wrist-twist torch, and Android widgets.
</en-GB>
<en-US>
Initial release of MoonWalker: Lunar Walks. Plan night hikes with Moon Score 2.0, 24h/72h simulator with HD Moon & eclipses, 3D compass, OLED red night vision, wrist-twist flashlight, and Android widgets.
</en-US>
<fr-FR>
Lancement initial de MoonWalker : Randonnées Lunaires. Planifiez vos sorties nocturnes avec Moon Score 2.0, simulateur 24h/72h avec Lune HD et éclipses, boussole 3D, vision nocturne rouge OLED, lampe torche par rotation du poignet et widgets Android.
</fr-FR>
```
