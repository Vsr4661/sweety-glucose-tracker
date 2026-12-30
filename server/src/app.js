import express from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import { seedDemo } from "./demo-data.js";
import {
  HttpError,
  SLOTS,
  today,
  validateDate,
  validateReading,
  reportRanges,
  summarize,
  sortReadings,
} from "./domain.js";

const cols = "id, to_char(date, 'YYYY-MM-DD') AS date, slot, value";
const cookieName = "sweety_session";
const publicUser = ({ id, name, email }) => ({ id, name, email });
export function createApp(db, options = {}) {
  const secret = options.secret ?? process.env.JWT_SECRET;
  if (!secret || secret.length < 32)
    throw new Error("JWT_SECRET must be at least 32 characters.");
  const currentDate = options.today || today;
  const publicDemo = options.publicDemo ?? process.env.PUBLIC_DEMO === "true";
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "16kb" }));
  const cookieOptions = {
    httpOnly: true,
    sameSite: "strict",
    secure: options.secure ?? process.env.COOKIE_SECURE === "true",
    path: "/",
    maxAge: (publicDemo ? 1 : 7) * 24 * 60 * 60 * 1000,
  };
  const session = (res, user) => {
    const token = jwt.sign({ sub: String(user.id) }, secret, {
      algorithm: "HS256",
      expiresIn: publicDemo ? "1d" : "7d",
    });
    res
      .cookie(cookieName, token, cookieOptions)
      .json({ user: publicUser(user), today: currentDate() });
  };
  async function auth(req, res, next) {
    const token = (req.headers.cookie || "")
      .split(";")
      .map((s) => s.trim())
      .find((s) => s.startsWith(cookieName + "="))
      ?.slice(cookieName.length + 1);
    if (!token) throw new HttpError(401, "Please log in to continue.");
    let payload;
    try {
      payload = jwt.verify(token, secret, { algorithms: ["HS256"] });
    } catch {
      throw new HttpError(
        401,
        "Your session has expired. Please log in again.",
      );
    }
    const { rows } = await db.query(
      "SELECT id,name,email FROM users WHERE id=$1",
      [payload.sub],
    );
    if (!rows.length) throw new HttpError(401, "Please log in to continue.");
    req.user = rows[0];
    next();
  }
  app.get("/api/health", async (req, res) => {
    await db.query("SELECT 1");
    res.json({ status: "ok" });
  });
  app.post("/api/auth/register", async (req, res) => {
    if (publicDemo) throw new HttpError(403, "This public portfolio demo uses synthetic accounts only. Select Demo login.");
    const { name, email, password } = req.body || {};
    if (typeof name !== "string" || !name.trim() || name.trim().length > 100)
      throw new HttpError(400, "Please enter a name (up to 100 characters).");
    if (
      typeof email !== "string" ||
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    )
      throw new HttpError(400, "Please enter a valid email.");
    if (
      typeof password !== "string" ||
      password.length < 8 ||
      Buffer.byteLength(password) > 72
    )
      throw new HttpError(
        400,
        "Use at least 8 characters and at most 72 bytes for your password.",
      );
    const hash = await bcrypt.hash(password, 12);
    try {
      const { rows } = await db.query(
        "INSERT INTO users(name,email,password_hash) VALUES($1,$2,$3) RETURNING id,name,email",
        [name.trim(), email.trim().toLowerCase(), hash],
      );
      res.status(201);
      session(res, rows[0]);
    } catch (err) {
      if (err.code === "23505")
        throw new HttpError(409, "An account with this email already exists.");
      throw err;
    }
  });
  app.post("/api/auth/login", async (req, res) => {
    const { email, password } = req.body || {};
    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      Buffer.byteLength(password) > 72
    )
      throw new HttpError(400, "Please enter your email and password.");
    if (publicDemo) {
      if (email.trim().toLowerCase() !== "demo@sweety.test" || password !== "SweetyDemo123!") {
        throw new HttpError(401, "Use Demo login to try the public portfolio demo.");
      }
      // Each visitor gets a new synthetic account, never the shared demo user.
      await db.query("DELETE FROM users WHERE email LIKE 'demo-%@sweety.test' AND created_at < now() - interval '1 day'");
      const demo = await seedDemo(db, { email: "demo-" + randomUUID() + "@sweety.test", password: randomUUID() });
      return session(res, { id: demo.id, name: "Alex Morgan", email: demo.email });
    }
    const { rows } = await db.query("SELECT * FROM users WHERE email=$1", [
      email.trim().toLowerCase(),
    ]);
    const user = rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash)))
      throw new HttpError(401, "Email or password is incorrect.");
    session(res, user);
  });
  app.post("/api/auth/logout", (req, res) => {
    const { maxAge, ...clearOptions } = cookieOptions;
    res.clearCookie(cookieName, clearOptions).status(204).end();
  });
  app.get("/api/auth/me", auth, (req, res) =>
    res.json({ user: req.user, today: currentDate() }),
  );
  app.use("/api/readings", auth);
  app.use("/api/reports", auth);
  const readDay = async (user, date) =>
    (
      await db.query(
        "SELECT " + cols + " FROM readings WHERE user_id=$1 AND date=$2",
        [user, date],
      )
    ).rows;
  const duplicateMessage = (slot) =>
    "You already have " +
    (slot === "morning" ? "a " : "an ") +
    SLOTS[slot] +
    " reading for this date.";
  async function ensureAvailable(user, reading, excludeId) {
    const rows = (await readDay(user, reading.date)).filter(
      (r) => r.id !== excludeId,
    );
    if (rows.length >= 4)
      throw new HttpError(409, "You can add only 4 readings per day.");
    if (rows.some((r) => r.slot === reading.slot))
      throw new HttpError(409, duplicateMessage(reading.slot));
  }
  function idOf(req) {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1 || id > 2147483647)
      throw new HttpError(404, "Reading not found.");
    return id;
  }
  app.get("/api/readings", async (req, res) => {
    const { date, page = "1", limit = "20" } = req.query;
    const p = Number(page),
      l = Number(limit);
    if (
      !Number.isSafeInteger(p) ||
      p < 1 ||
      p > 1000000 ||
      !Number.isInteger(l) ||
      l < 1 ||
      l > 100
    )
      throw new HttpError(
        400,
        "Page and limit must be valid positive numbers (limit up to 100).",
      );
    const args = [req.user.id];
    let where = "user_id=$1";
    if (date !== undefined) {
      args.push(validateDate(date, currentDate()));
      where += " AND date=$2";
    }
    const total = Number(
      (
        await db.query(
          "SELECT count(*) AS count FROM readings WHERE " + where,
          args,
        )
      ).rows[0].count,
    );
    const params = [...args, l, (p - 1) * l];
    const { rows } = await db.query(
      "SELECT " +
        cols +
        " FROM readings WHERE " +
        where +
        " ORDER BY date DESC, CASE slot WHEN 'morning' THEN 1 WHEN 'breakfast' THEN 2 WHEN 'lunch' THEN 3 ELSE 4 END LIMIT $" +
        (args.length + 1) +
        " OFFSET $" +
        (args.length + 2),
      params,
    );
    res.json({ readings: rows, total, page: p, limit: l });
  });
  app.post("/api/readings", async (req, res) => {
    const reading = validateReading(req.body, currentDate());
    await ensureAvailable(req.user.id, reading);
    try {
      const { rows } = await db.query(
        "INSERT INTO readings(user_id,date,slot,value) VALUES($1,$2,$3,$4) RETURNING " +
          cols,
        [req.user.id, reading.date, reading.slot, reading.value],
      );
      res.status(201).json(rows[0]);
    } catch (err) {
      if (err.code === "23505")
        throw new HttpError(409, duplicateMessage(reading.slot));
      throw err;
    }
  });
  app.put("/api/readings/:id", async (req, res) => {
    const id = idOf(req);
    const old = (
      await db.query("SELECT id FROM readings WHERE id=$1 AND user_id=$2", [
        id,
        req.user.id,
      ])
    ).rows[0];
    if (!old) throw new HttpError(404, "Reading not found.");
    const reading = validateReading(req.body, currentDate());
    await ensureAvailable(req.user.id, reading, id);
    try {
      const { rows } = await db.query(
        "UPDATE readings SET date=$1,slot=$2,value=$3 WHERE id=$4 AND user_id=$5 RETURNING " +
          cols,
        [reading.date, reading.slot, reading.value, id, req.user.id],
      );
      if (!rows.length) throw new HttpError(404, "Reading not found.");
      res.json(rows[0]);
    } catch (err) {
      if (err.code === "23505")
        throw new HttpError(409, duplicateMessage(reading.slot));
      throw err;
    }
  });
  app.delete("/api/readings/:id", async (req, res) => {
    const { rowCount } = await db.query(
      "DELETE FROM readings WHERE id=$1 AND user_id=$2",
      [idOf(req), req.user.id],
    );
    if (!rowCount) throw new HttpError(404, "Reading not found.");
    res.status(204).end();
  });
  app.get("/api/reports", async (req, res) => {
    const selected = validateDate(
      req.query.date || currentDate(),
      currentDate(),
    );
    const ranges = reportRanges(selected),
      result = {};
    const { rows } = await db.query(
      "SELECT " +
        cols +
        " FROM readings WHERE user_id=$1 AND date >= $2 AND date <= $3",
      [req.user.id, ranges.monthly.start, selected],
    );
    for (const [key, range] of Object.entries(ranges)) {
      const readings = sortReadings(
        rows.filter((r) => r.date >= range.start && r.date <= range.end),
      );
      result[key] = { ...range, ...summarize(readings), readings };
    }
    res.json(result);
  });
  app.use("/api", (req, res) =>
    res.status(404).json({ message: "Endpoint not found." }),
  );
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err.status >= 400 && err.status < 500)
      return res
        .status(err.status)
        .json({
          message: err instanceof HttpError ? err.message : "Invalid request.",
        });
    console.error(err);
    res
      .status(500)
      .json({ message: "Something went wrong. Please try again." });
  });
  return app;
}
