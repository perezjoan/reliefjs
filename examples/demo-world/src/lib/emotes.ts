/** The moves on the Q wheel. The clips are built into the engine (internal/avatar/vrm/emotes.js). */
export interface EmoteDef {
  /** Avatar clip name. */
  clip: string;
  label: string;
  /** Seconds, for moves that play once; the others go on until the player moves. */
  duration?: number;
}

export const EMOTES: EmoteDef[] = [
  { clip: "wave", label: "Wave", duration: 2.8 },
  { clip: "clap", label: "Clap", duration: 2.5 },
  { clip: "cheer", label: "Cheer", duration: 2.3 },
  { clip: "point", label: "Point", duration: 2.2 },
  { clip: "bow", label: "Bow", duration: 2.4 },
  { clip: "dance1", label: "Dance 1" },
  { clip: "dance2", label: "Dance 2" },
  { clip: "sittingFloor", label: "Sit down" },
  { clip: "yoga", label: "Yoga" },
];
