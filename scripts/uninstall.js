#!/usr/bin/env node
"use strict";

const fs = require("fs");
const { installPaths } = require("../src/lib/paths");
const root = require("path").join(__dirname, "..");

const install = installPaths(root);

for (const file of [
  install.mainPrompt,
  ...install.legacyPromptTraces,
  install.contractCopy,
  `${install.supportRoot}/inventory_rlp_desk.js`,
  `${install.supportRoot}/init_rlp_desk.js`,
  `${install.supportRoot}/run_rlp_desk.js`,
  `${install.supportRoot}/status_rlp_desk.js`,
  `${install.supportRoot}/logs_rlp_desk.js`,
  `${install.supportRoot}/clean_rlp_desk.js`,
  `${install.supportRoot}/run_rlp_desk_tmux.zsh`,
  `${install.scriptsRoot}/inventory_rlp_desk.js`,
  `${install.scriptsRoot}/init_rlp_desk.js`,
  `${install.scriptsRoot}/run_rlp_desk.js`,
  `${install.scriptsRoot}/status_rlp_desk.js`,
  `${install.scriptsRoot}/logs_rlp_desk.js`,
  `${install.scriptsRoot}/clean_rlp_desk.js`,
  `${install.scriptsRoot}/run_rlp_desk_tmux.zsh`,
  `${install.libRoot}/contract.js`,
  `${install.libRoot}/direct_loop.js`,
  `${install.libRoot}/fs.js`,
  `${install.libRoot}/inventory.js`,
  `${install.libRoot}/paths.js`,
  `${install.libRoot}/runtime.js`,
  `${install.libRoot}/scaffold.js`,
]) {
  try {
    fs.unlinkSync(file);
  } catch (_) {}
}

try {
  const scriptsRemaining = fs.readdirSync(install.scriptsRoot);
  if (scriptsRemaining.length === 0) {
    fs.rmdirSync(install.scriptsRoot);
  }
} catch (_) {}

try {
  const libRemaining = fs.readdirSync(install.libRoot);
  if (libRemaining.length === 0) {
    fs.rmdirSync(install.libRoot);
  }
} catch (_) {}

try {
  const remaining = fs.readdirSync(install.supportRoot);
  if (remaining.length === 0) {
    fs.rmdirSync(install.supportRoot);
  }
} catch (_) {}

console.log("Uninstall complete.");
