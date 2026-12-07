#!/bin/bash
cd /home/datch/projects/Crépuscule/jeu-cartes
source ~/.nvm/nvm.sh
codex exec --skip-git-repo-check -s workspace-write -C /home/datch/projects/Crépuscule/jeu-cartes - < art/planches/boss-cartes/$1.txt > art/planches/logs/run-boss-$1.txt 2>&1
echo Terminé >> art/planches/logs/run-boss-$1.txt
