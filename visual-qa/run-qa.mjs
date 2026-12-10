// Starts `next start` on :3100 against the existing production build, runs the
// visual-qa scripts in sequence and stops the server. Run `npm run build` first.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

const port = process.env.CINEMA_POV_QA_PORT ?? "3100";
const baseUrl = `http://127.0.0.1:${port}`;
const scripts = process.argv.slice(2).length
  ? process.argv.slice(2)
  : [
      "visual-qa/interaction-check.mjs",
      "visual-qa/final-design-check.mjs",
      "visual-qa/transition-polish-check.mjs",
      "visual-qa/capture.mjs final",
      "visual-qa/parity.mjs",
      "visual-qa/cinematic-tiers.mjs",
    ];

if (!existsSync(path.resolve(".next/BUILD_ID"))) {
  console.error("No production build found. Run `npm run build` first.");
  process.exit(1);
}

const nextBin = path.resolve("node_modules/next/dist/bin/next");
const server = spawn(process.execPath, [nextBin, "start", "-p", port, "-H", "127.0.0.1"], {
  stdio: ["ignore", "pipe", "pipe"],
});
server.stderr.on("data", (chunk) => process.stderr.write(chunk));

async function waitForServer(timeoutMs = 60_000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(baseUrl);
      if (response.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`next start did not answer on ${baseUrl}`);
}

function run(command) {
  const [script, ...args] = command.split(" ");
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [script, ...args], {
      stdio: "inherit",
      env: { ...process.env, CINEMA_POV_BASE_URL: baseUrl },
    });
    child.on("exit", (code) => resolve(code ?? 1));
  });
}

let failed = 0;
try {
  await waitForServer();
  for (const script of scripts) {
    console.log(`\n▶ ${script}`);
    const code = await run(script);
    console.log(`${code === 0 ? "✔" : "✖"} ${script}`);
    if (code !== 0) failed += 1;
  }
} finally {
  server.kill("SIGTERM");
}
process.exitCode = failed ? 1 : 0;
