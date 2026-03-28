#!/usr/bin/env node
"use strict";

const path = require("path");
const childProcess = require("child_process");
const { slugPaths } = require("../lib/paths");
const { missingRequiredFiles, initializeDirectArtifacts } = require("../lib/runtime");
const { executeDirectLoop } = require("../lib/direct_loop");

async function main() {
  const opts = {
    slug: null,
    mode: "direct",
    selfVerification: false,
    debug: false,
    maxIter: 100,
    verifyMode: "per-us",
    verifyConsensus: true,
    workerCodexModel: null,
    workerCodexReasoning: null,
    verifierCodexModel: null,
    verifierCodexReasoning: null,
    lockWorkerModel: false,
  };
  const args = [...process.argv.slice(2)];
  opts.slug = args.shift();
  while (args.length > 0) {
    const token = args.shift();
    if (token === "--mode") {
      opts.mode = args.shift() || "direct";
    } else if (token === "--debug") {
      opts.debug = true;
    } else if (token === "--with-self-verification") {
      opts.selfVerification = true;
    } else if (token === "--worker-codex-model") {
      opts.workerCodexModel = args.shift() || null;
    } else if (token === "--worker-codex-reasoning") {
      opts.workerCodexReasoning = args.shift() || null;
    } else if (token === "--verifier-codex-model") {
      opts.verifierCodexModel = args.shift() || null;
    } else if (token === "--verifier-codex-reasoning") {
      opts.verifierCodexReasoning = args.shift() || null;
    } else if (token === "--verify-consensus") {
      opts.verifyConsensus = true;
    } else if (token === "--no-verify-consensus") {
      opts.verifyConsensus = false;
    } else if (token === "--lock-worker-model") {
      opts.lockWorkerModel = true;
    } else if (token === "--no-lock-worker-model") {
      opts.lockWorkerModel = false;
    } else if (token === "--max-iter") {
      opts.maxIter = Number(args.shift() || "100");
    } else if (token === "--verify-mode") {
      opts.verifyMode = args.shift() || "per-us";
    }
  }
  if (!opts.slug) {
    console.error("Usage: run_rlp_desk.js <slug> [--mode direct|tmux] [--debug] [--with-self-verification]");
    process.exit(1);
  }

  if (opts.mode === "tmux") {
    const tmuxRunner = path.join(__dirname, "run_rlp_desk_tmux.zsh");
    const tmuxArgs = [opts.slug, process.cwd()];
    if (opts.debug) tmuxArgs.push("--debug");
    if (opts.selfVerification) tmuxArgs.push("--with-self-verification");
    tmuxArgs.push("--max-iter", String(opts.maxIter));
    tmuxArgs.push("--verify-mode", opts.verifyMode);
    if (opts.verifyConsensus) tmuxArgs.push("--verify-consensus");
    else tmuxArgs.push("--no-verify-consensus");
    if (opts.workerCodexModel) tmuxArgs.push("--worker-codex-model", opts.workerCodexModel);
    if (opts.workerCodexReasoning) tmuxArgs.push("--worker-codex-reasoning", opts.workerCodexReasoning);
    if (opts.verifierCodexModel) tmuxArgs.push("--verifier-codex-model", opts.verifierCodexModel);
    if (opts.verifierCodexReasoning) tmuxArgs.push("--verifier-codex-reasoning", opts.verifierCodexReasoning);
    if (opts.lockWorkerModel) tmuxArgs.push("--lock-worker-model");
    else tmuxArgs.push("--no-lock-worker-model");
    childProcess.execFileSync(tmuxRunner, tmuxArgs, { stdio: "inherit" });
    return;
  }

  const projectRoot = process.cwd();
  const dirs = slugPaths(projectRoot, opts.slug);
  const missing = missingRequiredFiles(projectRoot, opts.slug);
  if (missing.length > 0) {
    console.error("Missing scaffold. Run init first.");
    for (const file of missing) {
      console.error(`- ${path.relative(projectRoot, file)}`);
    }
    process.exit(1);
  }
  const runOptions = {
    executionMode: process.env.RLP_DESK_EXECUTION_MODE || "direct",
    selfVerification: opts.selfVerification,
    debug: opts.debug,
    maxIter: opts.maxIter,
    verifyMode: opts.verifyMode,
    verifyConsensus: opts.verifyConsensus,
    workerCodexModel: opts.workerCodexModel,
    workerCodexReasoning: opts.workerCodexReasoning,
    verifierCodexModel: opts.verifierCodexModel,
    verifierCodexReasoning: opts.verifierCodexReasoning,
    lockWorkerModel: opts.lockWorkerModel,
  };
  const result =
    process.env.RLP_DESK_SIMULATE === "1"
      ? (initializeDirectArtifacts(projectRoot, opts.slug, runOptions), { status: "simulated", iteration: 1 })
      : await executeDirectLoop(projectRoot, opts.slug, runOptions);

  console.log(`Direct run finished for ${opts.slug}: ${result.status}`);
  if (opts.debug) {
    console.log("Debug logging enabled: logs/<slug>/debug.log");
  }
  console.log(`Worker default: ${opts.workerCodexModel || "gpt-5.3-codex-spark"} (${opts.workerCodexReasoning || "medium"})`);
  console.log(`Verify consensus: ${opts.verifyConsensus ? "on" : "off"}`);
  if (opts.selfVerification) {
    console.log("Self-verification report generated: self-verification-report-001.md");
  }
}

main().catch((error) => {
  console.error(error.message || String(error));
  process.exit(1);
});
