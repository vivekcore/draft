import type { WebSocket } from "ws";
import { connectionStore, type Participant } from "../store";
import { INSTANCE_ID } from "../config/Redis";
import { publishEnvelope, type PubSubEnvelope } from "./pubsub";

const PRESENCE_TTL_MS = 60_000;

interface RemotePresenceEntry {
  participants: Participant[];
  updatedAt: number;
}

const remotePresence = new Map<
  string,
  Map<string, RemotePresenceEntry>
>();

function sendToSocket(ws: WebSocket, payload: object) {
  if (ws.readyState !== 1) return; // WebSocket.OPEN
  try {
    ws.send(JSON.stringify(payload));
  } catch (error) {
    console.error("ws send error:", error);
  }
}

function deliverLocal(
  roomId: string,
  message: object,
  excludeSocketId?: string,
) {
  for (const conn of connectionStore.getByRoom(roomId)) {
    if (excludeSocketId && conn.id === excludeSocketId) continue;
    sendToSocket(conn.ws, message);
  }
}

export function broadcastToRoom(
  roomId: string,
  message: object,
  excludeSender?: WebSocket,
) {
  const excludeSocketId = excludeSender
    ? connectionStore.getSocketId(excludeSender)
    : undefined;

  deliverLocal(roomId, message, excludeSocketId);

  void publishEnvelope({
    kind: "room:event",
    origin: INSTANCE_ID,
    roomId,
    message: message as Record<string, unknown>,
    excludeSocketId,
  });
}

export function broadcastToAll(roomId: string, message: object) {
  broadcastToRoom(roomId, message);
}

function removeStalePresence(roomId: string, now = Date.now()) {
  const roomMap = remotePresence.get(roomId);
  if (!roomMap) return false;

  let changed = false;
  for (const [instanceId, entry] of roomMap) {
    if (now - entry.updatedAt > PRESENCE_TTL_MS) {
      roomMap.delete(instanceId);
      changed = true;
    }
  }

  if (roomMap.size === 0) remotePresence.delete(roomId);
  return changed;
}

function getCombinedParticipants(roomId: string) {
  removeStalePresence(roomId);

  const participants = connectionStore.getLocalParticipants(roomId);
  const roomMap = remotePresence.get(roomId);
  if (!roomMap) return participants;

  for (const entry of roomMap.values()) {
    participants.push(...entry.participants);
  }
  return participants;
}

export function deliverPresence(roomId: string) {
  const message = {
    type: "room:presence",
    participants: getCombinedParticipants(roomId),
  };
  for (const conn of connectionStore.getByRoom(roomId)) {
    sendToSocket(conn.ws, message);
  }
}

function publishLocalPresence(roomId: string) {
  return publishEnvelope({
    kind: "presence:sync",
    origin: INSTANCE_ID,
    roomId,
    participants: connectionStore.getLocalParticipants(roomId),
    updatedAt: Date.now(),
  });
}

export function announcePresence(roomId: string, requestRemote = false) {
  deliverPresence(roomId);
  void publishLocalPresence(roomId);

  if (requestRemote) {
    void publishEnvelope({
      kind: "presence:request",
      origin: INSTANCE_ID,
      roomId,
    });
  }
}

function updateRemotePresence(
  roomId: string,
  instanceId: string,
  participants: Participant[],
  updatedAt: number,
) {
  let roomMap = remotePresence.get(roomId);
  if (!roomMap) {
    roomMap = new Map<string, RemotePresenceEntry>();
    remotePresence.set(roomId, roomMap);
  }

  const previous = roomMap.get(instanceId)?.participants ?? [];
  const changed =
    JSON.stringify(previous) !== JSON.stringify(participants);

  if (participants.length === 0) {
    roomMap.delete(instanceId);
  } else {
    roomMap.set(instanceId, { participants, updatedAt });
  }

  if (roomMap.size === 0) remotePresence.delete(roomId);
  if (changed) deliverPresence(roomId);
}

function applyLocalKick(roomId: string, userId: string) {
  const hadLocalMembers = connectionStore.getByRoom(roomId).length > 0;
  connectionStore.kickUser(roomId, userId);
  if (hadLocalMembers) announcePresence(roomId);
}

export function kickParticipant(roomId: string, userId: string) {
  applyLocalKick(roomId, userId);
  void publishEnvelope({
    kind: "room:kick",
    origin: INSTANCE_ID,
    roomId,
    userId,
  });
}

function endLocalRoom(roomId: string) {
  const members = connectionStore.getByRoom(roomId);
  for (const member of members) {
    sendToSocket(member.ws, { type: "collab:ended" });
    connectionStore.leaveRoom(member.ws, roomId);
  }
  remotePresence.delete(roomId);
}

export function endRoomForAll(roomId: string) {
  endLocalRoom(roomId);
  void publishEnvelope({
    kind: "room:end",
    origin: INSTANCE_ID,
    roomId,
  });
}

export function handlePubSubEnvelope(envelope: PubSubEnvelope) {
  switch (envelope.kind) {
    case "room:event":
      deliverLocal(
        envelope.roomId,
        envelope.message,
        envelope.excludeSocketId,
      );
      break;
    case "presence:sync":
      updateRemotePresence(
        envelope.roomId,
        envelope.origin,
        envelope.participants,
        envelope.updatedAt,
      );
      break;
    case "presence:request":
      void publishLocalPresence(envelope.roomId);
      break;
    case "room:kick":
      applyLocalKick(envelope.roomId, envelope.userId);
      break;
    case "room:end":
      endLocalRoom(envelope.roomId);
      break;
  }
}

export function presenceMaintenance() {
  const now = Date.now();
  for (const roomId of [...remotePresence.keys()]) {
    if (removeStalePresence(roomId, now)) deliverPresence(roomId);
  }

  for (const roomId of connectionStore.getRoomIds()) {
    void publishLocalPresence(roomId);
  }
}

export async function notifyInstanceShutdown() {
  const roomIds = connectionStore.getRoomIds();
  await Promise.all(
    roomIds.map((roomId) =>
      publishEnvelope({
        kind: "presence:sync",
        origin: INSTANCE_ID,
        roomId,
        participants: [],
        updatedAt: Date.now(),
      }),
    ),
  );
}
