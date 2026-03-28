#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
const os = require("os");
const { installPaths } = require("../src/lib/paths");

const root = path.join(__dirname, "..");
const install = installPaths(root);

fs.mkdirSync(path.dirname(install.mainPrompt), { recursive: true });
fs.mkdirSync(install.supportRoot, { recursive: true });
fs.mkdirSync(install.scriptsRoot, { recursive: true });
fs.mkdirSync(install.libRoot, { recursive: true });
fs.mkdirSync(path.dirname(install.contractCopy), { recursive: true });

for (const legacyPromptPath of install.legacyPromptTraces) {
  try {
    fs.unlinkSync(legacyPromptPath);
  } catch (_) {}
}
for (const staleFlatFile of [
  "inventory_rlp_desk.js",
  "init_rlp_desk.js",
  "run_rlp_desk.js",
  "status_rlp_desk.js",
  "logs_rlp_desk.js",
  "clean_rlp_desk.js",
  "run_rlp_desk_tmux.zsh",
]) {
  try {
    fs.unlinkSync(path.join(install.supportRoot, staleFlatFile));
  } catch (_) {}
}

fs.copyFileSync(path.join(root, "src", "prompts", "rlp-desk.md"), install.mainPrompt);
fs.copyFileSync(path.join(root, "src", "contracts", "runtime-contract.json"), install.contractCopy);
for (const libName of [
  "contract.js",
  "direct_loop.js",
  "fs.js",
  "inventory.js",
  "paths.js",
  "runtime.js",
  "scaffold.js",
]) {
  fs.copyFileSync(path.join(root, "src", "lib", libName), path.join(install.libRoot, libName));
}
for (const scriptName of [
  "inventory_rlp_desk.js",
  "init_rlp_desk.js",
  "run_rlp_desk.js",
  "status_rlp_desk.js",
  "logs_rlp_desk.js",
  "clean_rlp_desk.js",
  "run_rlp_desk_tmux.zsh",
]) {
  fs.copyFileSync(
    path.join(root, "src", "scripts", scriptName),
    path.join(install.scriptsRoot, scriptName)
  );
}

fs.chmodSync(path.join(install.scriptsRoot, "run_rlp_desk_tmux.zsh"), 0o755);

console.log(`Installed prompt: ${install.mainPrompt}`);
console.log(`Installed support root: ${install.supportRoot}`);
console.log("Removed legacy prompt traces if present.");
console.log(`Home: ${os.homedir()}`);
