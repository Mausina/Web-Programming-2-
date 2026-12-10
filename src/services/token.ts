import jwt, { SignOptions } from "jsonwebtoken";
import { env } from "../config/env";

export interface TokenPayload {
  sub: string;
  username: string;
  type: "access" | "refresh";
}

function sign(payload: TokenPayload, expiresIn: string): string {
  const options = { expiresIn } as SignOptions;
  return jwt.sign(payload, env.jwtSecret, options);
}

export function signAccessToken(userId: string, username: string): string {
  return sign({ sub: userId, username, type: "access" }, env.accessTokenExpires);
}

export function signRefreshToken(userId: string, username: string): string {
  return sign({ sub: userId, username, type: "refresh" }, env.refreshTokenExpires);
}

function verify(token: string, type: "access" | "refresh"): TokenPayload | null {
  try {
    const payload = jwt.verify(token, env.jwtSecret) as TokenPayload;
    if (payload.type !== type) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function verifyAccessToken(token: string): TokenPayload | null {
  return verify(token, "access");
}

export function verifyRefreshToken(token: string): TokenPayload | null {
  return verify(token, "refresh");
}
