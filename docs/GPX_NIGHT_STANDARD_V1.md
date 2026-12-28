# MoonWalker Night Trail Profile — Estándar GPX (`mw:night-v1`)

**Versión de especificación:** `1.1` *(retrocompatible con `1.0`)*  
**Identificador / Namespace XML:** `https://moonwalker.alvarvaillo.workers.dev/gpx/night-v1`  
**Prefijo recomendado:** `mw`  
**Contenedor compatible:** GPX 1.1 (`http://www.topografix.com/GPX/1/1`)  
**Estado:** Especificación oficial v1.1 (operativa en MoonWalker y abierta a adopción externa)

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

## 2. Principio de diseño: 3 bloques claramente separados

Ningún estándar GPX previo diferencia entre **si la ruta se grabó de noche o de día como reconocimiento**, **qué ocurrió realmente** durante la salida y **qué sensaciones o riesgos se proyectan para cuando se haga de noche o en otras circunstancias**.

`mw:night-v1` separa explícitamente estos tres conceptos dentro de `<metadata><extensions><mw:nightProfile>`:

| Bloque XML | Pregunta que responde | Naturaleza de los datos | Qué incluye |
|---|---|---|---|
| **0. `<mw:meta>`**<br>*Contexto de la grabación* | *¿Cuándo, cómo y en qué franja solar se grabó este archivo?* | Objetivo / automático | Forma (`circular`, `linear`, `out_and_back`), actividad, **contexto solar real (`day` / `twilight` / `night`)**, estación (`season`), origen meteo (`live` / `cached` / `offline`), fechas UTC y origen del nombre. |
| **1. `<mw:observed>`**<br>*Ruta real realizada* | *¿Qué condiciones reales había cuando hice esta salida?* | Hechos reales vividos (astronómicos, meteo y valoración real) | Fase/luz lunar, nubes, temp., viento, humedad, visibilidad, nieve, Kp, **estado real del suelo**, **uso real de frontal** *(solo si fue de noche/crepúsculo)*, **valoración 1–5** y **nota de la salida real**. |
| **2. `<mw:advisory>`**<br>*Sensaciones proyectadas (noche y otras circunstancias)* | *¿Qué debe saber quien haga esta ruta de noche o con peor/mejor tiempo?* | Proyección / consejo preventivo del autor | Riesgo proyectado con **lluvia/rocío** (`wetSlipRisk`), **niebla/orientación** (`lowVisRisk`), **viento** (`windExposureRisk`), **dependencia de luz/frontal de noche** (`darknessSensitivity`), **potencial en luna llena despejada** (`optimalPotential`), luz mínima recomendada y consejo práctico. |

### Distinción clave: ruta nocturna vs. salida diurna / preparatoria

Una ruta **preparatoria o de reconocimiento diurno** (`<mw:daylightContext>day</mw:daylightContext>`) es muy habitual antes de hacer una salida nocturna por seguridad. En ese caso:
- **`<mw:observed>`** describe exclusivamente el **reconocimiento real de día** (estado del suelo ese día, temperatura/viento/humedad de ese día, nota de lo visto y valoración de la ruta realizada). El campo `mw:headlampUsage` **no aplica de día** y debe omitirse (salvo si el autor lo rellenó manualmente porque hizo un tramo oscuro como cueva/túnel o lo editó después).
- **`<mw:advisory>`** recoge las **sensaciones proyectadas para cuando se haga de noche** y bajo distintas circunstancias (ej.: *«De día era fácil, pero de noche con niebla hay varios cruces confusos»* o *«Con rocío la losa del km 3 patinará»*).

**Compatibilidad universal:** cualquier lector GPX 1.1 que no conozca `mw:` ignora silenciosamente `<metadata><extensions>` y sigue mostrando el track, la elevación, `<name>`, `<desc>` y `<keywords>` con total normalidad.

---

## 3. Ejemplos XML válidos (GPX 1.1)

### 3.1 Ejemplo A — Salida nocturna real (`daylightContext="night"`)

```xml
<?xml version="1.0" encoding="UTF-8"?>
<gpx
  version="1.1"
  creator="MoonWalker 1.2.10"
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
      <mw:nightProfile version="1.1">
        <mw:meta>
          <mw:routeShape>circular</mw:routeShape>
          <mw:weatherSource>live</mw:weatherSource>
          <mw:nameResolution>online_geocoded</mw:nameResolution>
          <mw:recordedStartUtc>2026-12-22T20:15:00Z</mw:recordedStartUtc>
          <mw:recordedEndUtc>2026-12-22T21:57:00Z</mw:recordedEndUtc>
          <mw:activity>hiking</mw:activity>
          <mw:daylightContext>night</mw:daylightContext>
          <mw:season>winter</mw:season>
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

### 3.2 Ejemplo B — Salida diurna / preparatoria (`daylightContext="day"`)

```xml
<mw:nightProfile version="1.1">
  <mw:meta>
    <mw:routeShape>out_and_back</mw:routeShape>
    <mw:weatherSource>live</mw:weatherSource>
    <mw:nameResolution>online_geocoded</mw:nameResolution>
    <mw:recordedStartUtc>2026-12-25T10:20:00Z</mw:recordedStartUtc>
    <mw:recordedEndUtc>2026-12-25T11:46:00Z</mw:recordedEndUtc>
    <mw:activity>hiking</mw:activity>
    <mw:daylightContext>day</mw:daylightContext>
    <mw:season>winter</mw:season>
  </mw:meta>

  <!-- Condiciones reales del reconocimiento de día (sin headlampUsage) -->
  <mw:observed>
    <mw:cloudsPct>15</mw:cloudsPct>
    <mw:tempC>11.5</mw:tempC>
    <mw:windKmh>6.0</mw:windKmh>
    <mw:humidityPct>68</mw:humidityPct>
    <mw:surface>damp</mw:surface>
    <mw:rating>4</mw:rating>
    <mw:note>Reconocimiento con sol. Pequeño puente sobre arroyo en buen estado.</mw:note>
  </mw:observed>

  <!-- Sensaciones proyectadas para hacerla DE NOCHE o con peor tiempo -->
  <mw:advisory>
    <mw:wetSlipRisk>high</mw:wetSlipRisk>
    <mw:lowVisRisk>moderate</mw:lowVisRisk>
    <mw:darknessSensitivity>mixed</mw:darknessSensitivity>
    <mw:optimalPotential>great</mw:optimalPotential>
    <mw:note>De noche el puente no tiene barandilla; vigilar hielo o rocío y llevar frontal en el tramo sombrío.</mw:note>
  </mw:advisory>
</mw:nightProfile>
```

---

## 4. Diccionario de campos: cómo rellenarlos e interpretarlos

### 4.1 `<mw:meta>` — Contexto de la grabación (¿cuándo y cómo se grabó?)

| Etiqueta | Tipo / Valores | Unidad | Oblig. | Cómo rellenar | Cómo interpretar |
|---|---|---|---|---|---|
| `mw:routeShape` | `circular` \| `linear` \| `out_and_back` | enum | Sí | `circular` si inicio y fin están a `< 300 m`; `linear` si terminan lejos; `out_and_back` si vuelve por el mismo trazo. | Ayuda a planificar logística (aparcamiento / transporte) y dibujo de retorno. |
| `mw:weatherSource` | `live` \| `cached` \| `offline` | enum | Sí | `live` si la meteo se consultó durante la salida o al finalizar; `cached` si proviene de caché previa; `offline` si no hubo meteo. | **Regla de confianza:** si es `offline`, ignorar campos meteo ausentes y mostrar aviso *«Datos climáticos no registrados»*. |
| `mw:nameResolution` | `tracked_route` \| `online_geocoded` \| `active_location` \| `custom_user` \| `fallback_date` | enum | No | Indica si el nombre viene del track seguido, geocodificación online, ubicación activa, edición manual o fecha offline. | Permite ofrecer *«Mejorar nombre»* más tarde si fue `fallback_date`. |
| `mw:recordedStartUtc` | ISO-8601 UTC | timestamp | Sí | Marca temporal del primer `<trkpt>`. | Referencia exacta para auditar o recalcular astronomía. |
| `mw:recordedEndUtc` | ISO-8601 UTC | timestamp | Sí | Marca temporal del último `<trkpt>`. | Permite comprobar duración total real. |
| `mw:activity` *(v1.1)* | `hiking` \| `trail_running` \| `mushing_snow` \| `ski_touring` \| `marine_night` \| `stars_aurora` | enum | No | Perfil funcional activo en la sesión (senderismo, running/trail, trineos de perros, esquí/raquetas, náutica/kayak nocturno o cielo oscuro/aurora). | Adapta la lectura del terreno, margen por velocidad, alertas de frío/viento/aludes/oleaje o luz lunar deseada. |
| `mw:intensity` *(v1.1)* | `easy` \| `moderate` \| `high` | enum | No | Ritmo previsto o registrado al recorrer la ruta (`easy` = suave, `moderate` = media, `high` = exigente/carrera). | Permite contextualizar la exigencia real con que se evaluaron los avisos. |
| `mw:experience` *(v1.1)* | `beginner` \| `intermediate` \| `expert` | enum | No | Nivel de experiencia nocturna en montaña del autor (`beginner` = iniciación, `intermediate` = habitual, `expert` = guía/experto). | Ayuda a interpretar si la valoración refleja la percepción de un debutante o de alguien experimentado. |
| `mw:daylightContext` *(v1.1)* | `day` \| `twilight` \| `night` | enum | No | Contexto solar real durante el grueso de la grabación (`day` = reconocimiento diurno/preparatorio, `twilight` = crepúsculo, `night` = nocturna). | **Clave de interpretación:** si es `day`, **no** interpretar los datos observados como experiencia nocturna ni exigir `headlampUsage`. |
| `mw:season` *(v1.1)* | `winter` \| `spring` \| `summer` \| `autumn` | enum | No | Estación meteorológica del hemisferio correspondiente en la fecha de grabación. | Aclara por qué el terreno, horas de luz o vegetación pueden variar en otra época del año. |

---

### 4.2 `<mw:observed>` — Condiciones REALES de la ruta realizada

Describe exclusivamente lo que ocurrió en **esa** salida concreta (sea nocturna, crepuscular o un reconocimiento diurno/preparatorio).

| Etiqueta | Tipo / Valores | Unidad / Rango | Origen | Cómo rellenar | Cómo interpretar |
|---|---|---|---|---|---|
| `mw:moonPhase` | `new` \| `waxing_crescent` \| `first_quarter` \| `waxing_gibbous` \| `full` \| `waning_gibbous` \| `last_quarter` \| `waning_crescent` | enum | Auto (offline) | Fase dominante en el punto medio temporal de la salida. | Contexto inmediato de la fase lunar vivida (en `day` solo informativa). |
| `mw:moonIlluminationPct` | entero | `0..100` (%) | Auto (offline) | Fracción iluminada del disco lunar (0 = nueva, 100 = llena). | **No confundir** con luz real en el suelo (que depende también de altura, nubes y bosque). |
| `mw:groundLightPct` | entero | `0..100` (%) | Auto (offline/meteo) | Luz efectiva en suelo respecto a referencia lunar óptima (250 mlx). | Indicador real de si fue posible caminar sin frontal en salidas nocturnas. |
| `mw:avgMoonAltDeg` | decimal (1 dec.) | `-90.0..90.0` (°) | Auto (offline) | Altura media de la Luna sobre el horizonte durante el tramo. | Valores `< 15°` implican sombras largas y menor luz en valles. |
| `mw:events` | lista separada por comas | `supermoon`, `micromoon`, `lunar_eclipse`, `solar_eclipse`, `meteor_shower`, `solstice`, `equinox` | Auto (offline) | Solo eventos astronómicos activos durante esa salida; omitir si no hay. | Permite destacar rutas hechas en noches singulares. |
| `mw:moonScore` | entero | `0..100` | Auto | Puntuación media MoonWalker durante la salida (solo si hubo datos válidos). | Referencia global de la calidad lunar de esa experiencia. |
| `mw:cloudsPct` | entero | `0..100` (%) | Auto (meteo) | Nubosidad media del tramo. | Omitir si `weatherSource="offline"`. |
| `mw:tempC` | decimal (1 dec.) | °C | Auto (meteo) | Temperatura ambiente media (siempre en °C dentro del XML; la UI convierte a °F). | **Estándar fijo en SI** para interoperabilidad internacional. |
| `mw:feelsLikeC` | decimal (1 dec.) | °C | Auto (meteo) | Sensación térmica media con viento/humedad. | Relevante en crestas o noches frías. |
| `mw:apparentWindChillC` *(v1.1)* | decimal (1 dec.) | °C | Auto (meteo/vel.) | Sensación térmica con viento aparente por velocidad (ej. trineos/esquí/running). | Clave en actividades rápidas a baja temperatura. |
| `mw:windKmh` | decimal (1 dec.) | km/h | Auto (meteo) | Velocidad media del viento (siempre en km/h en el XML). | La UI convierte a `m/s` o `mph` según preferencia. |
| `mw:humidityPct` | entero | `0..100` (%) | Auto (meteo) | Humedad relativa media. | `≥ 85 %` indica alta probabilidad de rocío y superficie húmeda. |
| `mw:visibilityM` | entero | metros | Auto (meteo) | Visibilidad horizontal mínima/media estimada. | `< 4000 m` sugiere neblina; `< 1000 m` niebla densa. |
| `mw:precipMm24h` | decimal (1 dec.) | mm | Auto (meteo) | Precipitación acumulada en las **24 h previas** al inicio. | `≥ 2 mm` advierte terreno potencialmente mojado o con barro. |
| `mw:fogLevel` | `none` \| `light` \| `dense` | enum | Auto / Usuario | Derivado de visibilidad/humedad o confirmado por el senderista. | Explica por qué bajó la visibilidad pese a haber luna llena. |
| `mw:snowCover` *(v1.1)* | `true` | booleano | Usuario | Confirmación manual de terreno nevado durante la salida. | Aporta contexto real de agarre y reflexión de luz lunar. |
| `mw:kpIndex` *(v1.1)* | decimal (1 dec.) | `0.0..9.0` | Auto (NOAA) | Índice geomagnético Kp registrado (útil en `stars_aurora`). | Contexto de actividad auroral vivida esa noche. |
| `mw:headlampUsage` | `none` \| `minimal` \| `partial` \| `full` | enum | Usuario | Ver criterios en la sección 4.4. **Omitir si `daylightContext="day"`.** | **El indicador humano más valioso** sobre visibilidad real en sendero de noche. |
| `mw:surface` | lista separada por comas | `dry`, `damp`, `slippery`, `mud`, `ice_snow`, `loose_rock` | Usuario | Uno o varios estados reales encontrados en el firme. | Describe *esa* salida concreta (no asumir que estará igual en otra fecha). |
| `mw:rating` | entero | `1..5` | Usuario | Valoración de la **ruta real realizada** en esas condiciones. | Leer siempre junto con `mw:daylightContext` y `mw:groundLightPct` / `mw:moonScore`. |
| `mw:note` | texto plano | máx. 280 car. | Usuario | Observación puntual de **lo ocurrido realmente** (sin saltos de línea ni HTML). | Contexto real de esa jornada (ej. estado de un puente, barro puntual, fauna). |

---

### 4.3 `<mw:advisory>` — Sensaciones PROYECTADAS para la noche y otras circunstancias

Todos los campos son **opcionales** para permitir un guardado rápido (y **completarse o editarse más tarde** desde *«Editar .gpx»* en la biblioteca). Aquí es donde el autor proyecta cómo cree que será la ruta **de noche** o **si empeoran o mejoran las condiciones**.

| Etiqueta | Valores permitidos | Qué significa cada nivel (guía para autores y lectores) |
|---|---|---|
| `mw:wetSlipRisk` | `low` \| `moderate` \| `high` \| `critical` | **Riesgo proyectado si llueve, hay rocío o helada:**<br>**`low`**: buen drenaje y firme estable.<br>**`moderate`**: tierra/raíces que resbalan ligeramente.<br>**`high`**: losa, arcilla, raíces lisas o piedra pulida peligrosas con humedad.<br>**`critical`**: pasos técnicos/expuestos muy peligrosos si está mojado. |
| `mw:lowVisRisk` | `low` \| `moderate` \| `high` \| `critical` | **Riesgo proyectado de desorientación con niebla o baja visibilidad:**<br>**`low`**: pista ancha/evidente imposible de perder.<br>**`moderate`**: algún cruce que requiere atención con niebla.<br>**`high`**: sendero poco marcado, roca sin hitos o múltiples desvíos.<br>**`critical`**: orientación muy compleja en niebla o de noche sin luna (cresta, tartera, bosque cerrado). |
| `mw:darknessSensitivity` | `open_friendly` \| `mixed` \| `headlamp_required` | **Sensación proyectada de dependencia de luz de noche:**<br>**`open_friendly`**: terreno despejado que aprovecha al máximo la luz lunar.<br>**`mixed`**: tramos abiertos combinados con zonas cubiertas/bosque donde conviene llevar frontal en mano.<br>**`headlamp_required`**: cubierta arbórea densa, barranco u obstáculos constantes donde hará falta frontal **incluso con luna llena**. |
| `mw:windExposureRisk` | `low` \| `moderate` \| `high` | **Exposición proyectada al viento/frío:**<br>**`low`**: protegido en valle o bosque.<br>**`moderate`**: tramos ventosos en collados/lomas.<br>**`high`**: cresta o paso aéreo expuesto a rachas fuertes y desplome térmico. |
| `mw:optimalPotential` | `poor` \| `decent` \| `great` \| `exceptional` | Responde a: **«¿Cómo sería esta ruta en una noche despejada con luna llena?»**.<br>Útil tanto si se grabó de **día** (proyectando el potencial nocturno) como si se grabó en **mala noche** (`rating=2` con niebla pero `exceptional` bajo luna llena). |
| `mw:recommendedMinGroundLightPct` | `0..100` (%) | Umbral orientativo de luz lunar en suelo sugerido por el autor para hacerla cómodamente de noche sin depender continuamente del frontal. |
| `mw:note` | texto plano (máx. 280 car.) | Consejo concreto para quien la haga de noche o en otras condiciones (ej. *«Llevar bastones si ha llovido: bajada del km 3 muy lisa»*, *«Puente sin barandilla en km 2»*). |

---

### 4.4 Criterios unificados para `mw:headlampUsage`

Aplicable en salidas nocturnas (`night`) o crepusculares (`twilight`). Para `day` debe omitirse:

- **`none`** (*Sin frontal*): toda la ruta realizada únicamente con luz natural lunar/crepuscular (frontal apagado en el bolsillo/mochila).
- **`minimal`** (*Casi nada*): menos del **15 %** del recorrido o encendidos puntuales (ej. leer un cartel, mirar un cruce o un tramo corto de sombra).
- **`partial`** (*A ratos*): entre el **15 % y el 65 %** del recorrido (habitual en rutas con bosque en uno o dos tercios).
- **`full`** (*Todo el rato*): más del **65 %** del recorrido con frontal encendido.

---

## 5. Reglas de interpretación para aplicaciones (cruce con pronóstico futuro)

Cuando una aplicación (como MoonWalker) cargue un `.gpx` con `mw:night-v1`:

1. **Si `mw:daylightContext="day"`:** mostrar claramente que el track proviene de un **reconocimiento diurno / preparatorio**, no tratar `mw:moonScore` ni la ausencia de `mw:headlampUsage` como resultado de una nocturna, y destacar igualmente el bloque `<mw:advisory>` al planificar la salida nocturna.
2. **Cruce de `<mw:advisory>` con la previsión de la noche elegida por el nuevo usuario:**

| Condición del `.gpx` | Condición de la noche prevista | Acción recomendada en la UI |
|---|---|---|
| `wetSlipRisk` = `high` o `critical` | `precipMm24h ≥ 1.0` **o** `humidityPct ≥ 85` **o** `tempC ≤ 1.0` | **Aviso preventivo destacado:** *«Riesgo alto/crítico de suelo resbaladizo con humedad, lluvia o helada según el autor de la ruta.»* |
| `lowVisRisk` = `high` o `critical` | `visibilityM < 4000` **o** `fogLevel` ≠ `none` **o** `cloudsPct ≥ 85` | **Aviso de orientación:** *«Ruta fácil de perder con niebla o baja visibilidad. Lleva GPS offline y extrema atención en cruces.»* |
| `darknessSensitivity` = `headlamp_required` | Cualquiera (incluso luna llena 100 %) | **Nota fija de equipo:** *«Incluso con luna llena el autor indica que esta ruta requiere frontal (bosque cerrado u obstáculos).»* |
| `windExposureRisk` = `high` | `windKmh ≥ 30` **o** racha fuerte prevista | **Aviso de exposición:** *«Tramos expuestos al viento: lleva abrigo cortavientos y valora posponer si empeora.»* |
| `optimalPotential` = `great` o `exceptional` | La grabación original tuvo `groundLightPct < 30`, `cloudsPct > 70` o `rating ≤ 2` | **Nota positiva:** *«Se grabó en condiciones pobres, pero el autor la recomienda especialmente con cielo despejado y buena luna.»* |
| `recommendedMinGroundLightPct` > `forecast.groundLightPct` | `forecast.groundLightPct` por debajo del umbral | **Sugerencia informativa:** *«El autor recomienda ≥ X % de luz en suelo; esta noche tendrás Y %. Lleva frontal listo.»* |

### Regla de seguridad cuando faltan datos
- La ausencia de un aviso en `<mw:advisory>` **nunca** significa «ruta segura»: una ruta sin datos se trata como riesgo **desconocido**, no como `low`.
- Todos los avisos deben mostrarse como **apoyo orientativo** y recordar llevar frontal de respaldo, cartografía y valorar las condiciones reales en el terreno.

### Edición posterior de metadatos
- Es habitual guardar la ruta rápido al finalizar y completar la valoración real o los avisos proyectados más tarde.
- Al editar (`nameResolution="custom_user"` si cambia el nombre), las aplicaciones deben actualizar o insertar `<metadata>` (`name`, `desc`, `keywords`, `<extensions><mw:nightProfile>`) y sincronizar `<trk><name>` **preservando intactos todos los `<trkpt>`** (`lat`, `lon`, `ele`, `time`).

### Regla de agregación (si en el futuro se combinan varias salidas de la misma ruta)
- Para riesgos de seguridad (`wetSlipRisk`, `lowVisRisk`, `windExposureRisk`): priorizar el **percentil conservador / peor caso razonable** entre registros recientes con `weatherSource="live"`.
- Para `optimalPotential` y `recommendedMinGroundLightPct`: usar la **mediana** dando más peso a registros nocturnos con `headlampUsage` consistente y buena calidad meteorológica.

---

## 5.5 Modelo de ponderación recomendado (`Risk Matrix v1.0` — NO guardado en el `.gpx`)

Los ratios numéricos **no se incrustan dentro de cada archivo `.gpx`** para que los archivos conserven únicamente hechos estables y no queden obsoletos si la matriz se recalibra en el futuro. En su lugar, la especificación pública define esta fórmula determinista para cualquier aplicación que cruce un `.gpx` (incluso grabado en otra actividad o sin `<mw:nightProfile>`) con la previsión meteorológica y el perfil del usuario que pretende realizarla:

```text
R_efectivo = B × F_actividad(actividad_destino, riesgo) × F_intensidad(intensidad) × F_experiencia(experiencia)
```

- **Severidad física base (`B`):** `low = 1`, `moderate = 2`, `high = 3`, `critical = 4`. Para pendientes pronunciadas (`≥ 12 %` en `slopeSummary`) combinadas con lluvia acumulada 24 h (`≥ 1 mm`), humedad (`≥ 85 %`) o temperatura (`≤ 1 °C`), se calcula `steep_ice` (`2.3–3.5`) incluso si el `.gpx` viene de una app externa sin `mw:night-v1`.
- **Factor por actividad destino (`F_actividad`):**

| Riesgo | `hiking` | `trail_running` | `mushing_snow` | `ski_touring` | `marine_night` | `stars_aurora` | Aplica a |
|---|---:|---:|---:|---:|---:|---:|---|
| `wet_slip` | `1.00` | `1.40` | `1.25` | `1.20` | `0.80` | `0.60` | Todas (menor peso estático) |
| `steep_ice` | `1.00` | `1.50` | `1.60` | `1.65` | `0.40` | `0.70` | Todas con pendiente ≥ 12 % |
| `low_vis` | `1.00` | `1.20` | `1.35` | `1.50` | `1.65` | `0.80` | Desplazamiento y acceso |
| `wind_exposure` | `1.00` | `1.15` | `1.40` | `1.35` | `1.55` | `1.20` | Todas |
| `darkness` | `1.00` | `1.30` | `1.25` | `1.30` | `1.20` | `0.00` | Desplazamiento *(invertido en `stars_aurora`)* |

- **Indicador de riesgo en vivo (`Risk Gauge`):** las aplicaciones pueden evaluar en tiempo real (0–100 %, independiente de la sobreiluminación por nieve) combinando pendiente compatible con aludes (`≥ 25°` / `≥ 30°`), boletines regionales oficiales de aludes cuando existan (`Varsom` NVE, `EAWS / Albina`, `SLF`, `AEMET`), sobrehelada/costra (`refreeze`), isoterma 0 °C (`freezing_level_height`), espesor de nieve (`snow_depth`), temperatura del suelo (`soil_temperature_0cm`), gradiente térmico a cima (`−0.65 °C / 100 m`) y luz plana/whiteout sobre nieve. **Si faltan datos meteorológicos reales, el nivel debe marcarse como `partial` (precaución), jamás como bajo/seguro.**
- **Nota semántica para `mushing_snow` vs `ski_touring`:** `mushing_snow` aplica exclusivamente a **trineos de perros** (con evaluación térmica canina IFSS); las raquetas de nieve y el esquí de travesía se agrupan en `ski_touring` (con `snowCover` activo por defecto y avisos ARVA/pala/sonda y pisanieves).
- **Nota semántica para `marine_night`:** agrupa vela nocturna, kayak y SUP costero. Usa `/api/marine` (MET Norway Oceanforecast 2.0 en norte de Europa + Open-Meteo Marine global) para evaluar oleaje, período, temperatura del agua, corriente y reflejo lunar direccional (*moon path*, tono `'water'`, `+0..+20 %`). No sustituye cartas náuticas oficiales, VHF ni AIS.

- **Factor por intensidad prevista (`F_intensidad`):** `easy = 0.85` · `moderate = 1.00` · `high = 1.25`.
- **Factor por experiencia nocturna (`F_experiencia`):** `beginner = 1.20` · `intermediate = 1.00` · `expert = 0.88`.
- **Suelo de seguridad obligatorio:** un nivel `expert` o intensidad `easy` **nunca** puede bajar una amenaza física `critical` (`B ≥ 4`) ni `steep_ice` severo (`≤ 0 °C` con humedad y pendiente `≥ 15 %`) por debajo de **`warn` (aviso importante)**.
- **Umbrales UI:** `< 1.8` sin alerta · `1.8–2.79` cautela (`info`) · `2.8–3.59` aviso importante (`warn`) · `≥ 3.6` **alerta crítica (`danger`)**.
- **Nota semántica para `optimalPotential`:** representa siempre el potencial *en condiciones óptimas para la actividad indicada* (luna llena despejada en `hiking` / `trail_running` / `mushing_snow`; cielo oscuro sin Luna y despejado en `stars_aurora`).

> **Advertencia fundamental:** Tanto los metadatos `<mw:nightProfile>` como `Risk Matrix v1.0` son **estimaciones orientativas de condiciones físicas**. La decisión final de si salir, qué ruta o ritmo elegir y qué equipo llevar corresponde siempre al usuario.

---

## 6. Reglas para `<metadata><desc>` y `<metadata><keywords>` (apps externas)

1. **`<metadata><desc>`** debe contener **siempre** un resumen legible en texto plano (máx. ~450 caracteres), separado en dos etiquetas claras y traducidas al idioma del usuario:
   - `[REAL]` — resumen de distancia, desnivel, contexto (nocturna / reconocimiento diurno), luna, clima, frontal *(si aplica)*, suelo y valoración.
   - `[AVISOS]` — solo los riesgos proyectados `moderate`/`high`/`critical`, el potencial óptimo (si aplica) y el consejo breve para salidas nocturnas u otras condiciones.
2. **`<metadata><keywords>`** usa etiquetas minúsculas separadas por comas (sin espacios sobrantes), p. ej.: `nocturna, circular, moonwalker, wet-slip-high`.
3. **Unidades en XML:** los tags numéricos `mw:*` usan **siempre unidades fijas** (°C, km/h, m, %, 0..100) independientemente del idioma o preferencias de visualización.
4. **Sanitización:** todo texto libre (`<name>`, `<desc>`, `<mw:note>`) debe escapar caracteres XML (`&`, `<`, `>`, `"`, `'`) y eliminar saltos de control inválidos en XML 1.0.

---

## 7. Nomenclatura automática sugerida (online + offline)

| Caso | Con conexión (`online_geocoded`) | Sin conexión (`active_location` / `fallback_date`) |
|---|---|---|
| Seguía un track cargado | `<Nombre track> · <dd mmm>` | `<Nombre track> · <dd mmm>` |
| Nocturna circular (`inicio ↔ fin < 300 m`) | `Nocturna circular · <Inicio>` *(o `… (<Punto lejano>)`)* | `Nocturna circular · <Ubicación activa o dd mmm>` |
| Nocturna ida y vuelta (`out_and_back`) | `Nocturna · <Inicio>` *(o `<Inicio> → <Retorno>`)* | `Nocturna · <Ubicación activa o dd mmm>` |
| Nocturna lineal (`inicio ↔ fin ≥ 300 m`) | `<Inicio> → <Destino> (nocturna)` | `Nocturna · <Ubicación activa o dd mmm>` |
| **Diurna / preparatoria (`daylightContext="day"`)** | `Reconocimiento · <Inicio>` / `Reconocimiento circular · <Inicio>` *(equivalente localizado: `Day scout`, `Reconeixement`, etc.)* | `MoonWalker Reconocimiento · <dd mmm>` |

El nombre generado es **siempre editable** por el usuario antes de guardar o posteriormente mediante *«Editar .gpx»* (`nameResolution="custom_user"`).

---

## 8. Versionado y evolución

- **Cambios compatibles (aditivos en `1.1`):** añade los campos opcionales `mw:activity` (`hiking | trail_running | mushing_snow | stars_aurora`), `mw:intensity` (`easy | moderate | high`), `mw:experience` (`beginner | intermediate | expert`), `mw:daylightContext` (`day | twilight | night`) y `mw:season` (`winter | spring | summer | autumn`) en `<mw:meta>`, `out_and_back` en `mw:routeShape`, y `mw:snowCover` (`true`), `mw:apparentWindChillC` (°C) y `mw:kpIndex` (`0.0..9.0`) en `<mw:observed>`. Los lectores `1.0` deben **ignorar** etiquetas desconocidas sin fallar.
- **Cambios incompatibles:** solo se incrementará el namespace a `https://moonwalker.alvarvaillo.workers.dev/gpx/night-v2` si cambia el significado o tipo de un campo existente.
- **Referencia de atribución recomendada para terceros:**
  > *«Compatible con MoonWalker Night Trail Profile (`mw:night-v1`, CC BY 4.0) — https://moonwalker.alvarvaillo.workers.dev/gpx/night-v1»*
