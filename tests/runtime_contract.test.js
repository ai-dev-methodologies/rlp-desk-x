"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { loadContract } = require("../src/lib/contract");
const { repoRoot, runtimeRoot, installPaths } = require("../src/lib/paths");
const { initScaffold } = require("../src/lib/scaffold");
const { initializeDirectArtifacts, nextSelfVerificationVersion } = require("../src/lib/runtime");
const childProcess = require("child_process");
const { classifyPath } = require("../src/lib/inventory");

test("runtime contract loads required sections", () => {
  const contract = loadContract(repoRoot());
  assert.equal(contract.commands.mainPrompt, "/prompts:rlp-desk");
  assert.ok(contract.artifacts.core.includes("plans/prd-{slug}.md"));
  assert.equal(contract.modelPolicy.worker.defaultModel, "gpt-5.3-codex-spark");
  assert.equal(contract.modelPolicy.verification.verifyConsensusDefault, true);
  assert.deepEqual(contract.install.legacyPromptTraces, [
    "~/.codex/prompts/ralph-desk.md",
    "~/.codex/prompts/ralph-desk-run.md",
    "~/.codex/prompts/ralph-desk-brainstorm.md",
  ]);
});

test("runtime root resolves under target project", () => {
  const projectRoot = "/tmp/example-project";
  assert.equal(runtimeRoot(projectRoot), path.join(projectRoot, ".codex/rlp-desk"));
});

test("initScaffold creates the required runtime files", () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "rlp-desk-codex-test-"));
  const slug = "sample";
  const dirs = initScaffold(tempRoot, slug, "objective");
  assert.ok(fs.existsSync(path.join(dirs.plansDir, `prd-${slug}.md`)));
  assert.ok(fs.existsSync(path.join(dirs.logsDir, "status.json")));
  assert.ok(fs.existsSync(path.join(dirs.contextDir, `${slug}-latest.md`)));
});

test("run script initializes direct-mode artifacts", () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "rlp-desk-codex-run-"));
  const slug = "runfixture";
  initScaffold(tempRoot, slug, "objective");
  childProcess.execFileSync(
    process.execPath,
    [path.join(repoRoot(), "src", "scripts", "run_rlp_desk.js"), slug, "--debug", "--with-self-verification"],
    { cwd: tempRoot, env: { ...process.env, RLP_DESK_SIMULATE: "1" } }
  );
  const base = path.join(tempRoot, ".codex", "rlp-desk");
  assert.ok(fs.existsSync(path.join(base, "logs", slug, "session-config.json")));
  assert.ok(fs.existsSync(path.join(base, "reports", slug, "self-verification-report-001.md")));
  assert.ok(fs.existsSync(path.join(base, "logs", slug, "debug.log")));
  const sessionConfig = JSON.parse(
    fs.readFileSync(path.join(base, "logs", slug, "session-config.json"), "utf8")
  );
  assert.equal(sessionConfig.mode, "direct");
  assert.equal(sessionConfig.worker_agent_type, "executor");
  assert.equal(sessionConfig.worker_codex_model, "gpt-5.3-codex-spark");
  assert.equal(sessionConfig.worker_codex_reasoning, "medium");
  assert.equal(sessionConfig.verify_consensus, true);
  assert.equal(sessionConfig.primary_verifier_engine, "codex");
  assert.equal(sessionConfig.primary_verifier_model, "gpt-5.4");
  assert.equal(sessionConfig.secondary_verifier_model, "gpt-5.3-codex-spark");
  assert.equal(sessionConfig.lock_worker_model, false);
  assert.equal(sessionConfig.debug, true);
});

test("inventory classifier protects shared tmux hook", () => {
  const projectRoot = "/tmp/example-project";
  assert.equal(
    classifyPath(path.join(projectRoot, ".omx", "tmux-hook.json"), projectRoot, repoRoot()),
    "review"
  );
});

test("legacy prompt traces are treated as product-owned cleanup targets", () => {
  const install = installPaths(repoRoot());
  for (const legacyPromptPath of install.legacyPromptTraces) {
    assert.equal(classifyPath(legacyPromptPath, "/tmp/example-project", repoRoot()), "delete");
  }
});

test("self-verification report version increments", () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "rlp-desk-codex-sv-"));
  const slug = "svfixture";
  initScaffold(tempRoot, slug, "objective");
  initializeDirectArtifacts(tempRoot, slug, { selfVerification: true, maxIter: 5 });
  const reportsDir = path.join(tempRoot, ".codex", "rlp-desk", "reports", slug);
  assert.equal(nextSelfVerificationVersion(reportsDir), "002");
});

test("inventory script writes cleanup proof files", () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "rlp-desk-codex-inventory-"));
  const slug = "cleanup";
  childProcess.execFileSync(
    process.execPath,
    [path.join(repoRoot(), "src", "scripts", "inventory_rlp_desk.js"), slug],
    { cwd: tempRoot }
  );
  const base = path.join(tempRoot, ".codex", "rlp-desk", "logs", slug);
  assert.ok(fs.existsSync(path.join(base, "cleanup-inventory.json")));
  assert.ok(fs.existsSync(path.join(base, "cleanup-diff.json")));
});
