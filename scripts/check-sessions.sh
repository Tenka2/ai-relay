#!/usr/bin/env bash
# Fails if Chromium session data (cookies, storage, profiles) is tracked by git.
# Session cookies grant full account access — they must never reach a repository
# or a release artifact.
set -euo pipefail

cd "$(dirname "$0")/.."

if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  echo "check-sessions: not a git repository, skipping"
  exit 0
fi

pattern='(^|/)(Cookies(-journal)?|Partitions|Local Storage|Session Storage|IndexedDB|Service Worker|WebStorage)(/|$)'
matches="$(git ls-files | grep -E "$pattern" || true)"

if [ -n "$matches" ]; then
  echo "check-sessions: session data must not be tracked by git:" >&2
  echo "$matches" >&2
  echo "Remove it from the index and rotate the affected sessions." >&2
  exit 1
fi

echo "check-sessions: OK (no tracked session data)"
