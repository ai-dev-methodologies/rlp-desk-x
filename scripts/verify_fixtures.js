#!/usr/bin/env node
"use strict";

const fs = require("fs");
const os = require("os");
const path = require("path");
const { initScaffold } = require("../src/lib/scaffold");

const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "rlp-desk-codex-"));
const slug = "fixture";
initScaffold(tempRoot, slug, "fixture objective");

const required = [
  `.codex/rlp-desk/plans/prd-${slug}.md`,
  `.codex/rlp-desk/plans/test-spec-${slug}.md`,
  `.codex/rlp-desk/prompts/${slug}.worker.prompt.md`,
  `.codex/rlp-desk/prompts/${slug}.verifier.prompt.md`,
  `.codex/rlp-desk/context/${slug}-latest.md`,
  `.codex/rlp-desk/memos/${slug}-memory.md`,
  `.codex/rlp-desk/logs/${slug}/status.json`,
];

for (const relative of required) {
  const file = path.join(tempRoot, relative);
  if (!fs.existsSync(file)) {
    throw new Error(`Missing fixture path: ${relative}`);
  }
}

console.log(`fixture scaffold OK: ${tempRoot}`);
