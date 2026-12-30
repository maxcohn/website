#!/bin/sh
# Vendors the last commit of linear-calendar-view into src/tools.
# Usage: sh update-linear-calendar.sh [path/to/linear-calendar-view]
#TODO: Better path definition instead of relative for the source repo and abstract this to work with multiple repos
set -eu

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
SOURCE="${1:-$SCRIPT_DIR/../linear-calendar-view}"
DEST="$SCRIPT_DIR/src/tools/linear-calendar"

die () {
    echo "$1" >&2
    exit 1
}

COMMIT="$(git -C "$SOURCE" rev-parse --verify HEAD)" || die "No commits found in $SOURCE"
git -C "$SOURCE" cat-file -e "$COMMIT:LICENSE" || die "Commit the LICENSE in $SOURCE first"

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

# Only committed files are exported, so work in progress never ships.
git -C "$SOURCE" archive -o "$TMP/app.tar" "$COMMIT:src"
mkdir "$TMP/app"
tar -xf "$TMP/app.tar" -C "$TMP/app"
git -C "$SOURCE" show "$COMMIT:LICENSE" > "$TMP/app/LICENSE"

NAME="$(git -C "$SOURCE" remote get-url origin 2>/dev/null || echo linear-calendar-view)"
printf 'source: %s\ncommit: %s\n' "$NAME" "$COMMIT" > "$TMP/app/VERSION"

# Replace the old copy, so files removed upstream don't linger.
rm -rf "$DEST"
mkdir -p "$DEST"
cp -R "$TMP/app/." "$DEST/"

echo "Vendored $COMMIT into $DEST"
