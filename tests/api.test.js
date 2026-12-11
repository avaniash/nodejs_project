import "dotenv/config";
import { describe, it, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../src/app.js";
import { pool } from "../src/config/db.js";

const unique = Date.now();
const orgEmail = `test.org.${unique}@eventease.dev`;
const attEmail1 = `test.att1.${unique}@eventease.dev`;
const attEmail2 = `test.att2.${unique}@eventease.dev`;

let orgToken = "";
let attToken1 = "";
let attToken2 = "";
let createdEventId = null;

after(async () => {
  if (createdEventId) {
    await pool.query("DELETE FROM events WHERE id = $1", [createdEventId]);
  }
  await pool.query("DELETE FROM users WHERE email IN ($1, $2, $3)", [
    orgEmail,
    attEmail1,
    attEmail2,
  ]);
  await pool.end();
});

describe("EventEase API Integration Tests", () => {
  it("GET /health returns 200, DB status, and Helmet security headers", async () => {
    const res = await request(app).get("/health");
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.database, "connected");
    assert.equal(res.headers["x-content-type-options"], "nosniff");
    assert.equal(res.headers["x-powered-by"], undefined);
  });

  it("POST /api/v1/auth/register rejects invalid Zod payloads with 400", async () => {
    const res = await request(app).post("/api/v1/auth/register").send({
      name: "A",
      email: "not-an-email",
      password: "123",
    });
    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, "VALIDATION_ERROR");
  });

  it("registers organizer and attendees, enforces RBAC, and prevents overbooking", async () => {
    // 1. Register organizer
    const orgRes = await request(app).post("/api/v1/auth/register").send({
      name: "Test Organizer",
      email: orgEmail,
      password: "StrongPassword123!",
      role: "organizer",
    });
    assert.equal(orgRes.status, 201);
    orgToken = orgRes.body.data.token;
    assert.ok(orgToken);

    // 2. Register two attendees
    const att1Res = await request(app).post("/api/v1/auth/register").send({
      name: "Test Attendee One",
      email: attEmail1,
      password: "StrongPassword123!",
      role: "attendee",
    });
    assert.equal(att1Res.status, 201);
    attToken1 = att1Res.body.data.token;

    const att2Res = await request(app).post("/api/v1/auth/register").send({
      name: "Test Attendee Two",
      email: attEmail2,
      password: "StrongPassword123!",
      role: "attendee",
    });
    assert.equal(att2Res.status, 201);
    attToken2 = att2Res.body.data.token;

    // 3. Attendee cannot create an event (403 Forbidden)
    const forbiddenCreate = await request(app)
      .post("/api/v1/events")
      .set("Authorization", `Bearer ${attToken1}`)
      .send({
        title: "Blocked Event",
        category: "tech",
        location: "Online",
        startsAt: "2027-06-01T10:00:00Z",
        capacity: 5,
      });
    assert.equal(forbiddenCreate.status, 403);

    // 4. Organizer creates a 1-seat event
    const createRes = await request(app)
      .post("/api/v1/events")
      .set("Authorization", `Bearer ${orgToken}`)
      .send({
        title: "Production Readiness Lab",
        description: "End-to-end test event",
        category: "tech",
        location: "Online",
        startsAt: "2027-06-01T10:00:00Z",
        capacity: 1,
      });
    assert.equal(createRes.status, 201);
    createdEventId = createRes.body.data.id;

    // 5. Attendee 1 takes the only seat (201)
    const reg1 = await request(app)
      .post(`/api/v1/events/${createdEventId}/register`)
      .set("Authorization", `Bearer ${attToken1}`);
    assert.equal(reg1.status, 201);
    assert.equal(reg1.body.data.status, "confirmed");

    // 6. Attendee 2 is blocked by transaction capacity check (409 EVENT_FULL)
    const reg2 = await request(app)
      .post(`/api/v1/events/${createdEventId}/register`)
      .set("Authorization", `Bearer ${attToken2}`);
    assert.equal(reg2.status, 409);
    assert.equal(reg2.body.error.code, "EVENT_FULL");

    // 7. Organizer owner can view attendee list without password hashes
    const attendeesRes = await request(app)
      .get(`/api/v1/events/${createdEventId}/registrations`)
      .set("Authorization", `Bearer ${orgToken}`);
    assert.equal(attendeesRes.status, 200);
    assert.equal(attendeesRes.body.count, 1);
    assert.equal(attendeesRes.body.data.attendees[0].attendee.email, attEmail1);
    assert.equal(
      "password_hash" in attendeesRes.body.data.attendees[0].attendee,
      false
    );

    // 8. Attendee or another organizer cannot view attendee list (403 FORBIDDEN)
    const attForbidden = await request(app)
      .get(`/api/v1/events/${createdEventId}/registrations`)
      .set("Authorization", `Bearer ${attToken1}`);
    assert.equal(attForbidden.status, 403);

    const otherOrgForbidden = await request(app)
      .get("/api/v1/events/1/registrations")
      .set("Authorization", `Bearer ${orgToken}`);
    assert.equal(otherOrgForbidden.status, 403);
  });

  it("rotates refresh tokens, blocks token reuse, and revokes on logout", async () => {
    // 1. Login gives access token + refreshToken
    const loginRes = await request(app).post("/api/v1/auth/login").send({
      email: orgEmail,
      password: "StrongPassword123!",
    });
    assert.equal(loginRes.status, 200);
    const firstRefresh = loginRes.body.data.refreshToken;
    assert.ok(firstRefresh);

    // 2. Rotate refresh token -> returns new access + new refresh token
    const refreshRes = await request(app).post("/api/v1/auth/refresh").send({
      refreshToken: firstRefresh,
    });
    assert.equal(refreshRes.status, 200);
    const secondRefresh = refreshRes.body.data.refreshToken;
    assert.ok(secondRefresh);
    assert.notEqual(secondRefresh, firstRefresh);

    // 3. Replaying old refresh token triggers reuse detection (401)
    const reuseRes = await request(app).post("/api/v1/auth/refresh").send({
      refreshToken: firstRefresh,
    });
    assert.equal(reuseRes.status, 401);
    assert.equal(reuseRes.body.error.code, "REFRESH_TOKEN_REUSED");

    // 4. Reuse detection also invalidated the active rotated token
    const invalidatedRes = await request(app).post("/api/v1/auth/refresh").send({
      refreshToken: secondRefresh,
    });
    assert.equal(invalidatedRes.status, 401);

    // 5. Fresh login + logout revokes the refresh token
    const login2 = await request(app).post("/api/v1/auth/login").send({
      email: orgEmail,
      password: "StrongPassword123!",
    });
    const activeRefresh = login2.body.data.refreshToken;

    const logoutRes = await request(app).post("/api/v1/auth/logout").send({
      refreshToken: activeRefresh,
    });
    assert.equal(logoutRes.status, 200);

    const afterLogoutRefresh = await request(app)
      .post("/api/v1/auth/refresh")
      .send({ refreshToken: activeRefresh });
    assert.equal(afterLogoutRefresh.status, 401);
  });
});
