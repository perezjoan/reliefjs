# Make a world from a real place

These scripts turn an address into a walkable world with its data, like `public/worlds/district` (Place des Vosges, Paris). You need Chrome or Edge, an internet connection and the installed repository. They use public services without a key: be gentle, one place at a time.

```sh
cd examples/demo-world/scripts/district
node extract.mjs --address "Place Stanislas, Nancy" --radius 220 --out raw                 # or --lat 48.6936 --lon 6.1832
node make-model.mjs --raw raw --out ../../public/worlds/nancy                              # models and heights
node make-layers.mjs --raw raw --out ../../public/worlds/nancy                             # tables, after the model
node make-population.mjs --raw raw --out ../../public/worlds/nancy                         # residents, people and cars, after the model
node ../../../../packages/tools/node_modules/tsx/dist/cli.mjs check.mts ../../public/worlds/nancy   # does it all fit together?
```

Then copy `scripts/build-district.mjs`, change the folder name, the title and the start position, run it, and add the world to `public/worlds.json` with its credit line.

1. `extract.mjs` drives [OpenGeoWorld](https://urbangeoanalytics.com/opengeoworld/) in a hidden browser and saves its model and data, then asks IGN for the full building and street tables and OpenStreetMap for places, names and roof shapes. Radius 100 to 1000 m. `--brick "Street name"` draws brick facades along one street. `--port` if 9385 is taken.
2. `make-model.mjs` writes `buildings.glb`, `ground.glb`, `trees.glb`, `collision.glb`, `heights.json` and `place.json`. OpenGeoWorld counts with rounded metres per degree: the model is stretched to true metres here (+0.57 % north-south and +0.19 % east-west in Paris). `--swap "old=new,..."` replaces facade pictures you do not like, `--timezone "Europe/Paris"` sets the clock of the place.
3. `make-layers.mjs` writes the tables in `layers/`.
4. `make-population.mjs` writes `layers/population.geojson`: residents per cell of about 100 m from GHS-POP 2025, worldwide. It reads only the part of the 12 GB file under the place. With `--raw` it also writes `street-life.json`, the walkers and cars of OpenGeoWorld.
5. `check.mts` measures the result with the engine's own geo-reference.

Outside France the building and street tables of IGN are empty: the model still works, but the building columns that come from them stay empty and there is no street layer. Another table would have to be read there.

Place des Vosges was made with:

```sh
node extract.mjs --lat 48.8556 --lon 2.3655 --radius 220 --brick "Place des Vosges" --out raw
node make-model.mjs --raw raw --swap "wall-brick-3=wall-brick-1,wall-brick-4=wall-brick-2,wall-brick-5=wall-brick-1,wall-brick-6=wall-brick-2,wall-stone-5=wall-stone-1,wall-stone-6=wall-stone-3"
node make-layers.mjs --raw raw
node make-population.mjs --raw raw
node ../build-district.mjs
```
