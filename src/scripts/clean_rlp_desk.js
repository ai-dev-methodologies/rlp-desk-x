#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
const childProcess = require("child_process");
const { slugPaths } = require("../lib/paths");

const slug = process.argv[2];
const killSession = process.argv.includes("--kill-session");
if (!slug) {
  console.error("Usage: clean_rlp_desk.js <slug> [--kill-session]");
  process.exit(1);
}

const projectRoot = process.cwd();
const dirs = slugPaths(projectRoot, slug);
const sessionConfig = path.join(dirs.logsDir, "session-config.json");
let sessionName = null;
if (killSession && fs.existsSync(sessionConfig)) {
  try {
    sessionName = JSON.parse(fs.readFileSync(sessionConfig, "utf8")).session_name || null;
  } catch (_) {}
}
const paths = [
  path.join(dirs.memosDir, `${slug}-iter-signal.json`),
  path.join(dirs.memosDir, `${slug}-done-claim.json`),
  path.join(dirs.memosDir, `${slug}-verify-verdict.json`),
  path.join(dirs.memosDir, `${slug}-complete.md`),
  path.join(dirs.memosDir, `${slug}-blocked.md`),
  dirs.logsDir,
  dirs.reportsDir,
];

for (const target of paths) {
  fs.rmSync(target, { recursive: true, force: true });
}

if (killSession) {
  if (sessionName) {
    try {
      childProcess.execFileSync("tmux", ["kill-session", "-t", sessionName], { stdio: "ignore" });
    } catch (_) {}
  }
}

console.log(`Cleaned runtime artifacts for ${slug}`);
