#!/usr/bin/env bash
# Publishes screenshots to the "qa-evidence" branch so ticket comments can
# show them, then prints the web address to use for each file.
# Usage: bash qa/publish-evidence.sh <ticket-number> <folder-with-png-files>
set -euo pipefail

ISSUE="$1"
SRC="$2"
RUN="${GITHUB_RUN_ID:-local-$(date +%s)}"
REPO="${GITHUB_REPOSITORY:-$(gh repo view --json nameWithOwner -q .nameWithOwner)}"
DEST="evidence/trk-${ISSUE}/${RUN}"

shopt -s nullglob
files=("$SRC"/*.png)
if [ ${#files[@]} -eq 0 ]; then
  echo "No .png files found in $SRC" >&2
  exit 1
fi

WORK="$(mktemp -d)"
trap 'git worktree remove --force "$WORK" >/dev/null 2>&1 || true' EXIT

if git fetch -q origin "+refs/heads/qa-evidence:refs/remotes/origin/qa-evidence" 2>/dev/null; then
  git worktree add -q --detach "$WORK" origin/qa-evidence
else
  git worktree add -q --detach "$WORK"
  (cd "$WORK" && git checkout -q --orphan qa-evidence && git rm -rfq . >/dev/null 2>&1 || true)
  printf '# QA evidence\n\nScreenshots the QA agent attached to tickets. Generated automatically.\n' > "$WORK/README.md"
fi

mkdir -p "$WORK/$DEST"
cp "${files[@]}" "$WORK/$DEST/"

cd "$WORK"
git add -A
git -c user.name="QA Agent" -c user.email="qa-agent@users.noreply.github.com" \
  commit -qm "QA evidence for TRK-${ISSUE} (run ${RUN})"
for attempt in 1 2 3; do
  if git push -q origin HEAD:refs/heads/qa-evidence; then break; fi
  [ "$attempt" = 3 ] && { echo "Could not push evidence" >&2; exit 1; }
  sleep 2
  git fetch -q origin "+refs/heads/qa-evidence:refs/remotes/origin/qa-evidence"
  git rebase -q origin/qa-evidence
done

echo "Evidence base URL: https://raw.githubusercontent.com/${REPO}/qa-evidence/${DEST}/"
for f in "${files[@]}"; do
  echo "https://raw.githubusercontent.com/${REPO}/qa-evidence/${DEST}/$(basename "$f")"
done
