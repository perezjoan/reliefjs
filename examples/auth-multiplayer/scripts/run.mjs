// Starts the game server and the web site together, on any system:
//   node scripts/run.mjs dev | start      (Ctrl+C stops both)
import { spawn } from "node:child_process";

const mode = process.argv[2] ?? "dev";
const commands =
  mode === "dev"
    ? [["node_modules/tsx/dist/cli.mjs", "watch", "server/index.ts"], ["node_modules/next/dist/bin/next", "dev", "--turbopack", "--port", "3001"]]
    : [["node_modules/tsx/dist/cli.mjs", "server/index.ts"], ["node_modules/next/dist/bin/next", "start", "--port", "3001"]];

const children = commands.map((args) => spawn(process.execPath, args, { stdio: "inherit" }));
let stopping = false;
const stop = (code) => {
  if (stopping) return;
  stopping = true;
  for (const child of children) child.kill();
  process.exitCode = code;
};
// One without the other is no game.
for (const child of children) child.on("exit", (code) => stop(code ?? 0));
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => stop(0));
