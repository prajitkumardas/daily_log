import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";

const forwardedArguments = process.argv.slice(2);
const windowsNpxEntry = join(
  dirname(process.execPath),
  "node_modules",
  "npm",
  "bin",
  "npx-cli.js",
);
const useWindowsNpxEntry =
  process.platform === "win32" && existsSync(windowsNpxEntry);
const command = useWindowsNpxEntry ? process.execPath : "npx";
const commandArguments = useWindowsNpxEntry ? [windowsNpxEntry] : [];

const child = spawn(
  command,
  [
    ...commandArguments,
    "--yes",
    "vercel@63.1.2",
    "dev",
    "--listen",
    "127.0.0.1:3000",
    ...forwardedArguments,
  ],
  {
    env: {
      ...process.env,
      VERCEL_CLI_USE_NATIVE_BINARY: "0",
    },
    stdio: "inherit",
    windowsHide: true,
  },
);

let isStopping = false;

function stopChild(signal) {
  if (isStopping || child.exitCode !== null) return;
  isStopping = true;

  if (process.platform === "win32" && child.pid) {
    const taskkill = spawn(
      "taskkill",
      ["/PID", String(child.pid), "/T", "/F"],
      { stdio: "ignore", windowsHide: true },
    );
    taskkill.once("exit", () => {
      process.exitCode = 0;
    });
    return;
  }

  child.kill(signal);
}

process.once("SIGINT", () => stopChild("SIGINT"));
process.once("SIGTERM", () => stopChild("SIGTERM"));

child.once("error", (error) => {
  console.error(`Unable to start Vercel CLI: ${error.message}`);
  process.exitCode = 1;
});

child.once("exit", (code, signal) => {
  process.exitCode = signal ? 1 : (code ?? 1);
});
