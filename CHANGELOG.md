# Changelog — MoonWalker

Todas las versiones y notas de lanzamiento listas para copiar o automatizar en Google Play Console y App Store Connect.

> **Formato estándar obligatorio para Google Play Console (≤ 500 caracteres por idioma):**
> Cada versión incluye siempre el bloque unificado con las 6 etiquetas exactas de la ficha de Play Store en este orden:
> `<es-ES>`, `<ca>`, `<de-DE>`, `<en-GB>`, `<en-US>`, `<fr-FR>`.

---

## [1.0.4] — 2026-12-08 (Build 5)
### Novedades y mejoras
- **Arco lunar Pro ampliado a 5 días (120 h) y coherencia cromática de fechas:** la fecha del día actual se muestra en el mismo azul celeste (`#7DD3FC`) que *Ahora / En Vivo* (rojo OLED en Visión Nocturna), mientras que otros días se muestran en tono neutro con su diferencia entre paréntesis, p. ej. `Mié, 9 dic (+1)`.
- **Plan Básico mejorado en `7d / Mes`:** 3 días gratuitos (en lugar de 2) en pronóstico semanal y desbloqueo automático de **1 minuto al día** en la pestaña `Mes` con porcentajes, miniaturas lunares reales por celda y saltos al simulador para hoy y los 2 días siguientes (incluidos eventos destacados de esos días). Las flechas `←`/`→` de cambio de mes muestran aviso Pro al pulsarlas.
- **Flechas flotantes arrastrables + auto-esquiva inteligente:** el bloque lateral `↑/↓` de Inicio puede arrastrarse verticalmente (recordando tu posición) y se auto-reubica para evitar tapar texto al asentarse el scroll. Mismo principio de posicionamiento anti-solape aplicado a las tarjetas del tour.
- **Tour de bienvenida optimizado (12 pasos · 8 idiomas):** paso 6 dividido en demo del deslizador (explicando la marca vertical de medianoche `00:00`) + paso 7 con arrastre horizontal animado del arco lunar; textos adaptados automáticamente a iOS destacando **Toque trasero (doble/triple)** y **Botón Acción** para la linterna.
- **Preparación nativa iOS (`AppIntents` + `AVCaptureDevice`):** nuevos módulos Swift (`MoonWalkerTorchIntent.swift` y `MoonWalkerNativePlugin.swift`) listos para Toque trasero, Botón Acción, Siri y regulación gradual de linterna en iPhone.
- **Nuevo precio MoonWalker Pro Anual:** `3,99 €/año` (Licencia de por vida se mantiene en `11,99 €`).

### Notas de la versión para Google Play Console (copiar y pegar · también en `PLAY_RELEASE_NOTES.txt`)
```xml
<es-ES>
- Arco lunar Pro ampliado a 5 días con fecha de hoy en azul y etiqueta (+1/+2) para otros días.
- Plan Básico mejorado: 3 días gratis en pronóstico semanal y 1 min/día gratis en vista Mes con miniaturas lunares y saltos rápidos.
- Flechas flotantes de Inicio arrastrables con auto-esquiva de texto y tour mejorado con demo del deslizador y del arco.
- Nuevo precio MoonWalker Pro Anual: 3,99 €/año.
</es-ES>
<ca>
- Arc lunar Pro ampliat a 5 dies amb la data d'avui en blau i etiqueta (+1/+2) per a altres dies.
- Pla Bàsic millorat: 3 dies gratis en previsió setmanal i 1 min/dia gratis a la vista Mes amb miniatures lunars i salts ràpids.
- Fletxes flotants d'Inici arrossegables amb auto-esquiva de text i tour millorat amb demo del lliscador i de l'arc.
- Nou preu MoonWalker Pro Anual: 3,99 €/any.
</ca>
<de-DE>
- Pro-Mondbogen auf 5 Tage erweitert, mit heutigem Datum in Blau und (+1/+2)-Anzeige für weitere Tage.
- Basis-Plan verbessert: 3 kostenlose Tage in der Wochenvorschau und 1 Min./Tag Gratis-Monatsansicht mit Mond-Miniaturen.
- Verschiebbare Schnellpfeile mit automatischer Text-Ausweichung sowie verbesserte Tour mit Slider- und Bogen-Demo.
- Neuer Preis für MoonWalker Pro Jährlich: 3,99 €/Jahr.
</de-DE>
<en-GB>
- Pro scrollable lunar arc expanded to 5 days, with today's date in matching sky blue and (+1/+2) offsets for other days.
- Upgraded Basic plan: 3 free forecast days plus 1 free min/day in Month view with lunar miniatures and quick jumps.
- Draggable floating scroll arrows with auto text-dodge, plus refined welcome tour with slider & arc pan demos.
- New MoonWalker Pro Annual price: €3.99/year.
</en-GB>
<en-US>
- Pro scrollable lunar arc expanded to 5 days, with today's date in matching sky blue and (+1/+2) offsets for other days.
- Upgraded Basic plan: 3 free forecast days plus 1 free min/day in Month view with lunar miniatures and quick jumps.
- Draggable floating scroll arrows with auto text-dodge, plus refined welcome tour with slider & arc pan demos.
- New MoonWalker Pro Annual price: €3.99/year.
</en-US>
<fr-FR>
- Arc lunaire Pro étendu à 5 jours avec la date d'aujourd'hui en bleu et le décalage (+1/+2) pour les autres jours.
- Plan Basique enrichi : 3 jours gratuits en prévision et 1 min/jour offerte sur la vue Mois avec miniatures lunaires.
- Flèches flottantes déplaçables avec évitement auto du texte et visite guidée enrichie (démo curseur et glissement d'arc).
- Nouveau tarif MoonWalker Pro Annuel : 3,99 €/an.
</fr-FR>
```

---

## [1.0.3] — 2026-12-07 (Build 4)
### Novedades y mejoras
- **Tour interactivo multiidioma de bienvenida (8 idiomas · 12 pasos):** se autoarranca en el primer acceso con spotlight transparente, pulsaciones simuladas, demo reversible del slider, 1 paso dedicado por cada pestaña inferior (`Ruta`, `7d/Mes`, `Lugares`, `Ajustes`), insignias discretas `👑 Pro` y repetición desde **`?`** o **`Ajustes`**.
- **Simulador orientado en *Ahora* por defecto + botón rápido *Óptima ↔ Ahora*:** al iniciar en el día actual, el simulador se posiciona en la hora real y ofrece un conmutador gratuito de 1 toque para saltar a la Ventana Óptima y volver a Ahora.
- **Fecha y hora destacadas en el simulador:** mayor cuerpo de fecha y hora en extra-negrita tanto en la tarjeta principal como en la burbuja superior del arco lunar y sobre el deslizador.
- **Ubicación mundial automática al instalar por primera vez:** nuevo endpoint perimetral `/api/geo` + GPS nativo Android con permisos reales y `Geocoder` de ciudad para que cualquier usuario del mundo vea su ubicación real desde el primer segundo (sin valores por defecto de España).

### Notas de la versión para Google Play Console (copiar y pegar · también en `PLAY_RELEASE_NOTES.txt`)
```xml
<es-ES>
- Nuevo tour interactivo de bienvenida en 8 idiomas con autoarranque, pulsaciones guiadas, explicación de cada pestaña y opción de repetirlo.
- El simulador arranca ahora en la hora actual con botón rápido Óptima ↔ Ahora y fecha/hora ampliadas en negrita.
- Detección automática de tu ciudad en cualquier país del mundo al iniciar por primera vez (GPS nativo Android + respaldo mundial).
</es-ES>
<ca>
- Nou tour interactiu de benvinguda en 8 idiomes amb autoarrencada, pulsacions guiades, explicació de cada pestanya i opció de repetir-lo.
- El simulador arrenca ara a l'hora actual amb botó ràpid Òptima ↔ Ara i data/hora ampliades en negreta.
- Detecció automàtica de la teva ciutat a qualsevol país del món en iniciar per primer cop (GPS natiu Android + suport mundial).
</ca>
<de-DE>
- Neue interaktive Willkommens-Tour in 8 Sprachen mit Autostart, animierten Tipps, Erklärung aller Tabs und Wiederholungsoption.
- Der Simulator startet jetzt bei der aktuellen Uhrzeit mit Schnellwechsel Optimal ↔ Jetzt und vergrößerter Datums-/Uhrzeitanzeige.
- Automatische weltweite Standorterkennung beim ersten Start (natives Android-GPS + weltweites Fallback).
</de-DE>
<en-GB>
- New interactive 8-language welcome tour with auto-start, guided tap highlights, full tab walkthrough, and replay option.
- Simulator now opens at the current time with a 1-tap Optimal ↔ Now toggle and bolder, larger date & time display.
- Automatic worldwide location detection on first launch (native Android GPS + global fallback).
</en-GB>
<en-US>
- New interactive 8-language welcome tour with auto-start, guided tap highlights, full tab walkthrough, and replay option.
- Simulator now opens at the current time with a 1-tap Optimal ↔ Now toggle and bolder, larger date & time display.
- Automatic worldwide location detection on first launch (native Android GPS + global fallback).
</en-US>
<fr-FR>
- Nouvelle visite guidée interactive en 8 langues avec démarrage automatique, touches animées, présentation de chaque onglet et relecture.
- Le simulateur démarre désormais sur l'heure actuelle avec bascule Optimale ↔ Maintenant et date/heure agrandies en gras.
- Détection automatique de votre ville partout dans le monde au premier lancement (GPS natif Android + secours mondial).
</fr-FR>
```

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
