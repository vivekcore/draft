import { prisma } from "@repo/db";
import { broadcastToAll, broadcastToRoom } from "../utils/broadcast";
import { connectionStore } from "../store";
import { WebSocket } from "ws";

export const ShapeHandler = {
  createShape: async (ws: WebSocket, msg: any) => {
    try {
      const conn = connectionStore.get(ws);
      const roomId = Number(msg.roomId);
      if (!conn || !roomId || !conn.rooms.has(String(roomId)) || !msg.shape) return;
      const shape = typeof msg.shape === "string" ? JSON.parse(msg.shape) : msg.shape;
      if (!shape?.id || !shape?.type) return;
      if (!shape.createdBy) {
        shape.createdBy = conn.userId;
        shape.createdByName = conn.displayName;
      }

      await prisma.shape.upsert({
        where: { shapeId: shape.id },
        create: {
          roomId,
          userId: conn.userId,
          shapeId: shape.id,
          data: shape,
        },
        update: {
          roomId,
          data: shape,
        },
      });

      broadcastToRoom(String(roomId), { type: "shape:create", shape }, ws);
    } catch (error) {
      console.error("shape:create error:", error);
    }
  },

  updateShape: async (ws: WebSocket, msg: any) => {
    try {
      const conn = connectionStore.get(ws);
      const roomId = Number(msg.roomId);
      const shape = msg.shape;
      if (!conn || !roomId || !conn.rooms.has(String(roomId)) || !shape?.id) return;

      const result = await prisma.shape.updateMany({
        where: { shapeId: shape.id, roomId },
        data: { data: shape },
      });
      if (result.count) {
        broadcastToRoom(String(roomId), { type: "shape:update", shape }, ws);
      }
    } catch (error) {
      console.error("shape:update error:", error);
    }
  },

  deleteShape: async (ws: WebSocket, msg: any) => {
    try {
      const conn = connectionStore.get(ws);
      const roomId = Number(msg.roomId);
      const shapeId = String(msg.shapeId ?? msg.shape?.id ?? "");
      if (!conn || !roomId || !conn.rooms.has(String(roomId)) || !shapeId) return;

      await prisma.shape.deleteMany({ where: { shapeId, roomId } });
      broadcastToRoom(String(roomId), { type: "shape:delete", shapeId }, ws);
    } catch (error) {
      console.error("shape:delete error:", error);
    }
  },

  deleteAll: async (ws: WebSocket, msg: any) => {
    try {
      const conn = connectionStore.get(ws);
      const roomId = Number(msg.roomId);
      if (!conn || !roomId || !conn.rooms.has(String(roomId))) return;

      const room = await prisma.room.findUnique({
        where: { id: roomId },
        select: { adminId: true },
      });
      if (!room || room.adminId !== conn.userId) return;

      await prisma.shape.deleteMany({ where: { roomId } });
      broadcastToAll(String(roomId), {
        type: "shape:deleteAll",
        status: "Canvas cleared",
      });
    } catch (error) {
      console.error("shape:deleteAll error:", error);
    }
  },

  freehand: async (ws: WebSocket, msg: any) => {
    try {
      const conn = connectionStore.get(ws);
      const roomId = Number(msg.roomId);
      if (!conn || !roomId || !conn.rooms.has(String(roomId))) return;
      const shape = typeof msg.shape === "string" ? JSON.parse(msg.shape) : msg.shape;
      if (!shape?.id) return;
      await prisma.shape.upsert({
        where: { shapeId: shape.id },
        create: { roomId, userId: conn.userId, shapeId: shape.id, data: shape },
        update: { data: shape },
      });
      broadcastToRoom(String(roomId), { type: "shape:freehand", shape }, ws);
    } catch (error) {
      console.error("shape:freehand error:", error);
    }
  },
};
