# Codex-Only RLP Desk Rebuild Plan

Status: approved-draft
Planning mode: consensus / deliberate
Source of truth: `.omx/specs/deep-interview-codex-only-rlp-desk-rebuild.md`
Reference donor: `../rlp-desk` architecture and proof patterns only
Implementation repo: `/Users/kyjin/dev/own/ai-dev-methodologies/ai-dev-methodologies-hq/workspace/rlp-desk-codex`

## Requirements Summary
- Delete all invalid local Codex `rlp-desk` traces before rebuilding.
- Rebuild a Codex-native surface for `brainstorm`, `init`, and `run`.
- Preserve the donor's capability set, not its Claude-specific surface:
  - fresh-context leader/worker/verifier loop
  - filesystem-backed memory and runtime artifacts
  - tmux orchestration
  - self-verification
- Prove self-verification behavior with runtime evidence, not just matching filenames.

## RALPLAN-DR Summary
### Principles
1. Delete invalid state first; do not migrate bad artifacts forward.
2. Borrow behavior and proof patterns, not Claude packaging or runtime assumptions.
3. Separate owned paths from shared user state before destructive cleanup.
4. Make runtime behavior provable through shared artifact contracts and E2E evidence.
5. Keep one source of truth for runtime contracts so docs, tests, and runners do not drift.

### Decision Drivers
1. Safe destructive cleanup across workspace and home-directory traces.
2. Codex-native ergonomics for direct use without losing tmux proofability.
3. High-confidence parity for tmux and self-verification behavior.

### Viable Options
#### Option A: Shell-first everywhere
Pros:
- Simplest tmux parity story.
- Easy to make cleanup/install/runtime explicit.
Cons:
- Overfits Claude-era constraints.
- Weakest Codex-native direct UX.

#### Option B: Codex-native direct mode + shell-led tmux mode
Pros:
- Best match to the requirement to translate Claude behavior into Codex-native equivalents.
- Keeps tmux on the deterministic shell path where parity matters most.
Cons:
- Two leader surfaces must stay aligned.
- Requires tighter shared artifact contracts.

#### Option C: Shared core with dual frontends from day one
Pros:
- Strong long-term deduplication.
- Could reduce future drift.
Cons:
- Highest abstraction cost before one path is proven.
- Adds risk to a cleanup-first rebuild.

### Chosen Direction
- Choose **Option B**.
- `run --mode direct` is Codex-native.
- `run --mode tmux` is shell-led and proof-oriented.
- Both modes share one artifact schema, one verification suite, and one parity checklist.

## ADR
### Decision
Build the new product as a dual-surface Codex system:
- direct mode: Codex-native leader path
- tmux mode: shell-led leader path
- shared contracts: artifact schema, verification suite, proof harnesses

### Drivers
- The spec requires Codex-native behavior, not shell-first imitation of Claude limitations.
- Tmux parity and self-verification proof are strongest with deterministic shell orchestration.
- The current Codex output is invalid, so a cleanup-first rebuild is cheaper than migration.

### Alternatives considered
- Shell-first for both modes.
- Immediate shared-core abstraction.

### Why chosen
- It preserves Codex-native ergonomics where the donor's Claude-specific constraint does not apply.
- It keeps tmux on the path best suited for explicit pane control, heartbeat/restart logic, and visible proof.
- It avoids premature abstraction while still forcing shared contracts where drift would be dangerous.

### Consequences
- Two leader surfaces exist, but they are constrained by one artifact contract.
- Tmux implementation remains shell-heavy.
- Direct mode can evolve without inheriting Claude's turn-model workarounds.

### Follow-ups
- Freeze the owned-path manifest before any destructive script is written.
- Freeze the runtime artifact schema before doc/help/tests are generated.
- Freeze the engine-neutral self-verification contract before implementing report generation.

## Authoritative Path Model
### 1. Source-of-truth dev paths
- Repository root: `/Users/kyjin/dev/own/ai-dev-methodologies/ai-dev-methodologies-hq/workspace/rlp-desk-codex`
- Canonical runtime contract source: `/Users/kyjin/dev/own/ai-dev-methodologies/ai-dev-methodologies-hq/workspace/rlp-desk-codex/src/contracts/runtime-contract.json`
- Canonical prompt sources: `/Users/kyjin/dev/own/ai-dev-methodologies/ai-dev-methodologies-hq/workspace/rlp-desk-codex/src/prompts/*`
- Canonical runner/install sources: `/Users/kyjin/dev/own/ai-dev-methodologies/ai-dev-methodologies-hq/workspace/rlp-desk-codex/src/scripts/*`

### 2. Installed support paths
- Installed main prompt: `~/.codex/prompts/rlp-desk.md`
- Installed support root: `~/.codex/rlp-desk/`
- Installed contract copy: `~/.codex/rlp-desk/contracts/runtime-contract.json`
- Ownership:
  - install/uninstall may create or remove only these product-owned installed paths
  - no shared `.omx` files are owned here

### 3. Target-project runtime paths
- Runtime root: `<project>/.codex/rlp-desk/`
- Ownership:
  - `init`, `run`, `status`, `logs`, and `clean` operate here
  - this is the only mutable per-project runtime area
  - `clean` never removes source-of-truth dev files or installed support files unless explicitly acting on uninstall

Authority rule:
- Dev repo paths define the product.
- Installed support paths are deployed copies of dev repo sources.
- Target-project runtime paths are generated state only.

## Acceptance Criteria
1. The plan defines an owned-path manifest with `delete`, `keep`, and `review` buckets for every legacy Codex `rlp-desk` trace category.
2. The plan defines canonical Codex-native install, runtime, and uninstall surfaces without relying on `~/.claude/*`.
3. The plan defines `brainstorm`, `init`, and `run` contracts with concrete inputs, outputs, and generated artifacts.
4. The plan fixes mode leadership explicitly:
   - direct mode is Codex-native
   - tmux mode is shell-led
5. The plan defines tmux parity invariants, not just pane layout.
6. The plan defines self-verification as an engine-neutral artifact contract with proof scenarios for versioning, degradation, timeout, and campaign linkage.
7. The plan establishes one runtime contract source of truth reused by docs, tests, and runners.

## Implementation Steps
### 1. Discovery and deletion design
Deliverables:
- `owned-path-manifest.md`
- `artifact-inventory.md`
- dry-run inventory command set
- destructive cleanup command set

Requirements:
- Inventory all likely legacy trace classes:
  - current workspace files
  - repo-adjacent `.omx` state
  - installed commands/launchers
  - shell config shims
  - home-directory product folders
  - logs/caches/reports
  - tmux/runtime hooks
- Every discovered path must be classified as:
  - `delete`: owned by the invalid Codex `rlp-desk`
  - `keep`: clearly unrelated shared user state
  - `review`: ambiguous ownership
- Shared OMX/Codex state must never be deleted by category alone.
- `.omx/tmux-hook.json` must be explicitly classified, not implicitly wiped.

Acceptance:
- A dry-run inventory produces a stable report of candidate traces.
- A post-delete re-scan proves no `delete` traces remain.
- `review` bucket paths are surfaced explicitly for manual confirmation during execution planning.

### 2. Canonical Codex-native product surface
Deliverables:
- install layout spec
- uninstall layout spec
- command contract spec

Requirements:
- Freeze the canonical command/install surface now:
  - primary interactive command: `~/.codex/prompts/rlp-desk.md`
  - installed support root: `~/.codex/rlp-desk/`
  - implementation-repo runtime root: `/Users/kyjin/dev/own/ai-dev-methodologies/ai-dev-methodologies-hq/workspace/rlp-desk-codex/.codex/rlp-desk/`
  - target-project runtime root template: `<project>/.codex/rlp-desk/`
  - canonical runtime-contract source file: `/Users/kyjin/dev/own/ai-dev-methodologies/ai-dev-methodologies-hq/workspace/rlp-desk-codex/src/contracts/runtime-contract.json`
- Define the command surface for:
  - `brainstorm`
  - `init`
  - `run`
  - `status`
  - `logs`
  - `clean`
- Replace Claude slash-command assumptions with Codex-native entrypoints.
- Keep naming, help text, docs, and generated scaffolds aligned to the same contract source.

Canonical invocation mapping:
- `/prompts:rlp-desk brainstorm "<description>"`
- `/prompts:rlp-desk init <slug> [objective]`
- `/prompts:rlp-desk run <slug> [--mode direct|tmux] [options]`
- `/prompts:rlp-desk status <slug>`
- `/prompts:rlp-desk logs <slug> [N]`
- `/prompts:rlp-desk clean <slug> [--kill-session]`

Acceptance:
- Each command has defined arguments, outputs, failure modes, and artifact side effects.
- Install/uninstall only touches owned paths from the manifest.

### 3. Shared runtime contract and directory layout
Deliverables:
- runtime contract spec
- artifact schema spec
- canonical directory layout

Requirements:
- Freeze one directory layout for plans, prompts, context, memos, logs, reports, and session metadata under `<project>/.codex/rlp-desk/`.
- Freeze one artifact schema reused by both modes.
- Core artifacts:
  - `plans/prd-<slug>.md`
  - `plans/test-spec-<slug>.md`
  - `prompts/<slug>.worker.prompt.md`
  - `prompts/<slug>.verifier.prompt.md`
  - `context/<slug>-latest.md`
  - `memos/<slug>-memory.md`
  - `memos/<slug>-iter-signal.json`
  - `memos/<slug>-done-claim.json`
  - `memos/<slug>-verify-verdict.json`
  - `memos/<slug>-complete.md`
  - `memos/<slug>-blocked.md`
  - `logs/<slug>/baseline.log`
  - `logs/<slug>/debug.log`
  - `logs/<slug>/status.json`
  - `logs/<slug>/session-config.json`
  - `logs/<slug>/worker-launch.json`
  - `logs/<slug>/verifier-launch.json`
  - `logs/<slug>/circuit-breaker.json`
  - `logs/<slug>/iter-<NNN>.worker-prompt.md`
  - `logs/<slug>/iter-<NNN>.verifier-prompt.md`
  - `reports/<slug>/campaign-report.md`
  - `reports/<slug>/self-verification-report-<NNN>.md`
  - `reports/<slug>/evidence-manifest.json`
  - `reports/<slug>/parity-checklist.md`
- Mode-specific extensions:
  - cleanup phase:
    - `logs/<slug>/cleanup-inventory.json`
    - `logs/<slug>/cleanup-diff.json`
  - tmux mode:
    - `logs/<slug>/worker-heartbeat.json`
    - `logs/<slug>/verifier-heartbeat.json`
    - `logs/<slug>/triggers/worker-<NNN>.sh`
    - `logs/<slug>/triggers/verifier-<NNN>.sh`
- Define prompt assembly rules and absolute-path handling once.

Acceptance:
- Direct and tmux modes produce the same core artifact set and schema.
- Tests and docs can reference one contract document without mode-specific duplication.

### 4. Direct-mode design
Deliverables:
- direct-mode orchestration spec

Requirements:
- `run --mode direct` is Codex-native.
- The direct-mode dispatch mechanism is fixed now:
  - leader: current Codex session via `~/.codex/prompts/rlp-desk.md`
  - worker: native Codex child agent with `executor` role, `fork_context=false`
  - verifier: native Codex child agent with `verifier` role, `fork_context=false`
- Exact direct-mode entry contract:
  - user enters `/prompts:rlp-desk run <slug> --mode direct`
  - leader resolves the scaffold under `<project>/.codex/rlp-desk/`
  - `init` must already have created:
    - `plans/prd-<slug>.md`
    - `plans/test-spec-<slug>.md`
    - `prompts/<slug>.worker.prompt.md`
    - `prompts/<slug>.verifier.prompt.md`
    - `context/<slug>-latest.md`
    - `memos/<slug>-memory.md`
  - `run` always uses `memos/<slug>-iter-signal.json` in both direct and tmux modes so worker completion semantics are unified
  - `run` writes terminal artifacts only via `memos/<slug>-complete.md` or `memos/<slug>-blocked.md`
  - leader writes `worker-launch.json` before dispatch and `verifier-launch.json` before verification
  - each launch log must record `iteration`, `role`, `agent_type`, `fork_context=false`, `prompt_path`, `working_dir`, `started_at`, `completed_at`, and `exit_status`
- Command read/write contract:
  - `brainstorm`: reads installed prompt/help only; writes no persistent project artifacts
  - `init`: writes scaffold files under `<project>/.codex/rlp-desk/`
  - `run`: reads scaffold files and writes loop artifacts, reports, and terminal sentinels
  - `status`: reads `logs/<slug>/status.json`, `memos/<slug>-complete.md`, `memos/<slug>-blocked.md`, and `logs/<slug>/session-config.json`
  - `logs`: reads `logs/<slug>/*`, `reports/<slug>/*`, and per-iteration prompt artifacts
  - `clean`: deletes slug-scoped runtime artifacts under `<project>/.codex/rlp-desk/`; with `--kill-session` also tears down the recorded tmux session
- Direct-mode `session-config.json` minimum schema:
  - `slug`
  - `mode` = `direct`
  - `working_dir`
  - `baseline_commit`
  - `worker_agent_type`
  - `verifier_agent_type`
  - `verify_mode`
  - `with_self_verification`
  - `max_iter`
  - `current_iteration`
  - `session_state`
  - tmux-only fields are omitted, not null-filled
- The leader loop may use Codex-native execution surfaces, but it must still honor:
  - leader/worker/verifier split
  - fresh-context iteration boundaries
  - filesystem-backed memory
  - verifier independence
- Verifier independence is guaranteed by:
  - separate role prompt
  - no shared conversational history with worker
  - evidence read only from project artifacts and fresh commands
- Direct mode must not inherit shell-first design unless required by a concrete Codex limitation discovered during implementation.

Acceptance:
- The direct-mode plan shows how worker/verifier calls remain fresh-context and bounded.
- Direct mode emits the shared artifact schema without tmux-specific shortcuts.

### 5. Tmux-mode parity design
Deliverables:
- tmux runner spec
- pane lifecycle spec

Requirements:
- `run --mode tmux` is shell-led.
- Freeze the canonical tmux contract now:
  - running outside tmux is rejected with a deterministic remediation message
  - pane topology is `Leader | Worker / Verifier`
  - the invoking leader pane is sacred and is never killed by product cleanup
  - worker/verifier panes remain after completion/failure for inspection
  - full pane/session teardown happens only through explicit `clean --kill-session`
- Freeze tmux parity invariants:
  - atomic writes
  - write-then-notify trigger delivery
  - pane-ID persistence
  - copy-mode guard
  - heartbeat freshness tracking
  - restart/backoff policy
  - idle nudge policy
- Existing `.omx/tmux-hook.json` is **not** product-owned:
  - classify as `review` during cleanup
  - preserve by default
  - the rebuilt product must use its own config under `<project>/.codex/rlp-desk/` instead of mutating shared OMX hook state

Acceptance:
- The plan defines one tmux behavioral contract with no doc/runtime split.
- The invariants above are explicitly testable.

### 6. Engine-neutral self-verification design
Deliverables:
- self-verification contract
- report schema
- proof scenario matrix

Requirements:
- Define self-verification independently of Claude-specific report generation.
- The contract must cover:
  - per-iteration evidence capture
  - campaign-level report generation
  - versioned report naming
  - campaign-report linkage
  - missing-dependency degradation
  - timeout handling
  - provenance markers showing reports derive from runtime artifacts
- Choose a Codex-native or engine-neutral report generator, but the contract must not depend on Claude runtime.
- The generator choice is fixed now:
  - primary path: `codex exec` non-interactive report synthesis from runtime artifacts
  - fallback path: deterministic shell templating that records degraded mode in the report when `codex` synthesis is unavailable
- The report contract must live in `<implementation-repo>/src/contracts/runtime-contract.json` and be copied into `~/.codex/rlp-desk/contracts/runtime-contract.json` at install time.
- The report contract must live in `/Users/kyjin/dev/own/ai-dev-methodologies/ai-dev-methodologies-hq/workspace/rlp-desk-codex/src/contracts/runtime-contract.json` and be copied into `~/.codex/rlp-desk/contracts/runtime-contract.json` at install time.

Acceptance:
- Proof scenarios exist for success, rerun/versioning, missing dependency, timeout, and artifact linkage.
- Report content is derived from runtime artifacts, not static template fill only.

### 7. Verification and proof gate
Deliverables:
- verification matrix
- parity checklist
- evidence bundle layout

Requirements:
- Verification must cover:
  - unit
  - integration
  - E2E
  - observability/schema
- Proof must include:
  - cleanup evidence
  - install/uninstall evidence
  - direct-mode fixture run
  - tmux-mode fixture run
  - self-verification rerun/versioning
  - final parity checklist against donor-required behavior

Acceptance:
- No completion claim without the evidence bundle.
- Self-verification parity is demonstrated by runtime artifacts and tests, not prose.

## Expanded Test Plan
### Unit
- owned-path classifier maps discovered paths to `delete|keep|review`
- install-path resolver emits owned Codex locations only
- prompt assembly preserves absolute paths and role-specific scope
- report versioning increments without overwrite
- timeout and graceful-degradation helpers emit stable markers
- runtime schema validators catch drift across docs/tests/runners

### Integration
- `brainstorm -> init` transfers contract fields into scaffold artifacts
- `init -> run` creates the required directory tree and baseline artifacts
- direct mode writes the shared artifact schema
- tmux mode writes the same shared artifact schema
- uninstall removes only manifest-owned traces

### E2E
- clean install/uninstall on a fresh fixture path
- full `brainstorm/init/run` on a small fixture repo
- tmux run proving visible panes, pane safety, and retained inspection state
- self-verification rerun proving report version bump and campaign linkage
- destructive cleanup proof showing invalid traces are removed and shared state survives

### Observability
- schema checks for baseline log, debug log, status JSON, session config, campaign report, self-verification report, and evidence manifest
- proof bundle includes file hashes, pane IDs, exit codes, and artifact pointers
- final parity checklist compares donor-required behavior to reproduced Codex outputs

## Risks and Mitigations
- Risk: destructive cleanup touches unrelated shared Codex/OMX state.
Mitigation: manifest ownership model with `review` bucket and post-delete re-scan.

- Risk: direct and tmux semantics drift.
Mitigation: one runtime contract source of truth plus shared schema tests.

- Risk: self-verification report exists but is not evidence-derived.
Mitigation: provenance contract, runtime artifact linkage, and E2E proof scenarios.

- Risk: tmux behavior is documented one way and implemented another.
Mitigation: freeze one canonical tmux contract before implementation and reuse it across help/docs/tests.

## Verification Steps
1. Produce dry-run artifact inventory and owned-path manifest.
2. Validate `delete|keep|review` classification, especially shared `.omx` and home-directory paths.
3. Execute destructive cleanup and prove zero owned invalid traces remain.
4. Validate install surface and command discovery on a clean fixture.
5. Run direct mode on a fixture and inspect shared artifacts.
6. Run tmux mode on a fixture and capture pane proof plus shared artifacts.
7. Re-run with self-verification enabled and prove versioned outputs, degradation behavior, timeout handling, and campaign linkage.
8. Build the final evidence bundle and parity checklist.

## Invariant-to-Evidence Map
| Invariant / Scenario | Proof artifact | Assertion |
|---|---|---|
| Owned-path cleanup completeness | `<project>/.codex/rlp-desk/logs/<slug>/cleanup-inventory.json` | all `delete` paths removed; all `keep` paths preserved |
| Shared state survival | `<project>/.codex/rlp-desk/logs/<slug>/cleanup-diff.json` | `.omx/tmux-hook.json` and other `keep/review` paths unchanged unless explicitly reclassified |
| Direct fresh-context worker isolation | `<project>/.codex/rlp-desk/logs/<slug>/worker-launch.json` | worker run has independent launch record and no reused worker transcript |
| Direct verifier independence | `<project>/.codex/rlp-desk/logs/<slug>/verifier-launch.json` + `<project>/.codex/rlp-desk/memos/<slug>-verify-verdict.json` | verifier launched separately after done-claim and reads artifacts fresh |
| Atomic writes | `<project>/.codex/rlp-desk/logs/<slug>/debug.log` + schema checks | all watched JSON artifacts parse successfully during concurrent polling tests |
| Write-then-notify | `<project>/.codex/rlp-desk/logs/<slug>/debug.log` + `logs/<slug>/triggers/*.sh` timestamps | prompt file write timestamp <= trigger file execute timestamp |
| Pane-ID persistence | `<project>/.codex/rlp-desk/logs/<slug>/session-config.json` | leader/worker/verifier pane IDs recorded and reused |
| Copy-mode guard | `<project>/.codex/rlp-desk/logs/<slug>/debug.log` | send suppressed or retried when pane is in copy mode |
| Heartbeat freshness | `<project>/.codex/rlp-desk/logs/<slug>/worker-heartbeat.json` and `verifier-heartbeat.json` | stale heartbeat triggers configured recovery path |
| Restart/backoff | `<project>/.codex/rlp-desk/logs/<slug>/debug.log` + `logs/<slug>/circuit-breaker.json` | retry count and backoff window match contract |
| Idle nudge policy | `<project>/.codex/rlp-desk/logs/<slug>/debug.log` | nudge recorded only after configured idle threshold |
| Outside-tmux rejection | CLI stderr/help snapshot | deterministic message instructs user to start tmux first |
| Pane retention after completion | tmux capture + `<project>/.codex/rlp-desk/logs/<slug>/session-config.json` | worker/verifier panes still exist after terminal state until `clean --kill-session` |
| Self-verification success | `<project>/.codex/rlp-desk/reports/<slug>/self-verification-report-001.md` | report exists and cites runtime artifacts |
| Self-verification rerun/versioning | `<project>/.codex/rlp-desk/reports/<slug>/self-verification-report-002.md` | second run increments report version without overwrite |
| Missing dependency degradation | `<project>/.codex/rlp-desk/reports/<slug>/campaign-report.md` + latest self-verification report | degraded mode recorded when `codex` synthesis unavailable |
| Timeout handling | `<project>/.codex/rlp-desk/reports/<slug>/campaign-report.md` + `logs/<slug>/debug.log` | timeout status and reason recorded without corrupting artifact set |
| Campaign linkage | `<project>/.codex/rlp-desk/reports/<slug>/campaign-report.md` | campaign report links latest self-verification report path/version |
| Final parity proof | `<project>/.codex/rlp-desk/reports/<slug>/evidence-manifest.json` + `reports/<slug>/parity-checklist.md` | all required donor behaviors mapped to reproduced Codex evidence |

## Available-Agent-Types Roster
- `planner`: plan revisions and sequencing
- `architect`: runtime boundary and contract design
- `critic`: plan quality gate
- `executor`: implementation of shell/docs/tests/artifacts
- `debugger`: failure triage during parity work
- `test-engineer`: proof harness and verification matrix design
- `verifier`: final completion evidence review
- `writer`: command/help/docs alignment

## Follow-up Staffing Guidance
- For `$ralph`:
  - `executor` high: deletion manifest, runtime contracts, tmux runner, self-verification generator
  - `test-engineer` medium: unit/integration/E2E and parity checklist
  - `verifier` high: final evidence bundle review
- For `$team`:
  - Lane 1 `executor`: cleanup manifest + install/uninstall surface
  - Lane 2 `executor`: direct-mode and shared artifact schema
  - Lane 3 `executor`: tmux runner and invariants
  - Lane 4 `test-engineer`: self-verification proof harnesses and parity checks
  - Lane 5 `writer` or `verifier`: docs/help/runtime-contract sync and final review

## Launch Hints
- `$ralph /Users/kyjin/dev/own/ai-dev-methodologies/ai-dev-methodologies-hq/workspace/rlp-desk-codex/.omx/plans/codex-only-rlp-desk-rebuild-plan.md`
- `$team /Users/kyjin/dev/own/ai-dev-methodologies/ai-dev-methodologies-hq/workspace/rlp-desk-codex/.omx/plans/codex-only-rlp-desk-rebuild-plan.md`

## Team Verification Path
- Team phase proves:
  - cleanup manifest correctness
  - shared artifact schema
  - direct-mode fixture behavior
  - tmux-mode invariants
  - self-verification runtime proof
- Ralph follow-up verifies:
  - no open plan gaps remain
  - full evidence bundle exists
  - parity checklist is satisfied
  - no known errors remain before closing

## Applied Improvements
- Added explicit `delete|keep|review` ownership manifest requirement for safe cleanup.
- Changed chosen direction from shell-first everywhere to `Codex-native direct + shell-led tmux`.
- Expanded tmux parity into concrete invariants instead of pane-layout-only language.
- Reframed self-verification as an engine-neutral artifact contract.
- Added a single runtime contract source of truth requirement to prevent doc/test/runtime drift.
