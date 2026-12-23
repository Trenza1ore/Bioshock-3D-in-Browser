#!/usr/bin/env bash
set -euo pipefail
scripts=$(cd "$(dirname "$0")" && pwd)
cd "$scripts/../../outputs/trailer"
unset ONLY
for lang in en zh; do
  if [[ "$lang" == zh ]]; then
    export ONLY=phone,back,welcome,keys,pipesGame,safety,maps,below,second,part2,end
  fi
  TRAILER_LANG="$lang" node "$scripts/trailer.cjs" work out/Rapture-Touch.mp4 "$scripts/qr.png" "out/Return-to-Rapture-V10-$lang.mp4"
done
