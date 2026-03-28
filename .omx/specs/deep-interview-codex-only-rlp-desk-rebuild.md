# Deep Interview Spec: Codex-Only RLP Desk Rebuild

## Metadata
- Profile: `standard`
- Rounds: `4`
- Final ambiguity: `0.115`
- Threshold: `0.20`
- Context type: `brownfield`
- Source snapshot: `.omx/context/codex-only-rlp-desk-rebuild-20260328T025203Z.md`
- Transcript: `.omx/interviews/codex-only-rlp-desk-rebuild-20260328T025203Z.md`

## Clarity breakdown
| Dimension | Score |
|---|---:|
| Intent | 0.90 |
| Outcome | 0.86 |
| Scope | 0.93 |
| Constraints | 0.84 |
| Success | 0.84 |
| Context | 0.82 |

Readiness gates:
- Non-goals: resolved
- Decision boundaries: resolved

## Intent
- Remove the current local Codex-specific `rlp-desk` setup because it is considered a wrong/invalid output.
- Rebuild a Codex-only `rlp-desk` that borrows the proven orchestration model from the Claude implementation without keeping Claude-specific packaging or runtime dependencies.

## Desired outcome
- A Codex-native `rlp-desk` design and implementation plan that preserves the useful product surface of the reference implementation:
  - `brainstorm`
  - `init`
  - `run`
  - `tmux mode`
  - `self-verification`
- The rebuilt system must include a proof path showing that self-verification behavior was actually reproduced, not only described.

## In scope
- Full removal planning for all local Codex `rlp-desk` artifacts, including workspace traces, installed commands, hooks, and home-directory artifacts.
- Codex-native redesign of the command/install/interface surface.
- Reuse of the following architectural patterns from `../rlp-desk`:
  - Leader / Worker / Verifier role split
  - fresh-context iteration boundaries
  - filesystem-backed memory and status artifacts
  - shell/tmux orchestration mode
  - self-verification reporting and proof-oriented verification workflow
- A migration/rebuild plan that defines:
  - deletion/discovery of old artifacts
  - canonical directory layout
  - command surface
  - runtime loop behavior
  - tmux orchestration model
  - self-verification reproduction strategy
  - test and proof strategy

## Out of scope / Non-goals
- Preserving Claude-specific packaging, command paths, or `Agent()`-based execution as dependencies.
- Maintaining backward compatibility with the existing local Codex `rlp-desk` output.
- Treating Claude-specific files such as `~/.claude/...` as canonical targets for the rebuilt Codex version.

## Decision boundaries
- The assistant may choose the Codex-native install and command surface autonomously.
- The assistant may redesign interface details as long as the resulting system preserves the required capabilities:
  - `brainstorm`
  - `init`
  - `run`
  - `tmux mode`
  - `self-verification`
- The assistant should translate Claude-only behaviors into Codex-native equivalents rather than mirroring Claude surfaces mechanically.

## Constraints
- Planning is required before implementation.
- The reference implementation is `../rlp-desk`; it should inform architecture and verification strategy.
- The rebuild should favor deletion of invalid legacy artifacts over migration.
- The proof bar is high for self-verification: report generation and behavior must be demonstrably reproduced.

## Testable acceptance criteria
1. The plan identifies all categories of legacy Codex `rlp-desk` artifacts to remove, including home-directory install traces and hooks.
2. The plan defines a Codex-native replacement surface for `brainstorm`, `init`, and `run`.
3. The plan includes a tmux execution design that is equivalent in purpose to the reference repo's shell-leader mode.
4. The plan includes a self-verification design that reproduces both runtime behavior and artifact generation, not just naming.
5. The plan specifies how self-verification parity will be proven:
   - source-level checks where appropriate
   - runtime harness or E2E proof where behavior matters
   - explicit evidence outputs/artifacts
6. The plan distinguishes reusable architecture from Claude-specific implementation detail and avoids carrying the latter into the new design without justification.
7. The plan states what the new canonical install/config/runtime locations will be for the Codex version.

## Assumptions exposed and resolved
- Assumption: only the agent pattern was needed.
  - Resolved: false. Full command surface plus tmux and self-verification parity are required.
- Assumption: only workspace-local cleanup was needed.
  - Resolved: false. Full local cleanup, including installed artifacts, is required.
- Assumption: Claude command surfaces might be preserved.
  - Resolved: false. Claude-specific surfaces are non-goals; capability translation is required instead.
- Assumption: interface design might need explicit user approval.
  - Resolved: false. The assistant has design autonomy for the Codex-native surface.

## Technical context findings
- Current `rlp-desk-codex` workspace has effectively no implementation, only `.omx/tmux-hook.json`.
- Reference repo `../rlp-desk` contains the reusable conceptual model and the proof strategy for tmux/self-verification.
- Reference repo packages itself into `~/.claude/commands` and `~/.claude/ralph-desk`, which should be treated as Claude-specific implementation detail.
- Reference repo already demonstrates that self-verification is not just a prompt concern; it includes concrete report-generation and runtime/E2E test harnesses.

## Condensed transcript
- User wants a Codex-only rebuild, not a minimal adapter.
- User requires `brainstorm/init/run/tmux/self-verification` parity.
- User wants all existing local Codex `rlp-desk` traces removed because they are invalid.
- User does not want Claude-specific surfaces preserved.
- User grants autonomy for the Codex-native interface design.
