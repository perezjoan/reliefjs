import { Store } from "@/hooks/use-store";

interface GameState {
  started: boolean;
  paused: boolean;
  /** What E does here, or empty. */
  prompt: string;
  /** Flying the drone. */
  flying: boolean;
}

export const gameStore = new Store<GameState>({
  started: false,
  paused: false,
  prompt: "",
  flying: false,
});

export function setStarted(started: boolean) {
  gameStore.update({ started });
}

export function setPaused(paused: boolean) {
  gameStore.update({ paused });
}

export function setPrompt(prompt: string) {
  if (gameStore.state.prompt !== prompt) gameStore.update({ prompt });
}

export function setFlying(flying: boolean) {
  gameStore.update({ flying });
}
