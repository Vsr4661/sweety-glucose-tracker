import { createApp } from "./app.js";
import { createPool } from "./db.js";
import express from "express";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
const db = createPool(),
  app = createApp(db);
const dist = fileURLToPath(new URL("../../client/dist", import.meta.url));
if (existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/.*/, (req, res) => res.sendFile(dist + "/index.html"));
}
const port = Number(process.env.PORT || 4000);
await db.query("SELECT 1");
const server = app.listen(port, () =>
  console.log("Sweety running on http://localhost:" + port),
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () =>
    server.close(() => db.end().then(() => process.exit(0))),
  );
