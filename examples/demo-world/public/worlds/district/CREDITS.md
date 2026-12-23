# Place des Vosges, Paris: sources and credits

A 220 m radius around 48.8556 N, 2.3655 E, taken on 2026-12-23 with [OpenGeoWorld](https://urbangeoanalytics.com/opengeoworld/) 1.2.0 (MIT, Urban Geo Analytics) and the scripts in `scripts/district/`.

These lines have to stay visible wherever the world is shown (`credit` in `public/worlds.json`):

> Buildings, terrain, photo, streets: © IGN BD TOPO, RGE ALTI, BD ORTHO (Licence Ouverte 2.0). Trees, places, names, roof shapes: © OpenStreetMap contributors (ODbL). Population: GHS-POP R2023A, European Commission JRC (CC BY 4.0).

| What | Source | Licence |
|---|---|---|
| Building outlines, heights, use, year, dwellings, materials; streets and their widths; woods | IGN BD TOPO, read from data.geopf.fr on 2026-12-23 | [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/) |
| Ground | IGN RGE ALTI, 1 m | Licence Ouverte 2.0 |
| Photo of the ground and roofs | IGN BD ORTHO, 20 cm | Licence Ouverte 2.0 |
| Trees, parks, shops and places, building names and addresses, roof shapes | [OpenStreetMap](https://www.openstreetmap.org/copyright), through Overpass and OpenFreeMap (OpenMapTiles) | [ODbL 1.0](https://opendatacommons.org/licenses/odbl/) |
| Residents per cell of about 100 m, 2025 | [GHS-POP R2023A](https://doi.org/10.2905/2FF68A52-5B5B-4A22-8F40-C41DA8332CFE), European Commission JRC (Schiavina, Freire, Carioli, MacManus 2023) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Facade pictures | OpenGeoWorld's own generated picture library | MIT |

`layers/trees.geojson`, `layers/places.csv` and the columns `name`, `name_from` and `roof_shape` of `layers/buildings.geojson` come from OpenStreetMap: if you change and share them, share them under the ODbL too.

## How sure is it?

**Measured** (IGN): the ground, the photo, the height of 394 of the 410 buildings, the width of most streets. `height_m` is the height of the gutter above the ground, to about 1.5 m according to IGN, not of the ridge.

**Mapped or recorded**: outlines, use, floors, dwellings, year built, materials, tree positions, places, names. Years come from tax records: many are round numbers (1700, 1800, 1850, 1900) and stand for "about".

**Estimated**
- `floor_area_m2` = footprint x floors, `volume_m3` = footprint x `height_m` (without the roof).
- Residents (`population.geojson`): census counts of larger areas, brought to 2025 and shared out by the JRC according to the volume of homes seen from satellites. It says where people live, not who is there at a given hour, and nothing about one building. Cells on the edge reach a little past the model. The map hangs over the roofs only to be readable.
- People and cars (`street-life.json`): how many follows the residents around, with OpenGeoWorld's formula (1,100 walkers, 177 cars and 134 people in the square); this world shows 45 % of that. They walk and drive at random on the mapped streets. It is not a count of pedestrians or traffic.
- Tree heights: no source has them.
- Pitched roofs on some 26 buildings: 3 m per roof storey mapped in OpenStreetMap, the shape simplified. Most other roofs are drawn flat because no source gives their shape, so the real roofs are often higher than the model and cast longer shadows.
- 16 buildings without a measured height are drawn with one made up by OpenGeoWorld (from the floors, else 7 m). In the table their `height_m` is empty.

**Generated**, only to look complete: every facade (stone or render where IGN gives no material, brick around the square), shop fronts, sidewalks, road markings, the roofs of about 10 small houses, tree shapes, and 275 trees planted at random in woods and gardens. Those trees are in the model and in the "with trees" heights, not in `trees.geojson`.

Not in the data, so not here: the arcades and the passages under the pavilions. The street under the Pavillon du Roi ends at a wall.

## Computed columns of `buildings.geojson`

| Column | Meaning |
|---|---|
| `ground_alt_m` | Lowest ground altitude along the outline (NGF-IGN69, the altitude of the French maps) |
| `compactness` | 1 for a circle, close to 0 for a long or jagged outline (4 x pi x area / outline length squared) |
| `shared_walls_share` | Share of the outer walls that touch another building (0 to 1) |
| `distance_to_nearest_m` | Distance to the nearest other building, 0 when they touch |
| `street_width_m` | Middle value of the distance from the walls straight across a street to the next building, up to 60 m; empty when fewer than 3 points of the walls look over a street, for instance around the square |
| `height_to_width` | `height_m` / `street_width_m`: above 1 the street is narrower than the building is high |
| `open_space_share` | Share of the ground without buildings within 50 m of the building (streets, courtyards, gardens) |

A value that no source gives is empty (`null`).
