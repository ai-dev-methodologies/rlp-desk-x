"use strict";

const path = require("path");
const { installPaths, runtimeRoot } = require("./paths");

function classifyPath(targetPath, projectRoot, root) {
  const install = installPaths(root);
  const runtime = runtimeRoot(projectRoot, root);
  const normalized = path.resolve(targetPath);

  if (
    normalized === path.resolve(install.mainPrompt) ||
    install.legacyPromptTraces.some(
      (legacyPromptPath) => normalized === path.resolve(legacyPromptPath)
    ) ||
    normalized === path.resolve(install.supportRoot) ||
    normalized.startsWith(path.resolve(install.supportRoot) + path.sep) ||
    normalized === path.resolve(runtime) ||
    normalized.startsWith(path.resolve(runtime) + path.sep)
  ) {
    return "delete";
  }

  if (normalized.endsWith(path.join(".omx", "tmux-hook.json"))) {
    return "review";
  }

  return "keep";
}

function candidatePaths(projectRoot, root) {
  const install = installPaths(root);
  const runtime = runtimeRoot(projectRoot, root);
  return [
    install.mainPrompt,
    ...install.legacyPromptTraces,
    install.supportRoot,
    path.join(install.supportRoot, "contracts", "runtime-contract.json"),
    runtime,
    path.join(projectRoot, ".omx", "tmux-hook.json"),
  ];
}

function inventory(projectRoot, root) {
  return candidatePaths(projectRoot, root).map((targetPath) => ({
    path: targetPath,
    action: classifyPath(targetPath, projectRoot, root),
  }));
}

module.exports = {
  inventory,
  classifyPath,
};
