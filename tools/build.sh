#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
for file in strip street resorts actors cars weapons; do
  if [ "$#" = 0 ] || [ "$1" = "$file" ]; then
    "${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}" -b --factory-startup --python-exit-code 1 -P "tools/$file.py"
    for model in game/models/*.glb; do gzip -f -9 "$model"; done
  fi
done
