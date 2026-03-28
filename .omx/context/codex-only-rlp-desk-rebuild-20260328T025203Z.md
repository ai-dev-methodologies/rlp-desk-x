# Deep Interview Context Snapshot

## Task statement
- Remove the locally configured Codex-specific `rlp-desk` setup.
- Rebuild a Codex-only setup that borrows only the Claude Code `rlp-desk` agent pattern from `../rlp-desk`.
- Produce a plan first, not implementation.

## Desired outcome
- An execution-ready plan for a Codex-first `rlp-desk` redesign.
- The redesign should preserve the useful orchestration pattern from the Claude implementation while avoiding unnecessary Claude-specific surfaces.

## Stated solution
- Delete the current local Codex-side `rlp-desk` setup.
- Refer to `../rlp-desk`.
- Use `deep-interview` before planning.

## Probable intent hypothesis
- The user wants to stop maintaining a parallel Codex-specific `rlp-desk` layer and instead keep a smaller, cleaner Codex-native orchestration model.
- The likely target is to preserve the proven loop structure rather than port every command, file, or CLI UX from the Claude repo.

## Known facts / evidence
- Current workspace `rlp-desk-codex` has no project files; only `.omx/tmux-hook.json` exists.
- `.omx/tmux-hook.json` currently enables tmux injections for `ralph`, `ultrawork`, and `team`.
- Reference repo `../rlp-desk` is Claude-centered.
- In `../rlp-desk`, the core pattern is `Leader -> fresh Worker -> fresh Verifier`.
- In `../rlp-desk`, filesystem artifacts are the persistent memory surface (`plans`, `context`, `memos`, `logs`).
- In `../rlp-desk`, Claude execution uses `Agent()` or `claude -p`.
- In `../rlp-desk`, Codex support is present but secondary/optional and is invoked through `codex` CLI rather than as the primary architectural assumption.
- Installer/uninstaller in `../rlp-desk` target `~/.claude/commands` and `~/.claude/ralph-desk`, which is Claude-specific packaging.

## Constraints
- The output for this turn should be a plan, not direct implementation.
- The user explicitly wants a Codex-only direction.
- The design should use `../rlp-desk` as reference, not as something to copy wholesale.
- The workspace sits under HQ orchestration rules; runtime state can be kept under `.omx/`.

## Unknowns / open questions
- Does "delete current local Codex setup" mean only this workspace, or also any installed command/hooks outside the repo?
- Which parts of `../rlp-desk` are in-scope to preserve: loop architecture only, or also brainstorm/init/run UX and scaffold layout?
- Should the new Codex-only design support only one execution mode initially, or preserve a later path for tmux/background mode?
- Should verification remain a separate verifier lane from day one, or can the first version use a lighter verification contract?

## Decision-boundary unknowns
- What may Codex decide alone versus what requires user confirmation during the redesign?
- Is deletion of external local install targets allowed automatically if found?
- Is compatibility with existing `.omx/tmux-hook.json` expected, optional, or intentionally removed?

## Likely codebase touchpoints
- `../rlp-desk/README.md`
- `../rlp-desk/docs/architecture.md`
- `../rlp-desk/docs/getting-started.md`
- `../rlp-desk/src/commands/rlp-desk.md`
- `../rlp-desk/src/scripts/init_ralph_desk.zsh`
- `../rlp-desk/src/scripts/run_ralph_desk.zsh`
- `../rlp-desk/scripts/postinstall.js`
- `../rlp-desk/scripts/uninstall.js`
