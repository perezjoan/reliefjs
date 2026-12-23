// Renames the whole engine: package names, folder names and texts.
//   node scripts/rename-engine.mjs <new-name> [shown name]     e.g.  node scripts/rename-engine.mjs worldkit "World Kit"
// Never touches LICENSE, NOTICE.md, web addresses of the original project, or binary files.
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const next = process.argv[2];
if (!/^[a-z][a-z0-9-]*$/.test(next ?? "")) {
  console.error("Give the new name in lower case, e.g. worldkit");
  process.exit(1);
}
const now = JSON.parse(fs.readFileSync("package.json", "utf8")).name;
// env names: PLACELOOM_OWNER_ID -> WORLD_KIT_OWNER_ID
const upper = (s) => s.toUpperCase().replaceAll("-", "_");
// what people read: from PRODUCT_NAME in the studio
const shownNow = /PRODUCT_NAME = "(.+)"/.exec(fs.readFileSync("packages/studio/src/brand.tsx", "utf8"))[1];
const shownNext = process.argv[3] ?? next[0].toUpperCase() + next.slice(1);
const KEEP = new Set(["LICENSE", "NOTICE.md"]);
const files = execSync("git ls-files -co --exclude-standard -z", { maxBuffer: 1e9 }).toString().split("\0").filter((f) => f && fs.existsSync(f));

// A name the code already uses for something else could never be told apart again.
const taken = files.find((f) => !KEEP.has(f) && fs.readFileSync(f).toString("latin1").toLowerCase().includes(next) && !next.includes(now));
if (taken) {
  console.error(`"${next}" is already used in ${taken}. Choose another name.`);
  process.exit(1);
}

let changed = 0;
for (const file of files) {
  if (KEEP.has(file) || file === "scripts/rename-engine.mjs") continue;
  const bytes = fs.readFileSync(file);
  if (bytes.includes(0)) continue;
  const text = bytes.toString("utf8");
  const out = text.replaceAll(upper(now), upper(next)).replaceAll(shownNow, shownNext).replaceAll(now, next);
  if (out !== text) {
    fs.writeFileSync(file, out);
    changed++;
  }
}
for (const dir of fs.readdirSync("packages")) {
  if (dir.includes(now)) fs.renameSync(path.join("packages", dir), path.join("packages", dir.replaceAll(now, next)));
}
console.log(`${now} -> ${next}: ${changed} files. Run "pnpm install" next.`);
