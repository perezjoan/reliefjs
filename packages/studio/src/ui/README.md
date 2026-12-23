# Studio interface

- `styles/studio-theme.css`: every colour, font, radius and shared class (`studio-tool`, `studio-panel-head`, `studio-label`, ...). Components use the tokens (`bg-studio-panel`, `text-studio-muted`), never a colour of their own.
- `styles/global.css`: resets and imports. Load it once, as `@reliefjs/studio/styles`.
- `icon/icon-paths.tsx`: the line icons, 24 x 24. Use `<Icon id="..." size={16} />`.
- `icon/component-icons.ts`: which icon belongs to which component type or file type.
- `picture.tsx`: a picture that falls back to a line icon.
- `../brand.tsx`: the product name and logo. Change `PRODUCT_NAME` and replace `../assets/logo.svg` to rename.

The colours of the grid, selection and handles in the 3D view are in `packages/engine-edit/src/editor-colors.ts`.
