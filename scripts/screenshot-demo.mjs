import { PGlite } from "@electric-sql/pglite";
import { readFile, mkdir } from "node:fs/promises";
import express from "express";
import { chromium } from "playwright";
import { createApp } from "../server/src/app.js";
import { seedDemo } from "../server/src/demo-data.js";
const db = new PGlite();
await db.exec(
  await readFile(new URL("../db/schema.sql", import.meta.url), "utf8"),
);
await seedDemo(db);
const adapter = {
  query: async (sql, args = []) => {
    const r = await db.query(sql, args);
    return { ...r, rowCount: r.affectedRows ?? r.rows.length };
  },
};
const app = createApp(adapter, {
  secret: "demo-only-not-for-production-secret-45678890",
});
app.use(express.static("client/dist"));
const server = app.listen(0);
const base = "http://localhost:" + server.address().port;
let browser;
try {
  browser = await chromium.launch({
    headless: true,
    ...(process.env.CHROMIUM_PATH
      ? { executablePath: process.env.CHROMIUM_PATH }
      : {}),
    args: ["--no-sandbox"],
  });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1050 },
    deviceScaleFactor: 1,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await mkdir("docs/screenshots", { recursive: true });
  await page.goto(base);
  await page.getByRole("heading", { name: "Welcome back" }).waitFor();
  await page.screenshot({
    path: "docs/screenshots/01-login.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Demo login" }).click();
  await page.getByRole("heading", { name: "Hello, Alex." }).waitFor();
  await page.getByText("3 of 4 readings logged").waitFor();
  await page.screenshot({
    path: "docs/screenshots/02-dashboard.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Add reading", exact: true }).click();
  await page.getByRole("dialog").waitFor();
  await page.getByRole("radio", { name: "After dinner" }).check();
  await page.getByRole("spinbutton").fill("155");
  await page.screenshot({
    path: "docs/screenshots/03-add-reading.png",
    fullPage: false,
  });
  await page.getByRole("button", { name: "Save reading" }).click();
  await page.getByText("4 of 4 readings logged").waitFor();
  await page.getByRole("button", { name: "Dismiss notification" }).click();
  await page.getByRole("button", { name: "Reports", exact: true }).click();
  await page.getByRole("heading", { name: "Month-to-date report" }).waitFor();
  await page.screenshot({
    path: "docs/screenshots/04-month-to-date-report.png",
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Previous month", exact: true })
    .click();
  await page
    .getByRole("heading", { name: "Monthly report", exact: true })
    .waitFor();
  await page.screenshot({
    path: "docs/screenshots/06-previous-month-report.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Daily", exact: true }).click();
  await page
    .getByRole("heading", { name: "Daily report", exact: true })
    .waitFor();
  await page.getByRole("button", { name: "Edit After dinner" }).click();
  await page.getByRole("spinbutton").fill("145");
  await page.getByRole("button", { name: "Save reading" }).click();
  await page.getByRole("button", { name: "Delete After dinner" }).click();
  await page
    .getByRole("button", { name: "Delete reading", exact: true })
    .click();
  await page
    .getByRole("status")
    .filter({ hasText: "Reading deleted." })
    .waitFor();
  await page.getByRole("button", { name: "Overview", exact: true }).click();
  await page.getByText("3 of 4 readings logged").waitFor();
  await page.getByRole("button", { name: "Dismiss notification" }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("heading", { name: "Hello, Alex." }).waitFor();
  await page.screenshot({
    path: "docs/screenshots/05-mobile.png",
    fullPage: false,
  });
  await page.getByRole("button", { name: "Sign out" }).click();
  await page
    .getByRole("button", { name: "Create account", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Name", exact: true })
    .fill("New Patient");
  await page
    .getByRole("textbox", { name: "Email address" })
    .fill("new@example.test");
  await page.getByLabel("Password", { exact: true }).fill("test-password-123");
  await page
    .getByRole("button", { name: "Create account", exact: true })
    .click();
  await page.getByText("0 of 4 readings logged").waitFor();
  await page
    .getByRole("button", { name: "Add reading", exact: true })
    .first()
    .click();
  await page.getByRole("button", { name: "Save reading" }).click();
  await page
    .getByRole("alert")
    .filter({ hasText: "Please enter a glucose value." })
    .waitFor();
  if (errors.length) throw new Error(errors.join("\n"));
  console.log(
    "Browser smoke test passed: login, add, report, edit, delete and responsive dashboard.",
  );
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
  await db.close();
}
