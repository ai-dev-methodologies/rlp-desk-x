#!/bin/zsh
set -euo pipefail

SLUG="${1:?Usage: $0 <slug> [project-root] [run args...]}"
PROJECT_ROOT="${2:-$PWD}"
shift 2 || true
EXTRA_ARGS=("$@")
RUNTIME_ROOT="$PROJECT_ROOT/.codex/rlp-desk"
LOGS_DIR="$RUNTIME_ROOT/logs/$SLUG"
REPORTS_DIR="$RUNTIME_ROOT/reports/$SLUG"
MEMOS_DIR="$RUNTIME_ROOT/memos"
SESSION_CONFIG="$LOGS_DIR/session-config.json"
STATUS_FILE="$LOGS_DIR/status.json"
CAMPAIGN_REPORT="$REPORTS_DIR/campaign-report.md"
RUNNER_JS="$HOME/.codex/rlp-desk/scripts/run_rlp_desk.js"

mkdir -p "$LOGS_DIR" "$REPORTS_DIR" "$MEMOS_DIR" "$LOGS_DIR/triggers"

if [[ -z "${TMUX:-}" ]]; then
  echo "ERROR: tmux mode requires running inside a tmux session."
  echo "Start tmux first, then retry."
  exit 1
fi

WORKER_PANE="$(tmux split-window -h -d -P -F '#{pane_id}' -c "$PROJECT_ROOT")"
VERIFIER_PANE="$(tmux split-window -v -d -P -F '#{pane_id}' -c "$PROJECT_ROOT" -t "$WORKER_PANE")"
LEADER_PANE="$(tmux display-message -p '#{pane_id}')"
SESSION_NAME="$(tmux display-message -p '#{session_name}')"

cat > "$SESSION_CONFIG" <<EOF
{
  "slug": "$SLUG",
  "mode": "tmux",
  "working_dir": "$PROJECT_ROOT",
  "session_name": "$SESSION_NAME",
  "leader_pane": "$LEADER_PANE",
  "worker_pane": "$WORKER_PANE",
  "verifier_pane": "$VERIFIER_PANE",
  "session_state": "initialized"
}
EOF

cat > "$LOGS_DIR/worker-heartbeat.json" <<EOF
{"slug":"$SLUG","role":"worker","state":"placeholder"}
EOF
cat > "$LOGS_DIR/verifier-heartbeat.json" <<EOF
{"slug":"$SLUG","role":"verifier","state":"placeholder"}
EOF

touch "$LOGS_DIR/baseline.log" "$LOGS_DIR/debug.log"
cat > "$STATUS_FILE" <<EOF
{
  "slug": "$SLUG",
  "mode": "tmux",
  "phase": "running",
  "status": "initialized"
}
EOF
cat > "$CAMPAIGN_REPORT" <<EOF
# Campaign Report: $SLUG

- Mode: tmux
- Status: initialized
- Worker/verifier panes retained until clean --kill-session
EOF

tmux send-keys -t "$WORKER_PANE" "cd \"$PROJECT_ROOT\" && clear && while true; do clear; echo '[worker pane]'; if [ -f \"$LOGS_DIR/iter-001.worker-output.md\" ]; then tail -n 80 \"$LOGS_DIR/iter-001.worker-output.md\"; else echo 'waiting for worker output...'; fi; sleep 1; done" Enter
tmux send-keys -t "$VERIFIER_PANE" "cd \"$PROJECT_ROOT\" && clear && setopt nonomatch && while true; do clear; echo '[verifier pane]'; found=0; for f in \"$LOGS_DIR\"/*verdict*.json \"$LOGS_DIR\"/*output.md; do if [ -f \"\$f\" ]; then found=1; echo \"--- \$(basename \"\$f\") ---\"; tail -n 40 \"\$f\"; fi; done; if [ \$found -eq 0 ]; then echo 'waiting for verifier artifacts...'; fi; sleep 1; done" Enter

set +e
RLP_DESK_EXECUTION_MODE=tmux node "$RUNNER_JS" "$SLUG" --mode direct "${EXTRA_ARGS[@]}"
RC=$?
set -e

cat > "$SESSION_CONFIG" <<EOF
{
  "slug": "$SLUG",
  "mode": "tmux",
  "working_dir": "$PROJECT_ROOT",
  "session_name": "$SESSION_NAME",
  "leader_pane": "$LEADER_PANE",
  "worker_pane": "$WORKER_PANE",
  "verifier_pane": "$VERIFIER_PANE",
  "session_state": "$( [ "$RC" -eq 0 ] && echo complete || echo blocked )"
}
EOF

if [ "$RC" -eq 0 ]; then
  echo "tmux runner completed for $SLUG"
else
  echo "tmux runner exited with code $RC for $SLUG"
fi

echo "tmux runner initialized for $SLUG"
echo "Leader pane:   $LEADER_PANE"
echo "Worker pane:   $WORKER_PANE"
echo "Verifier pane: $VERIFIER_PANE"
echo "Worker/verifier panes are retained for inspection. Use clean --kill-session for teardown."
exit "$RC"
