# Codex-Only RLP Desk Rebuild: Consensus Planning Draft

Status: draft
Planning mode: deliberate / high-risk
Source of truth: `.omx/specs/deep-interview-codex-only-rlp-desk-rebuild.md`
Reference architecture only: `../rlp-desk`

## Requirements Summary
- Delete all invalid local Codex `rlp-desk` traces before rebuild, including workspace files, installed commands, hooks, config, caches, and home-directory artifacts.
- Rebuild a Codex-native surface for `brainstorm`, `init`, and `run` without carrying Claude-specific packaging or runtime dependencies.
- Reproduce the reference product capabilities: fresh-context loop, leader/worker/verifier split, filesystem-backed memory, tmux orchestration, and self-verification.
- Provide proof that self-verification behavior and report generation were reproduced at runtime, not only renamed or source-copied.
- Treat `../rlp-desk` as an architecture donor only; do not preserve `~/.claude/*`, slash-command packaging, or `Agent()`-specific flow.

## RALPLAN-DR Summary
### Principles
1. Delete invalid state first; do not migrate unknown/bad artifacts forward.
2. Borrow behavioral architecture, not Claude packaging.
3. Make runtime claims provable with artifacts, harnesses, and repeatable E2E evidence.
4. Keep Codex UX simple and explicit: install surface, command surface, and runtime directories must be inspectable.
5. Prefer filesystem state and deterministic shell boundaries over hidden in-memory orchestration.

### Decision Drivers
1. High-confidence destructive cleanup of invalid local artifacts.
2. Codex-native runtime parity for `brainstorm/init/run`, tmux mode, and self-verification.
3. Proof quality: parity must be demonstrated with runtime evidence, not design intent.

### Viable Options
#### Option A: Codex CLI + shell runner as the primary architecture
Pros:
- Closest fit to current near-empty workspace and tmux-first deterministic orchestration.
- Easier artifact cleanup, install/uninstall, and runtime observability.
- Best match for parity proof via shell harnesses and visible tmux panes.
Cons:
- Requires careful Codex prompt assembly and subprocess boundary design.
- More shell/runtime plumbing to build up front.

#### Option B: Codex native subagent leader in-process, tmux as secondary mode
Pros:
- Aligns with Codex-native capabilities and could reduce shell indirection in non-tmux runs.
- Potentially simpler interactive `run` path for low-risk work.
Cons:
- Harder to guarantee unattended loop continuity and timeout behavior.
- Self-verification parity proof becomes split across two materially different leader implementations.

#### Option C: Hybrid thin launcher with shared core engine and two frontends
Pros:
- Can share prompt assembly, state schema, and report generation across direct and tmux execution.
- Better long-term extensibility if more execution modes are needed.
Cons:
- Highest design complexity for an initial rebuild.
- Risk of premature abstraction before one Codex-native path is proven.

Decision tendency:
- Prefer Option A first, with a shared core only where it clearly reduces duplication. Defer Option C abstractions until parity is proven.

## Acceptance Criteria
1. Execution plan includes a complete discovery matrix for local Codex `rlp-desk` traces across workspace, repo-adjacent, shell config, install locations, and home directory.
2. Rebuild defines canonical Codex-native install/runtime locations and uninstall behavior.
3. `brainstorm`, `init`, and `run` are specified as Codex-native commands with concrete inputs, outputs, and generated artifacts.
4. Tmux mode is specified as a deterministic shell-led orchestration path with visible leader/worker/verifier panes and safe cleanup rules.
5. Self-verification is specified as both per-iteration evidence capture and post-campaign report generation.
6. Proof strategy includes source checks where sufficient and runtime/E2E parity harnesses where behavior matters.
7. The plan explicitly distinguishes architecture borrowed from `../rlp-desk` from Claude-specific surfaces that must not be copied.

## Implementation Steps
1. Artifact discovery and deletion plan
Acceptance:
- Enumerate all likely trace classes: current workspace, sibling repo-local state, `~/.codex/*`, shell PATH shims, launchers, completions, tmux hooks, caches, logs, test fixtures, and previously installed command surfaces.
- Define dry-run inventory command set and destructive execution command set.
- Preserve only explicitly approved artifacts; default is delete invalid Codex `rlp-desk` traces.

2. Canonical Codex-native product surface
Acceptance:
- Define install surface, CLI entrypoint naming, runtime root, and uninstall path.
- Specify command contracts for `brainstorm`, `init`, and `run`, including arguments, outputs, and failure modes.
- State what replaces Claude slash-command packaging and what does not exist in the rebuild.

3. Runtime architecture and directory layout
Acceptance:
- Define canonical directories for plans, prompts, memos, logs, status, reports, and session metadata.
- Preserve leader/worker/verifier role split and fresh-context iteration boundaries.
- Specify Codex invocation strategy, prompt assembly rules, and baseline/session-config artifacts.

4. Tmux orchestration parity design
Acceptance:
- Define pane topology, session prerequisites, foreground execution rules, and sacred-pane protections.
- Specify leader-runner responsibilities versus worker/verifier subprocess responsibilities.
- Include recovery rules for dead panes, prompt-delivery failure, missing prerequisites, and timeout handling.

5. Self-verification reproduction and proof strategy
Acceptance:
- Define iteration artifacts required for proof: done-claim, verify-verdict, status, cost/timing, campaign report, self-verification data, and versioned self-verification report.
- Define the report schema and provenance rules.
- Define runtime harnesses that prove versioned report creation, missing-prerequisite degradation, timeout behavior, and tmux-visible execution.

6. Verification and release gate
Acceptance:
- Define test pyramid across unit, integration, E2E, and observability checks.
- Require clean pass on cleanup, install, direct run, tmux run, and self-verification parity scenarios before handoff.
- Produce an evidence bundle path and checklist for final acceptance.

## Expanded Test Plan
### Unit
- Artifact discovery classifier maps paths into delete/keep/review buckets.
- Install path resolver produces canonical Codex locations only.
- Prompt assembly preserves absolute paths and role-specific scope.
- Report versioning increments `001`, `002`, etc. without overwrite.
- Timeout and graceful-degradation helpers emit stable status/report markers.

### Integration
- `brainstorm -> init` transfers approved contract fields into scaffolded PRD/test-spec/session config.
- `init -> run` produces required directory tree and baseline artifacts.
- `run --mode direct` writes iteration evidence and campaign report consistently.
- `run --mode tmux` writes the same core artifacts and status schema as direct mode.
- Uninstall removes command/install traces without deleting unrelated Codex assets.

### E2E
- Fresh machine-path install, command discovery, first-run scaffold, and clean uninstall.
- End-to-end `brainstorm/init/run` on a tiny fixture repo with verifier pass path.
- Tmux visible-pane run proving leader/worker/verifier split, pane safety, and retained inspection state.
- Self-verification campaign proving report generation, version bump on rerun, missing-Codex or missing-helper degradation, and timeout reporting.
- Cleanup E2E proving previously invalid traces are discovered and removed before rebuild.

### Observability / Proof
- Baseline log, debug log, status JSON, session config, cost/timing log, campaign report, and self-verification report all have schema checks.
- Each E2E run emits an evidence manifest with file hashes and paths.
- Proof bundle includes command transcript excerpts, pane IDs, exit codes, and artifact pointers.
- Final parity checklist compares required behaviors from `../rlp-desk` against reproduced Codex outputs.

## Pre-Mortem
1. Incomplete cleanup leaves shadow commands or hooks active.
Mitigation:
- Treat artifact discovery as a gated phase with dry-run inventory, explicit delete list, and post-delete re-scan.

2. Codex-native run path works, but tmux mode diverges and cannot prove parity.
Mitigation:
- Keep tmux mode first-class in architecture and test plan; require shared artifact schema and E2E parity before acceptance.

3. Self-verification report exists but is not evidence-derived.
Mitigation:
- Enforce provenance rules, runtime-generated source artifacts, and harnesses that inspect content, versioning, timeout, and degradation behavior.

## Risks / Mitigations
- Risk: Borrowing too much Claude packaging by accident.
Mitigation: Maintain an explicit “allowed borrow list” limited to architecture, schemas, and proof patterns.

- Risk: Destructive cleanup removes unrelated Codex or OMX state.
Mitigation: Classify by ownership, require path allowlist for destructive commands, and keep a review bucket for ambiguous traces.

- Risk: Two execution modes drift semantically.
Mitigation: Shared artifact schema, common verification suite, and parity checklist as release gate.

- Risk: Proof burden balloons scope.
Mitigation: Focus parity proof on required behaviors only: install surface, run artifacts, tmux orchestration, and self-verification outputs.

## Verification Steps
1. Run artifact inventory in dry-run mode and review delete/keep/review buckets.
2. Execute destructive cleanup and re-run inventory to prove zero invalid traces remain.
3. Validate install surface on a clean path and confirm command discovery.
4. Execute fixture `brainstorm/init/run` in direct mode and inspect evidence artifacts.
5. Execute fixture `run --mode tmux` inside tmux and capture visible-pane proof plus artifacts.
6. Re-run with self-verification enabled and confirm versioned report/data outputs, provenance, and campaign-report linkage.
7. Build final parity bundle comparing required behaviors against reference architecture expectations.

## ADR
### Decision
Build the initial Codex-only rebuild around a Codex CLI + shell-runner architecture, with tmux orchestration and self-verification treated as first-class parity targets from day one.

### Drivers
- The workspace is effectively empty aside from `.omx/tmux-hook.json`, so migration value is low and deletion-first rebuild is cheaper.
- Tmux/self-verification parity depends on deterministic shell orchestration and observable artifacts.
- The spec explicitly rejects Claude-specific packaging while preserving the reference capability set.

### Alternatives Considered
- In-process Codex-led loop as the primary architecture.
- Shared hybrid core with two equally featured frontends from the start.

### Why Chosen
- It best fits destructive cleanup, explicit install/uninstall, visible tmux execution, and runtime proof requirements with the least ambiguity.

### Consequences
- More up-front shell/runtime design work.
- Better uninstallability, inspectability, and proof-oriented verification.
- Potential future refactor into a shared core after parity is established.

### Follow-ups
- Confirm exact Codex install surface and naming before implementation freeze.
- Define delete ownership rules for ambiguous `~/.codex` and OMX-adjacent artifacts.
- Freeze artifact schemas before writing harnesses.

## Weak Assumptions
- Current workspace has no meaningful implementation beyond `.omx/tmux-hook.json`; execution should still perform full trace discovery rather than trusting this fully.
- `../rlp-desk` contains sufficient architecture and proof patterns to borrow without requiring Claude runtime compatibility.
- A Codex CLI command surface and subprocess model are available and stable enough to anchor the rebuild.
- Ambiguous local traces under shared Codex/OMX directories can be classified safely by ownership rules during execution.
