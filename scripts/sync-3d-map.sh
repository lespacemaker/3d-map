#!/usr/bin/env bash
# Pousse main sur les deux dépôts :
#   - origin (QuentinDel/lespacemaker-carte-noel), relié à Netlify ;
#   - lespacemaker/3d-map, copie du même code.
# Ce dépôt-ci est en SHA-256 et 3d-map en SHA-1 : les commits sont recopiés un par un (patchs),
# à partir du dernier commit déjà présent sur 3d-map (repéré par son titre). Jamais de push forcé.
set -euo pipefail
ROOT=$(git rev-parse --show-toplevel)
MIRROR=${MIRROR:-$(dirname "$ROOT")/3d-map}
REMOTE=https://github.com/lespacemaker/3d-map

git -C "$ROOT" push origin main

[ -d "$MIRROR/.git" ] || git clone --quiet "$REMOTE" "$MIRROR"
git -C "$MIRROR" fetch --quiet origin main
git -C "$MIRROR" checkout --quiet main
git -C "$MIRROR" merge --quiet --ff-only origin/main

last=$(git -C "$MIRROR" log -1 --format=%s)
base=$(git -C "$ROOT" log --format='%H %s' main | awk -v s="$last" 'substr($0, index($0, " ") + 1) == s { print $1; exit }')
[ -n "$base" ] || { echo "Dernier commit de 3d-map introuvable ici : « $last »" >&2; exit 1; }

n=$(git -C "$ROOT" rev-list --count "$base"..main)
if [ "$n" -eq 0 ]; then echo "3d-map déjà à jour."; exit 0; fi
patches=$(mktemp -d)
git -C "$ROOT" format-patch --quiet -o "$patches" "$base"..main
git -C "$MIRROR" am --quiet --committer-date-is-author-date "$patches"/*.patch
rm -rf "$patches"
git -C "$MIRROR" push --quiet origin main
echo "3d-map à jour : $n commit(s), $(git -C "$MIRROR" rev-parse --short main)"
