# MoonWalker Night Trail Profile — Estándar GPX (`mw:night-v1`)

**Versión de especificación:** `1.0`  
**Identificador / Namespace XML:** `https://moonwalker.alvarvaillo.workers.dev/gpx/night-v1`  
**Prefijo recomendado:** `mw`  
**Contenedor compatible:** GPX 1.1 (`http://www.topografix.com/GPX/1/1`)  
**Estado:** Especificación oficial v1.0 (borrador operativo para implementación en MoonWalker y adopción externa)

---

## 1. Copyright, licencia de adopción y reserva de marca

```text
Copyright © 2026 MoonWalker (Alvar Vaillo · com.alvarvaillo.moonwalker).
All rights reserved.
```

> **Nota sobre la licencia recomendada del estándar:**
> - **Especificación y esquema XML (`mw:night-v1`):** licenciados bajo **Creative Commons Attribution 4.0 International (CC BY 4.0)** para facilitar que cualquier aplicación de senderismo, reloj deportivo o plataforma de mapas (Wikiloc, Komoot, Strava, AllTrails, OsmAnd, OruxMaps, Outdooractive, Gaia GPS, Garmin, Suunto, TwoNav, etc.) pueda **leer, escribir y soportar** el formato sin barreras legales, siempre que mantenga la atribución a **«MoonWalker Night Trail Profile (`mw:night-v1`)»** y respete el namespace `https://moonwalker.alvarvaillo.workers.dev/gpx/night-v1`.
> - **Marca, algoritmo propietario y código fuente:** los nombres **«MoonWalker»**, **«MoonWalker Score»**, sus logotipos, diseño visual y el código fuente de la aplicación permanecen **estrictamente reservados** (no cubiertos por CC BY 4.0). Ningún tercero puede presentar un producto derivado como oficial de MoonWalker ni utilizar la marca sin autorización escrita.
> - **Regla de no conflicto:** si una aplicación externa desea añadir campos propios adicionales, debe declararlos bajo **su propio namespace XML** y **no** reutilizar el prefijo `mw:` para valores no definidos en esta especificación.

*(Este documento es una especificación técnica y no constituye asesoramiento jurídico vinculante; se recomienda revisión legal formal si se publica un portal externo de estandarización o se registra la marca.)*

---

## 2. Principio de diseño: 2 capas independientes

Ningún estándar GPX previo diferencia entre **qué ocurrió realmente** la noche en que se grabó el track y **cómo se comportaría la misma ruta en condiciones distintas**.

`mw:night-v1` separa explícitamente ambos conceptos dentro de `<metadata><extensions>`:

1. **Capa 0 — Contexto base (`<mw:meta>`):** origen del archivo, forma del recorrido, precisión de los datos meteorológicos y cómo se resolvió el nombre.
2. **Capa 1 — Condiciones reales observadas (`<mw:observed>`):** *«Así estaba la montaña y el cielo cuando hice esta ruta»*. Incluye datos astronómicos (100 % offline), meteorológicos (online o caché) y valoración real de quien caminó.
3. **Capa 2 — Sensibilidad y consejo para otras condiciones (`<mw:advisory>`):** *«Qué debes tener en cuenta si vienes otro día con peor o mejor tiempo/luna»*. Permite:
   - Advertir peligros futuros aunque la ruta se grabara en una noche perfecta (ej. roca resbaladiza con rocío).
   - Destacar potencial escondido aunque se grabara en una mala noche (ej. niebla espesa hoy, pero espectacular con luna llena despejada).

**Compatibilidad universal:** cualquier lector GPX 1.1 que no conozca `mw:` ignora silenciosamente `<metadata><extensions>` y sigue mostrando el track, la elevación, `<name>`, `<desc>` y `<keywords>` con total normalidad.

---

## 3. Estructura XML de ejemplo (GPX 1.1 válido)

```xml
<?xml version="1.0" encoding="UTF-8"?>
<gpx
  version="1.1"
  creator="MoonWalker 1.2.7"
  xmlns="http://www.topografix.com/GPX/1/1"
  xmlns:mw="https://moonwalker.alvarvaillo.workers.dev/gpx/night-v1"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  xsi:schemaLocation="http://www.topografix.com/GPX/1/1 http://www.topografix.com/GPX/1/1/gpx.xsd">
  <metadata>
    <name>Nocturna circular · Taradell</name>
    <desc>MoonWalker Nocturna · 7,84 km · +101 m · 1h 42m
[REAL] Gibosa Creciente (98 % ilumin., 68 % suelo) · Score 91/100 · 4 % nubes · 6 °C (ST 4 °C) · viento 8 km/h
Frontal: Casi nada · Suelo: Seco · Valoración: 5/5
[AVISOS] Humedad/lluvia: Riesgo ALTO · Niebla/orientación: Moderado · Potencial óptimo: Excepcional
Consejo: En el km 3 hay un tramo de losa lisa que con rocío o lluvia patina bastante.</desc>
    <keywords>nocturna, circular, moonwalker, superluna, losa-resbaladiza</keywords>
    <time>2026-12-22T20:15:00Z</time>
    <extensions>
      <mw:nightProfile version="1.0">
        <mw:meta>
          <mw:routeShape>circular</mw:routeShape>
          <mw:weatherSource>live</mw:weatherSource>
          <mw:nameResolution>online_geocoded</mw:nameResolution>
          <mw:recordedStartUtc>2026-12-22T20:15:00Z</mw:recordedStartUtc>
          <mw:recordedEndUtc>2026-12-22T21:57:00Z</mw:recordedEndUtc>
        </mw:meta>

        <mw:observed>
          <mw:moonPhase>waxing_gibbous</mw:moonPhase>
          <mw:moonIlluminationPct>98</mw:moonIlluminationPct>
          <mw:groundLightPct>68</mw:groundLightPct>
          <mw:avgMoonAltDeg>62.4</mw:avgMoonAltDeg>
          <mw:events>supermoon</mw:events>
          <mw:moonScore>91</mw:moonScore>
          <mw:cloudsPct>4</mw:cloudsPct>
          <mw:tempC>6.0</mw:tempC>
          <mw:feelsLikeC>4.2</mw:feelsLikeC>
          <mw:windKmh>8.0</mw:windKmh>
          <mw:humidityPct>72</mw:humidityPct>
          <mw:visibilityM>24000</mw:visibilityM>
          <mw:precipMm24h>0.0</mw:precipMm24h>
          <mw:fogLevel>none</mw:fogLevel>
          <mw:headlampUsage>minimal</mw:headlampUsage>
          <mw:surface>dry</mw:surface>
          <mw:rating>5</mw:rating>
          <mw:note>Visibilidad excelente fuera de las zonas de pino denso.</mw:note>
        </mw:observed>

        <mw:advisory>
          <mw:wetSlipRisk>high</mw:wetSlipRisk>
          <mw:lowVisRisk>moderate</mw:lowVisRisk>
          <mw:darknessSensitivity>mixed</mw:darknessSensitivity>
          <mw:windExposureRisk>low</mw:windExposureRisk>
          <mw:optimalPotential>exceptional</mw:optimalPotential>
          <mw:recommendedMinGroundLightPct>45</mw:recommendedMinGroundLightPct>
          <mw:note>En el km 3 hay un tramo de losa lisa que con rocío o lluvia patina bastante.</mw:note>
        </mw:advisory>
      </mw:nightProfile>
    </extensions>
  </metadata>
  <trk>
    <name>Nocturna circular · Taradell</name>
    <trkseg>
      <trkpt lat="41.872145" lon="2.286910"><ele>617.0</ele><time>2026-12-22T20:15:00Z</time></trkpt>
    </trkseg>
  </trk>
</gpx>
```

---

## 4. Diccionario de campos: cómo rellenarlos e interpretarlos

### 4.1 `<mw:meta>` — Contexto del registro

| Etiqueta | Tipo / Valores | Unidad | Oblig. | Cómo rellenar | Cómo interpretar |
|---|---|---|---|---|---|
| `mw:routeShape` | `circular` \| `linear` \| `out_and_back` | enum | Sí | `circular` si inicio y fin están a `< 300 m`; `linear` si terminan lejos; `out_and_back` si vuelve por el mismo trazo. | Ayuda a planificar logística (transporte de vuelta / aparcamiento). |
| `mw:weatherSource` | `live` \| `cached` \| `offline` | enum | Sí | `live` si la meteo se consultó durante la salida o al finalizar; `cached` si proviene de caché previa; `offline` si no hubo meteo. | **Regla de confianza:** si es `offline`, ignorar campos meteo ausentes y mostrar aviso *«Datos climáticos no registrados»*. |
| `mw:nameResolution` | `tracked_route` \| `online_geocoded` \| `active_location` \| `custom_user` \| `fallback_date` | enum | No | Indica si el nombre viene del track seguido, geocodificación online, ubicación activa, edición manual o fecha offline. | Permite ofrecer *«Mejorar nombre»* más tarde si fue `fallback_date`. |
| `mw:recordedStartUtc` | ISO-8601 UTC | timestamp | Sí | Marca temporal del primer `<trkpt>`. | Referencia exacta para auditar o recalcular astronomía. |
| `mw:recordedEndUtc` | ISO-8601 UTC | timestamp | Sí | Marca temporal del último `<trkpt>`. | Permite comprobar duración total real. |

---

### 4.2 `<mw:observed>` — Condiciones reales observadas

| Etiqueta | Tipo / Valores | Unidad / Rango | Origen | Cómo rellenar | Cómo interpretar |
|---|---|---|---|---|---|
| `mw:moonPhase` | `new` \| `waxing_crescent` \| `first_quarter` \| `waxing_gibbous` \| `full` \| `waning_gibbous` \| `last_quarter` \| `waning_crescent` | enum | Auto (offline) | Fase dominante en el punto medio temporal de la salida. | Contexto inmediato de la fase lunar vivida. |
| `mw:moonIlluminationPct` | entero | `0..100` (%) | Auto (offline) | Fracción iluminada del disco lunar (0 = nueva, 100 = llena). | **No confundir** con luz real en el suelo (que depende también de altura, nubes y bosque). |
| `mw:groundLightPct` | entero | `0..100` (%) | Auto (offline/meteo) | Luz efectiva en suelo respecto a referencia lunar óptima (250 mlx). | Indicador real de si fue posible caminar sin frontal. |
| `mw:avgMoonAltDeg` | decimal (1 dec.) | `-90.0..90.0` (°) | Auto (offline) | Altura media de la Luna sobre el horizonte durante el tramo. | Valores `< 15°` implican sombras largas y menor luz en valles. |
| `mw:events` | lista separada por comas | `supermoon`, `micromoon`, `lunar_eclipse`, `solar_eclipse`, `meteor_shower`, `solstice`, `equinox` | Auto (offline) | Solo eventos astronómicos activos durante esa noche; omitir si no hay. | Permite destacar rutas hechas en noches singulares. |
| `mw:moonScore` | entero | `0..100` | Auto | Puntuación media MoonWalker durante la salida (solo si hubo datos válidos). | Referencia global de la calidad lunar de esa experiencia. |
| `mw:cloudsPct` | entero | `0..100` (%) | Auto (meteo) | Nubosidad media del tramo. | Omitir si `weatherSource="offline"`. |
| `mw:tempC` | decimal (1 dec.) | °C | Auto (meteo) | Temperatura ambiente media (siempre en °C dentro del XML; la UI convierte a °F). | **Estándar fijo en SI** para interoperabilidad internacional. |
| `mw:feelsLikeC` | decimal (1 dec.) | °C | Auto (meteo) | Sensación térmica media con viento/humedad. | Relevante en crestas o noches frías. |
| `mw:windKmh` | decimal (1 dec.) | km/h | Auto (meteo) | Velocidad media del viento (siempre en km/h en el XML). | La UI convierte a `m/s` o `mph` según preferencia. |
| `mw:humidityPct` | entero | `0..100` (%) | Auto (meteo) | Humedad relativa media. | `≥ 85 %` indica alta probabilidad de rocío y superficie húmeda. |
| `mw:visibilityM` | entero | metros | Auto (meteo) | Visibilidad horizontal mínima/media estimada. | `< 4000 m` sugiere neblina; `< 1000 m` niebla densa. |
| `mw:precipMm24h` | decimal (1 dec.) | mm | Auto (meteo) | Precipitación acumulada en las **24 h previas** al inicio. | `≥ 2 mm` advierte terreno potencialmente mojado o con barro. |
| `mw:fogLevel` | `none` \| `light` \| `dense` | enum | Auto / Usuario | Derivado de visibilidad/humedad o confirmado por el senderista. | Clave para explicar por qué bajó la luz real pese a haber luna llena. |
| `mw:headlampUsage` | `none` \| `minimal` \| `partial` \| `full` | enum | Usuario | Ver criterios exactos en la sección 4.4. | **El indicador humano más valioso** sobre visibilidad real en sendero. |
| `mw:surface` | lista separada por comas | `dry`, `damp`, `slippery`, `mud`, `ice_snow`, `loose_rock` | Usuario | Permite marcar uno o varios estados reales encontrados. | No extrapolar como fijo: describe *esa* noche. |
| `mw:rating` | entero | `1..5` | Usuario | Satisfacción global de la experiencia nocturna **en las condiciones reales de esa noche**. | Debe leerse siempre junto con `mw:groundLightPct` / `mw:moonScore`. |
| `mw:note` | texto plano | máx. 280 car. | Usuario | Observación puntual de esa noche (sin saltos de línea ni HTML). | Contexto breve para quien lea el track. |

---

### 4.3 `<mw:advisory>` — Sensibilidad y recomendación para otras condiciones

Todos los campos son **opcionales** para no obligar al usuario a responder si solo quiere guardar rápido. Cuando están presentes, **tienen prioridad como señal de seguridad preventiva**.

| Etiqueta | Valores permitidos | Qué significa cada nivel (guía para autores y lectores) |
|---|---|---|
| `mw:wetSlipRisk` | `low` \| `moderate` \| `high` \| `critical` | **`low`**: buen drenaje y firme estable.<br>**`moderate`**: algo de tierra/raíces que resbalan ligeramente.<br>**`high`**: tramos de losa, arcilla, raíces lisas o piedra pulida peligrosos con lluvia/rocío.<br>**`critical`**: pasos técnicos/expuestos muy peligrosos si está mojado. |
| `mw:lowVisRisk` | `low` \| `moderate` \| `high` \| `critical` | **`low`**: pista ancha/evidente imposible de perder.<br>**`moderate`**: algún cruce que requiere atención con niebla.<br>**`high`**: sendero poco marcado, zonas de roca sin hitos o múltiples desvíos.<br>**`critical`**: orientación muy compleja en niebla (cresta, tartera, lapiaz o bosque cerrado sin senda clara). |
| `mw:darknessSensitivity` | `open_friendly` \| `mixed` \| `headlamp_required` | **`open_friendly`**: terreno despejado que aprovecha al máximo la luz lunar.<br>**`mixed`**: tramos abiertos combinados con zonas cubiertas/bosque donde conviene llevar frontal en mano.<br>**`headlamp_required`**: cubierta arbórea densa, barranco u obstáculos constantes donde hará falta frontal **incluso con luna llena**. |
| `mw:windExposureRisk` | `low` \| `moderate` \| `high` | **`low`**: protegido en valle o bosque.<br>**`moderate`**: tramos ventosos en collados/lomas.<br>**`high`**: cresta o paso aéreo expuesto a rachas fuertes y desplome térmico. |
| `mw:optimalPotential` | `poor` \| `decent` \| `great` \| `exceptional` | Responde a: **«Con cielo despejado y buena luna, ¿cómo sería esta ruta?»**.<br>Vital cuando el autor la grabó en **mala noche** (`rating=2` con niebla) pero quiere avisar de que es `exceptional` bajo luna llena. |
| `mw:recommendedMinGroundLightPct` | `0..100` (%) | Umbral orientativo de luz en suelo sugerido por el autor para disfrutar la ruta con comodidad sin depender continuamente del frontal. |
| `mw:note` | texto plano (máx. 280 car.) | Consejo concreto para futuros usuarios (ej. *«Llevar bastones si ha llovido: bajada del km 3 muy lisa»*). |

---

### 4.4 Criterios unificados para `mw:headlampUsage`

Para que las rutas de distintos usuarios sean comparables:

- **`none`** (*Sin frontal*): toda la ruta realizada únicamente con luz natural lunar/crepuscular (frontal apagado en el bolsillo/mochila).
- **`minimal`** (*Casi nada*): menos del **15 %** del recorrido o encendidos puntuales (ej. leer un cartel, mirar un cruce o un tramo corto de sombra).
- **`partial`** (*A ratos*): entre el **15 % y el 65 %** del recorrido (habitual en rutas con bosque en uno o dos tercios).
- **`full`** (*Todo el rato*): más del **65 %** del recorrido con frontal encendido.

---

## 5. Reglas de interpretación para aplicaciones (cruce con pronóstico futuro)

Cuando una aplicación (como MoonWalker) cargue un `.gpx` con `mw:night-v1`, debe cruzar `<mw:advisory>` con la **previsión de la noche elegida por el nuevo usuario**:

| Condición del `.gpx` | Condición de la noche prevista | Acción recomendada en la UI |
|---|---|---|
| `wetSlipRisk` = `high` o `critical` | `precipMm24h ≥ 1.0` **o** `humidityPct ≥ 85` **o** `tempC ≤ 1.0` | **Aviso preventivo destacado:** *«Riesgo alto/crítico de suelo resbaladizo con humedad, lluvia o helada según el autor de la ruta.»* |
| `lowVisRisk` = `high` o `critical` | `visibilityM < 4000` **o** `fogLevel` ≠ `none` **o** `cloudsPct ≥ 85` | **Aviso de orientación:** *«Ruta fácil de perder con niebla o baja visibilidad. Lleva GPS offline y extrema atención en cruces.»* |
| `darknessSensitivity` = `headlamp_required` | Cualquiera (incluso luna llena 100 %) | **Nota fija de equipo:** *«Incluso con luna llena el autor indica que esta ruta requiere frontal (bosque cerrado u obstáculos).»* |
| `windExposureRisk` = `high` | `windKmh ≥ 30` **o** racha fuerte prevista | **Aviso de exposición:** *«Tramos expuestos al viento: lleva abrigo cortavientos y valora posponer si empeora.»* |
| `optimalPotential` = `great` o `exceptional` | La grabación original tuvo `groundLightPct < 30` o `cloudsPct > 70` | **Nota positiva:** *«Se grabó en condiciones pobres, pero el autor la recomienda especialmente con cielo despejado y buena luna.»* |
| `recommendedMinGroundLightPct` > `forecast.groundLightPct` | `forecast.groundLightPct` por debajo del umbral | **Sugerencia informativa:** *«El autor recomienda ≥ X % de luz en suelo; esta noche tendrás Y %. Lleva frontal listo.»* |

### Regla de seguridad cuando faltan datos
- La ausencia de un aviso en `<mw:advisory>` **nunca** significa «ruta segura»: una ruta sin datos se trata como riesgo **desconocido**, no como `low`.
- Todos los avisos deben mostrarse como **apoyo orientativo** y recordar llevar frontal de respaldo, cartografía y valorar las condiciones reales en el terreno.

### Regla de agregación (si en el futuro se combinan varias salidas de la misma ruta)
- Para riesgos de seguridad (`wetSlipRisk`, `lowVisRisk`, `windExposureRisk`): priorizar el **percentil conservador / peor caso razonable** entre registros recientes con `weatherSource="live"`.
- Para `optimalPotential` y `recommendedMinGroundLightPct`: usar la **mediana** dando más peso a registros con `headlampUsage` consistente y buena calidad meteorológica.

---

## 6. Reglas para `<metadata><desc>` y `<metadata><keywords>` (apps externas)

1. **`<metadata><desc>`** debe contener **siempre** un resumen legible en texto plano (máx. ~450 caracteres), separado en dos etiquetas claras y traducidas al idioma del usuario:
   - `[REAL]` — resumen de distancia, desnivel, luna, clima, frontal, suelo y valoración.
   - `[AVISOS]` — solo los riesgos `moderate`/`high`/`critical`, el potencial óptimo (si aplica) y el consejo breve.
2. **`<metadata><keywords>`** usa etiquetas minúsculas separadas por comas (sin espacios sobrantes), p. ej.: `nocturna, circular, moonwalker, wet-slip-high`.
3. **Unidades en XML:** los tags numéricos `mw:*` usan **siempre unidades fijas** (°C, km/h, m, %, 0..100) independientemente del idioma o preferencias de visualización.
4. **Sanitización:** todo texto libre (`<name>`, `<desc>`, `<mw:note>`) debe escapar caracteres XML (`&`, `<`, `>`, `"`, `'`) y eliminar saltos de control inválidos en XML 1.0.

---

## 7. Nomenclatura automática sugerida (online + offline)

| Caso | Con conexión (`online_geocoded`) | Sin conexión (`active_location` / `fallback_date`) |
|---|---|---|
| Seguía un track cargado | `<Nombre track> · <dd mmm>` | `<Nombre track> · <dd mmm>` |
| Circular (`inicio ↔ fin < 300 m`) | `Nocturna circular · <Inicio>` *(o `… por <Punto alto>` si hay cima/paraje claro)* | `Nocturna circular · <Ubicación activa o dd mmm>` |
| Lineal (`inicio ↔ fin ≥ 300 m`) | `<Inicio> → <Destino> (nocturna)` | `Nocturna · <Ubicación activa o dd mmm>` |

El nombre generado es **siempre editable** por el usuario antes de guardar o compartir (`nameResolution="custom_user"`).

---

## 8. Versionado y evolución

- **Cambios compatibles (aditivos en `1.1`):** se añaden los campos opcionales `mw:activity` (en `<mw:meta>`: `hiking | mushing_snow | stars_aurora`), `mw:snowCover` (`true`), `mw:apparentWindChillC` (°C) y `mw:kpIndex` (`0.0..9.0`) en `<mw:observed>`. Los lectores `1.0` deben **ignorar** etiquetas desconocidas sin fallar.
- **Cambios incompatibles:** solo se incrementará el namespace a `https://moonwalker.app/gpx/night-v2` si cambia el significado o tipo de un campo existente.
- **Referencia de atribución recomendada para terceros:**
  > *«Compatible con MoonWalker Night Trail Profile (`mw:night-v1`, CC BY 4.0) — https://moonwalker.alvarvaillo.workers.dev/gpx/night-v1»*
