import "dotenv/config";

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  throw new Error("JWT_SECRET environment variable is required.");
}

const parsedPort = Number.parseInt(process.env.PORT ?? "8080", 10);

export const JWT_SECRET = jwtSecret;
export const PORT =
  Number.isFinite(parsedPort) && parsedPort > 0 && parsedPort <= 65535
    ? parsedPort
    : 8080;
