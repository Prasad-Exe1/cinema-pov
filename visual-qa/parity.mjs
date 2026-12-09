// Captures the three primary mobile screens at 390x844 and composes each one
// next to the matching phone from "CinemaPOV Ref.jpg".
// Output (tracked in git): visual-qa/parity/
//   app-discover.png, app-select.png, app-pov.png    raw app screens (@2x)
//   parity-discover.png, parity-select.png, parity-pov.png, parity-all.png
import { chromium } from "playwright";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { browserArgs } from "./qa-helpers.mjs";

const baseUrl = process.env.CINEMA_POV_BASE_URL ?? "http://127.0.0.1:3100";
// Mirrors the reference: Prasads, Row K Seat 12.
const auditoriumPath = "/theatres/prasads-multiplex-abids/screen-4-large-screen";
const seat = "K12";
const outDir = path.resolve("visual-qa/parity");
await mkdir(outDir, { recursive: true });

// Screen areas of the three phones inside the 1536x2752 reference bitmap.
const referenceCrops = {
  discover: { x: 80, y: 930, width: 417, height: 930 },
  select: { x: 560, y: 921, width: 415, height: 920 },
  pov: { x: 1044, y: 930, width: 414, height: 930 },
};

const browser = await chromium.launch({ headless: true, args: browserArgs });
const errors = [];
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await context.newPage();
page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
page.on("pageerror", (error) => errors.push(error.message));

await page.goto(baseUrl, { waitUntil: "networkidle" });
await page.screenshot({ path: path.join(outDir, "app-discover.png") });

await page.goto(`${baseUrl}${auditoriumPath}`, { waitUntil: "networkidle" });
await page.getByRole("button", { name: new RegExp(`Row ${seat[0]}, seat ${seat.slice(1)},`) }).click();
await page.waitForTimeout(900);
await page.screenshot({ path: path.join(outDir, "app-select.png") });

await page.getByRole("button", { name: "Experience POV" }).click();
await page.getByText(`${seat} Perspective`).first().waitFor();
await page.locator("canvas").waitFor({ state: "visible" });
await page.waitForTimeout(2600);
await page.screenshot({ path: path.join(outDir, "app-pov.png") });
await context.close();

const toDataUrl = async (file, type = "image/png") =>
  `data:${type};base64,${(await readFile(file)).toString("base64")}`;
const reference = await toDataUrl(path.resolve("CinemaPOV Ref.jpg"), "image/jpeg");

async function compose(names, output) {
  const panels = [];
  for (const name of names) {
    const crop = referenceCrops[name];
    const app = await toDataUrl(path.join(outDir, `app-${name}.png`));
    const scale = 844 / crop.height;
    panels.push(`
      <figure>
        <figcaption>Reference · ${name}</figcaption>
        <div class="ref" style="width:${crop.width * scale}px;height:844px;background-image:url('${reference}');background-size:${1536 * scale}px ${2752 * scale}px;background-position:-${crop.x * scale}px -${crop.y * scale}px"></div>
      </figure>
      <figure>
        <figcaption>App · ${name}</figcaption>
        <img src="${app}" width="390" height="844" />
      </figure>`);
  }
  const html = `<!doctype html><html><body style="margin:0;background:#d9d9de;font:12px system-ui;color:#333">
    <div style="display:flex;gap:16px;padding:16px;align-items:flex-start">${panels.join("")}</div>
    <style>figure{margin:0}figcaption{margin:0 0 6px}.ref,img{display:block;border-radius:28px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,.25)}</style>
  </body></html>`;
  const composePage = await browser.newPage({ deviceScaleFactor: 1 });
  await composePage.setContent(html, { waitUntil: "load" });
  const size = await composePage.evaluate(() => ({
    width: document.body.firstElementChild.scrollWidth,
    height: document.body.firstElementChild.scrollHeight,
  }));
  await composePage.setViewportSize(size);
  await composePage.screenshot({ path: path.join(outDir, output) });
  await composePage.close();
}

await compose(["discover"], "parity-discover.png");
await compose(["select"], "parity-select.png");
await compose(["pov"], "parity-pov.png");
await compose(["discover", "select", "pov"], "parity-all.png");
await browser.close();

await writeFile(
  path.join(outDir, "results.json"),
  `${JSON.stringify({ baseUrl, seat, auditoriumPath, consoleErrors: errors }, null, 2)}\n`,
);
if (errors.length) {
  console.error(JSON.stringify({ errors }, null, 2));
  process.exitCode = 1;
} else {
  console.log(JSON.stringify({ status: "passed", outDir: path.relative(process.cwd(), outDir) }, null, 2));
}
