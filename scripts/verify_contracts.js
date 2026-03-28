#!/usr/bin/env node
"use strict";

const { loadContract } = require("../src/lib/contract");
const { repoRoot } = require("../src/lib/paths");

const contract = loadContract(repoRoot());
const required = [
  ["install", "mainPrompt"],
  ["install", "legacyPromptTraces"],
  ["install", "supportRoot"],
  ["runtime", "rootDirName"],
  ["commands", "mainPrompt"],
  ["artifacts", "core"],
];

for (const [section, key] of required) {
  if (!contract[section] || contract[section][key] === undefined) {
    throw new Error(`Missing contract key: ${section}.${key}`);
  }
}

console.log("runtime contract OK");
