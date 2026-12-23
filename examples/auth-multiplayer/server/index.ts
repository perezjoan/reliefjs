import { startServer } from "./start";

startServer(2567).then(() => {
  console.log("[Server] Listening on port 2567");
});
