/**
 * Pictures of models, decoded a few at a time.
 *
 * A large world asks for thousands of pictures at once. Firefox then gives up
 * on some of them at random ("The image could not be decoded"), and the objects
 * lose their texture. So only a few are decoded together, and one that
 * fails is tried again after a short wait.
 */

/** Measured in a world of 3,000 pictures: other browsers load slower with fewer. */
const AT_ONCE = /firefox/i.test(globalThis.navigator?.userAgent ?? "") ? 24 : 128;

/** Waits before each new try, in milliseconds. */
const RETRY_AFTER = [100, 500, 2000];

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export class PictureQueue {
    private _running = 0;
    private _waiting: (() => void)[] = [];

    constructor(
        private _atOnce = AT_ONCE,
        private _retryAfter = RETRY_AFTER,
    ) {}

    async load<T>(decode: () => Promise<T>): Promise<T> {
        if (this._running >= this._atOnce) {
            await new Promise<void>((resolve) => this._waiting.push(resolve));
        } else {
            this._running++;
        }

        try {
            for (let attempt = 0; ; attempt++) {
                try {
                    return await decode();
                } catch (error) {
                    if (attempt >= this._retryAfter.length) throw error;
                    await sleep(this._retryAfter[attempt]);
                }
            }
        } finally {
            // Hand the place to the next one, or give it back.
            const next = this._waiting.shift();
            if (next) next();
            else this._running--;
        }
    }
}

export const pictureQueue = new PictureQueue();
