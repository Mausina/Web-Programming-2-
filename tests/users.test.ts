import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import app from "../src/app";
import { authHeader } from "./helpers";

// the tests use a database in memory so they don't change the real data
let mongoServer: MongoMemoryServer;
let auth = "";
let otherAuth = "";
let userId = "";
let otherUserId = "";

const goodUser = {
  username: "sniper_joe",
  email: "joe@example.com",
  password: "secret123",
};

async function currentUserId(token: string): Promise<string> {
  const res = await request(app).get("/api/v1/auth/me").set("Authorization", token);
  return res.body.user.id;
}

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());

  // users are created through the auth routes now
  auth = await authHeader(goodUser.username, goodUser.email);
  otherAuth = await authHeader("second_user", "second@example.com");
  userId = await currentUserId(auth);
  otherUserId = await currentUserId(otherAuth);
}, 60000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe("Users API", () => {
  it("GET without a token returns 401", async () => {
    const res = await request(app).get("/api/v1/users");
    expect(res.status).toBe(401);
  });

  it("GET returns all users without the password hash", async () => {
    const res = await request(app).get("/api/v1/users").set("Authorization", auth);
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(2);
    expect(res.body[0].passwordHash).toBeUndefined();
  });

  it("GET one returns the user", async () => {
    const res = await request(app).get(`/api/v1/users/${userId}`).set("Authorization", auth);
    expect(res.status).toBe(200);
    expect(res.body._id).toBe(userId);
    expect(res.body.email).toBe(goodUser.email);
  });

  it("GET one returns 404 if the user does not exist", async () => {
    const res = await request(app)
      .get("/api/v1/users/64b7f0c2a1b2c3d4e5f60789")
      .set("Authorization", auth);
    expect(res.status).toBe(404);
  });

  it("GET one returns 400 for an invalid id", async () => {
    const res = await request(app).get("/api/v1/users/abc").set("Authorization", auth);
    expect(res.status).toBe(400);
  });

  it("DELETE another user's account returns 403", async () => {
    const res = await request(app).delete(`/api/v1/users/${otherUserId}`).set("Authorization", auth);
    expect(res.status).toBe(403);

    const check = await request(app).get(`/api/v1/users/${otherUserId}`).set("Authorization", otherAuth);
    expect(check.status).toBe(200);
  });

  it("DELETE deletes your own account", async () => {
    const res = await request(app).delete(`/api/v1/users/${userId}`).set("Authorization", auth);
    expect(res.status).toBe(200);

    const check = await request(app).get(`/api/v1/users/${userId}`).set("Authorization", otherAuth);
    expect(check.status).toBe(404);
  });
});
