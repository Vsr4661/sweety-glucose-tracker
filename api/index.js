// Vercel's frontend and Express API share a domain so session cookies remain secure.
import { createApp } from "../server/src/app.js";
import { createPool } from "../server/src/db.js";

let app;
export default function handler(req, res) {
  if (!app) app = createApp(createPool(), { secure: true, publicDemo: true });
  const url = new URL(req.url, "https://sweety.invalid");
  const path = url.searchParams.get("__sweetyPath");
  if (path !== null) {
    url.pathname = "/api/" + path.replace(/^\/+/, "");
    url.searchParams.delete("__sweetyPath");
    req.url = url.pathname + url.search;
  }
  res.setHeader("Cache-Control", "private, no-store");
  return app(req, res);
}
