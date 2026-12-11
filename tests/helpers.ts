import request from "supertest";
import app from "../src/app";

// registers a user, logs in and returns the value for the Authorization header
export async function authHeader(username = "tester", email = "tester@example.com"): Promise<string> {
  const password = "secret123";
  await request(app).post("/api/v1/auth/register").send({ username, email, password });
  const login = await request(app).post("/api/v1/auth/login").send({ email, password });
  return `Bearer ${login.body.accessToken}`;
}
