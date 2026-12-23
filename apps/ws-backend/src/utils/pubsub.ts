import "dotenv/config";
import Redis, { type RedisOptions } from "ioredis";
import { getRedisConfig, INSTANCE_ID } from "../config/Redis";
import type { Participant } from "../store";

const CHANNEL = "draft:ws:events";

export type PubSubEnvelope =
  | {
      kind: "room:event";
      origin: string;
      roomId: string;
      message: Record<string, unknown>;
      excludeSocketId?: string;
    }
  | {
      kind: "presence:sync";
      origin: string;
      roomId: string;
      participants: Participant[];
      updatedAt: number;
    }
  | {
      kind: "presence:request";
      origin: string;
      roomId: string;
    }
  | {
      kind: "room:kick";
      origin: string;
      roomId: string;
      userId: string;
    }
  | {
      kind: "room:end";
      origin: string;
      roomId: string;
    };

type EnvelopeHandler = (envelope: PubSubEnvelope) => void;

let publisher: Redis | null = null;
let subscriber: Redis | null = null;
let subscribed = false;
let handler: EnvelopeHandler | null = null;

export function setEnvelopeHandler(nextHandler: EnvelopeHandler) {
  handler = nextHandler;
}

export function isPubSubReady() {
  return Boolean(publisher && subscriber && subscribed);
}

export function initPubSub() {
  const config = getRedisConfig();
  if (!config) {
    console.log("REDIS_URL/REDIS_HOST not set; using single-instance in-memory mode.");
    return false;
  }

  const options: RedisOptions = {
    ...config,
    maxRetriesPerRequest: null,
    enableReadyCheck: true,
  };

  publisher = new Redis(options);
  subscriber = new Redis(options);

  publisher.on("error", (error) => {
    console.error("Redis publisher error:", error.message);
  });

  subscriber.on("error", (error) => {
    console.error("Redis subscriber error:", error.message);
  });

  subscriber.on("close", () => {
    subscribed = false;
  });

  subscriber.on("ready", () => {
    void subscriber
      ?.subscribe(CHANNEL)
      .then(() => {
        subscribed = true;
      })
      .catch((error: Error) => {
        console.error("Redis subscribe error:", error.message);
      });
  });

  subscriber.on("message", (channel, raw) => {
    if (channel !== CHANNEL) return;

    try {
      const envelope = JSON.parse(raw) as PubSubEnvelope;
      if (!envelope?.kind || envelope.origin === INSTANCE_ID) return;
      handler?.(envelope);
    } catch (error) {
      console.error("Invalid pub/sub message:", error);
    }
  });

  console.log(`Redis pub/sub enabled (instance ${INSTANCE_ID})`);
  return true;
}

export async function publishEnvelope(envelope: PubSubEnvelope) {
  if (!isPubSubReady() || !publisher) return false;

  try {
    await publisher.publish(CHANNEL, JSON.stringify(envelope));
    return true;
  } catch (error) {
    console.error("Redis publish error:", (error as Error).message);
    return false;
  }
}

export async function closePubSub() {
  subscribed = false;
  const clients = [publisher, subscriber].filter((client): client is Redis => Boolean(client));
  publisher = null;
  subscriber = null;

  await Promise.allSettled(
    clients.map(async (client) => {
      try {
        await client.quit();
      } catch {
        client.disconnect();
      }
    }),
  );
}
