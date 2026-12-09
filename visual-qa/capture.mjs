import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { expandSheet, waitForMap } from "./qa-helpers.mjs";

const label = process.argv[2] ?? "baseline";
const baseUrl = process.env.CINEMA_POV_BASE_URL ?? "http://127.0.0.1:3100";
const root = path.resolve("visual-qa", label);
const screenshotDir = path.join(root, "screenshots");
const recordingDir = path.join(root, "recordings");
const resultDir = path.join(root, "results");
const auditoriumPath = "/theatres/amb-cinemas-gachibowli/screen-1-dolby";

await Promise.all([
  mkdir(screenshotDir, { recursive: true }),
  mkdir(recordingDir, { recursive: true }),
  mkdir(resultDir, { recursive: true }),
]);

const browser = await chromium.launch({
  headless: true,
  args: [
    "--use-angle=swiftshader",
    "--enable-webgl",
    "--ignore-gpu-blocklist",
  ],
});

const viewports = {
  desktop: { width: 1440, height: 900 },
  mobile: { width: 390, height: 844 },
};

const viewpoints = [
  { name: "front-center", seat: "B6" },
  { name: "front-side", seat: "B1" },
  { name: "middle-center", seat: "G10" },
  { name: "middle-side", seat: "G1" },
  { name: "rear-center", seat: "L7" },
  { name: "rear-side", seat: "L1" },
];

const results = {
  baseUrl,
  label,
  consoleErrors: [],
  screenshots: [],
  recordings: [],
  performance: {},
};

function observePage(page, name) {
  page.on("console", (message) => {
    if (message.type() === "error") {
      results.consoleErrors.push({ page: name, message: message.text() });
    }
  });
  page.on("pageerror", (error) => {
    results.consoleErrors.push({ page: name, message: error.message });
  });
}

async function openMap(page) {
  await page.goto(`${baseUrl}${auditoriumPath}`, { waitUntil: "networkidle" });
  await waitForMap(page);
}

async function openSeat(page, seat) {
  await openMap(page);
  await page
    .getByRole("button", { name: new RegExp(`Row ${seat[0]}, seat ${seat.slice(1)},`) })
    .click();
  await page.getByRole("button", { name: "Experience POV" }).click();
  await page.getByText(`${seat} Perspective`, { exact: false }).first().waitFor();
  await page.locator("canvas").waitFor({ state: "visible" });
  await page.waitForTimeout(1750);
}

for (const [device, viewport] of Object.entries(viewports)) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  const page = await context.newPage();
  observePage(page, `${device}-map`);
  await openMap(page);
  const mapPath = path.join(screenshotDir, `${device}-overhead-map.png`);
  await page.screenshot({ path: mapPath, fullPage: true });
  results.screenshots.push(path.relative(process.cwd(), mapPath));
  await context.close();

  for (const viewpoint of viewpoints) {
    const viewpointContext = await browser.newContext({ viewport, deviceScaleFactor: 1 });
    const viewpointPage = await viewpointContext.newPage();
    observePage(viewpointPage, `${device}-${viewpoint.name}`);
    await openSeat(viewpointPage, viewpoint.seat);
    const screenshotPath = path.join(
      screenshotDir,
      `${device}-${viewpoint.name}-${viewpoint.seat}.png`,
    );
    await viewpointPage.screenshot({ path: screenshotPath });
    results.screenshots.push(path.relative(process.cwd(), screenshotPath));
    await viewpointContext.close();
  }
}

async function recordTransition(name, run) {
  const context = await browser.newContext({
    viewport: viewports.mobile,
    deviceScaleFactor: 1,
    recordVideo: { dir: recordingDir, size: viewports.mobile },
  });
  const page = await context.newPage();
  observePage(page, `recording-${name}`);
  await run(page);
  const video = page.video();
  await page.close();
  const output = path.join(recordingDir, `${name}.webm`);
  await video?.saveAs(output);
  await context.close();
  results.recordings.push(path.relative(process.cwd(), output));
}

async function beginFrameMeasurement(page, durationMs) {
  await page.evaluate((duration) => {
    window.__cinemaPovFrameMeasurement = new Promise((resolve) => {
      const timestamps = [];
      const startedAt = performance.now();
      function frame(timestamp) {
        timestamps.push(timestamp);
        if (timestamp - startedAt < duration) requestAnimationFrame(frame);
        else resolve(timestamps);
      }
      requestAnimationFrame(frame);
    });
  }, durationMs);
}

async function finishFrameMeasurement(page) {
  return page.evaluate(async () => {
    const timestamps = await window.__cinemaPovFrameMeasurement;
    const intervals = timestamps.slice(1).map((value, index) => value - timestamps[index]);
    intervals.sort((a, b) => a - b);
    const percentile = (value) => intervals[Math.min(intervals.length - 1, Math.floor(intervals.length * value))] ?? 0;
    return {
      frames: timestamps.length,
      medianMs: Number(percentile(0.5).toFixed(2)),
      p95Ms: Number(percentile(0.95).toFixed(2)),
      maxMs: Number((intervals.at(-1) ?? 0).toFixed(2)),
      over20ms: intervals.filter((value) => value > 20).length,
      over34ms: intervals.filter((value) => value > 34).length,
    };
  });
}

await recordTransition("mobile-map-to-pov", async (page) => {
  await openMap(page);
  await page.waitForTimeout(500);
  await beginFrameMeasurement(page, 1800);
  await page.getByRole("button", { name: /Row G, seat 10,/ }).click();
  await page.getByRole("button", { name: "Experience POV" }).click();
  results.performance.mapToPov = await finishFrameMeasurement(page);
  await page.waitForTimeout(450);
});

await recordTransition("mobile-pov-to-another-seat", async (page) => {
  await openSeat(page, "G10");
  await expandSheet(page);
  await page.waitForTimeout(350);
  await beginFrameMeasurement(page, 1000);
  await page.getByRole("button", { name: "Next seat" }).click();
  results.performance.seatSwitch = await finishFrameMeasurement(page);
  await page.waitForTimeout(350);
});

await recordTransition("mobile-pov-to-map", async (page) => {
  await openSeat(page, "G10");
  await page.waitForTimeout(350);
  await beginFrameMeasurement(page, 1600);
  await page.getByRole("button", { name: "Back to seat map" }).click();
  results.performance.povToMap = await finishFrameMeasurement(page);
  await page.waitForTimeout(300);
});

await writeFile(
  path.join(resultDir, "capture-results.json"),
  `${JSON.stringify(results, null, 2)}\n`,
);
await browser.close();

console.log(JSON.stringify(results, null, 2));
