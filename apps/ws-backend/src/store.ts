import { randomUUID } from "node:crypto";
import { Connection } from "./types";
import { WebSocket } from "ws";

export interface Participant {
  userId: string;
  displayName: string;
  isAdmin: boolean;
}

class ConnectionStore {
  private byWs = new Map<WebSocket, Connection>();
  private byRoom = new Map<string, Set<WebSocket>>();
  private kickedUsers = new Map<string, Set<string>>();

  add(ws: WebSocket, userId: string) {
    this.byWs.set(ws, {
      id: randomUUID(),
      ws,
      userId,
      displayName: "Guest",
      isAdmin: false,
      rooms: new Set(),
      connectedAt: Date.now(),
    });
  }

  joinRoom(ws: WebSocket, roomId: string, requestedName: string, isAdmin: boolean) {
    const conn = this.byWs.get(ws);
    if (!conn) return null;

    this.leaveRoom(ws, roomId);
    const blocked = this.kickedUsers.get(roomId);
    if (blocked?.has(conn.userId)) return null;

    const members = this.getByRoom(roomId).filter((member) => member.userId !== conn.userId);
    const baseName = requestedName.trim().replace(/\s+/g, " ").slice(0, 24) || "Guest";
    const usedNames = new Set(members.map((member) => member.displayName.toLowerCase()));
    let displayName = baseName;
    let suffix = 2;
    while (usedNames.has(displayName.toLowerCase())) {
      displayName = `${baseName} (${suffix++})`;
    }

    conn.displayName = displayName;
    conn.isAdmin = isAdmin;
    conn.rooms.add(roomId);
    const room = this.byRoom.get(roomId) ?? new Set<WebSocket>();
    room.add(ws);
    this.byRoom.set(roomId, room);
    return conn;
  }

  leaveRoom(ws: WebSocket, roomId: string) {
    const conn = this.byWs.get(ws);
    conn?.rooms.delete(roomId);
    const room = this.byRoom.get(roomId);
    if (room) {
      room.delete(ws);
      if (room.size === 0) this.byRoom.delete(roomId);
    }
  }

  getByRoom(roomId: string) {
    const sockets = this.byRoom.get(roomId) ?? new Set<WebSocket>();
    return [...sockets].map((ws) => this.byWs.get(ws)).filter((conn): conn is Connection => Boolean(conn));
  }

  getParticipants(roomId: string) {
    return this.getLocalParticipants(roomId);
  }

  getLocalParticipants(roomId: string): Participant[] {
    return this.getByRoom(roomId).map(({ userId, displayName, isAdmin }) => ({
      userId,
      displayName,
      isAdmin,
    }));
  }

  getRoomIds() {
    return [...this.byRoom.keys()];
  }

  blockUser(roomId: string, userId: string) {
    const blocked = this.kickedUsers.get(roomId) ?? new Set<string>();
    blocked.add(userId);
    this.kickedUsers.set(roomId, blocked);
  }

  kickUser(roomId: string, userId: string) {
    this.blockUser(roomId, userId);

    const kicked = this.getByRoom(roomId).filter((conn) => conn.userId === userId);
    for (const conn of kicked) {
      conn.ws.send(JSON.stringify({ type: "room:kicked" }));
      this.leaveRoom(conn.ws, roomId);
    }
    return kicked.length;
  }

  getSocketId(ws: WebSocket) {
    return this.byWs.get(ws)?.id;
  }

  remove(ws: WebSocket) {
    const conn = this.byWs.get(ws);
    const rooms = conn ? [...conn.rooms] : [];
    if (conn) {
      for (const roomId of rooms) this.leaveRoom(ws, roomId);
    }
    this.byWs.delete(ws);
    return rooms;
  }

  get(ws: WebSocket) {
    return this.byWs.get(ws);
  }
}

export const connectionStore = new ConnectionStore();
