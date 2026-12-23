#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
for model in buggy habitat; do
  if [ "$#" = 0 ] || [ "$1" = "$model" ]; then
    "${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}" -b --factory-startup --python-exit-code 1 -P "tools/$model.py"
    for file in game/models/*.glb; do gzip -9f "$file"; done
  fi
done
