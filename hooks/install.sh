#!/bin/sh
# Installs the prepare-commit-msg hook in the git repository you run it from.
#   sh /path/to/ai-use-levels/hooks/install.sh [--force]
# It refuses to replace a different hook unless you pass --force.
set -eu

src=$(cd "$(dirname "$0")" && pwd)
cli="$src/../scripts/ai-use.mjs"
[ -f "$cli" ] || { echo "install: $cli not found" >&2; exit 1; }
cli=$(cd "$(dirname "$cli")" && pwd)/ai-use.mjs

dir=$(git rev-parse --git-path hooks) || { echo "install: run this inside a git repository" >&2; exit 1; }
mkdir -p "$dir"
target="$dir/prepare-commit-msg"

case "$cli" in
  *"'"* | *'&'* | *'|'* | *'\'*)
    echo "install: the path $cli has a quote, &, | or backslash, which the installer can't bake into the hook. Move the clone, or set AI_USE_CLI instead." >&2
    exit 1
    ;;
esac

tmp=$(mktemp)
trap 'rm -f "$tmp"' EXIT
sed "s|^baked=''|baked='$cli'|" "$src/prepare-commit-msg" > "$tmp"

if [ -e "$target" ] && ! cmp -s "$tmp" "$target" && [ "${1:-}" != "--force" ]; then
  echo "install: $target exists and differs. Pass --force to replace it." >&2
  exit 1
fi
cp "$tmp" "$target"
chmod +x "$target"
echo "installed $target"
echo "Set AI_USE_LEVEL, AI_USE_HAND, AI_USE_DOOR and AI_USE_TOOL to tag a commit."
