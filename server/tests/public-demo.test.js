import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import request from "supertest";
import { createApp } from "../src/app.js";

test("public demo gives each visitor a private synthetic session and blocks registration", async () => {
  const pg = new PGlite();
  try {
    await pg.exec(await readFile(new URL("../../db/schema.sql", import.meta.url), "utf8"));
    const db = { query: async (sql, args = []) => {
      const r = await pg.query(sql, args);
      return { ...r, rowCount: r.affectedRows ?? r.rows.length };
    }};
    const app = createApp(db, { secret: "test-only-secret-longer-than-thirty-two-characters", publicDemo: true });
    const a = request.agent(app), b = request.agent(app);
    const credentials = { email: "demo@sweety.test", password: "SweetyDemo123!" };
    await a.post("/api/auth/register").send({ name: "Real Person", email: "real@example.com", password: "password123" }).expect(403);
    await a.post("/api/auth/login").send({ email: "real@example.com", password: "password123" }).expect(401);
    const aLogin = (await a.post("/api/auth/login").send(credentials).expect(200)).body;
    const bLogin = (await b.post("/api/auth/login").send(credentials).expect(200)).body;
    assert.notEqual(aLogin.user.id, bLogin.user.id);
    assert.match(aLogin.user.email, /^demo-.*@sweety\.test$/);
    const aReadings = (await a.get("/api/readings").expect(200)).body;
    const bReadings = (await b.get("/api/readings").expect(200)).body;
    assert(aReadings.total > 0);
    assert.equal(aReadings.total, bReadings.total);
    const row = aReadings.readings[0];
    await b.delete("/api/readings/" + row.id).expect(404);
    await a.delete("/api/readings/" + row.id).expect(204);
    assert.equal((await b.get("/api/readings").expect(200)).body.total, bReadings.total);
  } finally {
    await pg.close();
  }
});
