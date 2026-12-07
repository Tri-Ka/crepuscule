#!/bin/bash
# usage: run-ton2.sh <chaîne> <clé>...
cd "$(dirname "$0")/../../.."
source ~/.nvm/nvm.sh
ch=$1; shift
for k in "$@"; do
  codex exec --skip-git-repo-check -s workspace-write -C "$PWD" - < art/prompts/ton2/$k.txt > art/planches/logs/codex-ton2-$k.txt 2>&1
  if [ -f art/planches/$k.png ]; then node slice-art.mjs art/planches/$k.png >> art/planches/logs/run-ton2-$ch.txt 2>&1; echo "OK $k" >> art/planches/logs/run-ton2-$ch.txt; else echo "ÉCHEC $k" >> art/planches/logs/run-ton2-$ch.txt; fi
done
echo Terminé >> art/planches/logs/run-ton2-$ch.txt
