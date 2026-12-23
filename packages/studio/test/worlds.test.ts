import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

// The app folder is read when the services load, so move there first.
const app = fs.mkdtempSync(path.join(os.tmpdir(), "worlds-test-"));
const pub = path.join(app, "public");
const cwd = vi.spyOn(process, "cwd").mockReturnValue(app);

let folders: typeof import("../src/server/working-folder-service");
let worldsService: typeof import("../src/server/worlds-service");
let games: typeof import("../src/actions/game");
let uploads: typeof import("../src/server/user-uploads-service");

const WORLDS = [
  { id: "street", title: "Street", folder: "" },
  { id: "district", title: "District", folder: "worlds/district" },
];
const write = (file: string, data: unknown) => {
  fs.mkdirSync(path.dirname(path.join(pub, file)), { recursive: true });
  fs.writeFileSync(path.join(pub, file), typeof data === "string" ? data : JSON.stringify(data));
};
const read = (file: string) => JSON.parse(fs.readFileSync(path.join(pub, file), "utf-8"));
const scene = (id: string) => ({ id, components: { fog: { id: "fog", type: "fog", name: id } } });

beforeAll(async () => {
  folders = await import("../src/server/working-folder-service");
  worldsService = await import("../src/server/worlds-service");
  games = await import("../src/actions/game");
  uploads = await import("../src/server/user-uploads-service");
});

beforeEach(() => {
  fs.rmSync(pub, { recursive: true, force: true });
  write("worlds.json", WORLDS);
  write("data/static-scene.json", scene("street"));
  write("worlds/district/data/static-scene.json", scene("district"));
});

afterAll(() => {
  cwd.mockRestore();
  fs.rmSync(app, { recursive: true, force: true });
});

describe("world folders", () => {
  it("uses public/ when there is no worlds.json", () => {
    fs.rmSync(path.join(pub, "worlds.json"));
    expect(worldsService.worldFolder(pub)).toBe(pub);
    expect(() => worldsService.worldFolder(pub, "district")).toThrow(/no world/);
  });

  it("finds a world by its id only", () => {
    expect(worldsService.worldFolder(pub, "street")).toBe(pub);
    expect(worldsService.worldFolder(pub)).toBe(pub);
    expect(worldsService.worldFolder(pub, "district")).toBe(path.join(pub, "worlds", "district"));
    for (const id of ["nope", "..", "../..", "worlds/district", "__proto__", "C:\\"]) {
      expect(() => worldsService.worldFolder(pub, id)).toThrow(/no world/);
    }
  });

  it("leaves out entries whose folder could leave public/", () => {
    write("worlds.json", [
      ...["../x", "/etc", "C:/x", "a/../../b", "a\\b", "a//b", 3].map((folder, i) => ({ id: `bad${i}`, folder })),
      { id: "ok", folder: "worlds/ok" },
    ]);
    expect(worldsService.readWorlds(pub).map((it) => it.id)).toEqual(["ok"]);
  });

  it("stops on a broken worlds.json instead of guessing", () => {
    write("worlds.json", "[{");
    expect(() => worldsService.worldFolder(pub)).toThrow();
  });
});

describe("requests for different worlds", () => {
  it("never mix, even at the same time", async () => {
    const slow = (world: string) =>
      folders.runInWorld(world, async () => {
        await new Promise((r) => setTimeout(r, Math.random() * 10));
        return folders.resolveWorkingFolder();
      });
    const order = Array.from({ length: 40 }, (_, i) => WORLDS[i % 2].id);
    const result = await Promise.all(order.map(slow));
    result.forEach((folder, i) => expect(folder).toBe(worldsService.worldFolder(pub, order[i])));
  });

  it("read and write their own data", async () => {
    expect((await games.getGameData("street")).id).toBe("street");
    expect((await games.getGameData("district")).id).toBe("district");

    const patch = (name: string) => ({
      id: "x",
      patches: [{ op: "replace" as const, path: ["components", "fog", "name"], value: name }],
    });
    await Promise.all([games.updateGame("district", patch("D")), games.updateGame("street", patch("S"))]);

    expect(read("data/static-scene.json").components.fog.name).toBe("S");
    expect(read("worlds/district/data/static-scene.json").components.fog.name).toBe("D");
  });

  it("keep the map components with the world, not in a chunk", async () => {
    const add = (id: string, type: string) => ({
      op: "add" as const,
      path: ["components", id],
      value: { id, type, position: { x: 0, y: 0, z: 0 } },
    });
    await games.updateGame("district", {
      id: "x",
      patches: [add("g", "geo-reference"), add("d", "data-layer"), add("s", "sun"), add("m", "model")],
    });

    const globals = Object.keys(read("worlds/district/data/static-scene.json").components);
    expect(globals).toEqual(expect.arrayContaining(["g", "d", "s"]));
    expect(globals).not.toContain("m");
    expect(Object.keys(read("worlds/district/data/chunks/0_0_0.json").assets)).not.toContain("d");
  });

  it("refuse an unknown world and write nothing", async () => {
    const before = fs.readFileSync(path.join(pub, "data/static-scene.json"), "utf-8");
    await expect(games.updateGame("nope", { id: "x", patches: [] })).rejects.toThrow(/no world/);
    expect(fs.readFileSync(path.join(pub, "data/static-scene.json"), "utf-8")).toBe(before);
  });
});

describe("uploads shared by worlds", () => {
  it("keep a file while another world still lists it", async () => {
    const asset = { hash: "h", url: "/assets/a.png", name: "a", mimeType: "image/png" };
    write("assets/a.png", "x");
    write("data/uploaded_assets.json", [asset]);
    write("worlds/district/data/uploaded_assets.json", [asset]);
    const remove = (world: string) =>
      folders.runInWorld(world, () => uploads.UserUploadsService.deleteUploads(["h"]));

    await remove("district");
    expect(read("worlds/district/data/uploaded_assets.json")).toEqual([]);
    expect(read("data/uploaded_assets.json")).toHaveLength(1);
    expect(fs.existsSync(path.join(pub, "assets/a.png"))).toBe(true);

    await remove("street");
    expect(fs.existsSync(path.join(pub, "assets/a.png"))).toBe(false);
  });
});
