import { prisma } from "@repo/db";
import { connectionStore } from "../store";
import { broadcastToAll } from "../utils/broadcast";
import { WebSocket } from "ws";

export async function HandleJoinRoom(ws: WebSocket, msg: any) {
  try {
    const conn = connectionStore.get(ws);
    const roomId = String(msg.roomId ?? "");
    if (!conn || !/^\d+$/.test(roomId)) return;

    const room = await prisma.room.findUnique({
      where: { id: Number(roomId) },
      select: { adminId: true },
    });
    if (!room) {
      ws.send(JSON.stringify({ type: "room:ended" }));
      return;
    }

    const joined = connectionStore.joinRoom(
      ws,
      roomId,
      String(msg.displayName ?? "Guest"),
      room.adminId === conn.userId,
    );
    if (!joined) {
      ws.send(JSON.stringify({ type: "room:kicked" }));
      return;
    }

    broadcastToAll(roomId, {
      type: "room:presence",
      participants: connectionStore.getParticipants(roomId),
    });
  } catch (error) {
    console.error("join_room error:", error);
  }
}

export function HandleLeaveRoom(ws: WebSocket, msg: any) {
  const roomId = String(msg.roomId ?? "");
  if (!roomId) return;
  connectionStore.leaveRoom(ws, roomId);
  broadcastToAll(roomId, {
    type: "room:presence",
    participants: connectionStore.getParticipants(roomId),
  });
}

export async function HandleKickParticipant(ws: WebSocket, msg: any) {
  const conn = connectionStore.get(ws);
  const roomId = String(msg.roomId ?? "");
  const targetUserId = String(msg.targetUserId ?? "");
  if (!conn || !roomId || !targetUserId || !conn.rooms.has(roomId)) return;

  const room = await prisma.room.findUnique({
    where: { id: Number(roomId) },
    select: { adminId: true },
  });
  if (!room || room.adminId !== conn.userId) {
    ws.send(JSON.stringify({ type: "error", message: "Only the room owner can remove participants" }));
    return;
  }
  if (targetUserId === conn.userId) return;

  connectionStore.kickUser(roomId, targetUserId);
  broadcastToAll(roomId, {
    type: "room:presence",
    participants: connectionStore.getParticipants(roomId),
  });
}

export async function HandleEndCollaboration(ws: WebSocket, msg: any) {
  const conn = connectionStore.get(ws);
  const roomId = String(msg.roomId ?? "");
  if (!conn || !roomId || !conn.rooms.has(roomId)) return;

  const room = await prisma.room.findUnique({
    where: { id: Number(roomId) },
    select: { adminId: true },
  });
  if (!room || room.adminId !== conn.userId) {
    ws.send(JSON.stringify({ type: "error", message: "Only the room owner can end collaboration" }));
    return;
  }

  await prisma.$transaction(async (transaction) => {
    await transaction.chat.deleteMany({ where: { roomId: Number(roomId) } });
    await transaction.shape.deleteMany({ where: { roomId: Number(roomId) } });
    await transaction.room.delete({ where: { id: Number(roomId) } });
  });

  broadcastToAll(roomId, { type: "collab:ended" });
  for (const member of connectionStore.getByRoom(roomId)) {
    connectionStore.leaveRoom(member.ws, roomId);
  }
}
