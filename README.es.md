# Windlify

¿El sábado en la mañana está bueno para pescar en La Paz? Windlify contesta eso para 47 actividades al aire libre en más de 600 lugares de México: mañana, tarde y noche, a 14 días.

Cuenta cuántas de 82 simulaciones del clima cumplen los límites de cada actividad, agrega los avisos oficiales vigentes y dice qué nadie revisó. Es gratis y funciona sin cuenta.

Windlify es de [Dataware](https://dataware.co), inteligencia continua para un mundo que cambia. Es la imagen viva que Dataware tiene del aire libre.

[In English](README.md)

| | |
| --- | --- |
| **Observa** | El aire libre en México: clima, mar, ríos y avisos oficiales |
| **Conserva** | Cada lugar con sus actividades, temporada, acceso y cierres; qué cambió después de cada pronóstico; cómo resultó cada anuncio |
| **Qué tan al día** | Un pronóstico nuevo al día de cada centro. Los avisos oficiales, cada 20 minutos. Cada respuesta lleva su fecha |
| **Qué tan seguro** | Cuántas simulaciones coinciden y qué tan seguido se cumplieron los anuncios como ese |
| **Qué no sabe** | Cada actividad dice qué no revisó nadie. Un dato que falta nunca es un buen día |
| **Quién decide** | La autoridad local y quien opera el lugar |
| **Cómo se usa** | npm, MCP, [HTTP](https://windlify.com/openapi.json) y un [mapa](https://windlify.com/?lang=es) |

## En tu programa

```sh
npm install windlify
```

```js
import {load} from 'windlify';

const w = await load();   // todo México en una sola consulta, unos 65 KB

// Un lugar, una actividad, media jornada
w.at('la-paz', 'pesca', '2026-12-26', 'morning');   // {verdict: 'g', share: 90, odds: 80, why: null}

// Lo que está bueno a menos de 100 km en los próximos 3 días, por fecha y distancia
w.good({activity: 'senderismo', days: 3, lat: 25.67, lng: -100.31, km: 100});

// Una letra por lugar, para pintar un mapa
w.map('surf', '2026-12-26', 'morning');
```

`w.table.legend.activities` trae cada actividad con su nombre en español e inglés, y `w.places` trae cada lugar con sus coordenadas.

No tiene dependencias. Funciona en Node 20.3 o posterior y en el navegador. Vuelve a leerla cada 10 minutos cuando mucho.

Con un [token gratis](https://docs.windlify.com/es/tokens) puedes hacer más consultas y ver tu uso. Déjalo en tu servidor:

```js
const w = await load({token: process.env.WINDLIFY_TOKEN});
```

Cada media jornada es una letra:

| Letra | Qué significa |
| --- | --- |
| `g` | Bueno: las simulaciones de los dos centros llegan a lo que se pide |
| `p` | Se ve bien, pero todavía no se puede afirmar |
| `s` | El clima no lo descarta; decide un especialista |
| `m` | Dudoso |
| `b` | Malo |
| `w` | Lo cubre un aviso oficial grave |
| `?` | Falta un dato |
| `.` | Nada que decir: ya pasó, no es temporada o ese día cierra |

## En tu asistente

Agrega esta dirección como conector personalizado. No pide cuenta:

```text
https://windlify.com/mcp
```

Si tu asistente solo abre programas locales, usa esto:

```json
{
  "mcpServers": {
    "windlify": {"command": "npx", "args": ["-y", "windlify"]}
  }
}
```

Aquí el token también es opcional. Va en `"env": {"WINDLIFY_TOKEN": "wl_…"}`, o en la dirección si tu asistente no acepta otra cosa: `https://windlify.com/mcp?token=wl_…`.

Para dejar fijos tus propios límites, como rachas de hasta 35 km/h, agrégalos a la misma dirección: `https://windlify.com/mcp?gustKmh.max=35`. En el programa local, pon esa dirección en `WINDLIFY_MCP`. [Cómo funciona](https://docs.windlify.com/es/guides/your-own-limits).

Después pregunta: «¿Qué días de las próximas dos semanas están buenos para pescar en La Paz?»

## Antes de usarlo

No es un pronóstico oficial. Los límites son de Windlify y la autoridad local tiene la última palabra. En parapente, cañonismo, ríos y otras actividades solo descarta días por clima. Nunca da permiso para salir.

La [documentación](https://docs.windlify.com/es) tiene todas las direcciones y herramientas, qué tan seguido se cumplieron los anuncios y cómo se lee cada respuesta.

## Créditos

El código tiene licencia [Apache-2.0](LICENSE). Los datos de origen tienen licencia [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.es). Si publicas resultados, conserva estos créditos:

> NOAA NWS NCEP GEFS data processed by dynamical.org from NOAA Open Data Dissemination archives. ECMWF IFS ENS forecast data processed by dynamical.org from ECMWF Open Data. Contains modified ECMWF Open Data. © ECMWF. ECMWF does not accept any liability for errors, omissions or use. GEOGLOWS River Forecast System, driven by ECMWF forecasts. CC BY 4.0. NOAA NWS NCEP HRRR data processed by dynamical.org from NOAA Open Data Dissemination archives. Avisos: Servicio Meteorológico Nacional (SMN), CONAGUA, México. CC BY 4.0.
