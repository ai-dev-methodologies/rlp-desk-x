"use strict";

const fs = require("fs");
const path = require("path");

function contractPath(repoRoot) {
  const candidates = [
    path.join(repoRoot, "src", "contracts", "runtime-contract.json"),
    path.join(repoRoot, "contracts", "runtime-contract.json"),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return candidates[0];
}

function loadContract(repoRoot) {
  const file = contractPath(repoRoot);
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

module.exports = {
  contractPath,
  loadContract,
};
