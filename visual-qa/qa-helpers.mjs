// Shared helpers for the visual-qa Playwright scripts.

/** The seat map is ready and no POV dialog is open. */
export async function waitForMap(page) {
  await page.locator('section[aria-label="Seat map"]').waitFor();
  await page.locator('[role="dialog"]').waitFor({ state: "detached" });
}

/**
 * Open the mobile POV sheet's expanded details. The sheet only exists below
 * the lg breakpoint and mounts once the camera has arrived, so wait for it.
 */
export async function expandSheet(page) {
  const viewport = page.viewportSize();
  if (viewport && viewport.width >= 1024) return;
  const handle = page.getByRole("button", { name: /^(Expand|Collapse) seat details$/ });
  await handle.waitFor({ state: "visible", timeout: 20_000 });
  if ((await handle.getAttribute("aria-expanded")) !== "true") {
    await handle.click();
  }
  await page.getByRole("button", { name: "Collapse seat details" }).waitFor();
}

export const browserArgs = ["--use-angle=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"];
