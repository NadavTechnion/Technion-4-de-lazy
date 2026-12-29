#!/bin/bash
# Publishes the current commit to everyone who set up scripts/auto-update-mac.sh: checks, builds, and pushes the built
# extension to the `release` branch. Run it only for a version you want running in your own browser.
set -euo pipefail
cd "$(dirname "$0")/.."
root="$PWD"
BRANCH="release"
REMOTE="${1:-origin}"

[ -z "$(git status --porcelain)" ] || { echo "✗ Commit your changes first." >&2; exit 1; }
version="$(node -p "require('./package.json').version")"
source="$(git rev-parse --short HEAD)"

npm run check
npm test
npx vite build
TFDL_ALLOW_UNCONFIGURED_OUTLOOK=1 npm run package:chrome
zip="$PWD/release/technion-4-de-lazy-chrome-$version.zip"

work="$(mktemp -d)"
trap 'cd "$root" && git worktree remove --force "$work/tree" 2>/dev/null || true; rm -rf "$work"' EXIT
git worktree add -q --detach "$work/tree"
cd "$work/tree"
if git fetch -q --depth 1 "$REMOTE" "$BRANCH" 2>/dev/null; then
	git checkout -q --detach FETCH_HEAD
	old="$(node -p "require('./manifest.json').version")"
	[ "$old" != "$version" ] || { echo "✗ $version is already published. Raise the version first." >&2; exit 1; }
else
	git checkout -q --orphan "$BRANCH-first"
fi
git rm -rqf . 2>/dev/null || true
unzip -q "$zip" -d .
cat >README.md <<TEXT
Built extension, version $version, from commit $source of this repository. Load this folder with "Load unpacked".
The source code is in the other branches (GPL-3.0). Made by scripts/publish-update.sh; don't edit by hand.
TEXT
git add -A
git commit -q -m "$version (built from $source)"
git push "$REMOTE" "HEAD:refs/heads/$BRANCH"
echo "✓ Published $version to $REMOTE/$BRANCH"
