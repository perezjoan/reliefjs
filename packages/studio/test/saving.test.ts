import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const updateGame = vi.fn();
vi.mock("../src/services/client-game-service", () => ({ ClientGameService: { updateGame } }));
vi.stubGlobal("window", { location: { search: "" } });

const { GameDataStore } = await import("../src/utils/game-data/game-data-store");
const { assetFile } = await import("../src/server/user-uploads-service");
const { readGeoFile } = await import("../src/utils/geo-file");

const make = () =>
  new GameDataStore({ gameData: { id: "w", components: { a: { id: "a", name: "old" } } } as any, userId: "u", isAnonymous: false });
const rename = (store: any, name: string) => store.updateGameData((d: any) => void (d.components.a.name = name));

describe("saving", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "log").mockImplementation(() => {});
    updateGame.mockReset();
  });
  afterEach(() => vi.useRealTimers());

  it("keeps an edit that failed, says so, and writes it later in order", async () => {
    updateGame.mockRejectedValueOnce(new Error("offline")).mockResolvedValue({});
    const store = make();
    const first = rename(store, "one");
    await vi.advanceTimersByTimeAsync(600);
    expect([store.isSaveFailing(), store.hasPendingChanges()]).toEqual([true, true]);

    // a newer file from the server must not replace the work
    expect(store.syncRemoteGameData({ id: "w", components: {} } as any).skipped).toBe(true);
    void rename(store, "two");
    await vi.advanceTimersByTimeAsync(3000);
    await first;
    expect([store.isSaveFailing(), store.hasPendingChanges()]).toEqual([false, false]);
    expect(updateGame.mock.calls.map(([call]) => call.patches[0].value)).toEqual(["one", "one", "two"]);
  });

  it("saves at once when asked, and tells when it could not", async () => {
    updateGame.mockResolvedValue({});
    const store = make();
    void rename(store, "one");
    const saved = store.saveNow();
    await vi.advanceTimersByTimeAsync(100);
    expect(await saved).toBe(true);

    updateGame.mockRejectedValue(new Error("offline"));
    void rename(store, "two");
    const failed = store.saveNow();
    await vi.advanceTimersByTimeAsync(100);
    expect(await failed).toBe(false);
    store.dispose();
  });
});

it("only finds uploaded files", () => {
  const root = path.resolve("/app/public");
  expect(assetFile(root, "/assets/a/b.glb")).toBe(path.join(root, "assets", "a", "b.glb"));
  for (const url of ["/../VICTIM.txt", "/assets/../../x", "\\..\\x", "/assets/..\\..\\x", "/data/static-scene.json", "/assets", null, "https://example.com/x.png"])
    expect(assetFile(root, url)).toBeNull();
});

it("puts a new world in the middle of most of the data", () => {
  const csv = (...rows: string[]) => readGeoFile(["lat,lon", ...rows].join("\n"));
  expect(csv("48.85,2.35", "48.86,2.36", "48.87,2.37", "0,0").lat).toBeCloseTo(48.855);
  const fiji = csv("-17,179", "-17,-179", "-17,-178");
  expect(fiji.lon).toBeCloseTo(-179);
});
