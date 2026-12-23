#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
for file in strip actors cars weapons; do
  if [ "$#" = 0 ] || [ "$1" = "$file" ]; then
    "${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}" -b --factory-startup --python-exit-code 1 -P "tools/$file.py"
    gzip -f -9 "game/models/$file.glb" 2>/dev/null || true
  fi
done
