<img src="docs/logo.svg" width="72" alt="">

# Relief.js

**3D worlds you can walk in, from games to real cities, in the browser.**

**[Try the demo online](https://urbangeoanalytics.com/reliefjs/)** · [Relief.js page](https://urbangeoanalytics.com/algorithms-softwares/reliefjs/)

> By [Joan Perez](https://github.com/perezjoan) / [Urban Geo Analytics](https://urbangeoanalytics.com), who also makes [OpenGeoWorld](https://github.com/perezjoan/opengeoworld).
> Based on [awe](https://github.com/oncyberio/awe) by [oncyber](https://oncyber.io) (MIT). Not affiliated with or endorsed by oncyber.

Relief.js is a game engine built on [Three.js](https://threejs.org/), with physics, avatars, a drone, a visual editor, and
real maps: put a world at its place on Earth, drop a GeoJSON or CSV file in, see the sun and shade of any day.

<table>
<tr><td width="50%"><img src="docs/pictures/street-drone.jpg" alt="The demo street, from the drone"><br><sub>The demo street, from the drone</sub></td><td width="50%"><img src="docs/pictures/hours-of-sun.jpg" alt="Hours of direct sun on a day in June, Place des Vosges, Paris"><br><sub>Hours of direct sun on a day in June, Place des Vosges, Paris</sub></td></tr>
<tr><td width="50%"><img src="docs/pictures/data-layer.jpg" alt="Open data as a layer: year each building was built"><br><sub>Open data as a layer: year each building was built</sub></td><td width="50%"><img src="docs/pictures/studio.jpg" alt="The studio, in the browser"><br><sub>The studio, in the browser</sub></td></tr>
<tr><td width="50%"><img src="docs/pictures/street.jpg" alt="Walk, sit, take the lift"><br><sub>Walk, sit, take the lift</sub></td><td width="50%"><img src="docs/pictures/pool.jpg" alt="Swim"><br><sub>Swim</sub></td></tr>
</table>

<sub>Paris: © IGN (Licence Ouverte 2.0), © OpenStreetMap contributors (ODbL). [All credits](examples/demo-world/public/worlds/district/CREDITS.md).</sub>

**Version 0.1: young.** It works and is tested, but names and functions can still change, and it has mostly been used on
Windows with Chrome. [Tell us](https://github.com/perezjoan/reliefjs/issues) what breaks.

## Features

- **Component-based scene architecture** — meshes, models, avatars, terrain, lights, triggers, and more
- **Physics** — simple high-level APIs for rigidbodies, colliders, and character controllers, built on Rapier3D
- **VRM avatar support** — load and animate VRM characters with springbone physics
- **Composable player controls** — input system, camera rigs, and movement primitives for building first-person, third-person, platformer, top-down, and other control styles
- **Particle effects** — three.quarks-based VFX system
- **Visual editor** — embedded studio at `/studio` for scene editing
- **Asset optimization** — Draco compression, KTX2 textures, mesh optimization
- **AI-powered development** — CLI tools plus repo-specific engine skills for AI-assisted scene editing and game development workflows
- **GPU instancing & LOD** — performance optimizations for large scenes
- **Navigation meshes** — pathfinding via recast-navigation
- **AI navigation** — navmesh-based pathfinding and movement for NPCs and agents
- **Post-processing** — bloom, SSAO, tone mapping, and more

## Tech Stack

| Category     | Technology                  |
| ------------ | --------------------------- |
| 3D Rendering | Three.js 0.170              |
| Framework    | Next.js 16 (App Router)     |
| UI           | React 18 / 19               |
| Physics      | Rapier3D (WebAssembly)      |
| Navigation   | recast-navigation           |
| Animation    | GSAP, @pixiv/three-vrm      |
| Particles    | three.quarks                |
| Language     | TypeScript 5                |
| Build        | pnpm workspaces + Next.js Turbopack |

## Monorepo Structure

```
reliefjs/
├── packages/
│   ├── engine/              # Core 3D game engine (@reliefjs/engine)
│   ├── engine-edit/         # Visual editing tools (@reliefjs/engine-edit)
│   ├── tools/               # Asset pipeline & CLI tools (@reliefjs/tools)
│   ├── studio/              # In-browser studio tools (@reliefjs/studio)
│   └── create-reliefjs-app/  # CLI project scaffolder
├── examples/                # Example game projects (auth-multiplayer, football-demo, multiplayer, starter, demo-world)
└── apps/                    # Your own games, made by `pnpm create-game`
```

### Package Overview

| Package                      | Description                                                         |
| ---------------------------- | ------------------------------------------------------------------- |
| `@reliefjs/engine`          | Core 3D game engine — components, physics, input, rendering         |
| `@reliefjs/engine-edit`     | Editor utilities — gizmos, selection, transform controls, undo/redo |
| `@reliefjs/tools`           | Asset pipeline & CLI tools — Draco, meshoptimizer, KTX2, Sharp, IPFS uploads |
| `create-reliefjs-app`         | Interactive CLI to scaffold new game projects from a template       |
| `@reliefjs/studio`          | Embedded scene editing studio UI and tools                          |

## What this version adds

**Moving around**
- **Drone**: fly instead of walking, with one class (`DroneFlight`), the same body and collisions as the player
- **Swimming**: dive, float and climb out of any water box (`Mover.swim`), under a moving, see-through surface
- **Board riding** on ramps and half-pipes (`Mover.setSurfaceRide`)
- **Moves** built in code: sit, dances, yoga, wave

**World modules**, placed in the studio
- **Seats** that fit the pose to the avatar's size, **lifts**, **reverse gravity**, **music zones** with a fade band: they work in the demo worlds, whose game code (`examples/demo-world/src/lib/world`) can be copied
- **Portals**, **token gates**, **chat zones**, **video screens**: the studio places and saves them, your game decides what happens there
- **Splines** that carry models along a path
- **Groups**, locked objects, undo and redo that keep them together

**Maps and city data**
- **Real coordinates**: a world has a place on Earth; anything in longitude and latitude lands where it belongs
- **Data layers**: drop a GeoJSON or CSV file in the studio, colour or raise it by a column; legend and click for values
- **Sun and shade**: the real sun for a date and time, with moving shadows, and the hours of direct sun on the ground and every wall

**Large worlds**
- 7-9 to 60 frames per second in a full city: hides what is behind walls, skips objects too small to see, loads areas in the background
- Light-baked models drawn as they were baked; animated models that no longer vanish at the edge of the view

**On its own**
- No outside server: avatars, animations, fonts, pictures and decoders come with the project

Try them in the [demo worlds](examples/demo-world/README.md), a night street and a real Paris neighbourhood,
[online](https://urbangeoanalytics.com/reliefjs/) or on your computer:

```bash
pnpm install
pnpm --filter demo-world dev
```

## Quick Start

### Prerequisites

- [Node.js](https://nodejs.org/) (v20.9+)
- [pnpm](https://pnpm.io/) (v8+)

### Try it

```bash
git clone https://github.com/perezjoan/reliefjs.git
cd reliefjs
pnpm install
pnpm --filter demo-world dev      # the demo worlds, http://localhost:3000
```

### Create a new game

```bash
npx create-reliefjs-app my-game
cd my-game
pnpm dev                          # the game, and its studio at /studio
```

It downloads the engine from here, so you need [git](https://git-scm.com/) too. Inside a clone of this repository,
`pnpm create-game my-game` makes one in `apps/`.

### The studio on a published site

The studio is made to be used on your own computer: `pnpm dev`, then `/studio`. It stays closed on a published site,
or anyone could change your world. To open it there to people you choose, set `RELIEFJS_AUTH_MODE=privy` with a
[Privy](https://privy.io) app id and secret.

For development commands, code style, branching, and PR workflow, see [CONTRIBUTING.md](CONTRIBUTING.md).

## Documentation

- **[Maps and city data](GEO.md)** — real coordinates, data layers, sun and shade: how to use them, how exact they are
- **[World modules](MODULES.md)** — the studio modules (Seat, Reverse Gravity, Music Zone, Lift, Video Screen, Chat Zone, Token Gate, Portal): what each does and how to use it
- **[create-reliefjs-app README](packages/create-reliefjs-app/README.md)** — scaffold workflow and generated game scaffold structure
- **[Engine Package Exports](packages/engine/src/index.ts)** — core engine API entrypoint
- **[Starter Example README](examples/starter/README.md)** — practical setup and control examples

### AI Integration

Generated projects include CLI tools for asset optimization (model compression, VRM processing, animation baking) and Claude Code skills for engine usage, VFX creation, and asset inspection.

## Need more than the engine?

[Urban Geo Analytics](https://urbangeoanalytics.com) makes custom 3D models of cities and neighbourhoods, does urban and
geographic analysis, and gives training on these tools.

## License

[MIT License](LICENSE). See [NOTICE.md](NOTICE.md) for where the engine comes from and what the licence does not cover.
