# Adding a Stock Avatar

The engine comes with its own avatars, served by your site at `/engine-assets/vrms/`. They are listed under `avatars` in `packages/engine/src/internal/resources/assets/assets.json` (id, `name`, `description`, `url`, `image`):

| Id | What it looks like |
| --- | --- |
| `courier` | Night courier: hooded jacket, goggles and a small pack (the default) |
| `nomad` | Hood up, sand coat and amber goggles |
| `surveyor` | Hard hat with a lamp and a high-visibility jacket |
| `unit` | A service machine with a glass face |

## Add to static-scene.json

Add a component to `public/data/static-scene.json`:

```json
{
  "my-npc": {
    "id": "my-npc",
    "name": "Guard NPC",
    "type": "avatar",
    "position": { "x": 5, "y": 0, "z": 3 },
    "url": "/engine-assets/vrms/surveyor.vrm",
    "animation": "IDLE",
    "opacity": 1
  }
}
```

The avatars are small (a few thousand triangles), so there is no compressed version to give.
