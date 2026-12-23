#!/usr/bin/env bash
set -euo pipefail
scripts=$(cd "$(dirname "$0")" && pwd)
cd "$scripts/../.."
mkdir -p outputs/trailer
python3 dev/offline.py outputs/trailer/game.html
cd outputs/trailer
export TMPDIR="$PWD"
mkdir -p native/take18 work/encounter out
cp "$scripts/"{run18,test.cjs} native/
cp "$scripts/edit.json" work/encounter/
python3 "$scripts/prepare.py"
node native/test.cjs run18
python3 "$scripts/audio10.py"
cp native/take18/{audio.json,sound.pcm} work/encounter/
cat native/take18/????.raw > work/encounter/boss.raw
python3 "$scripts/build5.py" game.html capture base boss
bash "$scripts/export.sh"
