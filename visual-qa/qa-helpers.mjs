// Shared helpers for the visual-qa Playwright scripts.

/** The seat map is ready and no POV dialog is open. */
export async function waitForMap(page) {
  await page.locator('section[aria-label="Seat map"]').waitFor();
  await page.locator('[role="dialog"]').waitFor({ state: "detached" });
}

/**
 * Open the POV seat-details sheet (tap the metrics strip). The strip mounts
 * once the camera has arrived, so wait for it. Same UI at every width.
 */
export async function expandSheet(page) {
  const strip = page.getByRole("button", { name: /^(Show|Hide) seat details for / });
  await strip.waitFor({ state: "visible", timeout: 20_000 });
  if ((await strip.getAttribute("aria-expanded")) !== "true") {
    await strip.click();
  }
  await page.getByRole("button", { name: /^Hide seat details for / }).waitFor();
}

export const browserArgs = ["--use-angle=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"];
