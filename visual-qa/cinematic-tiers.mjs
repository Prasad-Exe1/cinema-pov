// Captures the POV for G10 and A4 at each quality tier and records renderer
// draw calls plus a 120-frame render benchmark (SwiftShader, headless).
// Output (tracked): visual-qa/cinematic/{tier}-{seat}.png and results.json.
// Numbers are software-rendered; real-device performance is unverified.
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { browserArgs } from "./qa-helpers.mjs";

const baseUrl = process.env.CINEMA_POV_BASE_URL ?? "http://127.0.0.1:3100";
const auditoriumPath = "/theatres/amb-cinemas-gachibowli/screen-1-dolby";
const outDir = path.resolve("visual-qa/cinematic");
await mkdir(outDir, { recursive: true });

const tiers = ["high", "medium", "low"];
const seats = ["G10", "A4"];
// Extra run: high tier with seat sheen disabled, to judge whether sheen holds FPS.
const variants = [
  ...tiers.flatMap((tier) => seats.map((seat) => ({ tier, seat, sheen: true, label: `${tier}-${seat}` }))),
  { tier: "high", seat: "G10", sheen: false, label: "high-G10-nosheen" },
];
const browser = await chromium.launch({ headless: true, args: browserArgs });
const results = { baseUrl, renderer: "Chromium headless + SwiftShader (software WebGL)", runs: [], consoleErrors: [] };

for (const { tier, seat, sheen, label } of variants) {
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    await context.addInitScript(({ value, sheenOn }) => {
      sessionStorage.setItem("cinema-pov-quality", JSON.stringify({ tier: value, source: "qa" }));
      sessionStorage.setItem("cinema-pov-debug", "1");
      if (!sheenOn) sessionStorage.setItem("cinema-pov-sheen", "0");
    }, { value: tier, sheenOn: sheen });
    const page = await context.newPage();
    page.on("console", (message) => message.type() === "error" && results.consoleErrors.push({ tier, seat, message: message.text() }));
    page.on("pageerror", (error) => results.consoleErrors.push({ tier, seat, message: error.message }));
    await page.goto(`${baseUrl}${auditoriumPath}?seat=${seat}`, { waitUntil: "networkidle" });
    await page.getByText(`${seat} Perspective`).first().waitFor();
    await page.locator("canvas").waitFor({ state: "visible" });
    await page.waitForFunction(() => Boolean(window.__cinemaPovDebug), null, { timeout: 30_000 });
    await page.waitForTimeout(2600);
    await page.screenshot({ path: path.join(outDir, `${label}.png`) });
    const info = await page.evaluate(() => window.__cinemaPovDebug.info());
    const benchmark = await page.evaluate(() => window.__cinemaPovDebug.benchmark(120));
    const activeTier = await page.evaluate(() => window.__cinemaPovDebug.tier);
    results.runs.push({ label, tier, activeTier, seat, seatSheen: sheen, ...info, benchmark });
    console.log(
      `${label}: ${info.calls} calls, render ${benchmark.renderMs.averageMs} ms avg / ${benchmark.renderMs.p95Ms} p95, frame interval ${benchmark.frameIntervalMs.averageMs} ms avg`,
    );
    await context.close();
  }
}

await browser.close();
await writeFile(path.join(outDir, "results.json"), `${JSON.stringify(results, null, 2)}\n`);
const mismatched = results.runs.filter((run) => run.activeTier !== run.tier);
if (results.consoleErrors.length || mismatched.length) {
  console.error(JSON.stringify({ consoleErrors: results.consoleErrors, mismatched }, null, 2));
  process.exitCode = 1;
}
