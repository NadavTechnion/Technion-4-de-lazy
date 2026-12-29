#!/bin/bash
# Keeps a "Load unpacked" copy of the extension up to date on a Mac.
#
# What it does, once:
#   1. Puts the built extension (the `release` branch of the repository below) in a folder, with git.
#   2. Installs a small background job that runs `git fetch` on that folder every hour.
# The extension itself notices the new version within about 20 minutes and reloads at a quiet moment.
#
#   bash auto-update-mac.sh              install (asks which folder)
#   bash auto-update-mac.sh uninstall    remove the background job; the extension's folder stays
#
# Whatever is pushed to that branch runs in your browser, so only push there what you trust.
set -euo pipefail

REPO="${TFDL_REPO:-https://github.com/NadavTechnion/Technion-4-de-lazy.git}"
BRANCH="release"
LABEL="com.technion-4-de-lazy.update"
DEFAULT="$HOME/technion-4-de-lazy"
SUPPORT="$HOME/Library/Application Support/technion-4-de-lazy"
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"

say() { printf '%s\n' "$*"; }
fail() { say "✗ $*" >&2; exit 1; }
is_ours() { [ -f "$1/manifest.json" ] && grep -q '"name": *"Technion 4 de lazy' "$1/manifest.json"; }

if [ "${1:-}" = "uninstall" ]; then
	launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
	rm -f "$PLIST" "$SUPPORT/update.sh"
	say "✓ העדכון האוטומטי הוסר. התיקייה של התוסף נשארה במקומה."
	exit 0
fi

[ "$(uname)" = "Darwin" ] || fail "הסקריפט הזה מיועד למק."
git --version >/dev/null 2>&1 || fail "git לא מותקן. הריצו: xcode-select --install, ואז נסו שוב."

say "איזו תיקייה של התוסף כרום טוען עכשיו?"
say "גררו אותה לכאן ולחצו Enter, או לחצו רק Enter כדי ליצור תיקייה חדשה ($DEFAULT)."
printf '> '
# Without -r on purpose: a folder dragged into Terminal arrives with backslashes before spaces.
# shellcheck disable=SC2162
read answer || answer=""
folder="${answer%"${answer##*[![:space:]]}"}"

fresh=no
moved=no
if [ -n "$folder" ]; then
	[ -d "$folder" ] || fail "לא מצאתי תיקייה כזאת: $folder"
	folder="$(cd "$folder" && pwd -P)"
	is_ours "$folder" || fail "זו לא התיקייה של התוסף (אין בה manifest.json שלו): $folder"
	case "$folder/" in
	"$HOME/Downloads/"* | "$HOME/Desktop/"* | "$HOME/Documents/"* | "$HOME/Library/Mobile Documents/"*)
		say "macOS לא נותן למשימות רקע לגעת בהורדות, בשולחן העבודה, במסמכים וב-iCloud, אז אצור תיקייה חדשה במקום."
		folder=""
		moved=yes
		;;
	esac
fi
if [ -z "$folder" ]; then
	folder="$DEFAULT"
	fresh=yes
	if [ -e "$folder" ]; then
		is_ours "$folder" || fail "כבר קיים משהו אחר ב-$folder. הזיזו אותו ונסו שוב."
		fresh=no
	fi
	mkdir -p "$folder"
fi

say "מוריד את הגרסה האחרונה אל $folder …"
cd "$folder"
[ -d .git ] || git init -q
git remote remove origin 2>/dev/null || true
git remote add origin "$REPO"
git fetch -q --depth 1 origin "$BRANCH"
git checkout -q -f -B "$BRANCH" FETCH_HEAD

mkdir -p "$SUPPORT" "$(dirname "$PLIST")"
cat >"$SUPPORT/update.sh" <<UPDATE
#!/bin/bash
# Installed by auto-update-mac.sh. Runs every hour; does nothing when there is no new version.
cd $(printf '%q' "$folder") || exit 1
git fetch -q --depth 1 origin $BRANCH || exit 1
[ "\$(git rev-parse HEAD)" = "\$(git rev-parse FETCH_HEAD)" ] && exit 0
git reset -q --hard FETCH_HEAD && echo "\$(date '+%F %T') \$(git log -1 --format=%s)"
UPDATE

xml() { printf '%s' "$1" | sed -e 's/&/\&amp;/g' -e 's/</\&lt;/g' -e 's/>/\&gt;/g'; }
cat >"$PLIST" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>Label</key><string>$LABEL</string>
	<key>ProgramArguments</key>
	<array><string>/bin/bash</string><string>$(xml "$SUPPORT/update.sh")</string></array>
	<key>StartInterval</key><integer>3600</integer>
	<key>RunAtLoad</key><true/>
	<key>StandardOutPath</key><string>$(xml "$SUPPORT/update.log")</string>
	<key>StandardErrorPath</key><string>$(xml "$SUPPORT/update.log")</string>
</dict>
</plist>
PLIST
launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
# Right after a bootout macOS may still be cleaning up, so try once more.
launchctl bootstrap "gui/$(id -u)" "$PLIST" 2>/dev/null || { sleep 3; launchctl bootstrap "gui/$(id -u)" "$PLIST"; }

version="$(sed -n 's/.*"version": *"\([0-9.]*\)".*/\1/p' manifest.json | head -1)"
say "✓ מוכן: גרסה $version, והעדכון האוטומטי פועל."
say ""
if [ "$fresh" = yes ] || [ "$moved" = yes ]; then
	say "נשאר לעשות פעם אחת: ב-chrome://extensions לחצו Load unpacked ובחרו את $folder,"
	say "ואז הסירו או כבו שם את העותקים האחרים של התוסף."
	open -R "$folder/manifest.json" 2>/dev/null || true
else
	say "נשאר לעשות פעם אחת: ב-chrome://extensions לחצו ↻ על התוסף."
fi
say "להסרה: bash auto-update-mac.sh uninstall"
