#!/usr/bin/env node
"use strict";

const path = require("path");
const { initScaffold } = require("../lib/scaffold");
const { runtimeRoot } = require("../lib/paths");

const slug = process.argv[2];
const objective = process.argv[3] || "TBD";

if (!slug) {
  console.error("Usage: init_rlp_desk.js <slug> [objective]");
  process.exit(1);
}

const projectRoot = process.cwd();
const dirs = initScaffold(projectRoot, slug, objective);

console.log(`Initialized RLP Desk for ${slug}`);
console.log(`Runtime root: ${runtimeRoot(projectRoot)}`);
console.log("Scaffolded files:");
Object.entries(dirs).forEach(([name, value]) => {
  console.log(`${name}: ${path.relative(projectRoot, value) || "."}`);
});
