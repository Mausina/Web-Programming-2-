import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import request from "supertest";
import app from "../src/app";

let mongo: MongoMemoryServer;
const agent = request.agent(app);

const credentials = { username: "evgen", email: "evgen@test.ie", password: "secret123" };

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe("auth", () => {
  it("registers a new user", async () => {
    const res = await agent.post("/api/v1/auth/register").send(credentials);
    expect(res.status).toBe(201);
    expect(res.body.passwordHash).toBeUndefined();
  });

  it("rejects an email that is already in use", async () => {
    const res = await agent.post("/api/v1/auth/register").send({ ...credentials, username: "other" });
    expect(res.status).toBe(409);
  });

  it("rejects a wrong password", async () => {
    const res = await agent.post("/api/v1/auth/login").send({ email: credentials.email, password: "wrong" });
    expect(res.status).toBe(401);
  });

  it("logs in and sets an httpOnly refresh cookie", async () => {
    const res = await agent.post("/api/v1/auth/login").send({ email: credentials.email, password: credentials.password });
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeTruthy();
    const cookie = String(res.headers["set-cookie"]);
    expect(cookie).toContain("refreshToken=");
    expect(cookie).toMatch(/HttpOnly/i);
  });

  it("refuses /me without a token", async () => {
    const res = await request(app).get("/api/v1/auth/me");
    expect(res.status).toBe(401);
  });

  it("returns the user on /me with a token", async () => {
    const login = await request(app).post("/api/v1/auth/login").send({ email: credentials.email, password: credentials.password });
    const res = await request(app).get("/api/v1/auth/me").set("Authorization", `Bearer ${login.body.accessToken}`);
    expect(res.status).toBe(200);
    expect(res.body.user.username).toBe("evgen");
  });

  it("issues a new access token from the refresh cookie", async () => {
    const res = await agent.post("/api/v1/auth/refresh");
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeTruthy();
  });

  it("refuses refresh with no cookie", async () => {
    const res = await request(app).post("/api/v1/auth/refresh");
    expect(res.status).toBe(401);
  });

  it("clears the cookie on logout", async () => {
    const res = await agent.post("/api/v1/auth/logout");
    expect(res.status).toBe(200);
    const after = await agent.post("/api/v1/auth/refresh");
    expect(after.status).toBe(401);
  });

  it("lets a logged in user create a strategy", async () => {
    const login = await request(app).post("/api/v1/auth/login").send({ email: credentials.email, password: credentials.password });
    const res = await request(app)
      .post("/api/v1/strategies")
      .set("Authorization", `Bearer ${login.body.accessToken}`)
      .send({ name: "Fast Flip", buyAmountSol: 0.5, takeProfitPct: 100, stopLossPct: 30, maxHoldMinutes: 15 });
    expect(res.status).toBe(201);
  });
});
