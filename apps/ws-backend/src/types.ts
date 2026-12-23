import { WebSocket } from "ws";

export interface IncomingMessage {
  type:
    | "auth"
    | "join_room"
    | "leave_room"
    | "chat"
    | "shape:create"
    | "shape:update"
    | "shape:delete"
    | "participant:kick"
    | "collab:end";
  [key: string]: unknown;
}

export interface Connection {
  id: string;
  ws: WebSocket;
  userId: string;
  displayName: string;
  isAdmin: boolean;
  rooms: Set<string>;
  connectedAt: number;
}
