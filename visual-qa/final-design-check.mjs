import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { expandSheet, waitForMap } from "./qa-helpers.mjs";

const baseUrl = process.env.CINEMA_POV_BASE_URL ?? "http://127.0.0.1:3100";
const auditoriumPath = "/theatres/amb-cinemas-gachibowli/screen-1-dolby";
const root = path.resolve("visual-qa/final-design");
const screenshotDir = path.join(root, "screenshots");
const resultPath = path.join(root, "results.json");
await mkdir(screenshotDir, { recursive: true });

const browser = await chromium.launch({
  headless: true,
  args: ["--use-angle=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"],
});
const results = { baseUrl, viewports: [], interactions: [], consoleErrors: [] };
const viewports = [
  { width: 320, height: 568 },
  { width: 375, height: 812 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
];

function observe(page, label) {
  page.on("pageerror", (error) => results.consoleErrors.push({ label, message: error.message }));
  page.on("console", (message) => {
    if (message.type() === "error") results.consoleErrors.push({ label, message: message.text() });
  });
}

async function bodyOverflow(page) {
  return page.evaluate(() => ({
    viewport: window.innerWidth,
    body: document.body.scrollWidth,
    document: document.documentElement.scrollWidth,
  }));
}

async function stageSeat(page, seat = "G10") {
  await page.getByRole("button", { name: new RegExp(`Row ${seat[0]}, seat ${seat.slice(1)},`) }).click();
  await page.getByRole("button", { name: "Experience POV" }).waitFor();
}

async function enterPov(page, seat = "G10") {
  await stageSeat(page, seat);
  await page.getByRole("button", { name: "Experience POV" }).click();
  await page.getByText(`${seat} Perspective`, { exact: false }).first().waitFor();
  await page.locator("canvas").waitFor({ state: "visible" });
  await page.waitForTimeout(1450);
}

for (const viewport of viewports) {
  const label = `${viewport.width}x${viewport.height}`;
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  const page = await context.newPage();
  observe(page, label);
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  const discoveryOverflow = await bodyOverflow(page);
  await page.goto(`${baseUrl}${auditoriumPath}`, { waitUntil: "networkidle" });
  await stageSeat(page);
  const selectOverflow = await bodyOverflow(page);
  await page.getByRole("button", { name: "Experience POV" }).click();
  await page.getByText("G10 Perspective", { exact: false }).first().waitFor();
  await page.locator("canvas").waitFor({ state: "visible" });
  const povOverflow = await bodyOverflow(page);
  results.viewports.push({ label, discoveryOverflow, selectOverflow, povOverflow });
  await context.close();
}

for (const { label, viewport } of [
  { label: "mobile", viewport: { width: 390, height: 844 } },
  { label: "desktop", viewport: { width: 1440, height: 900 } },
]) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  const page = await context.newPage();
  observe(page, `screenshots-${label}`);
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.screenshot({ path: path.join(screenshotDir, `${label}-discover.png`), fullPage: false });
  await page.goto(`${baseUrl}${auditoriumPath}`, { waitUntil: "networkidle" });
  await stageSeat(page);
  await page.screenshot({ path: path.join(screenshotDir, `${label}-select-G10.png`) });
  await page.getByRole("button", { name: "Experience POV" }).click();
  await page.getByText("G10 Perspective", { exact: false }).first().waitFor();
  await page.locator("canvas").waitFor({ state: "visible" });
  await page.waitForTimeout(1450);
  await page.screenshot({ path: path.join(screenshotDir, `${label}-experience-G10.png`) });
  await context.close();
}

async function check(name, execute, options = {}) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: options.reducedMotion,
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const page = await context.newPage();
  observe(page, name);
  try {
    await execute(page);
    results.interactions.push({ name, status: "passed" });
  } catch (error) {
    results.interactions.push({ name, status: "failed", error: error instanceof Error ? error.message : String(error) });
  } finally {
    await context.close();
  }
}

await check("discovery search filters real theatre data", async (page) => {
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  const searchbox = page.getByRole("searchbox", { name: "Search Hyderabad theatres" });
  await searchbox.fill("Prasads");
  const searchResults = searchbox.locator("xpath=../following-sibling::div[1]");
  await searchResults
    .locator('a[href="/theatres/prasads-multiplex-abids/screen-4-large-screen"]')
    .waitFor();
  if (
    await searchResults
      .locator('a[href="/theatres/amb-cinemas-gachibowli/screen-1-dolby"]')
      .count()
  ) {
    throw new Error("Nonmatching theatre remained visible");
  }
});

await check("staged seat, URL, free-look focus, details, share, Back", async (page) => {
  await page.goto(`${baseUrl}${auditoriumPath}`, { waitUntil: "networkidle" });
  await enterPov(page);
  if (new URL(page.url()).searchParams.get("seat") !== "G10") throw new Error("Seat URL was not written");
  await page.getByRole("button", { name: "Rotate Camera" }).click();
  if (await page.locator("canvas").evaluate((canvas) => document.activeElement !== canvas)) throw new Error("Rotate Camera did not focus free-look canvas");
  await page.keyboard.press("ArrowRight");
  await expandSheet(page);
  await page.getByRole("button", { name: "Reset view" }).first().click();
  await page.getByRole("button", { name: /geometry details/i }).click();
  await page.getByText("Geometry disclosure").waitFor();
  await page.getByRole("button", { name: "Close auditorium information" }).click();
  await page.getByRole("button", { name: "Share View" }).click();
  await page.goBack();
  await waitForMap(page);
});

await check("A/B comparison and viewpoint switching", async (page) => {
  await page.goto(`${baseUrl}${auditoriumPath}`, { waitUntil: "networkidle" });
  await enterPov(page);
  await page.getByRole("button", { name: "A/B Compare" }).click();
  await page.getByText("Choose seat B").waitFor();
  await page.getByRole("button", { name: /Row L, seat 7,/ }).click();
  await page.getByText("L7 Perspective", { exact: false }).first().waitFor();
  await page.getByRole("button", { name: /A.*G10.*Tap to preview/ }).click();
  await page.getByText("G10 Perspective", { exact: false }).first().waitFor();
});

await check("reduced motion enters and exits", async (page) => {
  await page.goto(`${baseUrl}${auditoriumPath}`, { waitUntil: "networkidle" });
  await enterPov(page);
  await page.getByRole("button", { name: "Back to seat map" }).click();
  await waitForMap(page);
}, { reducedMotion: "reduce" });

await writeFile(resultPath, `${JSON.stringify(results, null, 2)}\n`);
await browser.close();

const overflowFailures = results.viewports.filter(({ discoveryOverflow, selectOverflow, povOverflow }) =>
  [discoveryOverflow, selectOverflow, povOverflow].some((entry) => entry.body > entry.viewport || entry.document > entry.viewport),
);
if (results.consoleErrors.length || results.interactions.some((item) => item.status === "failed") || overflowFailures.length) {
  console.error(JSON.stringify({ ...results, overflowFailures }, null, 2));
  process.exitCode = 1;
} else {
  console.log(JSON.stringify({ status: "passed", screenshots: screenshotDir, viewports: results.viewports.length, interactions: results.interactions.length }, null, 2));
}
