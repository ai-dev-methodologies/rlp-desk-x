"use strict";

const os = require("os");
const path = require("path");
const { loadContract } = require("./contract");
const { exists } = require("./fs");

function repoRoot() {
  const sourceRoot = path.resolve(__dirname, "..", "..");
  if (exists(path.join(sourceRoot, "src", "contracts", "runtime-contract.json"))) {
    return sourceRoot;
  }
  const installedRoot = path.resolve(__dirname, "..");
  if (exists(path.join(installedRoot, "contracts", "runtime-contract.json"))) {
    return installedRoot;
  }
  return sourceRoot;
}

function expandHome(input) {
  if (!input.startsWith("~/")) {
    return input;
  }
  return path.join(os.homedir(), input.slice(2));
}

function installPaths(root = repoRoot()) {
  const contract = loadContract(root);
  return {
    mainPrompt: expandHome(contract.install.mainPrompt),
    legacyPromptTraces: (contract.install.legacyPromptTraces || []).map(expandHome),
    supportRoot: expandHome(contract.install.supportRoot),
    scriptsRoot: expandHome(contract.install.scriptsRoot),
    libRoot: expandHome(contract.install.libRoot),
    contractCopy: expandHome(contract.install.contractCopy),
  };
}

function runtimeRoot(projectRoot, root = repoRoot()) {
  const contract = loadContract(root);
  return path.join(projectRoot, contract.runtime.rootDirName);
}

function slugPaths(projectRoot, slug, root = repoRoot()) {
  const base = runtimeRoot(projectRoot, root);
  return {
    runtimeRoot: base,
    plansDir: path.join(base, "plans"),
    promptsDir: path.join(base, "prompts"),
    contextDir: path.join(base, "context"),
    memosDir: path.join(base, "memos"),
    logsDir: path.join(base, "logs", slug),
    reportsDir: path.join(base, "reports", slug),
  };
}

module.exports = {
  repoRoot,
  installPaths,
  runtimeRoot,
  slugPaths,
};
