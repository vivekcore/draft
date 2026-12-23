import "dotenv/config";
import rateLimit from "express-rate-limit";

const parsePositiveInt = (value: string | undefined, fallback: number) => {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const parsePort = (value: string | undefined, fallback: number) => {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 && parsed <= 65535
    ? parsed
    : fallback;
};

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  throw new Error("JWT_SECRET environment variable is required.");
}

const saltRounds = Number.parseInt(process.env.SALT_ROUNDS ?? "10", 10);

export const JWT_SECRET = jwtSecret;
export const SALT_ROUNDS =
  Number.isFinite(saltRounds) && saltRounds >= 4 ? saltRounds : 10;
export const PORT = parsePort(process.env.PORT, 8000);
export const FRONTEND_URLS = (
  process.env.FRONTEND_URL || "http://localhost:4000,http://localhost:3000"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

export const limiter = rateLimit({
  windowMs: parsePositiveInt(process.env.RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
  limit: parsePositiveInt(process.env.RATE_LIMIT_MAX, 100),
  standardHeaders: "draft-8",
  legacyHeaders: false,
  ipv6Subnet: 56,
});
