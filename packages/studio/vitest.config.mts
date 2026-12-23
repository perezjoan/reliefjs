import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const source = (name: string) => fileURLToPath(new URL(`../${name}/src/$1`, import.meta.url));

export default defineConfig({
  resolve: {
    // the packages are used from source, like the app does
    alias: [
      { find: /^@reliefjs\/engine\/(.*)$/, replacement: source("engine") },
      { find: /^@reliefjs\/engine-edit\/(.*)$/, replacement: source("engine-edit") },
    ],
  },
  test: {
    globals: true,
    environment: "node",
    include: ["test/**/*.test.ts"],
  },
});
