import "dotenv/config";
import { createServer } from "node:http";
import WebSocket, { WebSocketServer } from "ws";
import { connectionStore } from "./store";
import { HandleAuth } from "./handlers/auth";
import {
  HandleJoinRoom,
  HandleLeaveRoom,
  HandleKickParticipant,
  HandleEndCollaboration,
} from "./handlers/room";
import { HandleChat } from "./handlers/chat";
import { ShapeHandler } from "./handlers/shape";
import { PORT } from "./config/EnvVaribles";
import {
  announcePresence,
  handlePubSubEnvelope,
  notifyInstanceShutdown,
  presenceMaintenance,
} from "./utils/broadcast";
import {
  closePubSub,
  initPubSub,
  setEnvelopeHandler,
} from "./utils/pubsub";

const server = createServer((req, res) => {
  if (
    req.method === "GET" &&
    (req.url === "/health" || req.url === "/")
  ) {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ status: "ok", service: "draft-ws" }));
    return;
  }

  res.writeHead(404, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ error: "Not found" }));
});

const wss = new WebSocketServer({ server });

const handlers: Record<string, (ws: WebSocket, msg: any) => Promise<void> | void> = {
  auth: HandleAuth,
  join_room: HandleJoinRoom,
  leave_room: HandleLeaveRoom,
  "participant:kick": HandleKickParticipant,
  "collab:end": HandleEndCollaboration,
  chat: HandleChat,
  "shape:create": ShapeHandler.createShape,
  "shape:update": ShapeHandler.updateShape,
  "shape:delete": ShapeHandler.deleteShape,
  "shape:deleteAll": ShapeHandler.deleteAll,
  "shape:freehand": ShapeHandler.freehand,
};

wss.on("connection", (ws) => {
  ws.on("error", console.error);

  ws.on("close", () => {
    const rooms = connectionStore.remove(ws);
    for (const roomId of rooms) {
      announcePresence(roomId);
    }
  });

  ws.on("message", async (data) => {
    try {
      const msg = JSON.parse(data.toString());

      const handler = handlers[msg.type];
      if (!handler) {
        ws.send(JSON.stringify({ type: "error", message: `Unknown type: ${msg.type}` }));
        return;
      }
      await handler(ws, msg);
    } catch (error) {
      console.error("ws message error:", error);
      ws.send(JSON.stringify({ type: "error", message: "Invalid message" }));
    }
  });
});

setEnvelopeHandler(handlePubSubEnvelope);
initPubSub();

const presenceTimer = setInterval(presenceMaintenance, 20_000);
presenceTimer.unref();

server.listen(PORT, "0.0.0.0", () => {
  console.log(`WebSocket server listening on port ${PORT}`);
});

let shuttingDown = false;

const shutdown = (signal: string) => {
  if (shuttingDown) return;
  shuttingDown = true;
  clearInterval(presenceTimer);
  console.log(`${signal} received, shutting down WebSocket server...`);
  for (const client of wss.clients) {
    client.close(1001, "Server shutting down");
  }

  void notifyInstanceShutdown()
    .catch((error) => {
      console.error("Failed to publish shutdown presence:", error);
    })
    .finally(() =>
      closePubSub().finally(() => {
        wss.close(() => {
          server.close(() => process.exit(0));
          server.closeAllConnections?.();
        });
      }),
    );
  setTimeout(() => process.exit(1), 10000).unref();
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
