import { Client, Room } from "@colyseus/sdk";
import { GameState } from "../../shared/game-state";

let room: Room<any, GameState> | null = null;

export async function connectToRoom(): Promise<Room<any, GameState>> {
  // The game server runs beside the web site, unless NEXT_PUBLIC_GAME_SERVER says where it is.
  const { protocol, hostname } = window.location;
  const server = process.env.NEXT_PUBLIC_GAME_SERVER ?? `${protocol === "https:" ? "wss" : "ws"}://${hostname}:2567`;
  const client = new Client(server);
  room = await client.joinOrCreate<GameState>("game", {});
  return room;
}

export function disconnectFromRoom() {
  room?.leave();
  room = null;
}
