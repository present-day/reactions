#!/bin/sh
# Rejects commit messages that credit an AI agent. Give it a message file (the commit-msg hook) or a git range (CI).
set -eu
agents='claude|anthropic|copilot|codex|openai|chatgpt|gemini|cursor|devin|aider|windsurf|codeium|amazon q|jules|sweep|\[bot\]'
bad() { grep -inE "^[[:space:]]*(co-authored-by|generated[- ](with|by)|assisted-by):?.*($agents)|🤖 generated" "$@"; }

if [ -f "${1:-}" ]; then
  if bad "$1"; then echo "This repo does not credit AI agents in commits. Remove the lines above." >&2; exit 1; fi
  exit 0
fi

failed=0
for commit in $(git rev-list "${1:-HEAD}"); do
  if git log -1 --format=%B "$commit" | bad; then echo "  in $(git log -1 --format='%h %s' "$commit")" >&2; failed=1; fi
done
[ "$failed" -eq 0 ] || { echo "This repo does not credit AI agents in commits. Reword the commits above." >&2; exit 1; }
