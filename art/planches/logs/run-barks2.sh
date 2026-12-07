#!/bin/bash
cd "$(dirname "$0")/../../.."
source ~/.nvm/nvm.sh
codex exec --skip-git-repo-check -s workspace-write -C "$PWD" - < art/prompts/repliques-relecture.txt > art/planches/logs/codex-barks2.txt 2>&1
echo Terminé >> art/planches/logs/codex-barks2.txt
