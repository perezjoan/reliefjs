# Maps and city data

Three components turn a world into a small city model. They are world settings in the studio, one
entry each in `static-scene.json`, and plain functions in `@reliefjs/engine/geo` for your own code.

## Real coordinates (`geo-reference`)

Says what the world's (0, 0, 0) is on Earth.

| Setting | |
| --- | --- |
| `lat`, `lon` | degrees, WGS84 (what GPS and web maps use) |
| `altitude` | metres of y = 0 |
| `heading` | degrees clockwise from north that the world's -z points to; 0 = north |
| `timeZone` | e.g. `Europe/Paris`, for the clock of the sun |
| `heights` | optional grid of the ground and of what stands on it (below) |

```ts
const { reference } = space.components.byType("geo-reference")[0];
reference.toGeo(player.position); // { lat, lon, altitude }
reference.toLocal(2.3655, 48.8556); // { x, y, z }
```

The world is a flat plane that touches the Earth at that point, worked out on the ellipsoid. It is
meant for a neighbourhood or a town: 5 km away, the round Earth is already 2 m below the plane
(altitudes are kept as given, so models are not affected).

## Data layers (`data-layer`)

A GeoJSON file (points, lines, polygons) or a CSV with `lon` and `lat` columns. Coordinates must be in
longitude and latitude: the layer says so when they are not.

- **Colour** by a column: numbers in equal shares (`quantile`) or equal steps (`equal`), text by value (`category`).
- **Raise** by a column with metres, times `heightScale`.
- **Bottom**: the file's own altitude, else `baseProperty`, else the ground of `heights`, else y = 0.
- `replaces` hides another component (the detailed buildings, say) while the layer is shown.

```ts
import type { DataLayerComponent } from "@reliefjs/engine";

const layer = space.components.byId("layer-buildings") as DataLayerComponent;
layer.setData({ visible: true, property: "year_built" });
layer.legend; // { title, unit, entries: [{ color, label }] }
layer.pick(raycaster); // { title, properties, point }
```

A layer is one mesh plus one set of outlines, so thousands of buildings cost two draws.

## Sun and shade (`sun`)

Puts the world's light where the sun is for the place, `date` and `time`, with its shadows and a sky.
`playing` lets the day go by, `speed` hours each second.

```ts
const sun = space.components.byType("sun")[0];
sun.set("2026-12-21", 12);
sun.position2D; // { azimuth, elevation }
sun.times; // sunrise, sunset, noon
await sun.showHours(); // paint the hours of direct sun of that day
sun.pickHours(raycaster); // { hours, kind: "ground" | "wall" }
```

**How exact.** The sun follows NOAA's formulas; the tests compare sunrise and sunset in Paris with
published times, to within 3 minutes. Hours of sun are counted every 15 minutes on the `heights` grid
(2 m cells in the demo), for a clear sky: good to compare streets and facades, not to replace a daylight
study made with a detailed model. They need `heights`; walls also need a data layer with building
outlines and a height column.

## People and cars (`street-life`)

Walkers on the sidewalks, people in the parks and cars in their lanes. Cars stop for the player and
people step aside. Nothing is loaded before they are first shown.

| Setting | Meaning |
|---|---|
| `url` | the street life file: paths, lanes, park spots and counts |
| `withLayer` | id of a data layer; people and cars then show only with it. Empty: always |
| `amount` | share of the counts to show, 0 to 1 |

The counts follow the residents per km2 of GHS-POP, with the formula of
[OpenGeoWorld](https://github.com/perezjoan/opengeoworld#how-many-people-and-cars-the-population-data).
It says where people live, so this is **not** a count of pedestrians or traffic. The file is made by
`examples/demo-world/scripts/district/make-population.mjs`.

## The heights file

```json
{ "cell": 2, "x0": -240, "z0": -240, "nx": 241, "nz": 241, "ground": [], "top": [], "topTrees": [] }
```

Centimetres above y = 0, row by row along x, then z; `x0`, `z0` is the centre of the first cell. `top`
is the highest thing there, `topTrees` the same with trees (optional).
