import express from "express";
import rootRouter from "./routes/index.js";
import cors from "cors";
import { errorHandler } from "./middleware/globalErrorMiddleware.js";
import { FRONTEND_URLS, PORT, limiter } from "./config.js";

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(express.json({ limit: "1mb" }));
app.use(
  cors({
    origin(origin, callback) {
      if (
        !origin ||
        FRONTEND_URLS.includes("*") ||
        FRONTEND_URLS.includes(origin)
      ) {
        callback(null, true);
        return;
      }
      callback(null, false);
    },
    credentials: true,
  }),
);

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok", service: "draft-http" });
});

app.use("/api/v1", limiter, rootRouter);
app.use(errorHandler);

const server = app.listen(PORT, "0.0.0.0", () => {
  console.log(`HTTP server listening on port ${PORT}`);
});

const shutdown = (signal: string) => {
  console.log(`${signal} received, shutting down HTTP server...`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10000).unref();
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
