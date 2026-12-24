import Jwt, { JwtPayload } from "jsonwebtoken";
import { JWT_SECRET } from "../config/EnvVaribles";
import { connectionStore } from "../store";
import WebSocket from "ws";

function rejectAuth(ws: WebSocket, message: string) {
  try {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "error", message }), () => ws.close());
      return;
    }
  } catch {
    // Fall through and close the socket.
  }
  ws.close();
}

export function HandleAuth(ws: WebSocket, msg: any) {
  try {
    if (connectionStore.get(ws)) {
      ws.send(JSON.stringify({ type: "error", message: "Already authenticated" }))
      return
    }
    const decoded = Jwt.verify(msg.token, JWT_SECRET) as JwtPayload
    if (!decoded || !decoded.userId) {
      rejectAuth(ws, "Authentication failed");
      return
    }
    const userId = decoded.userId as string
    connectionStore.add(ws, userId)
    ws.send(JSON.stringify({ type: "auth_success", userId }))
  } catch (error) {
    console.error("auth error:", error)
    rejectAuth(ws, "Authentication failed");
  }
}
