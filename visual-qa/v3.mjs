// UI v3 verify loop: opens "/", selects Prasads Multiplex, taps K12, enters
// the POV and screenshots the three screens at 390x844 @3x (SwiftShader).
// Then composes reference | app side-by-sides into visual-qa/parity/.
// Usage: npm run qa:v3            (QA_ITER=n labels the iteration folder)
import { chromium } from "playwright";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { browserArgs, waitForMap } from "./qa-helpers.mjs";

const baseUrl = process.env.CINEMA_POV_BASE_URL ?? "http://127.0.0.1:3100";
const iteration = process.env.QA_ITER ?? "latest";
const outDir = path.resolve(`visual-qa/v3/iter-${iteration}`);
const parityDir = path.resolve("visual-qa/parity");
await mkdir(outDir, { recursive: true });
await mkdir(parityDir, { recursive: true });

const browser = await chromium.launch({ headless: true, args: browserArgs });
const errors = [];
const watch = (page, label) => {
  page.on("console", (message) => message.type() === "error" && errors.push(`${label}: ${message.text()}`));
  page.on("pageerror", (error) => errors.push(`${label}: ${error.message}`));
};

// Mobile flow
const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true });
await mobile.addInitScript(() => sessionStorage.setItem("cinema-pov-quality", JSON.stringify({ tier: "high", source: "qa" })));
const page = await mobile.newPage();
watch(page, "mobile");
await page.goto(`${baseUrl}/`, { waitUntil: "networkidle" });
await page.getByRole("heading", { name: "Know your view before you book." }).waitFor();
await page.waitForTimeout(900); // staggered entrance
await page.screenshot({ path: path.join(outDir, "landing.png") });

await page.getByRole("button", { name: /Prasads Multiplex/ }).click();
await page.getByRole("link", { name: "Discover Seat View" }).click();
await page.waitForURL(/\/theatres\/prasads-multiplex-abids\//);
await waitForMap(page);
const k12 = page.locator('[data-seat-id="K12"]');
const box = await k12.boundingBox();
if (!box) throw new Error("K12 not rendered");
await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
await page.getByRole("heading", { name: "Row K, Seat 12" }).waitFor();
await page.waitForTimeout(900); // badge pop + sightline draw + sheet spring
await page.screenshot({ path: path.join(outDir, "map.png") });

await page.getByRole("button", { name: /^Experience POV/ }).click();
await page.getByRole("heading", { name: "K12 Perspective" }).waitFor();
await page.getByRole("button", { name: /seat details for K12/ }).waitFor({ timeout: 30_000 });
await page.waitForTimeout(3500); // camera dive settles
await page.screenshot({ path: path.join(outDir, "pov.png") });
await mobile.close();

// Wide screen: same mobile UI in a centred 430px column
const wide = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const widePage = await wide.newPage();
watch(widePage, "wide");
await widePage.goto(`${baseUrl}/`, { waitUntil: "networkidle" });
await widePage.waitForTimeout(900);
await widePage.screenshot({ path: path.join(outDir, "wide-1440.png") });
const columnWidth = await widePage.evaluate(() => document.querySelector(".app-frame")?.getBoundingClientRect().width ?? 0);
await wide.close();

// Side-by-sides: reference phone crop (390 wide) | app screenshot at 1x
const toData = async (file) => `data:image/png;base64,${(await readFile(file)).toString("base64")}`;
const pairs = [
  ["landing", "design/reference/phone1@390.png"],
  ["map", "design/reference/phone2@390.png"],
  ["pov", "design/reference/phone3@390.png"],
];
const composer = await (await browser.newContext({ viewport: { width: 820, height: 900 } })).newPage();
for (const [name, ref] of pairs) {
  const html = `<body style="margin:0;background:#777;display:flex;gap:20px;padding:10px;font:12px sans-serif;color:#fff">
    <figure style="margin:0"><img src="${await toData(ref)}" style="width:390px;display:block"><figcaption>reference</figcaption></figure>
    <figure style="margin:0"><img src="${await toData(path.join(outDir, `${name}.png`))}" style="width:390px;display:block;margin-top:20px"><figcaption>app · iter ${iteration}</figcaption></figure></body>`;
  await composer.setContent(html);
  await composer.screenshot({ path: path.join(parityDir, `v3-${name}.png`), fullPage: true });
  await composer.screenshot({ path: path.join(outDir, `parity-${name}.png`), fullPage: true });
}
await browser.close();

const result = { iteration, baseUrl, columnWidth, consoleErrors: errors };
await writeFile(path.join(outDir, "results.json"), `${JSON.stringify(result, null, 2)}\n`);
console.log(JSON.stringify(result));
if (errors.length || columnWidth > 431) process.exitCode = 1;
