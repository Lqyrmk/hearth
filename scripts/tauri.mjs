#!/usr/bin/env node
// Wrapper around the Tauri CLI. `dev` runs under its own app identifier
// (src-tauri/tauri.dev.conf.json) so development data never touches the
// installed app's database; every other subcommand (build, icon, ...) uses
// the production configuration unchanged.
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cli = path.join(root, "node_modules", "@tauri-apps", "cli", "tauri.js");

const args = process.argv.slice(2);
const isDev = args[0] === "dev";
const hasConfig = args.some(
  (arg) => arg === "--config" || arg === "-c" || arg.startsWith("--config="),
);
const finalArgs =
  isDev && !hasConfig
    ? [...args, "--config", path.join(root, "src-tauri", "tauri.dev.conf.json")]
    : args;

const child = spawn(process.execPath, [cli, ...finalArgs], {
  cwd: root,
  stdio: "inherit",
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => child.kill(signal));
}

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 1);
});
