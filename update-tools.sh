#!/bin/sh
# Vendors the last commit of each repo listed in tools.manifest into src/tools.
# Usage: sh update-tools.sh [name]    (no name syncs every tool)
#
# Source repos are looked up in REPOS_DIR, which can be set in .env and defaults
# to the directory containing this repo. Quote it if it has spaces.
# To add a tool, add a line to tools.manifest.
set -eu

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
MANIFEST="$SCRIPT_DIR/tools.manifest"
ONLY="${1:-}"

die () {
    echo "$1" >&2
    exit 1
}

if [ -f "$SCRIPT_DIR/.env" ]; then
    . "$SCRIPT_DIR/.env"
fi
REPOS_DIR="${REPOS_DIR:-$SCRIPT_DIR/..}"

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

sync_tool () {
    name="$1"
    repo="$2"
    subdir="$3"
    source="$REPOS_DIR/$repo"
    dest="$SCRIPT_DIR/src/tools/$name"
    staging="$TMP/$name"

    [ -d "$source" ] || die "No repo at $source"
    commit="$(git -C "$source" rev-parse --verify HEAD)" || die "No commits found in $source"
    git -C "$source" cat-file -e "$commit:LICENSE" || die "Commit the LICENSE in $source first"

    # Only committed files are exported, so work in progress never ships.
    git -C "$source" archive -o "$staging.tar" "$commit:$subdir"
    mkdir "$staging"
    tar -xf "$staging.tar" -C "$staging"
    git -C "$source" show "$commit:LICENSE" > "$staging/LICENSE"

    origin="$(git -C "$source" remote get-url origin 2>/dev/null || echo "$repo")"
    printf 'source: %s\ncommit: %s\n' "$origin" "$commit" > "$staging/VERSION"

    # Replace the old copy, so files removed upstream don't linger.
    rm -rf "$dest"
    mkdir -p "$dest"
    cp -R "$staging/." "$dest/"

    echo "Vendored $commit into $dest"
}

[ -f "$MANIFEST" ] || die "Missing $MANIFEST"

found=""
# The -n test keeps a last line that has no trailing newline.
while IFS='|' read -r name repo subdir || [ -n "$name" ]; do
    case "$name" in
        ''|'#'*) continue ;;
    esac
    [ -n "$repo" ] && [ -n "$subdir" ] || die "Missing field in $MANIFEST for '$name'"
    # The name becomes a directory that gets deleted, so keep it inside src/tools.
    case "$name" in
        .|..|*/*) die "Bad tool name in $MANIFEST: '$name'" ;;
    esac

    if [ -z "$ONLY" ] || [ "$ONLY" = "$name" ]; then
        sync_tool "$name" "$repo" "$subdir"
        found=1
    fi
done < "$MANIFEST"

[ -n "$found" ] || die "No tool named '$ONLY' in $MANIFEST"
