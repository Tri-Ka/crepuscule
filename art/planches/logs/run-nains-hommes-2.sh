cd /home/datch/projects/Crépuscule/jeu-cartes
for n in nains-hommes-scenes nains-hommes-avatars; do codex exec --skip-git-repo-check -s workspace-write -C "$PWD" - < art/prompts/$n.txt > art/planches/logs/codex-$n.txt 2>&1; done
echo Terminé > art/planches/logs/codex-nains-hommes-2-fin.txt
