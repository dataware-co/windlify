# Windlify

Is Saturday morning good for fishing in La Paz? Windlify answers that for 47 outdoor activities at more than 600 places in Mexico: morning, afternoon and night, 14 days ahead.

It counts how many of 82 weather simulations stay within the limits of each activity, adds the official warnings in force, and says what nobody checked. It is free, and it works without an account.

Windlify is by [Dataware](https://dataware.co), continuous intelligence for a changing world. It is Dataware's live picture of the outdoors.

[En español](README.es.md)

| | |
| --- | --- |
| **Watches** | The outdoors in Mexico: weather, sea, rivers and official warnings |
| **Keeps** | Every place with its activities, season, access and closures; what changed after each forecast; how each announcement turned out |
| **How fresh** | One new forecast a day from each weather centre. Official warnings every 20 minutes. Every answer carries its date |
| **How sure** | How many simulations agree, and how often announcements like that one came true |
| **What it does not know** | Each activity lists what nobody checked. A missing value is never a good day |
| **Who decides** | The local authority and whoever runs the place |
| **Reach it by** | npm, MCP, [HTTP](https://windlify.com/openapi.json) and a [map](https://windlify.com) |

## In your program

```sh
npm install windlify
```

```js
import {load} from 'windlify';

const w = await load();   // all of Mexico in one request, about 65 KB

// One place, one activity, one half day
w.at('la-paz', 'pesca', '2026-12-26', 'morning');   // {verdict: 'g', share: 90, odds: 80, why: null}

// What is good within 100 km over the next 3 days, by date and distance
w.good({activity: 'senderismo', days: 3, lat: 25.67, lng: -100.31, km: 100});

// A letter per place, to colour a map
w.map('surf', '2026-12-26', 'morning');
```

`w.table.legend.activities` has every activity with its name in Spanish and English, and `w.places` has every place with its coordinates.

It has no dependencies. It works in Node 20.3 or later and in the browser. Read it again every 10 minutes at most.

With a [free token](https://docs.windlify.com/tokens) you can make more requests and see your use. Keep it on your server:

```js
const w = await load({token: process.env.WINDLIFY_TOKEN});
```

Each half day is one letter:

| Letter | Meaning |
| --- | --- |
| `g` | Good: the simulations of both weather centres reach what is asked |
| `p` | Looks good, but it cannot be claimed yet |
| `s` | Weather does not rule it out; a specialist decides |
| `m` | Uncertain |
| `b` | Bad |
| `w` | A severe official warning covers it |
| `?` | A value is missing |
| `.` | Nothing to say: already past, out of season or closed that day |

## In your assistant

Add this address as a custom connector. It needs no account:

```text
https://windlify.com/mcp
```

If your assistant only starts local programs, use this instead:

```json
{
  "mcpServers": {
    "windlify": {"command": "npx", "args": ["-y", "windlify"]}
  }
}
```

Your token is optional here too. Put it in `"env": {"WINDLIFY_TOKEN": "wl_…"}`, or in the address if your assistant takes nothing else: `https://windlify.com/mcp?token=wl_…`.

To keep your own limits, such as gusts of up to 35 km/h, add them to the same address: `https://windlify.com/mcp?gustKmh.max=35`. For the local program, put that address in `WINDLIFY_MCP`. [How it works](https://docs.windlify.com/guides/your-own-limits).

Then ask: "Which days in the next two weeks are good for fishing in La Paz?"

## Before you use it

It is not an official forecast. The limits are Windlify's own, and the local authority has the last word. For paragliding, canyoning, rivers and other activities it only rules days out because of weather. It never clears one.

The [documentation](https://docs.windlify.com) has every endpoint and tool, how often announcements came true and what each answer means.

## Credits

The code is under [Apache-2.0](LICENSE). The source data is under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). If you publish results, keep these credits:

> NOAA NWS NCEP GEFS data processed by dynamical.org from NOAA Open Data Dissemination archives. ECMWF IFS ENS forecast data processed by dynamical.org from ECMWF Open Data. Contains modified ECMWF Open Data. © ECMWF. ECMWF does not accept any liability for errors, omissions or use. GEOGLOWS River Forecast System, driven by ECMWF forecasts. CC BY 4.0. NOAA NWS NCEP HRRR data processed by dynamical.org from NOAA Open Data Dissemination archives. Avisos: Servicio Meteorológico Nacional (SMN), CONAGUA, México. CC BY 4.0.
