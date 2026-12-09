import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import path from "node:path";

const baseUrl = process.env.CINEMA_POV_BASE_URL ?? "http://127.0.0.1:3100";
const auditoriumPath = "/theatres/amb-cinemas-gachibowli/screen-1-dolby";
const outputDir = path.resolve("visual-qa/final/transition-polish");
await mkdir(outputDir, { recursive: true });

const browser = await chromium.launch({
  headless: true,
  args: ["--use-angle=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"],
});
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  recordVideo: { dir: outputDir, size: { width: 390, height: 844 } },
});
const page = await context.newPage();
const errors = [];
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text());
});
page.on("pageerror", (error) => errors.push(error.message));

await page.goto(`${baseUrl}${auditoriumPath}`, { waitUntil: "networkidle" });
await page.getByRole("heading", { name: "Seat map" }).waitFor();
await page.waitForTimeout(1300);
await page.getByRole("button", { name: /Row G, seat 10,/ }).click();
await page.waitForTimeout(100);
await page.screenshot({ path: path.join(outputDir, "selection.png") });
await page.getByRole("button", { name: "Experience POV" }).click();

for (const [name, delay] of [["bridge", 260], ["descent", 520], ["arrival", 1250]]) {
  await page.waitForTimeout(delay);
  await page.screenshot({ path: path.join(outputDir, `${name}.png`) });
}

await page.getByRole("button", { name: "Back to seat map" }).click();
await page.waitForTimeout(760);
await page.screenshot({ path: path.join(outputDir, "reverse.png") });
await page.getByRole("heading", { name: "Seat map" }).waitFor();
await page.waitForTimeout(250);
await page.screenshot({ path: path.join(outputDir, "map-restored.png") });

const video = page.video();
await page.close();
await video?.saveAs(path.join(outputDir, "mobile-spatial-roundtrip.webm"));
await context.close();

const desktopContext = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  recordVideo: { dir: outputDir, size: { width: 1440, height: 900 } },
});
const desktopPage = await desktopContext.newPage();
desktopPage.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text());
});
desktopPage.on("pageerror", (error) => errors.push(error.message));
await desktopPage.goto(`${baseUrl}${auditoriumPath}`, { waitUntil: "networkidle" });
await desktopPage.getByRole("heading", { name: "Seat map" }).waitFor();
await desktopPage.waitForTimeout(1300);
await desktopPage.getByRole("button", { name: /Row G, seat 10,/ }).click();
await desktopPage.getByRole("button", { name: "Experience POV" }).click();
await desktopPage.getByText("G10 Perspective", { exact: false }).first().waitFor();
await desktopPage.waitForTimeout(1800);
await desktopPage.getByRole("button", { name: "Next seat" }).click();
await desktopPage.waitForTimeout(900);
await desktopPage.getByRole("button", { name: "Back to seat map" }).click();
await desktopPage.getByRole("heading", { name: "Seat map" }).waitFor();
const desktopVideo = desktopPage.video();
await desktopPage.close();
await desktopVideo?.saveAs(path.join(outputDir, "desktop-spatial-roundtrip.webm"));
await desktopContext.close();
await browser.close();

if (errors.length) {
  console.error(JSON.stringify({ errors }, null, 2));
  process.exitCode = 1;
} else {
  console.log(JSON.stringify({ status: "passed", outputDir: path.relative(process.cwd(), outputDir) }, null, 2));
}
