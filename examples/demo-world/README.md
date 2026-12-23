# Demo worlds

Online: https://urbangeoanalytics.com/reliefjs/

Two worlds, chosen on the first screen:

- **Slum street** (`/?world=street`), for people who make games and virtual worlds: a shanty street at
  night with moving people, benches to sit on, a pool to swim in, a gravity shaft up a tower, a lift
  and a drone.
- **Place des Vosges, Paris** (`/?world=district`), for people who work with maps and city data: a real
  neighbourhood with its buildings, trees and streets, data layers to colour them by, the real sun and
  the hours of sun on every wall. See [Maps and city data](../../GEO.md).

```bash
pnpm install
pnpm --filter demo-world dev
```

Open `http://localhost:3000` to play. To edit: `http://localhost:3000/studio?world=street`, or `district`.
The list of worlds is `public/worlds.json`.

| Key | |
| --- | --- |
| WASD / arrows, mouse | walk (or swim), look |
| Shift | run; in the water without moving: dive |
| Space | jump; in the water: up, or out at the edge |
| E | sit, stand up, take the lift, fly the drone on its pad |
| F | drone on / off, anywhere |
| Q | moves: wave, dance, sit down... |

Flying: WASD to go, Space up, Shift down.

In Paris the mouse stays free: drag to look around, click a building, tree or street for its values.

## The street

Three models in `public/assets/street/` (7 MB in all): `street.glb` is what you
see, `street-people.glb` the moving people, `street-collision.glb` a simple hidden
shape to walk on. The light is painted into the pictures, so it costs little to
draw. It comes from a larger world by the maker of this version, see
[NOTICE.md](../../NOTICE.md).

## Where to look

- `scripts/build-scene.mjs` writes the scene, undoing what was saved in the studio (`public/data/static-scene.json`), the water (`public/data/water.json`) and the drone pad (`public/data/drone.json`) from a short list. Easy to change, by hand or by an AI.
- `src/lib/world-modules.ts` is the game side: sitting, swimming, gravity zones, lifts.
- `src/lib/world/` has the maths of each one, without anything of the game.
- `src/lib/world/water-surface.ts` draws the water of every box in `water.json`.
- The drone is part of the engine: `DroneFlight` in `@reliefjs/engine/controls`.
- `src/lib/game-script.ts` sets up the player and calls the above.
