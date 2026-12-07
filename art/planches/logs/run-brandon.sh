#!/bin/bash
cd "$(dirname "$0")/../../.."
source ~/.nvm/nvm.sh
L=art/planches/logs/run-brandon.txt
codex exec --skip-git-repo-check -s workspace-write -C "$PWD" - < art/prompts/heros-brandon-jeune.txt > art/planches/logs/codex-brandon-jeune.txt 2>&1
if [ -f art/planches/heros-brandon-jeune.png ]; then echo "OK portrait" >> $L; else echo "ÉCHEC portrait" >> $L; fi
echo Terminé >> $L
