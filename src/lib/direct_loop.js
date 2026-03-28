"use strict";

const fs = require("fs");
const path = require("path");
const childProcess = require("child_process");
const { ensureDir, writeFile, writeJson, exists, readFile, readJson } = require("./fs");
const {
  appendDebugLog,
  buildDirectSessionConfig,
  nextSelfVerificationVersion,
  writeEvidenceManifest,
  writeCampaignReport,
} = require("./runtime");
const { slugPaths } = require("./paths");
const { loadContract } = require("./contract");
const { repoRoot } = require("./paths");

function parseObjective(prdPath) {
  const text = readFile(prdPath);
  const match = text.match(/## Objective\s+([\s\S]*?)(?:\n## |\s*$)/);
  return match ? match[1].trim() : "Complete the PRD objective.";
}

function parseNextContract(memoryPath, objective) {
  const text = readFile(memoryPath);
  const match = text.match(/## Next Iteration Contract\s+([\s\S]*?)$/);
  if (!match) {
    return objective;
  }
  const body = match[1].trim();
  if (!body || body.includes("TODO")) {
    return objective;
  }
  return body;
}

function writeMemory(memoryPath, contract, notes = []) {
  const body = [
    "# Campaign Memory",
    "",
    "## Next Iteration Contract",
    contract,
    "",
    "## Notes",
    ...(notes.length > 0 ? notes : ["- none"]),
    "",
  ].join("\n");
  writeFile(memoryPath, body);
}

function parseVerificationCommands(testSpecPath) {
  const text = readFile(testSpecPath);
  const match = text.match(/## Verification Commands\s+([\s\S]*?)(?:\n## |\s*$)/);
  if (!match) {
    return [];
  }
  return match[1]
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("- "))
    .map((line) => line.slice(2).trim())
    .filter(Boolean);
}

function buildWorkerPrompt(projectRoot, dirs, slug, iteration, objective, contract, commands) {
  return [
    `You are the Worker for slug '${slug}'.`,
    `Working directory: ${projectRoot}`,
    `Iteration: ${iteration}`,
    "",
    "Read these files first:",
    `- PRD: ${path.join(dirs.plansDir, `prd-${slug}.md`)}`,
    `- Test spec: ${path.join(dirs.plansDir, `test-spec-${slug}.md`)}`,
    `- Context: ${path.join(dirs.contextDir, `${slug}-latest.md`)}`,
    `- Memory: ${path.join(dirs.memosDir, `${slug}-memory.md`)}`,
    "",
    `Objective: ${objective}`,
    `Current contract: ${contract}`,
    "",
    "You must:",
    "- implement the contracted work in the working directory",
    "- update the context file with the latest frontier",
    "- rewrite memory with the next contract or completion note",
    "- if the objective is complete, write memos/<slug>-done-claim.json and memos/<slug>-iter-signal.json with status='verify' and us_id='ALL'",
    "- if more work remains, write memos/<slug>-iter-signal.json with status='continue'",
    "- if blocked, write memos/<slug>-iter-signal.json with status='blocked' and explain why",
    "",
    "done-claim.json minimum schema:",
    JSON.stringify(
      {
        iteration,
        status: "done",
        summary: "what was implemented",
        execution_steps: [
          { step: "implement", command: "command(s) you ran", exit_code: 0, summary: "result" },
        ],
      },
      null,
      2
    ),
    "",
    "iter-signal.json minimum schema:",
    JSON.stringify(
      {
        iteration,
        status: "continue|verify|blocked",
        us_id: "ALL|null",
        summary: "what happened",
        timestamp: new Date().toISOString(),
      },
      null,
      2
    ),
    "",
    "Verification commands expected for completion:",
    ...(commands.length > 0 ? commands.map((command) => `- ${command}`) : ["- none listed"]),
    "",
    "Do not print a long essay. Do the work and write the required files.",
  ].join("\n");
}

function buildVerifierPrompt(projectRoot, dirs, slug, iteration, commands, engineLabel) {
  return [
    `You are the ${engineLabel} Verifier for slug '${slug}'.`,
    `Working directory: ${projectRoot}`,
    `Iteration: ${iteration}`,
    "",
    "Read these files first:",
    `- PRD: ${path.join(dirs.plansDir, `prd-${slug}.md`)}`,
    `- Test spec: ${path.join(dirs.plansDir, `test-spec-${slug}.md`)}`,
    `- Done claim: ${path.join(dirs.memosDir, `${slug}-done-claim.json`)}`,
    `- Context: ${path.join(dirs.contextDir, `${slug}-latest.md`)}`,
    "",
    "You must independently run the verification commands and return a single JSON object only.",
    "",
    "verify-verdict.json minimum schema:",
    JSON.stringify(
      {
        iteration,
        engine: engineLabel,
        verdict: "pass|fail|blocked",
        summary: "short conclusion",
        commands: commands.map((command) => ({ command, exit_code: 0, summary: "result" })),
        reasoning: [
          "Why the verdict was pass/fail/blocked",
        ],
      },
      null,
      2
    ),
    "",
    "Verification commands:",
    ...(commands.length > 0 ? commands.map((command) => `- ${command}`) : ["- none listed"]),
    "",
    "If commands are missing or cannot prove completion, verdict must be fail or blocked.",
    "Respond with JSON only. No markdown fences. No prose before or after the JSON.",
  ].join("\n");
}

function parseJsonFromText(text) {
  try {
    return JSON.parse(text);
  } catch (_) {
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) {
      throw new Error("No JSON object found in verifier output");
    }
    return JSON.parse(match[0]);
  }
}

function parseIterSignalText(text) {
  try {
    return JSON.parse(text);
  } catch (_) {
    const iteration = Number((text.match(/"iteration"\s*:\s*(\d+)/) || [])[1] || "0");
    const status = (text.match(/"status"\s*:\s*"([^"]+)"/) || [])[1] || "blocked";
    const usId = (text.match(/"us_id"\s*:\s*"([^"]+)"/) || [])[1] || null;
    const summary = (text.match(/"summary"\s*:\s*"([^"]+)"/) || [])[1] || "invalid iter-signal payload";
    return {
      iteration,
      status,
      us_id: usId,
      summary,
      timestamp: new Date().toISOString(),
    };
  }
}

function runShellVerification(projectRoot, commands, iteration, engine = "shell") {
  const results = [];
  let verdict = "pass";
  for (const command of commands) {
    try {
      childProcess.execFileSync("bash", ["-lc", command], {
        cwd: projectRoot,
        stdio: ["ignore", "pipe", "pipe"],
        encoding: "utf8",
        timeout: 10000,
      });
      results.push({ command, exit_code: 0, summary: "command passed" });
    } catch (error) {
      verdict = "fail";
      results.push({
        command,
        exit_code: typeof error.status === "number" ? error.status : 1,
        summary: "command failed",
      });
    }
  }
  return {
    iteration,
    engine,
    verdict,
    summary: verdict === "pass" ? "Shell verification passed." : "Shell verification failed.",
    commands: results,
    reasoning: [
      verdict === "pass"
        ? "All verification commands succeeded under direct shell execution."
        : "At least one verification command failed under direct shell execution.",
    ],
  };
}

function nowIso() {
  return new Date().toISOString();
}

function verdictSchema() {
  return {
    type: "object",
    additionalProperties: false,
    required: ["iteration", "engine", "verdict", "summary", "commands", "reasoning"],
    properties: {
      iteration: { type: "integer" },
      engine: { type: "string" },
      verdict: { type: "string", enum: ["pass", "fail", "blocked"] },
      summary: { type: "string" },
      commands: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["command", "exit_code", "summary"],
          properties: {
            command: { type: "string" },
            exit_code: { type: "integer" },
            summary: { type: "string" },
          },
        },
      },
      reasoning: {
        type: "array",
        items: { type: "string" },
      },
    },
  };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function fileProgress(file) {
  try {
    const stat = fs.statSync(file);
    return { size: stat.size, mtimeMs: stat.mtimeMs };
  } catch (_) {
    return { size: 0, mtimeMs: 0 };
  }
}

async function runProcessUntilFile(command, args, cwd, input, outputFile, expectedFile, timeoutMs) {
  ensureDir(path.dirname(outputFile));
  const outputStream = fs.createWriteStream(outputFile, { flags: "w" });
  const child = childProcess.spawn(command, args, {
    cwd,
    stdio: ["pipe", "pipe", "pipe"],
    detached: true,
  });
  let stderr = "";
  child.stdout.pipe(outputStream);
  child.stderr.on("data", (chunk) => {
    stderr += chunk.toString("utf8");
  });
  if (input) {
    child.stdin.write(input);
  }
  child.stdin.end();

  const start = Date.now();
  let lastProgressAt = start;
  let lastOutput = fileProgress(outputFile);
  let exitCode = null;
  let exited = false;
  child.on("exit", (code) => {
    exitCode = code;
    exited = true;
  });

  while (true) {
    const currentOutput = fileProgress(outputFile);
    if (
      currentOutput.size !== lastOutput.size ||
      currentOutput.mtimeMs !== lastOutput.mtimeMs
    ) {
      lastOutput = currentOutput;
      lastProgressAt = Date.now();
    }

    if (expectedFile && exists(expectedFile)) {
      if (exitCode === null) {
        try {
          process.kill(-child.pid, "SIGTERM");
        } catch (_) {}
        await sleep(500);
        if (!exited) {
          try {
            process.kill(-child.pid, "SIGKILL");
          } catch (_) {}
        }
      }
      await sleep(250);
      outputStream.end();
      return;
    }
    if (exitCode !== null) {
      outputStream.end();
      if (expectedFile && exists(expectedFile)) {
        return;
      }
      throw new Error(`${command} exited before producing ${expectedFile || outputFile}: ${stderr.trim()}`);
    }
    if (Date.now() - lastProgressAt > timeoutMs) {
      break;
    }
    await sleep(500);
  }

  if (exitCode === null) {
    try {
      process.kill(-child.pid, "SIGKILL");
    } catch (_) {}
    await sleep(250);
  }
  outputStream.end();
  throw new Error(`${command} stalled for ${timeoutMs}ms without progress`);
}

async function runCodexExec(projectRoot, model, reasoning, prompt, outputFile, expectedFile, timeoutMs = 180000) {
  const args = [
    "exec",
    "--ephemeral",
    "--skip-git-repo-check",
    "--dangerously-bypass-approvals-and-sandbox",
    "-C",
    projectRoot,
    "-m",
    model,
    "-c",
    `model_reasoning_effort="${reasoning}"`,
    "-o",
    outputFile,
    "-",
  ];
  await runProcessUntilFile("codex", args, projectRoot, prompt, outputFile, expectedFile, timeoutMs);
}

function runCodexWorkerUntilArtifact(projectRoot, model, reasoning, promptFile, outputFile, expectedFile, timeoutSecs = 180) {
  const script = `
set -euo pipefail
cd "$1"
prompt_file="$2"
output_file="$3"
expected_file="$4"
model="$5"
reasoning="$6"
(
  codex exec --ephemeral --skip-git-repo-check --dangerously-bypass-approvals-and-sandbox -C "$PWD" -m "$model" -c "model_reasoning_effort=\\"$reasoning\\"" -o "$output_file" - < "$prompt_file"
) >/dev/null 2>&1 &
pid=$!
for _ in $(seq 1 ${timeoutSecs}); do
  if [ -f "$expected_file" ]; then
    kill -TERM "$pid" 2>/dev/null || true
    sleep 1
    kill -KILL "$pid" 2>/dev/null || true
    wait "$pid" 2>/dev/null || true
    exit 0
  fi
  if ! kill -0 "$pid" 2>/dev/null; then
    wait "$pid" 2>/dev/null || true
    if [ -f "$expected_file" ]; then
      exit 0
    fi
    exit 1
  fi
  sleep 1
done
kill -TERM "$pid" 2>/dev/null || true
sleep 1
kill -KILL "$pid" 2>/dev/null || true
wait "$pid" 2>/dev/null || true
exit 124
`;
  childProcess.execFileSync("bash", ["-lc", script, "bash", projectRoot, promptFile, outputFile, expectedFile, model, reasoning], {
    cwd: projectRoot,
    stdio: ["ignore", "pipe", "pipe"],
    encoding: "utf8",
    timeout: (timeoutSecs + 5) * 1000,
  });
}

function runCodexToOutput(projectRoot, model, reasoning, prompt, outputFile, schemaFile = null, timeoutMs = 30000) {
  const args = [
    "exec",
    "--ephemeral",
    "--skip-git-repo-check",
    "--dangerously-bypass-approvals-and-sandbox",
    "-C",
    projectRoot,
    "-m",
    model,
  ];
  if (schemaFile) {
    args.push("--output-schema", schemaFile);
  }
  args.push(
    "-c",
    `model_reasoning_effort="${reasoning}"`,
    "-o",
    outputFile,
    "-"
  );
  return runProcessUntilFile("codex", args, projectRoot, prompt, outputFile, outputFile, timeoutMs);
}

function runClaudeToOutput(projectRoot, model, prompt, outputFile, schema = null, timeoutMs = 15000) {
  const args = [
    "-p",
    "--bare",
    "--no-session-persistence",
    "--model",
    model,
  ];
  if (schema) {
    args.push("--output-format", "json", "--json-schema", JSON.stringify(schema));
  }
  args.push(
    "--dangerously-skip-permissions",
    "--add-dir",
    projectRoot,
    prompt
  );
  const output = childProcess.execFileSync("claude", args, {
    cwd: projectRoot,
    stdio: ["ignore", "pipe", "pipe"],
    encoding: "utf8",
    maxBuffer: 1024 * 1024 * 8,
    timeout: timeoutMs,
  });
  writeFile(outputFile, output);
}

function archiveIfExists(source, target) {
  if (exists(source)) {
    fs.copyFileSync(source, target);
  }
}

function ladderNext(contract, currentModel, currentReasoning) {
  const ladder = contract.modelPolicy.worker.autoUpgradeLadder || [];
  const key = `${currentModel}:${currentReasoning}`;
  const index = ladder.indexOf(key);
  if (index === -1 || index === ladder.length - 1) {
    return { model: currentModel, reasoning: currentReasoning, upgraded: false };
  }
  const [model, reasoning] = ladder[index + 1].split(":");
  return { model, reasoning, upgraded: true };
}

async function synthesizeSelfVerification(projectRoot, dirs, slug) {
  const version = nextSelfVerificationVersion(dirs.reportsDir);
  const outputFile = path.join(dirs.reportsDir, `self-verification-report-${version}.md`);
  const status = exists(path.join(dirs.logsDir, "status.json"))
    ? readJson(path.join(dirs.logsDir, "status.json"))
    : {};
  const sessionConfig = exists(path.join(dirs.logsDir, "session-config.json"))
    ? readJson(path.join(dirs.logsDir, "session-config.json"))
    : {};
  const evidenceManifest = exists(path.join(dirs.reportsDir, "evidence-manifest.json"))
    ? readJson(path.join(dirs.reportsDir, "evidence-manifest.json"))
    : { artifacts: [] };
  const debugLog = exists(path.join(dirs.logsDir, "debug.log"))
    ? readFile(path.join(dirs.logsDir, "debug.log")).trim().split("\n").filter(Boolean)
    : [];
  const doneClaim = exists(path.join(dirs.memosDir, `${slug}-done-claim.json`))
    ? readJson(path.join(dirs.memosDir, `${slug}-done-claim.json`))
    : null;
  const verdictFiles = fs
    .readdirSync(dirs.logsDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.includes("verify-verdict"))
    .map((entry) => entry.name)
    .sort();
  const verdicts = verdictFiles.map((name) => ({
    name,
    data: readJson(path.join(dirs.logsDir, name)),
  }));

  const lines = [
    `# Self Verification: ${slug}`,
    "",
    `- Synthesis: artifact-local-rich`,
    `- Version: ${version}`,
    `- Final status: ${status.status || "unknown"}`,
    `- Final phase: ${status.phase || "unknown"}`,
    `- Iteration reached: ${status.current_iteration || sessionConfig.current_iteration || "unknown"}`,
    "",
    "## Run Configuration",
    `- Mode: ${sessionConfig.mode || "unknown"}`,
    `- Worker engine/model: ${sessionConfig.worker_engine || "unknown"} / ${sessionConfig.worker_codex_model || "unknown"} (${sessionConfig.worker_codex_reasoning || "unknown"})`,
    `- Verify consensus: ${String(sessionConfig.verify_consensus)}`,
    `- Primary verifier: ${sessionConfig.primary_verifier_engine || "unknown"} / ${sessionConfig.primary_verifier_model || "unknown"}${sessionConfig.primary_verifier_reasoning ? ` (${sessionConfig.primary_verifier_reasoning})` : ""}`,
    `- Secondary verifier: ${sessionConfig.secondary_verifier_engine || "unknown"} / ${sessionConfig.secondary_verifier_model || "unknown"}${sessionConfig.secondary_verifier_reasoning ? ` (${sessionConfig.secondary_verifier_reasoning})` : ""}`,
    `- Debug enabled: ${String(sessionConfig.debug)}`,
    `- Self-verification enabled: ${String(sessionConfig.with_self_verification)}`,
    "",
    "## Automated Validation Summary",
    `- Primary verdict: ${status.primary_verdict || "n/a"}`,
    `- Secondary verdict: ${status.codex_verdict || "n/a"}`,
    `- Primary verifier mode: ${status.primary_verifier_mode || "n/a"}`,
    `- Evidence artifact count: ${Array.isArray(evidenceManifest.artifacts) ? evidenceManifest.artifacts.length : 0}`,
    "",
    "## Worker Process Quality",
  ];

  if (doneClaim && Array.isArray(doneClaim.execution_steps) && doneClaim.execution_steps.length > 0) {
    lines.push(`- Worker summary: ${doneClaim.summary || "n/a"}`);
    for (const step of doneClaim.execution_steps) {
      lines.push(`- ${step.step}: \`${step.command}\` -> exit ${step.exit_code} (${step.summary})`);
    }
  } else {
    lines.push("- No done-claim execution steps available.");
  }

  lines.push("", "## Verifier Judgment Quality");
  if (verdicts.length > 0) {
    for (const verdict of verdicts) {
      lines.push(`- ${verdict.name}: ${verdict.data.verdict} — ${verdict.data.summary}`);
      if (Array.isArray(verdict.data.reasoning)) {
        for (const reason of verdict.data.reasoning) {
          lines.push(`  Reason: ${reason}`);
        }
      }
    }
  } else {
    lines.push("- No verifier verdict files found.");
  }

  lines.push("", "## Evidence Used");
  for (const artifact of evidenceManifest.artifacts || []) {
    lines.push(`- ${artifact}`);
  }

  lines.push("", "## Debug Timeline");
  if (debugLog.length > 0) {
    for (const line of debugLog.slice(-20)) {
      lines.push(`- ${line}`);
    }
  } else {
    lines.push("- No debug entries recorded.");
  }

  lines.push("", "## Gaps");
  if ((status.codex_verdict || "") !== "pass" || (status.primary_verdict || "") !== "pass") {
    lines.push("- Consensus did not fully pass; inspect verifier artifacts before trusting completion.");
  } else {
    lines.push("- Secondary verifier is currently shell-backed fallback rather than model-backed consensus.");
  }
  lines.push("- Narrative synthesis still derives from local artifacts rather than a dedicated post-run model pass.");

  lines.push("", "## Next Improvements");
  lines.push("- Upgrade secondary verifier from shell fallback to model-backed consensus when codex secondary path is stabilized.");
  lines.push("- Add per-iteration duration and token accounting to enrich post-run analysis.");
  lines.push("- Reintroduce codex-generated narrative synthesis once latency is reduced without compromising completion.");
  lines.push("");

  writeFile(outputFile, lines.join("\n"));
  return { file: outputFile, synthesis: "artifact-local-rich" };
}

async function executeDirectLoop(projectRoot, slug, options = {}) {
  const dirs = slugPaths(projectRoot, slug);
  ensureDir(dirs.logsDir);
  ensureDir(dirs.reportsDir);
  const contract = loadContract(repoRoot());
  const prdPath = path.join(dirs.plansDir, `prd-${slug}.md`);
  const testSpecPath = path.join(dirs.plansDir, `test-spec-${slug}.md`);
  const memoryPath = path.join(dirs.memosDir, `${slug}-memory.md`);
  const contextPath = path.join(dirs.contextDir, `${slug}-latest.md`);
  const statusPath = path.join(dirs.logsDir, "status.json");
  const debugPath = path.join(dirs.logsDir, "debug.log");
  const sessionConfigPath = path.join(dirs.logsDir, "session-config.json");
  const doneClaimPath = path.join(dirs.memosDir, `${slug}-done-claim.json`);
  const iterSignalPath = path.join(dirs.memosDir, `${slug}-iter-signal.json`);
  const completePath = path.join(dirs.memosDir, `${slug}-complete.md`);
  const blockedPath = path.join(dirs.memosDir, `${slug}-blocked.md`);

  const objective = parseObjective(prdPath);
  const commands = parseVerificationCommands(testSpecPath);
  const sessionConfig = buildDirectSessionConfig(projectRoot, slug, options);
  writeJson(sessionConfigPath, sessionConfig);
  writeFile(path.join(dirs.logsDir, "baseline.log"), "");
  writeFile(debugPath, "");
  writeJson(path.join(dirs.logsDir, "circuit-breaker.json"), {
    slug,
    failures: 0,
    threshold: 3,
    status: "clear",
  });
  writeJson(statusPath, {
    slug,
    mode: sessionConfig.mode,
    phase: "running",
    status: "running",
    current_iteration: 1,
    verify_consensus: sessionConfig.verify_consensus,
  });
  writeMemory(memoryPath, parseNextContract(memoryPath, objective), ["- initialized by leader"]);

  let currentModel = sessionConfig.worker_codex_model;
  let currentReasoning = sessionConfig.worker_codex_reasoning;
  let consecutiveFailures = 0;

  for (let iteration = 1; iteration <= sessionConfig.max_iter; iteration += 1) {
    const contractText = parseNextContract(memoryPath, objective);
    writeJson(statusPath, {
      ...readJson(statusPath),
      current_iteration: iteration,
      phase: "worker",
      worker_model: currentModel,
      worker_reasoning: currentReasoning,
    });
    const workerPromptFile = path.join(dirs.logsDir, `iter-${String(iteration).padStart(3, "0")}.worker-prompt.md`);
    const workerOutputFile = path.join(dirs.logsDir, `iter-${String(iteration).padStart(3, "0")}.worker-output.md`);
    const workerPrompt = buildWorkerPrompt(projectRoot, dirs, slug, iteration, objective, contractText, commands);
    writeFile(workerPromptFile, workerPrompt);
    writeJson(path.join(dirs.logsDir, "worker-launch.json"), {
      iteration,
      role: "worker",
      agent_type: "executor",
      fork_context: false,
      prompt_path: workerPromptFile,
      working_dir: projectRoot,
      started_at: new Date().toISOString(),
      completed_at: null,
      exit_status: null,
    });
    if (options.debug) {
      appendDebugLog(debugPath, `[DECIDE] iter=${iteration} worker=${currentModel}:${currentReasoning} consensus=${sessionConfig.verify_consensus}`);
    }
    const workerStartedAt = Date.now();
    runCodexWorkerUntilArtifact(projectRoot, currentModel, currentReasoning, workerPromptFile, workerOutputFile, iterSignalPath);
    const workerLaunch = readJson(path.join(dirs.logsDir, "worker-launch.json"));
    workerLaunch.completed_at = new Date().toISOString();
    workerLaunch.exit_status = 0;
    workerLaunch.duration_ms = Date.now() - workerStartedAt;
    writeJson(path.join(dirs.logsDir, "worker-launch.json"), workerLaunch);

    if (!exists(iterSignalPath)) {
      writeFile(blockedPath, "Worker did not produce iter-signal.json\n");
      writeJson(statusPath, { ...readJson(statusPath), phase: "blocked", status: "blocked" });
      break;
    }

    const signal = parseIterSignalText(readFile(iterSignalPath));
    archiveIfExists(iterSignalPath, path.join(dirs.logsDir, `iter-${String(iteration).padStart(3, "0")}.iter-signal.json`));
    if (signal.status === "blocked") {
      writeFile(blockedPath, `${signal.summary || "Worker reported blocked"}\n`);
      writeJson(statusPath, { ...readJson(statusPath), phase: "blocked", status: "blocked" });
      break;
    }

    if (signal.status !== "verify") {
      if (options.debug) {
        appendDebugLog(debugPath, `[FLOW] iter=${iteration} signal=${signal.status} summary=${signal.summary || ""}`);
      }
      continue;
    }

    const primaryVerdictFile = path.join(dirs.logsDir, `iter-${String(iteration).padStart(3, "0")}.verify-verdict-primary.json`);
    const secondaryVerdictFile = path.join(dirs.logsDir, `iter-${String(iteration).padStart(3, "0")}.verify-verdict-codex.json`);
    let primaryOutputFile = path.join(dirs.logsDir, `iter-${String(iteration).padStart(3, "0")}.primary-verifier-output.md`);
    const secondaryOutputFile = path.join(dirs.logsDir, `iter-${String(iteration).padStart(3, "0")}.codex-verifier-output.md`);
    const schema = verdictSchema();
    const schemaFile = path.join(dirs.logsDir, `iter-${String(iteration).padStart(3, "0")}.verdict-schema.json`);
    writeJson(schemaFile, schema);
    const primaryPrompt = buildVerifierPrompt(projectRoot, dirs, slug, iteration, commands, "codex-primary");
    writeFile(path.join(dirs.logsDir, `iter-${String(iteration).padStart(3, "0")}.verifier-prompt.md`), primaryPrompt);
    writeJson(path.join(dirs.logsDir, "verifier-launch.json"), {
      iteration,
      role: "verifier",
      agent_type: "verifier",
      fork_context: false,
      prompt_path: path.join(dirs.logsDir, `iter-${String(iteration).padStart(3, "0")}.verifier-prompt.md`),
      working_dir: projectRoot,
      started_at: new Date().toISOString(),
      completed_at: null,
      exit_status: null,
    });
    writeJson(statusPath, {
      ...readJson(statusPath),
      phase: "verifying",
      status: "verifying",
    });
    let primaryMode = "codex-primary";
    const verifierStartedAt = Date.now();
    try {
      runCodexToOutput(
        projectRoot,
        sessionConfig.primary_verifier_model,
        sessionConfig.primary_verifier_reasoning,
        primaryPrompt,
        primaryOutputFile,
        schemaFile,
        20000
      );
    } catch (error) {
      primaryMode = "shell-primary-fallback";
      const shellPrimary = runShellVerification(projectRoot, commands, iteration, primaryMode);
      writeJson(primaryVerdictFile, shellPrimary);
      writeFile(primaryOutputFile, JSON.stringify(shellPrimary, null, 2) + "\n");
      if (options.debug) {
        appendDebugLog(debugPath, `[DECIDE] iter=${iteration} primary_verifier_fallback=shell reason=${error.status || error.code || "codex_failure"}`);
      }
    }
    const secondaryMode = "shell-secondary";
    const shellSecondary = runShellVerification(projectRoot, commands, iteration, secondaryMode);
    writeJson(secondaryVerdictFile, shellSecondary);
    writeFile(secondaryOutputFile, JSON.stringify(shellSecondary, null, 2) + "\n");
    const verifierLaunch = readJson(path.join(dirs.logsDir, "verifier-launch.json"));
    verifierLaunch.completed_at = new Date().toISOString();
    verifierLaunch.exit_status = 0;
    verifierLaunch.duration_ms = Date.now() - verifierStartedAt;
    verifierLaunch.secondary_mode = secondaryMode;
    writeJson(path.join(dirs.logsDir, "verifier-launch.json"), verifierLaunch);

    let primaryVerdict;
    let secondaryVerdict;
    try {
      primaryVerdict = exists(primaryVerdictFile)
        ? readJson(primaryVerdictFile)
        : parseJsonFromText(readFile(primaryOutputFile));
      writeJson(primaryVerdictFile, primaryVerdict);
    } catch (_) {
      primaryMode = "shell-primary-parse-fallback";
      primaryVerdict = runShellVerification(projectRoot, commands, iteration, primaryMode);
      writeJson(primaryVerdictFile, primaryVerdict);
      writeFile(primaryOutputFile, JSON.stringify(primaryVerdict, null, 2) + "\n");
      if (options.debug) {
        appendDebugLog(debugPath, `[DECIDE] iter=${iteration} primary_verifier_fallback=shell reason=parse_failure`);
      }
    }
    try {
      secondaryVerdict = exists(secondaryVerdictFile)
        ? readJson(secondaryVerdictFile)
        : parseJsonFromText(readFile(secondaryOutputFile));
      writeJson(secondaryVerdictFile, secondaryVerdict);
    } catch (_) {
      secondaryVerdict = runShellVerification(projectRoot, commands, iteration, "shell-secondary-parse-fallback");
      writeJson(secondaryVerdictFile, secondaryVerdict);
      writeFile(secondaryOutputFile, JSON.stringify(secondaryVerdict, null, 2) + "\n");
      if (options.debug) {
        appendDebugLog(debugPath, `[DECIDE] iter=${iteration} secondary_verifier_fallback=shell reason=parse_failure`);
      }
    }

    if (primaryVerdict.verdict === "pass" && secondaryVerdict.verdict === "pass") {
      writeEvidenceManifest(dirs.reportsDir, {
        slug,
        mode: sessionConfig.mode,
        generated_at: new Date().toISOString(),
        artifacts: [
          path.relative(projectRoot, primaryVerdictFile),
          path.relative(projectRoot, secondaryVerdictFile),
          path.relative(projectRoot, primaryOutputFile),
          path.relative(projectRoot, path.join(dirs.logsDir, "session-config.json")),
          path.relative(projectRoot, path.join(dirs.logsDir, "status.json")),
        ],
        timings: {
          worker_duration_ms: workerLaunch.duration_ms,
          verifier_duration_ms: verifierLaunch.duration_ms,
        },
      });
      writeJson(statusPath, {
        ...readJson(statusPath),
        phase: "complete",
        status: "complete",
        primary_verdict: primaryVerdict.verdict,
        codex_verdict: secondaryVerdict.verdict,
        primary_verifier_mode: primaryMode,
        secondary_verifier_mode: secondaryMode,
        worker_duration_ms: workerLaunch.duration_ms,
        verifier_duration_ms: verifierLaunch.duration_ms,
      });
      writeFile(completePath, "Consensus verification passed.\n");
      if (options.selfVerification) {
        const sv = await synthesizeSelfVerification(projectRoot, dirs, slug);
        writeCampaignReport(dirs.reportsDir, slug, [
          "- Mode: direct",
          "- Status: complete",
          `- Baseline commit: ${sessionConfig.baseline_commit}`,
          `- Latest self-verification report: ${path.basename(sv.file)}`,
          `- Self-verification synthesis: ${sv.synthesis}`,
        ]);
      }
      return { status: "complete", iteration };
    }

    consecutiveFailures += 1;
    const issues = [
      primaryVerdict.summary || "primary verifier failed",
      secondaryVerdict.summary || "secondary verifier failed",
    ];
    writeMemory(memoryPath, `Address verifier issues before next attempt:\n- ${issues.join("\n- ")}`, issues.map((item) => `- ${item}`));
    writeJson(statusPath, {
      ...readJson(statusPath),
      phase: "fixing",
      status: "retrying",
      primary_verdict: primaryVerdict.verdict,
      codex_verdict: secondaryVerdict.verdict,
      secondary_verifier_mode: secondaryMode,
      consecutive_failures: consecutiveFailures,
    });
    if (!sessionConfig.lock_worker_model) {
      const next = ladderNext(contract, currentModel, currentReasoning);
      currentModel = next.model;
      currentReasoning = next.reasoning;
    }
    if (options.debug) {
      appendDebugLog(debugPath, `[GOV] iter=${iteration} consensus_fail primary=${primaryVerdict.verdict} codex=${secondaryVerdict.verdict} failures=${consecutiveFailures}`);
    }
  }

  writeJson(statusPath, { ...readJson(statusPath), phase: "blocked", status: "blocked" });
  writeFile(blockedPath, "Reached max iterations without consensus pass.\n");
  writeEvidenceManifest(dirs.reportsDir, {
        slug,
        mode: sessionConfig.mode,
    generated_at: new Date().toISOString(),
    artifacts: [
      path.relative(projectRoot, path.join(dirs.logsDir, "session-config.json")),
      path.relative(projectRoot, path.join(dirs.logsDir, "status.json")),
      path.relative(projectRoot, blockedPath),
    ],
  });
  if (options.selfVerification) {
    const sv = await synthesizeSelfVerification(projectRoot, dirs, slug);
    writeCampaignReport(dirs.reportsDir, slug, [
      "- Mode: direct",
      "- Status: blocked",
      `- Baseline commit: ${sessionConfig.baseline_commit}`,
      `- Latest self-verification report: ${path.basename(sv.file)}`,
      `- Self-verification synthesis: ${sv.synthesis}`,
    ]);
  }
  return { status: "blocked", iteration: sessionConfig.max_iter };
}

module.exports = {
  executeDirectLoop,
  parseVerificationCommands,
  parseObjective,
  parseNextContract,
};
