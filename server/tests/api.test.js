import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import bcrypt from "bcrypt";
import request from "supertest";
import { createApp } from "../src/app.js";
let pg, app, alice, bob, first;
const current = "2026-10-15";
const reading = (slot = "morning", value = 100, date = current) => ({
  slot,
  value,
  date,
});
before(async () => {
  pg = new PGlite();
  await pg.exec(
    await readFile(new URL("../../db/schema.sql", import.meta.url), "utf8"),
  );
  const db = {
    query: async (sql, args = []) => {
      const r = await pg.query(sql, args);
      return { ...r, rowCount: r.affectedRows ?? r.rows.length };
    },
  };
  app = createApp(db, {
    secret: "test-only-secret-longer-than-thirty-two-characters",
    today: () => current,
  });
  alice = request.agent(app);
  bob = request.agent(app);
});
after(async () => {
  await pg?.close();
});
test("register, password hash, duplicate email, login and session protection", async () => {
  await request(app).get("/api/readings").expect(401);
  await alice
    .post("/api/auth/register")
    .send({
      name: "Alice",
      email: "alice@example.test",
      password: "password123",
    })
    .expect(201);
  const hash = (
    await pg.query(
      "SELECT password_hash FROM users WHERE email='alice@example.test'",
    )
  ).rows[0].password_hash;
  assert.notEqual(hash, "password123");
  assert.equal(await bcrypt.compare("password123", hash), true);
  await bob
    .post("/api/auth/register")
    .send({ name: "Bob", email: "bob@example.test", password: "password123" })
    .expect(201);
  await request(app)
    .post("/api/auth/register")
    .send({
      name: "Again",
      email: "ALICE@example.test",
      password: "password123",
    })
    .expect(409);
  await request(app)
    .post("/api/auth/login")
    .send({ email: "alice@example.test", password: "wrong" })
    .expect(401);
  await alice.post("/api/auth/logout").expect(204);
  await alice.get("/api/auth/me").expect(401);
  await alice
    .post("/api/auth/login")
    .send({ email: "alice@example.test", password: "password123" })
    .expect(200);
});
test("create rejects malformed values, future dates, duplicate slots and fifth reading", async () => {
  await alice.post("/api/readings").send(reading("morning", 39)).expect(400);
  await alice
    .post("/api/readings")
    .send(reading("morning", 100, "2026-10-16"))
    .expect(400);
  await alice
    .post("/api/readings")
    .send({ ...reading(), value: null })
    .expect(400);
  first = (await alice.post("/api/readings").send(reading()).expect(201)).body;
  await alice.post("/api/readings").send(reading()).expect(409);
  for (const slot of ["breakfast", "lunch", "dinner"])
    await alice.post("/api/readings").send(reading(slot, 120)).expect(201);
  const fifth = await alice
    .post("/api/readings")
    .send(reading("breakfast"))
    .expect(409);
  assert.match(fifth.body.message, /only 4/);
});
test("readings, reports, and mutations are isolated to the signed-in user", async () => {
  assert.equal((await bob.get("/api/readings").expect(200)).body.total, 0);
  await bob
    .put("/api/readings/" + first.id)
    .send(reading())
    .expect(404);
  await bob.delete("/api/readings/" + first.id).expect(404);
  assert.equal(
    (await bob.get("/api/reports?date=" + current).expect(200)).body.daily
      .count,
    0,
  );
  await bob.post("/api/readings").send(reading()).expect(201);
});
test("edits existing slot and checks report ranges with exact statistics", async () => {
  await alice
    .put("/api/readings/" + first.id)
    .send(reading("morning", 110))
    .expect(200);
  await alice
    .post("/api/readings")
    .send(reading("morning", 150, "2026-10-01"))
    .expect(201);
  await alice
    .post("/api/readings")
    .send(reading("morning", 99, "2026-09-30"))
    .expect(201);
  await alice
    .post("/api/readings")
    .send(reading("morning", 500, "2026-08-31"))
    .expect(201);
  const r = (await alice.get("/api/reports?date=" + current).expect(200)).body;
  assert.deepEqual(
    [r.daily.count, r.daily.lowest, r.daily.highest, r.daily.average],
    [4, 110, 120, 117.5],
  );
  assert.equal(r.daily.readings[0].slot, "morning");
  assert.deepEqual([r.monthToDate.count, r.monthToDate.average], [5, 124]);
  assert.deepEqual([r.monthly.count, r.monthly.average], [1, 99]);
  const empty = (await alice.get("/api/reports?date=2026-09-15").expect(200))
    .body.daily;
  assert.equal(empty.count, 0);
  assert.equal(empty.average, null);
});
test("pagination and deletion update count and reports", async () => {
  const result = (await alice.get("/api/readings?page=2&limit=2").expect(200))
    .body;
  assert.equal(result.total, 7);
  assert.equal(result.readings.length, 2);
  await alice.get("/api/readings?page=0").expect(400);
  await alice.delete("/api/readings/" + first.id).expect(204);
  await alice.delete("/api/readings/" + first.id).expect(404);
  assert.equal(
    (await alice.get("/api/reports?date=" + current).expect(200)).body.daily
      .count,
    3,
  );
});
test("database itself rejects invalid slot, value and duplicate reading", async () => {
  const id = (
    await pg.query("SELECT id FROM users WHERE email='bob@example.test'")
  ).rows[0].id;
  for (const [slot, value] of [
    ["morning", 100],
    ["invalid", 100],
    ["lunch", 900],
  ]) {
    await assert.rejects(() =>
      pg.query(
        "INSERT INTO readings(user_id,date,slot,value) VALUES($1,$2,$3,$4)",
        [id, current, slot, value],
      ),
    );
  }
});
