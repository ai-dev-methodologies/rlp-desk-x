#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
const { slugPaths } = require("../lib/paths");

const slug = process.argv[2];
if (!slug) {
  console.error("Usage: status_rlp_desk.js <slug>");
  process.exit(1);
}

const dirs = slugPaths(process.cwd(), slug);
const statusFile = path.join(dirs.logsDir, "status.json");
const completeFile = path.join(dirs.memosDir, `${slug}-complete.md`);
const blockedFile = path.join(dirs.memosDir, `${slug}-blocked.md`);
if (!fs.existsSync(statusFile)) {
  console.error("No status file found.");
  process.exit(1);
}
process.stdout.write(fs.readFileSync(statusFile, "utf8"));
if (fs.existsSync(completeFile)) {
  console.log("\n== complete sentinel ==");
  process.stdout.write(fs.readFileSync(completeFile, "utf8"));
}
if (fs.existsSync(blockedFile)) {
  console.log("\n== blocked sentinel ==");
  process.stdout.write(fs.readFileSync(blockedFile, "utf8"));
}
