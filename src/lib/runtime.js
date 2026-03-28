"use strict";

const fs = require("fs");
const path = require("path");
const childProcess = require("child_process");
const { ensureDir, writeFile, writeJson, exists } = require("./fs");
const { slugPaths } = require("./paths");
const { loadContract } = require("./contract");
const { repoRoot } = require("./paths");

function gitBaseline(projectRoot) {
  try {
    return childProcess
      .execFileSync("git", ["rev-parse", "HEAD"], {
        cwd: projectRoot,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      })
      .trim();
  } catch (_) {
    return "none";
  }
}

function listExistingReports(reportsDir) {
  if (!exists(reportsDir)) {
    return [];
  }
  return fs.readdirSync(reportsDir).filter((name) => /^self-verification-report-\d+\.md$/.test(name));
}

function nextSelfVerificationVersion(reportsDir) {
  const existing = listExistingReports(reportsDir);
  let max = 0;
  for (const name of existing) {
    const match = name.match(/(\d+)/);
    if (match) {
      max = Math.max(max, Number(match[1]));
    }
  }
  return String(max + 1).padStart(3, "0");
}

function writeEvidenceManifest(reportsDir, data) {
  writeJson(path.join(reportsDir, "evidence-manifest.json"), data);
}

function appendDebugLog(logFile, line) {
  ensureDir(path.dirname(logFile));
  fs.appendFileSync(logFile, `[${new Date().toISOString()}] ${line}\n`, "utf8");
}

function writeCampaignReport(reportsDir, slug, lines) {
  writeFile(path.join(reportsDir, "campaign-report.md"), [`# Campaign Report: ${slug}`, "", ...lines, ""].join("\n"));
}

function writeSelfVerificationReport(reportsDir, slug, mode, synthesisStatus, artifacts) {
  const version = nextSelfVerificationVersion(reportsDir);
  const file = path.join(reportsDir, `self-verification-report-${version}.md`);
  const body = [
    `# Self Verification: ${slug}`,
    "",
    `- Version: ${version}`,
    `- Mode: ${mode}`,
    `- Synthesis: ${synthesisStatus}`,
    "",
    "## Artifact Inputs",
    ...artifacts.map((item) => `- ${item}`),
    "",
  ].join("\n");
  writeFile(file, body);
  return { version, file };
}

function buildDirectSessionConfig(projectRoot, slug, options) {
  const contract = loadContract(repoRoot());
  const worker = contract.modelPolicy.worker;
  const verification = contract.modelPolicy.verification;
  const executionMode = options.executionMode || "direct";
  return {
    slug,
    mode: executionMode,
    working_dir: projectRoot,
    baseline_commit: gitBaseline(projectRoot),
    worker_agent_type: "executor",
    verifier_agent_type: "verifier",
    worker_engine: worker.engine,
    worker_codex_model: options.workerCodexModel || worker.defaultModel,
    worker_codex_reasoning: options.workerCodexReasoning || worker.defaultReasoning,
    lock_worker_model:
      typeof options.lockWorkerModel === "boolean"
        ? options.lockWorkerModel
        : worker.lockWorkerModelDefault,
    verify_mode: options.verifyMode || "per-us",
    verify_consensus:
      typeof options.verifyConsensus === "boolean"
        ? options.verifyConsensus
        : verification.verifyConsensusDefault,
    primary_verifier_engine: verification.primaryVerifierEngine,
    primary_verifier_model: verification.primaryVerifierModel,
    primary_verifier_reasoning: options.primaryVerifierReasoning || verification.primaryVerifierReasoning,
    secondary_verifier_engine: verification.secondaryVerifierEngine,
    secondary_verifier_model: options.verifierCodexModel || verification.secondaryVerifierModel,
    secondary_verifier_reasoning:
      options.verifierCodexReasoning || verification.secondaryVerifierReasoning,
    with_self_verification: Boolean(options.selfVerification),
    debug: Boolean(options.debug),
    max_iter: options.maxIter,
    current_iteration: options.currentIteration || 1,
    session_state: options.sessionState || "initialized",
  };
}

function scaffoldRequiredFiles(projectRoot, slug) {
  const dirs = slugPaths(projectRoot, slug);
  return [
    path.join(dirs.plansDir, `prd-${slug}.md`),
    path.join(dirs.plansDir, `test-spec-${slug}.md`),
    path.join(dirs.promptsDir, `${slug}.worker.prompt.md`),
    path.join(dirs.promptsDir, `${slug}.verifier.prompt.md`),
    path.join(dirs.contextDir, `${slug}-latest.md`),
    path.join(dirs.memosDir, `${slug}-memory.md`),
  ];
}

function missingRequiredFiles(projectRoot, slug) {
  return scaffoldRequiredFiles(projectRoot, slug).filter((file) => !exists(file));
}

function initializeDirectArtifacts(projectRoot, slug, options = {}) {
  const dirs = slugPaths(projectRoot, slug);
  ensureDir(dirs.logsDir);
  ensureDir(dirs.reportsDir);

  const sessionConfig = buildDirectSessionConfig(projectRoot, slug, options);
  writeFile(path.join(dirs.logsDir, "baseline.log"), "");
  writeFile(path.join(dirs.logsDir, "debug.log"), "");
  const debugLog = path.join(dirs.logsDir, "debug.log");
  writeJson(path.join(dirs.logsDir, "session-config.json"), sessionConfig);
  writeJson(path.join(dirs.logsDir, "worker-launch.json"), {
    iteration: sessionConfig.current_iteration,
    role: "worker",
    agent_type: "executor",
    fork_context: false,
    prompt_path: path.join(dirs.promptsDir, `${slug}.worker.prompt.md`),
    working_dir: projectRoot,
    started_at: new Date().toISOString(),
    completed_at: null,
    exit_status: null,
  });
  writeJson(path.join(dirs.logsDir, "verifier-launch.json"), {
    iteration: sessionConfig.current_iteration,
    role: "verifier",
    agent_type: "verifier",
    fork_context: false,
    prompt_path: path.join(dirs.promptsDir, `${slug}.verifier.prompt.md`),
    working_dir: projectRoot,
    started_at: null,
    completed_at: null,
    exit_status: null,
  });
  writeJson(path.join(dirs.logsDir, "circuit-breaker.json"), {
    slug,
    failures: 0,
    threshold: 3,
    status: "clear",
  });
  writeJson(path.join(dirs.memosDir, `${slug}-iter-signal.json`), {
    iteration: sessionConfig.current_iteration,
    status: "continue",
    us_id: null,
    summary: "Direct-mode skeleton initialized",
    timestamp: new Date().toISOString(),
  });
  writeJson(path.join(dirs.logsDir, "status.json"), {
    slug,
    mode: sessionConfig.mode,
    phase: "running",
    status: "initialized",
    with_self_verification: Boolean(options.selfVerification),
    debug: Boolean(options.debug),
  });

  if (options.debug) {
    appendDebugLog(
      debugLog,
      `[OPTION] slug=${slug} mode=direct verify_mode=${sessionConfig.verify_mode} verify_consensus=${sessionConfig.verify_consensus} self_verification=${Boolean(options.selfVerification)} max_iter=${sessionConfig.max_iter}`
    );
    appendDebugLog(
      debugLog,
      `[OPTION] worker=${sessionConfig.worker_codex_model}:${sessionConfig.worker_codex_reasoning} lock_worker_model=${sessionConfig.lock_worker_model} verifier_secondary=${sessionConfig.secondary_verifier_model}:${sessionConfig.secondary_verifier_reasoning}`
    );
    appendDebugLog(debugLog, `[FLOW] iter=1 phase=init status=initialized`);
    appendDebugLog(debugLog, `[FLOW] iter=1 worker_launch=${path.basename(path.join(dirs.logsDir, "worker-launch.json"))} verifier_launch=${path.basename(path.join(dirs.logsDir, "verifier-launch.json"))}`);
  }

  const evidence = {
    slug,
    mode: "direct",
    generated_at: new Date().toISOString(),
    artifacts: [
      path.relative(projectRoot, path.join(dirs.logsDir, "session-config.json")),
      path.relative(projectRoot, path.join(dirs.logsDir, "worker-launch.json")),
      path.relative(projectRoot, path.join(dirs.logsDir, "verifier-launch.json")),
      path.relative(projectRoot, path.join(dirs.logsDir, "status.json")),
    ],
  };
  writeEvidenceManifest(dirs.reportsDir, evidence);
  writeCampaignReport(dirs.reportsDir, slug, [
    "- Mode: direct",
    "- Status: initialized",
    `- Baseline commit: ${sessionConfig.baseline_commit}`,
  ]);

  if (options.selfVerification) {
    const report = writeSelfVerificationReport(
      dirs.reportsDir,
      slug,
      "direct",
      "codex-unavailable-fallback",
      evidence.artifacts
    );
    writeCampaignReport(dirs.reportsDir, slug, [
      "- Mode: direct",
      "- Status: initialized",
      `- Baseline commit: ${sessionConfig.baseline_commit}`,
      `- Latest self-verification report: ${path.basename(report.file)}`,
    ]);
    if (options.debug) {
      appendDebugLog(debugLog, `[FLOW] iter=1 self_verification_report=${path.basename(report.file)}`);
    }
  }

  return dirs;
}

module.exports = {
  appendDebugLog,
  gitBaseline,
  nextSelfVerificationVersion,
  writeEvidenceManifest,
  writeCampaignReport,
  buildDirectSessionConfig,
  missingRequiredFiles,
  initializeDirectArtifacts,
};
