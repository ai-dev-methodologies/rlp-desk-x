---
description: "Codex-native RLP Desk — brainstorm, init, run, status, logs, clean"
argument-hint: "<brainstorm|init|run|status|logs|clean> <slug> [options]"
---

# RLP Desk for Codex

The user invoked: `/prompts:rlp-desk $ARGUMENTS`

Parse the first word as the subcommand.

## `brainstorm <description>`
- Clarify slug, objective, user stories, verification commands, risk, iteration strategy, and self-verification expectations.
- Present a worker model comparison and recommend:
  - cheap/simple: `gpt-5.3-codex-spark` with `low`
  - default: `gpt-5.3-codex-spark` with `medium`
  - escalation path: `spark low -> spark medium -> spark high -> gpt-5.4 high`
- Treat verification as consensus-first by default:
  - primary verifier: Codex gpt-5.4 high
  - secondary verifier: Codex 5.3 spark high
- Recommend `--no-lock-worker-model` only if the user explicitly wants adaptive escalation beyond the chosen default; otherwise the baseline assumes auto-upgrade is already on.
- Do not create project files.

## `init <slug> [objective]`
Run:

```bash
node ~/.codex/rlp-desk/scripts/init_rlp_desk.js <slug> "<objective>"
```

Then report the scaffolded files under `<project>/.codex/rlp-desk/`.

## `run <slug> [--mode direct|tmux] [--debug] [--with-self-verification]`
- For `--mode tmux`, run the tmux runner script.
- For direct mode, stay in the current Codex session as leader, use fresh-context worker/verifier lanes, and write the shared runtime artifacts.
- Never claim completion without fresh verification evidence.
- Default worker policy: `gpt-5.3-codex-spark` with `medium`
- Default verify policy: consensus always on
- Default verifier pair: `gpt-5.4 high` + `gpt-5.3-codex-spark high`
- Concrete commands:

```bash
node ~/.codex/rlp-desk/scripts/run_rlp_desk.js <slug> --mode direct
node ~/.codex/rlp-desk/scripts/run_rlp_desk.js <slug> --mode direct --debug --with-self-verification
node ~/.codex/rlp-desk/scripts/run_rlp_desk.js <slug> --mode direct --worker-codex-reasoning low
node ~/.codex/rlp-desk/scripts/run_rlp_desk.js <slug> --mode direct --worker-codex-reasoning medium --verifier-codex-model gpt-5.4 --verifier-codex-reasoning high
node ~/.codex/rlp-desk/scripts/run_rlp_desk.js <slug> --mode tmux
```

## `status <slug>`
Read `<project>/.codex/rlp-desk/logs/<slug>/status.json` and terminal sentinels.

```bash
node ~/.codex/rlp-desk/scripts/status_rlp_desk.js <slug>
```

## `logs <slug> [N]`
Show the most relevant recent artifacts from logs and reports for the slug.

```bash
node ~/.codex/rlp-desk/scripts/logs_rlp_desk.js <slug>
```

## `clean <slug> [--kill-session]`
Remove slug-scoped runtime artifacts under `<project>/.codex/rlp-desk/`.
If `--kill-session` is set, also tear down the recorded tmux session.

```bash
node ~/.codex/rlp-desk/scripts/clean_rlp_desk.js <slug> [--kill-session]
```
