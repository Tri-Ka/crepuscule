#!/bin/bash
cd "$(dirname "$0")/../../.."
source ~/.nvm/nvm.sh
ch=$1; shift
for h in "$@"; do
  codex exec --skip-git-repo-check -s workspace-write -C "$PWD" - < art/prompts/heros-scenes/$h.txt > art/planches/logs/codex-heros-$h.txt 2>&1
  if [ -f art/planches/heros-$h.png ]; then node slice-art.mjs art/planches/heros-$h.png >> art/planches/logs/run-heros-$ch.txt 2>&1; echo "OK $h" >> art/planches/logs/run-heros-$ch.txt; else echo "ÉCHEC $h" >> art/planches/logs/run-heros-$ch.txt; fi
done
echo Terminé >> art/planches/logs/run-heros-$ch.txt
