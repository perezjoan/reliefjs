import { describe, expect, it } from "vitest";

import { PictureQueue } from "../../src/internal/resources/loaders/picture-queue";

const tick = () => new Promise((resolve) => setTimeout(resolve, 1));

describe("PictureQueue", () => {
    it("never decodes more pictures at once than allowed, and finishes them all", async () => {
        const queue = new PictureQueue(3, []);
        let running = 0;
        let most = 0;

        const results = await Promise.all(
            Array.from({ length: 20 }, (_, i) =>
                queue.load(async () => {
                    most = Math.max(most, ++running);
                    await tick();
                    running--;
                    return i;
                }),
            ),
        );

        expect(most).toBe(3);
        expect(results).toEqual(Array.from({ length: 20 }, (_, i) => i));
    });

    it("tries a failed picture again", async () => {
        const queue = new PictureQueue(1, [0, 0]);
        let tries = 0;

        const result = await queue.load(async () => {
            if (++tries < 3) throw new Error("could not be decoded");
            return "picture";
        });

        expect(result).toBe("picture");
        expect(tries).toBe(3);
    });

    it("gives up after the last try and lets the next picture through", async () => {
        const queue = new PictureQueue(1, [0]);
        const broken = queue.load(() => Promise.reject(new Error("broken")));
        const next = queue.load(async () => "next");

        await expect(broken).rejects.toThrow("broken");
        await expect(next).resolves.toBe("next");
    });
});
