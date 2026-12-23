# Adding a Stock 3D Model

The engine comes with a few simple props, served by your site at `/engine-assets/props/`. They are listed under `props` in `packages/engine/src/internal/resources/assets/assets.json` (id, `name`, `tags`, `url`, `image`): crate, barrel, street-lamp, bench, cone, potted-plant, table, stool, drink-machine, neon-sign, dish, globe, fence, ball. Sizes are in metres and the origin is on the ground.

## Add to static-scene.json

```json
{
  "my-bench": {
    "id": "my-bench",
    "name": "Bench",
    "type": "model",
    "position": { "x": 0, "y": 0, "z": 0 },
    "url": "/engine-assets/props/bench.glb"
  }
}
```

For anything else, add your own file: see [adding-custom-model.md](adding-custom-model.md).
