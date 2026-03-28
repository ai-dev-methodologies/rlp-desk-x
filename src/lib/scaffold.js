"use strict";

const path = require("path");
const { ensureDir, writeFile, writeJson } = require("./fs");
const { slugPaths } = require("./paths");

function workerPrompt(runtimeRoot, slug) {
  return [
    `# Worker Prompt: ${slug}`,
    "",
    "Use fresh context.",
    "Read the project-local PRD, test spec, memory, and latest context first.",
    "Only execute the contracted iteration.",
    "Write memos/{slug}-iter-signal.json when the iteration finishes.",
    `Runtime root: ${runtimeRoot}`,
    ""
  ].join("\n");
}

function verifierPrompt(runtimeRoot, slug) {
  return [
    `# Verifier Prompt: ${slug}`,
    "",
    "Use fresh context.",
    "Re-run verification from project artifacts and commands.",
    "Do not trust worker claims without evidence.",
    `Runtime root: ${runtimeRoot}`,
    ""
  ].join("\n");
}

function initScaffold(projectRoot, slug, objective) {
  const dirs = slugPaths(projectRoot, slug);
  ensureDir(dirs.plansDir);
  ensureDir(dirs.promptsDir);
  ensureDir(dirs.contextDir);
  ensureDir(dirs.memosDir);
  ensureDir(dirs.logsDir);
  ensureDir(dirs.reportsDir);

  const runtimeRoot = dirs.runtimeRoot;

  writeFile(
    path.join(dirs.plansDir, `prd-${slug}.md`),
    `# PRD: ${slug}\n\n## Objective\n${objective}\n`
  );
  writeFile(
    path.join(dirs.plansDir, `test-spec-${slug}.md`),
    `# Test Spec: ${slug}\n\n## Verification Commands\n- npm test\n- npm run verify:contracts\n\n## Criteria -> Verification Mapping\n| Criterion | Method | Evidence |\n|---|---|---|\n| scaffold exists | automated | runtime files present |\n`
  );
  writeFile(
    path.join(dirs.promptsDir, `${slug}.worker.prompt.md`),
    workerPrompt(runtimeRoot, slug)
  );
  writeFile(
    path.join(dirs.promptsDir, `${slug}.verifier.prompt.md`),
    verifierPrompt(runtimeRoot, slug)
  );
  writeFile(
    path.join(dirs.contextDir, `${slug}-latest.md`),
    `# Latest Context: ${slug}\n\n- Objective: ${objective}\n- Status: initialized\n`
  );
  writeFile(
    path.join(dirs.memosDir, `${slug}-memory.md`),
    "# Campaign Memory\n\n## Next Iteration Contract\n- TODO\n"
  );
  writeJson(path.join(dirs.logsDir, "status.json"), {
    slug,
    phase: "initialized",
    status: "ready",
  });
  writeJson(path.join(dirs.logsDir, "session-config.json"), {
    slug,
    mode: "init",
    working_dir: projectRoot,
    session_state: "ready",
  });

  return dirs;
}

module.exports = {
  initScaffold,
};
