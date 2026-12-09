import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().int().positive(),
  NODE_ENV: z.enum(["development", "test", "production"]),
  MONGODB_URI: z.string().min(1, "MONGODB_URI is required"),
  JWT_SECRET: z.string().min(16, "JWT_SECRET must be at least 16 characters"),
  ACCESS_TOKEN_EXPIRES: z.string().default("15m"),
  REFRESH_TOKEN_EXPIRES: z.string().default("7d"),
  CLIENT_ORIGIN: z.string().default("http://localhost:4200"),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error("Environment validation failed");
  console.error(z.prettifyError(result.error));
  process.exit(1);
}

export const env = {
  port: result.data.PORT,
  nodeEnv: result.data.NODE_ENV,
  mongoURI: result.data.MONGODB_URI,
  jwtSecret: result.data.JWT_SECRET,
  accessTokenExpires: result.data.ACCESS_TOKEN_EXPIRES,
  refreshTokenExpires: result.data.REFRESH_TOKEN_EXPIRES,
  clientOrigin: result.data.CLIENT_ORIGIN,
};
