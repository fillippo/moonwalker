# Changelog — MoonWalker

Todas las versiones y notas de lanzamiento listas para copiar o automatizar en Google Play Console y App Store Connect.

> **Formato estándar obligatorio para Google Play Console (≤ 500 caracteres por idioma):**
> Cada versión incluye siempre el bloque unificado con las 6 etiquetas exactas de la ficha de Play Store en este orden:
> `<es-ES>`, `<ca>`, `<de-DE>`, `<en-GB>`, `<en-US>`, `<fr-FR>`.

---

## [1.2.2] — 2026-12-19 (Build 16)
### Novedades y mejoras
- **Física real de precipitación cercana a 0 °C y progresión de 6 h:** temperatura de bulbo húmedo (Stull) para distinguir lluvia, **aguanieve** (`<SleetIcon />`), nieve y lluvia helada; desagregación progresiva de bloques de 6 h de MET Norway; atenuación óptica coherente en la miniatura lunar (sin estrellas ni brillos con lluvia/nieve activa) y diferenciación entre precipitación débil (límite moderado) y activa (≤ 20).
- **Layout estático sin saltos en el Tour y Simulador:** cabecera de tarjeta `Luna` y `Simulador` fijadas a 1 línea, espacio reservado fijo (`22 px`) para píldoras de lluvia/nieve/niebla y `ResizeObserver` en el Tour. Textos de planes Básico/Pro actualizados en los 8 idiomas (3 días gratis, 3 min/día en Calendario Mensual, Modo Rojo OLED manual libre).
- **Linterna por gesto rediseñada (4 giros ~90° en 1,2 s):** reemplaza el bloqueo brusco de acelerómetro (`22 m/s²`) por integración angular real (`event.timestamp`) en 4 medios giros alternos, manteniendo protección antipocket con *debounce* de 250 ms y anti-caída sostenida.
- **Histórico de −3 días en modo Pro (radio 15 km):** el simulador permite retroceder 72 h en Pro acumulando un histórico meteorológico rodante local (hasta 4 días) y reutilizando datos cercanos a ≤ 15 km solo en lectura.
- **Preparación avanzada para iOS / App Store:** `PrivacyInfo.xcprivacy` (`CA92.1`), `InfoPlist.strings` en 8 idiomas, `Info.plist` (`arm64` + soporte `.gpx`), `MainViewController.swift`, registro de `MoonWalkerNativePlugin` y `MoonWalkerTorchIntent` en Xcode, `CapgoNativePurchases` (StoreKit 2) en SPM, `ExportOptions.plist`, firma opcional de `.ipa` en GitHub Actions, ocultación de controles Android en iOS, enlaces de Privacidad/EULA en el paywall y guía completa `store_assets/apple_app_store/IOS_LAUNCH_CHECKLIST.md`.

---

## [1.2.1] — 2026-12-17 (Build 15)
### Novedades y mejoras
- **Blindaje responsive y multiidioma (8 idiomas, pantallas estrechas, plegables cerrados y fuentes grandes):**
  - **Cabecera de la tarjeta Luna:** se elimina el solapamiento entre `LUNA · Fecha [Hora]` y `Altitud · Azimut` reportado en pruebas cerradas mediante `flex-wrap`, tipografía fluida `clamp()`, elipsis segura en la fecha y píldora horaria incompresible.
  - **Simulador horario y burbuja HUD:** corrección del recorte del reloj derecho bajo el gráfico (`min-width: 0` en el texto de ayuda), ajuste en dos pasos con escalado de seguridad en la burbuja superior de `MoonArcVisualizer` (evita desbordes con `Feels` / `Gef.` / temperaturas negativas extremas) y cabecera/etiquetas inferiores adaptativas.
  - **Ajustes visuales transversales:** elipsis y `clamp()` en la barra de navegación inferior, tarjetas de 4 métricas, cabecera de condiciones, brújula (sin `padding-right` residual en plegables desplegados), selector `7d / Mes`, lista semanal, tarjeta de mejor tramo en `Ruta`, `Mis Lugares`, `ActivityMiniPill` y toasts de 2 s de cabecera.
- **Seguridad ocular solar, eje Y integrado y tooltips de 2 s:** incluye el motor calibrado de proximidad solar (`8°` rojo / `20°–25°` naranja), arco y micro-burbuja dinámica en el simulador, guía dedicada en Ajustes y burbujas informativas de 2 s al pulsar los iconos de cabecera.
- **Experiencia gratuita sin fricciones, botón Atrás nativo, soporte y linterna antipocket/anti-caída:**
  - Simulador Básico libre sin cronómetro en las 72 h gratuitas (`Hoy + 2 días`, tope Pro solo al explorar días 4–5), Calendario Mensual Básico ampliado a **3 min/día** (`MM:SS`) con navegación libre entre meses durante la cuota, botón `Ahora` siempre gratuito, Modo Rojo OLED manual libre sin apagados bruscos nocturnos, Tour no repetitivo por defecto y botón «Escribir al desarrollador» en Ajustes.
  - Calendarios semanal (`7d`) y mensual: recuadro **azul celeste** permanente para **Hoy** (combinado con el dorado cuando coincide con la fecha seleccionada) y salto automático a la hora exacta de la efeméride al pulsar cualquier día con evento astronómico.
  - Gesto/botón **Atrás** nativo de Android (`OnBackPressedCallback`) que cierra primero modales/zooms/tour/radar y regresa a `Inicio` antes de minimizar la app.
  - **Linterna por doble giro (Android):** sensor de proximidad **antipocket** (no se enciende en bolsillo/mochila/boca abajo), guardia de acelerómetro **anti-caída/rebote** (bloquea 1,2 s al lanzar el móvil a la cama) y exigencia de giro dominante en eje longitudinal Y.

---

## [1.2.0] — 2026-12-16 (Build 14)
### Novedades y mejoras
- **Modo «Iniciar actividad» gratuito:** fija el simulador en vivo, registra migas de pan locales para guiar el regreso al punto de partida (respetando el tramo ya desandado) e incorpora herramientas opcionales de apoyo en Ajustes (radar de entorno opt-in, aviso en bosque denso y notificación Heads-Up con quesito direccional).
- **Brújula mejorada con detección automática de calibración** y recordatorios contextuales al iniciar la actividad de día (>2 h antes del atardecer) o de noche.
- **Calendario de efemérides `.ics` nativo en Android** con lluvias de estrellas, husos horarios locales por ciudad en `Mis Lugares`, alertas por umbral de puntuación, cabeceras fijas independientes por pestaña y widgets siempre sincronizados con hoy.

---

## [1.1.0] — 2026-12-13 (Build 12)
### Novedades y mejoras
- **Desglose real de obstáculos atmosféricos y capas simultáneas en la Luna:** extracción e interpolación de `cloudLow`, `cloudMedium`, `cloudHigh` (cirros) y `fog` de MET Norway descontando la niebla de las nubes bajas para no duplicarla. Ponderación óptica más realista para cirros altos, badge destacado de **Niebla (~km)** bajo la Luna y renderizado por **capas simultáneas** (cirros, nubes densas, velo de niebla con corona difusa y lluvia/nieve).
- **Caché meteorológica más fresca con conexión (45 min):** reduce el TTL conectado de 6 h a 45 min conservando el respaldo offline sin caducar en montaña.
- **Informe breve por 3 tercios + Experiencia media ponderada (Pro):** divide la salida en `Inicio · Tramo central · Final`, pondera la experiencia (70 % media + 30 % peor tercio), redacta un resumen breve de 1–2 frases en `Ruta` y lo integra en la tarjeta PNG y texto al compartir.
- **Protección legal y aviso de seguridad nocturna (8 idiomas):** aceptación explícita inicial con casilla obligatoria, acceso permanente en Ajustes, refuerzo del Paso 1 del Tour y micro-pie orientativo en `Ruta` y tarjetas compartidas.
- **Fotometría nocturna natural y apoyo de luz auxiliar (frontal):** motor físico en mililux (`mlx`) que desglosa en tiempo real el porcentaje aportado por la **Luna**, las **estrellas y cielo nocturno** y el **crepúsculo astronómico** según la transmitancia meteorológica actual, con brillo percibido (ojo adaptado) y recomendación práctica de frontal en los modales de detalle (8 idiomas, compatible con Rojo OLED).
- **Ventanas óptimas siempre futuras, barra superior sin solapes y traducción completa de «Puntuación»:** las recomendaciones de Ventana Óptima y el botón «Inicio Ventana» descartan inicios ya pasados (corte matinal a las 07:00 y filtro en vivo por bloque de 15 min), se corrige el solape edge-to-edge con la barra de estado del móvil en Android 15/16 e iOS/PWA, y se traduce completamente `Score` / `Moon Score` en todos los idiomas (incluidas `7d / Mes` y vista mensual).
- **Ecuación nocturna acoplada a nubosidad/lluvia activa, escala unificada `100 % lunar + n % estrellas` y miniaturas limpias en `7d / Mes`:** la fase lunar, altura y visibilidad se acoplan a la transmitancia real del cielo y la lluvia/nieve activa limita la puntuación (≤ 20, ≤ 10 en tormenta/lluvia intensa); la luminosidad nocturna en Inicio y Zoom usa la escala física unificada (`100 % = Luna llena óptima despejada`, sumando hasta `+0,4 %` de luz estelar y mostrando solo luz estelar bajo el horizonte); y las miniaturas semanales/mensuales muestran siempre la fase lunar limpia.
- **Ergonomía de Inicio y Efemérides:** la burbuja del Simulador sustituye el azimut por la temperatura destacada (`10 °C` / `°F`) en el mismo cuerpo que la hora; se optimizan alturas verticales en Inicio para que `Luna`, `Simulador` y `Brújula` encajen completas sin recortes; y `Efemérides` fija la cabecera con lista scrollable independiente, 3 botones del mismo tamaño bien separados (incluyendo icono sinusoidal de Simulador) y tarjeta modal detallada por efeméride en 8 idiomas con acciones `Agendar`, `Compartir` y `Simular >`.
- **Regulador de intensidad de linterna con botones de Volumen (+ / −) durante 10 s (Android 13+):** al encender la linterna por doble giro de muñeca, los botones físicos de Volumen regulan el brillo LED en 5 niveles (`15 % · 35 % · 60 % · 85 % · 100 %`) incluso con la pantalla apagada mediante `MediaSession` + `VolumeProvider` silencioso (sin permisos invasivos en Play Store), con vibración suave por paso, auto-liberación a los 10 s sin pulsaciones y acciones rápidas `− Brillo` / `+ Brillo` en la notificación.
- **Huso horario local del destino, anillo bajo el horizonte (`—` / estrellas en azul) y renderización lunar corregida:** todas las horas, fechas, medianoches del simulador y noches operativas se muestran en la **hora local real de la ubicación seleccionada** (IANA + fallback offline por longitud + etiqueta `UTC±X` si difiere del reloj del móvil); cuando la Luna está bajo el horizonte el anillo muestra `—` (`SIN LUNA`) de día/crepúsculo o el brillo estelar en **azul celeste** (`SOLO ESTRELLAS`) de noche; y se corrige el desfase de capas nubosas en días `+3..+9` y la calibración visual de nubes y cirros en `RealisticMoonWidget`.

---

## [1.0.6] — 2026-12-10 (Build 7)
### Novedades y mejoras
- **Nueva pestaña `Efemérides` en la barra inferior (junto a `7d / Mes`):** buscador compacto plurianual (2, 5 o 10 años) para encontrar próximos eclipses solares y lunares visibles en tu ubicación (como el eclipse solar del 2 de agosto de 2027), superlunas, lluvias de estrellas y solsticios/equinoccios, con salto en 1 toque al instante exacto del máximo. En el plan Básico permite ejecutar cualquier consulta mostrando el **1.er resultado abierto** y los siguientes **bloqueados sin mostrar fecha ni hora** (desbloqueables con Pro).
- **Motor astronómico a largo plazo (`astronomy-engine` · VSOP87/ELP2000 100 % offline):** eclipses solares locales exactos (totales, anulares y parciales), eclipses lunares de cualquier año, Superlunas, Microlunas, Luna Azul, Luna Negra, Equinoccios y Solsticios.
- **Visor lunar hiperrealista con física óptica real:** las estrellas quedan estrictamente ocultas detrás de la Luna opaca (nunca a través del disco), el crepúsculo y el día integran la atmósfera por delante del astro (eliminando el disco negro artificial sobre cielo crepuscular), y los eclipses solares renderizan el Sol detrás de la Luna con corona solar, anillo de diamantes y oscurecimiento del cielo.
- **Linterna por doble giro en pantalla apagada + Notificaciones de efemérides (hoy/mañana):** `PARTIAL_WAKE_LOCK` acotado, `maxReportLatencyUs = 0`, re-registro de sensor en `ACTION_SCREEN_OFF`, acción «Detener» en notificación y acceso a batería en Android; más aviso silencioso diario deduplicado cuando hoy o mañana haya efemérides.
- **Visibilidad crepuscular calibrada, Ajustes simplificados y Tour de 13 pasos:** calibración de crecientes finas en crepúsculo (sin marcar `0%` indebidamente), retirada de controles duplicados en Ajustes (Rojo OLED manual, Modo Sencillo global y tarjeta de Tour), paso 1 recordando la visión nocturna humana sin frontal, paso 2 apuntando exactamente al botón Modo Sencillo y nuevo paso para la pestaña `Efemérides`.

---

## [1.0.5] — 2026-12-09 (Build 6)
### Novedades y mejoras
- **Simulación atmosférica realista día / crepúsculo / noche estrellada con marco cuadrado difuminado:** `RealisticMoonWidget` (en Inicio y en Zoom) y `MoonArcVisualizer` simulan el cielo real en un elegante marco cuadrado/rectangular de bordes suavemente difuminados según altura solar y nubosidad: cielo azul luminoso en días despejados con nubes blancas al sol o cielo gris encapotado en días cubiertos/lluviosos (fundiendo ópticamente la cara oscura lunar con la atmósfera diurna), degradados de crepúsculo dorado/azul y campo de estrellas brillantes en noches despejadas que se ocultan dinámicamente al paso de las nubes. 100% compatible con Visión Nocturna Roja OLED.
- **Sincronización exacta Inicio ↔ Ruta (Básico y Pro) y Tour en letra blanca:** en modo Básico (y en Pro en modo `Auto`), la pestaña `Ruta` muestra siempre exactamente la misma Ventana Óptima automática y duración real que `Inicio`. El Tour de bienvenida pasa a texto blanco puro de mayor cuerpo y el paso 2 (*Tu ubicación y Modo Sencillo*) destaca primero el acceso al Modo Sencillo y desplaza al final Visión Nocturna Rojo OLED.
- **Visibilidad diurna calibrada:** la métrica diurna de la Luna refleja un `100%` en un día completamente despejado con Luna llena (descendiendo de forma realista con nubes, bruma, baja altura o fases finas), manteniendo siempre el `Moon Walking Score = 0` para no proponer nunca horas diurnas como Ventana Óptima nocturna.
- **Minimizadores limpios y alineados a la derecha:** al plegar un bloque de Inicio se muestra únicamente un título limpio y ligero (`Mejor ventana`, `Brújula y condiciones`, `Datos de la hora`) en lugar de acumular cifras; todos los botones `▴` quedan siempre fijos a la derecha (incluido `Ventana Óptima` en pantallas estrechas) y todos los bloques inician maximizados por defecto.
- **Reorganización y titulado claro de tarjetas en Inicio (cero duplicados):** la tarjeta principal incorpora título `Luna`, `Brújula y condiciones` se centra exclusivamente en orientación y consejos prácticos, y la tarjeta repetida `Altitud / Azimut` del bloque inferior se sustituye por **`Visibilidad y Sol`** (visibilidad horizontal + estado/altura solar con zoom), manteniendo total coherencia con el **Modo Simplificado**.
- **Entorno de despliegue preparado (`v1.0.5` · Build 6):** `package.json`, `.github/workflows/build-mobile.yml` (valores por defecto `version_code=6`, `version_name=1.0.5`), `PLAY_RELEASE_NOTES.txt` y sincronización nativa Android listos para GitHub y Google Play Console.

### Notas de la versión para Google Play Console (copiar y pegar · también en `PLAY_RELEASE_NOTES.txt`)
```xml
<es-ES>
- Cielo realista en el visor lunar: azul vivo de día, nubes blancas o gris encapotado, crepúsculo dorado y estrellas brillantes en noches despejadas (ocultas con nubes).
- Visibilidad diurna calibrada (100% en día despejado con Luna llena, sin recomendar rutas nocturnas).
- Tarjetas de Inicio reorganizadas sin duplicados, títulos claros, Modo Simplificado y minimizadores limpios a la derecha.
- Arco Pro de 5 días, plan Básico mejorado (3 días + 1 min/día en Mes) y Pro Anual a 3,99 €/año.
</es-ES>
<ca>
- Cel realista al visor lunar: blau viu de dia, núvols blancs o gris tapat, crepuscle daurat i estrelles brillants en nits serenes (ocultes amb núvols).
- Visibilitat diürna calibrada (100% en dia serè amb Lluna plena, sense recomanar rutes nocturnes).
- Targetes d'Inici reorganitzades sense duplicats, títols clars, Mode Simplificat i minimitzadors nets a la dreta.
- Arc Pro de 5 dies, pla Bàsic millorat (3 dies + 1 min/dia al Mes) i Pro Anual a 3,99 €/any.
</ca>
<de-DE>
- Realistischer Himmel im Mond-Visier: klares Tagesblau, weiße/graue Wolken, goldene Dämmerung und helle Sterne in klaren Nächten (von Wolken verdeckt).
- Kalibrierte Tagsichtbarkeit (100 % bei klarem Vollmondtag, nie als Nachttour empfohlen).
- Startkarten ohne Duplikate neu geordnet, klare Titel, vereinfachter Modus und saubere Minimierer rechts.
- 5-Tage-Pro-Bogen, Basis-Plan verbessert (3 Tage + 1 Min./Tag Monat) & Pro Jährlich 3,99 €/Jahr.
</de-DE>
<en-GB>
- Realistic sky in the Moon viewer: vivid daytime blue, sunlit white or overcast grey clouds, twilight glow & bright stars on clear nights (hidden by clouds).
- Calibrated daytime Moon visibility (100% on a clear Full Moon day, never recommended as a night hike).
- Reorganised Home cards with no duplicates, clear titles, Simplified Mode & clean right-aligned minimisers.
- 5-day Pro arc, upgraded Basic plan (3 days + 1 min/day Month view) & Pro Annual at €3.99/year.
</en-GB>
<en-US>
- Realistic sky in the Moon viewer: vivid daytime blue, sunlit white or overcast grey clouds, twilight glow & bright stars on clear nights (hidden by clouds).
- Calibrated daytime Moon visibility (100% on a clear Full Moon day, never recommended as a night hike).
- Reorganized Home cards with no duplicates, clear titles, Simplified Mode & clean right-aligned minimizers.
- 5-day Pro arc, upgraded Basic plan (3 days + 1 min/day Month view) & Pro Annual at €3.99/year.
</en-US>
<fr-FR>
- Ciel réaliste dans le viseur lunaire : bleu vif de jour, nuages blancs ou gris couvert, crépuscule doré et étoiles brillantes par nuit claire (masquées par les nuages).
- Visibilité diurne calibrée (100 % par jour clair de Pleine Lune, sans recommandation nocturne).
- Cartes d'Accueil réorganisées sans doublons, titres clairs, Mode Simplifié et boutons de réduction alignés à droite.
- Arc Pro 5 jours, Basique enrichi (3 jours + 1 min/jour Mois) et Pro Annuel à 3,99 €/an.
</fr-FR>
```

---

## [1.0.4] — 2026-12-08 (Build 5)
### Novedades y mejoras
- **Bloques minimizables en Inicio con estado recordado:** Ventana Óptima, Brújula/Condiciones y el grupo de 4 tarjetas inferiores se pliegan en una sola línea compacta con sus cifras clave y se restauran con 1 toque (y se auto-expanden temporalmente al ejecutar el tour).
- **Modo Simplificado (lectura rápida nocturna) global y por tarjeta:** botón rápido en la cabecera de Inicio + configuración individual por tarjeta (`Ventana Óptima`, `Luna y Simulador`, `Brújula y Condiciones`, `4 Tarjetas inferiores`) en Ajustes, manteniendo estabilidad total en los deslizadores y acceso completo por zoom al pulsar.
- **Arco lunar Pro ampliado a 5 días (120 h) y coherencia cromática de fechas:** la fecha del día actual se muestra en el mismo azul celeste (`#7DD3FC`) que *Ahora / En Vivo* (rojo OLED en Visión Nocturna), mientras que otros días se muestran en tono neutro con su diferencia entre paréntesis, p. ej. `Mié, 9 dic (+1)`.
- **Plan Básico mejorado en `7d / Mes`:** 3 días gratuitos (en lugar de 2) en pronóstico semanal y desbloqueo automático de **1 minuto al día** en la pestaña `Mes` con porcentajes, miniaturas lunares reales por celda y saltos al simulador para hoy y los 2 días siguientes (incluidos eventos destacados de esos días). Las flechas `←`/`→` de cambio de mes muestran aviso Pro al pulsarlas.
- **Flechas flotantes arrastrables + auto-esquiva inteligente:** el bloque lateral `↑/↓` de Inicio puede arrastrarse verticalmente (recordando tu posición), se auto-oculta si al minimizar bloques todo cabe en pantalla y se auto-reubica para evitar tapar texto. Mismo principio anti-solape aplicado a las tarjetas del tour.
- **Tour de bienvenida optimizado (12 pasos · 8 idiomas · diferenciado Android vs iOS):** paso 6 dividido en demo del deslizador (explicando la marca vertical de medianoche `00:00`) + paso 7 con arrastre horizontal animado del arco lunar; paso 12 menciona Modo Simplificado / bloques minimizables y diferencia automáticamente Android (giro de muñeca) vs Apple iOS (**Toque trasero / Botón Acción**).
- **Preparación nativa iOS y precios diferenciados por plataforma:** nuevos módulos Swift (`MoonWalkerTorchIntent.swift` y `MoonWalkerNativePlugin.swift`) listos para Toque trasero, Botón Acción, Siri y regulación gradual de linterna en iPhone; precios de referencia preasignados por plataforma (**Android:** `3,99 €/año` y `11,99 €` vitalicia · **iOS:** `4,99 €/año` y `14,99 €` vitalicia).

### Notas de la versión para Google Play Console (copiar y pegar · también en `PLAY_RELEASE_NOTES.txt`)
```xml
<es-ES>
- Tarjetas minimizables en Inicio (con memoria) y nuevo Modo Simplificado global o por tarjeta para máxima lectura nocturna.
- Arco lunar Pro ampliado a 5 días con fecha de hoy en azul y (+1/+2) para otros días.
- Plan Básico mejorado: 3 días gratis en pronóstico y 1 min/día gratis en vista Mes con miniaturas lunares.
- Flechas flotantes arrastrables con auto-esquiva, tour refinado y nuevo precio Pro Anual: 3,99 €/año.
</es-ES>
<ca>
- Targetes minimitzables a Inici (amb memòria) i nou Mode Simplificat global o per targeta per a màxima lectura nocturna.
- Arc lunar Pro ampliat a 5 dies amb la data d'avui en blau i (+1/+2) per a altres dies.
- Pla Bàsic millorat: 3 dies gratis en previsió i 1 min/dia gratis a la vista Mes amb miniatures lunars.
- Fletxes flotants arrossegables amb auto-esquiva, tour millorat i nou preu Pro Anual: 3,99 €/any.
</ca>
<de-DE>
- Einklappbare Startkarten (gespeichert) & neuer vereinfachter Modus global oder pro Karte für klare Nachtlesbarkeit.
- Pro-Mondbogen auf 5 Tage erweitert, heutiges Datum in Blau und (+1/+2) für weitere Tage.
- Basis-Plan verbessert: 3 Tage Vorschau gratis & 1 Min./Tag Monatsansicht mit Mond-Miniaturen.
- Verschiebbare Pfeile mit Text-Ausweichung, optimierte Tour & neuer Preis Pro Jährlich: 3,99 €/Jahr.
</de-DE>
<en-GB>
- Collapsible Home sections (state saved) & new Simplified Mode globally or per card for clearer night reading.
- Pro scrollable lunar arc expanded to 5 days, with today's date in blue and (+1/+2) for other days.
- Upgraded Basic plan: 3 free forecast days & 1 free min/day in Month view with lunar miniatures.
- Draggable auto-dodge arrows, refined welcome tour & new Pro Annual price: €3.99/year.
</en-GB>
<en-US>
- Collapsible Home sections (state saved) & new Simplified Mode globally or per card for clearer night reading.
- Pro scrollable lunar arc expanded to 5 days, with today's date in blue and (+1/+2) for other days.
- Upgraded Basic plan: 3 free forecast days & 1 free min/day in Month view with lunar miniatures.
- Draggable auto-dodge arrows, refined welcome tour & new Pro Annual price: €3.99/year.
</en-US>
<fr-FR>
- Blocs réductibles sur l'Accueil (mémorisés) et Mode Simplifié global ou par carte pour une lecture nocturne claire.
- Arc lunaire Pro étendu à 5 jours avec la date d'aujourd'hui en bleu et (+1/+2) pour les autres jours.
- Plan Basique enrichi : 3 jours gratuits et 1 min/jour offerte sur la vue Mois avec miniatures lunaires.
- Flèches déplaçables anti-chevauchement, guide affiné et Pro Annuel à 3,99 €/an.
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
