#!/bin/bash
cd "$(dirname "$0")/../../.."
source ~/.nvm/nvm.sh
L=art/planches/logs/run-brandon2.txt
codex exec --skip-git-repo-check -s workspace-write -C "$PWD" - < art/prompts/heros-scenes/h_brandon.txt > art/planches/logs/codex-heros-h_brandon2.txt 2>&1
[ -f art/planches/heros-h_brandon.png ] && node slice-art.mjs art/planches/heros-h_brandon.png >> $L 2>&1 && echo "OK scenes" >> $L || echo "ÉCHEC scenes" >> $L
codex exec --skip-git-repo-check -s workspace-write -C "$PWD" - < art/prompts/ton2/libre_humains.txt > art/planches/logs/codex-libre_humains2.txt 2>&1
[ -f art/planches/libre_humains.png ] && node slice-art.mjs art/planches/libre_humains.png >> $L 2>&1 && echo "OK libre" >> $L || echo "ÉCHEC libre" >> $L
echo Terminé >> $L
