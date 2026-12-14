#!/usr/bin/env node
/**
 * Cross-platform dev runner: starts the FastAPI backend and the Vite frontend
 * together and terminates both cleanly on Ctrl+C / SIGTERM / child exit.
 * No third-party dependencies (Node >= 20).
 */
import { spawn } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const isWin = process.platform === "win32";
const only = process.argv[2]; // "api" | "web" | undefined (both)

const services = [
  {
    name: "api",
    cwd: resolve(root, "apps/api"),
    cmd: "uv",
    args: ["run", "uvicorn", "retinacog_api.main:app", "--host", "127.0.0.1", "--port", "8000", "--reload"],
  },
  {
    name: "web",
    cwd: root,
    cmd: "pnpm",
    args: ["--filter", "@retinacog/web", "dev", "--host", "127.0.0.1", "--port", "5173"],
  },
].filter((s) => !only || s.name === only);

const children = [];
let shuttingDown = false;

function stop(signal = "SIGTERM") {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const { child } of children) {
    if (child.exitCode !== null) continue;
    if (isWin) {
      spawn("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
    } else {
      try {
        process.kill(-child.pid, signal);
      } catch {
        child.kill(signal);
      }
    }
  }
  setTimeout(() => process.exit(process.exitCode ?? 0), 3000).unref();
}

for (const svc of services) {
  const child = spawn(svc.cmd, svc.args, {
    cwd: svc.cwd,
    stdio: "inherit",
    shell: isWin,
    detached: !isWin,
    env: process.env,
  });
  child.on("error", (err) => {
    console.error(`[dev] failed to start ${svc.name} (${svc.cmd}): ${err.message}`);
    process.exitCode = 1;
    stop();
  });
  child.on("exit", (code) => {
    if (!shuttingDown) {
      console.error(`[dev] ${svc.name} exited with code ${code}; stopping the others.`);
      process.exitCode = code ?? 1;
      stop();
    } else if (children.every((c) => c.child.exitCode !== null)) {
      process.exit(process.exitCode ?? 0);
    }
  });
  children.push({ svc, child });
}

process.on("SIGINT", () => stop("SIGINT"));
process.on("SIGTERM", () => stop("SIGTERM"));
