import { matchMaker, Server } from "colyseus";
import { GameRoom } from "./game-room";

/**
 * The engine runs one world per process, so this server has one room, open from
 * the start: two players who arrive together would each make their own otherwise.
 */
export async function startServer(port: number): Promise<Server> {
  const server = new Server();
  server.define("game", GameRoom);
  await server.listen(port);
  await matchMaker.createRoom("game", {});
  return server;
}
