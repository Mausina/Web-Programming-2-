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

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  auth = await authHeader();
  otherAuth = await authHeader("other", "other@example.com");
}, 60000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

const goodStrategy = {
  name: "Test Strategy",
  buyAmountSol: 0.5,
  takeProfitPct: 100,
  stopLossPct: 30,
  maxHoldMinutes: 15,
};

// an id that is valid but not in the database
const missingId = "64b7f0c2a1b2c3d4e5f60789";

describe("Strategies API", () => {
  let strategyId = "";

  it("POST without a token returns 401", async () => {
    const res = await request(app).post("/api/v1/strategies").send(goodStrategy);
    expect(res.status).toBe(401);
  });

  it("POST with correct data creates a strategy", async () => {
    const res = await request(app).post("/api/v1/strategies").set("Authorization", auth).send(goodStrategy);
    expect(res.status).toBe(201);
    expect(res.body.name).toBe("Test Strategy");
    expect(res.body.isActive).toBe(true);
    strategyId = res.body._id;
  });

  it("POST with bad data returns 400", async () => {
    const res = await request(app)
      .post("/api/v1/strategies")
      .set("Authorization", auth)
      .send({ name: "ab", buyAmountSol: 0, takeProfitPct: 100, stopLossPct: 150, maxHoldMinutes: 15 });
    expect(res.status).toBe(400);
  });

  it("GET without a token returns 401", async () => {
    const res = await request(app).get("/api/v1/strategies");
    expect(res.status).toBe(401);
  });

  it("GET returns all strategies", async () => {
    const res = await request(app).get("/api/v1/strategies").set("Authorization", auth);
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(1);
  });

  it("GET one returns the strategy", async () => {
    const res = await request(app).get(`/api/v1/strategies/${strategyId}`).set("Authorization", auth);
    expect(res.status).toBe(200);
    expect(res.body._id).toBe(strategyId);
  });

  it("GET one returns 404 if the strategy does not exist", async () => {
    const res = await request(app).get(`/api/v1/strategies/${missingId}`).set("Authorization", auth);
    expect(res.status).toBe(404);
  });

  it("GET one returns 400 for an invalid id", async () => {
    const res = await request(app).get("/api/v1/strategies/abc").set("Authorization", auth);
    expect(res.status).toBe(400);
  });

  it("PUT updates the strategy", async () => {
    const res = await request(app)
      .put(`/api/v1/strategies/${strategyId}`)
      .set("Authorization", auth)
      .send({ ...goodStrategy, name: "New Name" });
    expect(res.status).toBe(200);
    expect(res.body.name).toBe("New Name");
  });

  it("PUT returns 404 if the strategy does not exist", async () => {
    const res = await request(app).put(`/api/v1/strategies/${missingId}`).set("Authorization", auth).send(goodStrategy);
    expect(res.status).toBe(404);
  });

  it("PUT with bad data returns 400", async () => {
    const res = await request(app)
      .put(`/api/v1/strategies/${strategyId}`)
      .set("Authorization", auth)
      .send({ ...goodStrategy, maxHoldMinutes: 0 });
    expect(res.status).toBe(400);
  });

  it("POST takes the owner from the token and ignores an owner in the body", async () => {
    const res = await request(app)
      .post("/api/v1/strategies")
      .set("Authorization", auth)
      .send({ ...goodStrategy, name: "Owned Strategy", owner: missingId });
    expect(res.status).toBe(201);
    expect(res.body.owner).not.toBe(missingId);

    const me = await request(app).get("/api/v1/auth/me").set("Authorization", auth);
    expect(res.body.owner).toBe(me.body.user.id);
  });

  it("PUT on another user's strategy returns 403", async () => {
    const res = await request(app)
      .put(`/api/v1/strategies/${strategyId}`)
      .set("Authorization", otherAuth)
      .send({ ...goodStrategy, name: "Stolen Name" });
    expect(res.status).toBe(403);

    const check = await request(app).get(`/api/v1/strategies/${strategyId}`).set("Authorization", auth);
    expect(check.body.name).not.toBe("Stolen Name");
  });

  it("DELETE on another user's strategy returns 403", async () => {
    const res = await request(app).delete(`/api/v1/strategies/${strategyId}`).set("Authorization", otherAuth);
    expect(res.status).toBe(403);

    const check = await request(app).get(`/api/v1/strategies/${strategyId}`).set("Authorization", auth);
    expect(check.status).toBe(200);
  });

  it("DELETE deletes the strategy", async () => {
    const res = await request(app).delete(`/api/v1/strategies/${strategyId}`).set("Authorization", auth);
    expect(res.status).toBe(200);

    const check = await request(app).get(`/api/v1/strategies/${strategyId}`).set("Authorization", auth);
    expect(check.status).toBe(404);
  });

  it("DELETE returns 404 if the strategy does not exist", async () => {
    const res = await request(app).delete(`/api/v1/strategies/${missingId}`).set("Authorization", auth);
    expect(res.status).toBe(404);
  });

  it("GET hides a private strategy of another user but shows a public one", async () => {
    const theirPrivate = await request(app)
      .post("/api/v1/strategies").set("Authorization", otherAuth)
      .send({ ...goodStrategy, name: "Their Private", isPublic: false });
    const theirPublic = await request(app)
      .post("/api/v1/strategies").set("Authorization", otherAuth)
      .send({ ...goodStrategy, name: "Their Public", isPublic: true });

    const list = await request(app).get("/api/v1/strategies").set("Authorization", auth);
    const names = list.body.map((s: { name: string }) => s.name);
    expect(names).toContain("Their Public");
    expect(names).not.toContain("Their Private");

    const hidden = await request(app).get(`/api/v1/strategies/${theirPrivate.body._id}`).set("Authorization", auth);
    expect(hidden.status).toBe(404);

    const shown = await request(app).get(`/api/v1/strategies/${theirPublic.body._id}`).set("Authorization", auth);
    expect(shown.status).toBe(200);
  });
});
