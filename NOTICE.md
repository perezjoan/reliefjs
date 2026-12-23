# Where this comes from

This engine is a modified version of **awe** by oncyber
(https://github.com/oncyberio/awe), used under the MIT License, by way of the
fork by Gh0sTtD3v (https://github.com/Gh0sTtD3v/awe). Their copyright notice is
in [LICENSE](LICENSE) and applies to all of their code here. This
repository starts with a clean history. The people who worked on the code before
it, as named in the earlier one: Yassine El Ouafi, Gh0sTtD3v and Joan Perez.

Joan Perez (https://github.com/perezjoan, Urban Geo Analytics) wrote most of what
was added to awe in that fork, and everything added since: the world modules
(seats, reverse gravity, music zones, splines, groups), the speed work for large
worlds, swimming, board riding, the moves, the drone. Some of it was committed
there under the fork owner's name.

It is an independent project: not made, supported or endorsed by oncyber.

# The demo street

The street in `examples/demo-world/public/assets/street/` was cut out of a larger
world by Joan Perez and is shared here with the demo. The rest of that world is
not part of this project.

# The stock files of the engine

The avatars, animations, props, pictures and skies in `packages/engine/assets`
are made by the scripts in `packages/tools/scripts/stock-assets` and come under
the same licence. The few files made by others (fonts, decoders, graphics card
list) are named with their licences in
[packages/engine/assets/LICENSES.md](packages/engine/assets/LICENSES.md).

# Code and data by others inside this repository

- Copied source files keep their own header: three-vrm, fflate, ua-parser (MIT), the loaders of three.js (MIT),
  camera-controls (MIT), radix-sort.
- Fonts Inter and Michroma: SIL Open Font License, see `packages/engine/assets/fonts/OFL.txt`.
- The Paris neighbourhood of the demo is open data; who made it is in
  [examples/demo-world/public/worlds/district/CREDITS.md](examples/demo-world/public/worlds/district/CREDITS.md).
- GSAP is installed as a package and has its own licence (https://gsap.com/standard-license), free to use but not MIT.

# What the licence does not cover

- The names and logos of oncyber and of any other company or project.
- Third-party packages, which have their own licences.
