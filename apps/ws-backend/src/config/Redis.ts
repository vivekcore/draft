import "dotenv/config";
import { randomUUID } from "node:crypto";

export interface RedisConnectionConfig {
  host: string;
  port: number;
  username?: string;
  password?: string;
  db?: number;
  tls?: Record<string, never>;
}

export const INSTANCE_ID = process.env.INSTANCE_ID || randomUUID();

export function getRedisConfig(): RedisConnectionConfig | null {
  const redisUrl = process.env.REDIS_URL?.trim();
  if (redisUrl) {
    let parsed: URL;
    try {
      parsed = new URL(redisUrl);
    } catch {
      throw new Error("REDIS_URL must be a valid redis:// or rediss:// URL.");
    }

    if (parsed.protocol !== "redis:" && parsed.protocol !== "rediss:") {
      throw new Error("REDIS_URL must use the redis:// or rediss:// protocol.");
    }

    const dbPath = parsed.pathname.replace(/^\//, "");
    const db = dbPath ? Number.parseInt(dbPath, 10) : undefined;

    return {
      host: parsed.hostname,
      port: Number(parsed.port) || 6379,
      username: parsed.username
        ? decodeURIComponent(parsed.username)
        : undefined,
      password: parsed.password
        ? decodeURIComponent(parsed.password)
        : undefined,
      db: Number.isFinite(db) ? db : undefined,
      ...(parsed.protocol === "rediss:" ? { tls: {} } : {}),
    };
  }

  const host = process.env.REDIS_HOST?.trim();
  if (!host) return null;

  const port = Number.parseInt(process.env.REDIS_PORT ?? "6379", 10);
  const db = Number.parseInt(process.env.REDIS_DB ?? "0", 10);

  return {
    host,
    port: Number.isFinite(port) && port > 0 && port <= 65535 ? port : 6379,
    username: process.env.REDIS_USERNAME || undefined,
    password: process.env.REDIS_PASSWORD || undefined,
    db: Number.isFinite(db) && db >= 0 ? db : 0,
  };
}
