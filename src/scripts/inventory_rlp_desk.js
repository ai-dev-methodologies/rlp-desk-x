#!/usr/bin/env node
"use strict";

const path = require("path");
const { writeJson } = require("../lib/fs");
const { slugPaths, repoRoot } = require("../lib/paths");
const { inventory } = require("../lib/inventory");

const slug = process.argv[2] || "cleanup";
const projectRoot = process.cwd();
const dirs = slugPaths(projectRoot, slug);
const report = inventory(projectRoot, repoRoot());

writeJson(path.join(dirs.logsDir, "cleanup-inventory.json"), {
  slug,
  generated_at: new Date().toISOString(),
  entries: report,
});
writeJson(path.join(dirs.logsDir, "cleanup-diff.json"), {
  slug,
  generated_at: new Date().toISOString(),
  preserved: report.filter((entry) => entry.action !== "delete").map((entry) => entry.path),
  delete: report.filter((entry) => entry.action === "delete").map((entry) => entry.path),
});

console.log(JSON.stringify(report, null, 2));
