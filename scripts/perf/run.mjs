import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { performance } from "node:perf_hooks";
import assert from "node:assert/strict";
import { start, reset, origin, email, password, calls } from "./fixture.mjs";
const base = "http://127.0.0.1:48732";
const service = await start();
const app = spawn(
  process.execPath,
  [
    "node_modules/next/dist/bin/next",
    "start",
    "-H",
    "127.0.0.1",
    "-p",
    "48732",
  ],
  {
    env: {
      ...process.env,
      NEXT_PUBLIC_SUPABASE_URL: origin,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "isolated-local-fixture",
    },
    stdio: "ignore",
  },
);
let browser;
try {
  for (let i = 0; i < 80; i++) {
    try {
      if ((await fetch(base + "/admin/login")).ok) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  browser = await chromium.launch();
  const page = await browser.newPage();
  page.setDefaultTimeout(15000);
  let requests = 0;
  page.on("request", () => requests++);
  page.on("pageerror", (e) => console.error("Browser exception:", e.message));
  const results = {};
  async function measure(label, action) {
    calls.length = 0;
    const before = requests,
      t = performance.now();
    await action();
    const sample = {
      ms: Math.round(performance.now() - t),
      http: requests - before,
      service: calls.length,
    };
    (results[label] ??= []).push(sample);
  }
  for (const [studies, media] of [
    [10, 100],
    [25, 500],
    [50, 1000],
    [100, 1000],
  ]) {
    reset(studies, media);
    if (studies === 10) {
      await page.goto(base + "/admin/login");
      await page.getByLabel("Email", { exact: true }).fill(email);
      await page.getByLabel("Password").fill(password);
      await measure("login", async () => {
        await page.getByRole("button", { name: "Sign in" }).click();
        await page
          .getByText("Published case studies", { exact: true })
          .waitFor();
      });
    }
    for (let run = 0; run < 3; run++) {
      for (const [tab, name, ready] of [
        ["studies", "Case studies", "Create case study"],
        ["media", "Media", "Upload privately"],
        ["site", "Site content", "Save and publish"],
        ["overview", "Overview", "Published case studies"],
      ]) {
        await measure(studies + "/" + media + " " + tab, async () => {
          await page
            .getByRole("navigation", { name: "CMS", exact: true })
            .getByRole("link", { name, exact: true })
            .click();
          await page
            .getByRole("heading", { name, exact: true })
            .first()
            .waitFor();
          await page.getByText(ready, { exact: true }).first().waitFor();
        });
      }
    }
    if (studies === 10) {
      await page
        .getByRole("link", { name: "Case studies", exact: true })
        .click();
      await measure("open editor", async () => {
        await page
          .getByRole("link", { name: /Project 0/ })
          .first()
          .click();
        await page.getByLabel("Title", { exact: true }).first().waitFor();
      });
      await measure("edit title", async () => {
        await page
          .getByLabel("Title", { exact: true })
          .first()
          .pressSequentially("test", { delay: 0 });
      });
      await measure("save private draft", async () => {
        await page.getByRole("button", { name: "Save private draft" }).click();
        await page.getByText("Private draft saved", { exact: true }).waitFor();
      });
      await measure("publish fixture", async () => {
        await page
          .getByRole("button", { name: "Save case study", exact: true })
          .click();
        await page.getByText("Changes saved.", { exact: true }).waitFor();
      });
    }
  }
  for (const [operation, values] of Object.entries(results)) {
    values.sort((a, b) => a.ms - b.ms);
    console.log(
      JSON.stringify({
        operation,
        median: values[Math.floor(values.length / 2)],
        max: values.at(-1),
        n: values.length,
      }),
    );
  }
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Performance.enable");
  const nav = page.getByRole("navigation", { name: "CMS", exact: true });
  const go = async (name) => {
    await nav.getByRole("link", { name, exact: true }).click();
    await page.getByRole("heading", { name, exact: true }).first().waitFor();
  };
  await go("Media");
  assert.equal(
    await page.getByRole("button", { name: "Make public" }).count(),
    24,
  );
  await page.getByRole("link", { name: "Next page" }).click();
  await page.getByText("Document 24.pdf · Private", { exact: true }).waitFor();
  await page.getByLabel("Search", { exact: true }).fill("999");
  const docTime = await page.evaluate(() => performance.timeOrigin);
  await page.getByRole("button", { name: "Apply", exact: true }).click();
  await page.getByText("Document 999.pdf · Private", { exact: true }).waitFor();
  assert.equal(
    await page.getByRole("button", { name: "Make public" }).count(),
    1,
  );
  assert.equal(await page.evaluate(() => performance.timeOrigin), docTime);
  await go("Inquiries");
  await page.getByText("No inquiries yet.").waitFor();
  await go("Site content");
  await page.getByRole("link", { name: "Booking and résumé" }).click();
  await page.getByRole("button", { name: /save/i }).first().waitFor();
  await go("Case studies");
  await page
    .getByRole("link", { name: /Project 0/ })
    .first()
    .click();
  await page.getByRole("button", { name: "Choose from Media" }).first().click();
  await page.getByRole("dialog").waitFor();
  await page
    .getByRole("button", { name: "Close", exact: true })
    .first()
    .click();
  await cdp.send("HeapProfiler.collectGarbage");
  const metrics = () =>
    cdp
      .send("Performance.getMetrics")
      .then((r) => Object.fromEntries(r.metrics.map((m) => [m.name, m.value])));
  const memStart = await metrics();
  for (let i = 0; i < 6; i++) {
    await go("Media");
    await go("Overview");
  }
  await cdp.send("HeapProfiler.collectGarbage");
  const memEnd = await metrics();
  console.log(
    JSON.stringify({
      navigationCycles: 6,
      beforeHeapBytes: memStart.JSHeapUsedSize,
      afterHeapBytes: memEnd.JSHeapUsedSize,
      scriptSeconds: memEnd.ScriptDuration - memStart.ScriptDuration,
    }),
  );
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.getByRole("button", { name: "Sign in" }).waitFor();
  await page.goto(base + "/admin?tab=inquiries");
  await page.getByRole("button", { name: "Sign in" }).waitFor();
  assert.ok(results["publish fixture"]);
} finally {
  await browser?.close();
  app.kill();
  service.closeAllConnections();
  service.close();
}
