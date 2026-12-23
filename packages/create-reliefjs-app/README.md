# create-reliefjs-app

Start a 3D world or game with [Relief.js](https://github.com/perezjoan/reliefjs): physics, avatars, a visual editor and real maps, in the browser.

![The demo street](https://raw.githubusercontent.com/perezjoan/reliefjs/main/docs/pictures/street-drone.jpg)

You need [Node.js](https://nodejs.org/) 20.9 or newer and [git](https://git-scm.com/).

## Quick Start

```bash
npx create-reliefjs-app my-game
cd my-game
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) to see your game, or [http://localhost:3000/studio](http://localhost:3000/studio) for the visual editor.

## Usage

```bash
npx create-reliefjs-app [project-name] [options]
```

When run without a project name, the CLI starts in interactive mode and prompts for a name and template. The generated project uses pnpm.

## Options

| Flag | Description |
| --- | --- |
| `--template <name>` | `starter` (default) or `multiplayer` |
| `--local` | Make the game inside a clone of the engine, in `apps/` |
| `--skip-install` | Skip automatic dependency installation |
| `--skip-git` | Skip git repository initialization |
| `--help` | Show the help message |
| `--version` | Show the CLI version |

Later, `npx create-reliefjs-app update` in your project brings `packages/` and `scripts/` up to date.

The CLI uses pnpm automatically. If pnpm is missing and cannot be set up, it says what to run: `npm install -g pnpm@10.10.0`.

## Examples

```bash
# Interactive mode — prompts for name and template
npx create-reliefjs-app

# Create a project with a specific name
npx create-reliefjs-app my-game

# Skip git init
npx create-reliefjs-app my-game --skip-git

# Scaffold only — no install, no git
npx create-reliefjs-app my-game --skip-install --skip-git
```

## What's Included

- **Next.js app** with the Relief.js 3D game engine pre-configured
- **Embedded studio** at the `/studio` route for visual scene editing
- **Claude skills** for engine usage, VFX creation, and GLTF inspection
- **CLI tools** for asset optimization and scene validation
- **Sample scene** with a default environment and avatar

## Tech Stack

- React 19 & Next.js
- TypeScript
- Tailwind CSS
- Three.js (via Relief.js engine)
- GSAP (animations)
- Framer Motion (UI transitions)
- Rapier (physics)

## Project Structure

```
my-game/
├── apps/my-game/              # Your game
│   ├── public/
│   │   ├── assets/            # Your 3D models, animations, textures
│   │   ├── data/static-scene.json   # The world, written by the studio
│   │   └── engine-assets/     # Stock files of the engine, copied by dev and build
│   └── src/
│       ├── app/               # Pages: the game (/) and the studio (/studio)
│       ├── components/        # Canvas, start of the game, interface
│       └── lib/game-script.ts # Main game logic
├── packages/                  # The engine and the studio
└── .claude/skills/            # Claude skills for the engine, effects, GLTF
```

## Next Steps

1. Run `pnpm dev` to start the dev server
2. Open [http://localhost:3000](http://localhost:3000) to see your game
3. Open [http://localhost:3000/studio](http://localhost:3000/studio) to edit the scene visually
4. Edit `apps/my-game/src/lib/game-script.ts` to add game logic
5. Add a model from the main folder: `pnpm add-model path/to/model.glb`
