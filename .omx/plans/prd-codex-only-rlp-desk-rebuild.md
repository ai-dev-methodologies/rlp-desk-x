# PRD: Codex-Only RLP Desk Rebuild

## Objective
Replace the invalid local Codex `rlp-desk` setup with a Codex-native rebuild that preserves the useful `brainstorm/init/run/tmux/self-verification` capability set from `../rlp-desk` without carrying Claude-specific packaging or runtime dependencies.

## User Stories
### US-001: Safe legacy cleanup
Given an environment that may contain invalid legacy Codex `rlp-desk` traces
When the rebuild inventory and cleanup flow runs
Then all product-owned legacy traces are classified into `delete|keep|review`, product-owned invalid traces can be removed, and shared user state is preserved by default

### US-002: Codex-native scaffold and command surface
Given a user in a project directory
When they use the Codex-native `rlp-desk` surface for `brainstorm`, `init`, `status`, `logs`, and `clean`
Then the runtime scaffold is created under `<project>/.codex/rlp-desk/`, install artifacts are limited to `~/.codex/prompts/rlp-desk.md` and `~/.codex/rlp-desk/`, and command behavior is deterministic and inspectable

### US-003: Direct-mode fresh-context run loop
Given a scaffolded project with PRD and test spec
When the user runs `rlp-desk` in direct mode
Then the leader uses fresh-context worker/verifier lanes, writes the shared artifact schema, and reaches terminal state only through verification-backed sentinels

### US-004: Tmux-mode orchestration parity
Given a scaffolded project running inside tmux
When the user runs `rlp-desk` in tmux mode
Then the system uses a shell-led leader, visible leader/worker/verifier panes, heartbeat/restart/trigger invariants, and retains worker/verifier panes for inspection until explicit cleanup

### US-005: Engine-neutral self-verification proof
Given a completed or terminal campaign
When self-verification is enabled
Then the system generates versioned self-verification reports from runtime artifacts, records degraded mode when report synthesis cannot use Codex, and links the latest report from the campaign report

## Non-goals
- Preserving Claude-specific packaging such as `~/.claude/*`
- Maintaining compatibility with the invalid legacy Codex `rlp-desk` output
- Mutating shared `.omx/tmux-hook.json` as part of the rebuilt product runtime

## Constraints
- Runtime contract source of truth lives in `src/contracts/runtime-contract.json`
- Installed support root is `~/.codex/rlp-desk/`
- Per-project runtime root is `<project>/.codex/rlp-desk/`
- Direct mode is Codex-native
- Tmux mode is shell-led

## Done When
- The shared runtime contract, command surface, cleanup manifest, direct/tmux runners, and self-verification generator are implemented
- Verification covers unit, integration, E2E, and observability/schema checks
- A final evidence bundle proves parity-critical behavior
