import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const baseUrl = process.env.CINEMA_POV_BASE_URL ?? "http://127.0.0.1:3100";
const auditoriumPath = "/theatres/amb-cinemas-gachibowli/screen-1-dolby";
const resultPath = path.resolve("visual-qa/final/results/interaction-results.json");
const browser = await chromium.launch({
  headless: true,
  args: ["--use-angle=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"],
});
const results = { checks: [], consoleErrors: [] };

async function runCheck(name, execute, options = {}) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: options.reducedMotion,
  });
  const page = await context.newPage();
  page.on("console", (message) => {
    if (message.type() === "error") results.consoleErrors.push({ check: name, message: message.text() });
  });
  page.on("pageerror", (error) => results.consoleErrors.push({ check: name, message: error.message }));
  try {
    await execute(page);
    results.checks.push({ name, status: "passed" });
  } catch (error) {
    results.checks.push({ name, status: "failed", error: error instanceof Error ? error.message : String(error) });
  } finally {
    await context.close();
  }
}

await runCheck("valid seat URL restores preview and Back returns to map", async (page) => {
  await page.goto(`${baseUrl}${auditoriumPath}?seat=G10`, { waitUntil: "networkidle" });
  await page.getByText("G10 Perspective", { exact: false }).first().waitFor();
  if (new URL(page.url()).searchParams.get("seat") !== "G10") throw new Error("Seat query was not preserved");
  await page.goBack();
  await page.getByRole("heading", { name: "Seat map" }).waitFor();
  if (new URL(page.url()).searchParams.has("seat")) throw new Error("Seat query remained after Back");
});

await runCheck("invalid seat URL fails safely", async (page) => {
  await page.goto(`${baseUrl}${auditoriumPath}?seat=ZZ99`, { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "Seat map" }).waitFor();
  if (new URL(page.url()).searchParams.has("seat")) throw new Error("Invalid seat query was not removed");
});

await runCheck("reduced motion opens and closes preview", async (page) => {
  await page.goto(`${baseUrl}${auditoriumPath}`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /Row G, seat 10,/ }).click();
  await page.getByRole("button", { name: "Experience POV" }).click();
  await page.getByText("G10 Perspective", { exact: false }).first().waitFor();
  await page.getByRole("button", { name: "Back to seat map" }).click();
  await page.getByRole("heading", { name: "Seat map" }).waitFor();
}, { reducedMotion: "reduce" });

await runCheck("A/B comparison remains interactive", async (page) => {
  await page.goto(`${baseUrl}${auditoriumPath}`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /Row G, seat 10,/ }).click();
  await page.getByRole("button", { name: "Experience POV" }).click();
  await page.getByText("G10 Perspective", { exact: false }).first().waitFor();
  await page.getByRole("button", { name: "A/B Compare", exact: true }).click();
  await page.getByRole("button", { name: /Row L, seat 7,/ }).click();
  await page.getByRole("button", { name: /B.*L7.*Tap to preview/ }).waitFor();
  await page.getByRole("button", { name: /B.*L7.*Tap to preview/ }).click();
  await page.getByText("L7 Perspective", { exact: false }).first().waitFor();
});

await mkdir(path.dirname(resultPath), { recursive: true });
await writeFile(resultPath, `${JSON.stringify(results, null, 2)}\n`);
await browser.close();

if (results.checks.some((check) => check.status === "failed") || results.consoleErrors.length > 0) {
  console.error(JSON.stringify(results, null, 2));
  process.exitCode = 1;
} else {
  console.log(JSON.stringify(results, null, 2));
}
