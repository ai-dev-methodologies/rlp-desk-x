# Test Spec: Codex-Only RLP Desk Rebuild

## Verification Layers
### Unit
- path ownership classifier
- runtime contract schema loader
- prompt/install path resolver
- self-verification report versioning
- direct-mode session-config schema

### Integration
- `brainstorm -> init` scaffold transfer
- `init -> run` artifact creation
- install/uninstall limited to owned paths
- direct/tmux modes share core artifact schema

### E2E
- legacy cleanup inventory and post-delete re-scan
- direct-mode fixture run
- tmux-mode fixture run inside tmux
- self-verification rerun/versioning
- missing dependency degradation

### Observability
- JSON schema validation for status/session-config/verdict/launch logs
- evidence manifest completeness
- campaign report and self-verification linkage

## Required Commands
- `npm test`
- `npm run lint` if lint is configured
- `npm run verify:contracts`
- `npm run verify:fixtures`

## Criteria -> Verification Mapping
| Criterion | Method | Evidence |
|---|---|---|
| Cleanup classifies paths safely | automated | cleanup inventory JSON + cleanup diff JSON |
| Init creates required scaffold | automated | plans/prompts/context/memos paths exist |
| Direct mode records fresh worker/verifier launches | automated | `worker-launch.json`, `verifier-launch.json` |
| Tmux mode keeps pane/session contract | automated + manual capture | `session-config.json`, heartbeat logs, tmux capture |
| Self-verification report versions correctly | automated | `self-verification-report-001.md`, `-002.md` |
| Campaign report links latest SV report | automated | `campaign-report.md` |
