# RLP Desk Codex

Codex-native rebuild scaffold for `rlp-desk`.

## Current scope
- Codex install surface under `~/.codex/`
- project-local runtime scaffold under `<project>/.codex/rlp-desk/`
- direct-mode runtime artifact initialization
- tmux-mode runner skeleton with explicit outside-tmux rejection
- cleanup inventory for legacy prompt/support traces
- self-verification report versioning and artifact linkage
- spark-first worker defaults
- consensus-first verification defaults

## Install
```bash
npm install
```

Or:

```bash
node scripts/postinstall.js
```

## Usage
The installed prompt surface is:

```text
/prompts:rlp-desk brainstorm "<description>"
/prompts:rlp-desk init <slug> [objective]
/prompts:rlp-desk run <slug> [--mode direct|tmux]
/prompts:rlp-desk status <slug>
/prompts:rlp-desk logs <slug>
/prompts:rlp-desk clean <slug> [--kill-session]
```

## Default model policy
- Worker default: `gpt-5.3-codex-spark` with `medium`
- Cheap/simple worker start: `gpt-5.3-codex-spark` with `low`
- Escalation ladder: `spark low -> spark medium -> spark high -> gpt-5.4 high`
- Verify default: consensus on
- Primary verifier: Codex gpt-5.4 high
- Secondary verifier: Codex 5.3 spark high

## Local verification
```bash
npm test
node src/scripts/inventory_rlp_desk.js cleanup
```
