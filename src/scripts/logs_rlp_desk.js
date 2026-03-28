#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
const { slugPaths } = require("../lib/paths");

const slug = process.argv[2];
if (!slug) {
  console.error("Usage: logs_rlp_desk.js <slug>");
  process.exit(1);
}

const dirs = slugPaths(process.cwd(), slug);
for (const file of [
  path.join(dirs.logsDir, "status.json"),
  path.join(dirs.logsDir, "session-config.json"),
  path.join(dirs.reportsDir, "campaign-report.md"),
  path.join(dirs.reportsDir, "evidence-manifest.json"),
]) {
  if (fs.existsSync(file)) {
    console.log(`== ${path.relative(process.cwd(), file)} ==`);
    process.stdout.write(fs.readFileSync(file, "utf8"));
    console.log("");
  }
}

if (fs.existsSync(dirs.reportsDir)) {
  const latestSv = fs
    .readdirSync(dirs.reportsDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && /^self-verification-report-\d+\.md$/.test(entry.name))
    .map((entry) => entry.name)
    .sort()
    .pop();

  if (latestSv) {
    const file = path.join(dirs.reportsDir, latestSv);
    console.log(`== ${path.relative(process.cwd(), file)} ==`);
    process.stdout.write(fs.readFileSync(file, "utf8"));
    console.log("");
  }
}
