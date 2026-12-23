import "dotenv/config";
import { Queue, type ConnectionOptions } from "bullmq";
import { getRedisConfig } from "./Redis";

export const BullMQConnection: ConnectionOptions = getRedisConfig() ?? {
  host: "localhost",
  port: 6379,
};

export const mainQueue = new Queue("main-queue", {
  connection: BullMQConnection,
});
