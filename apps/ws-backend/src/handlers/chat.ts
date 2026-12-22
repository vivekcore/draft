import { prisma } from "@repo/db";
import { broadcastToRoom } from "../utils/broadcast";
import { connectionStore } from "../store";
import { WebSocket } from "ws";

export async function HandleChat(ws: WebSocket, msg: any) {
  try {
    const conn = connectionStore.get(ws);
    const roomId = Number(msg.roomId);
    const message = String(msg.message ?? "").trim();
    if (!conn || !roomId || !message || !conn.rooms.has(String(roomId))) return;
    if (message.length > 2000) return;

    await prisma.chat.create({
      data: {
        type: "text",
        message,
        userId: conn.userId,
        roomId,
      },
    });

    broadcastToRoom(
      String(roomId),
      {
        type: "chat",
        message,
        userId: conn.userId,
        displayName: conn.displayName,
      },
      ws,
    );
  } catch (error) {
    console.error("chat error:", error);
  }
}
