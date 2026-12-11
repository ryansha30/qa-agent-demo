#!/usr/bin/env bash
# Commits the QA agent's Playwright tests for one ticket to main, so they
# join the regression suite that runs after every deploy.
# Usage: bash qa/save-tests.sh <ticket-number>
set -euo pipefail

ISSUE="$1"
FILE="tests/qa/trk-${ISSUE}.spec.ts"
if [ ! -f "$FILE" ]; then
  echo "Expected $FILE to exist" >&2
  exit 1
fi

git add "$FILE"
if git diff --cached --quiet; then
  echo "No changes to $FILE"
  exit 0
fi
git -c user.name="QA Agent" -c user.email="qa-agent@users.noreply.github.com" \
  commit -qm "test(qa): regression tests for TRK-${ISSUE}"

BRANCH="$(git rev-parse --abbrev-ref HEAD)"
[ "$BRANCH" = "HEAD" ] && BRANCH=main
for attempt in 1 2 3; do
  if git pull -q --rebase origin "$BRANCH" && git push -q origin "HEAD:${BRANCH}"; then
    echo "Saved $FILE to ${BRANCH}"
    exit 0
  fi
  sleep 3
done
echo "Could not push $FILE" >&2
exit 1
