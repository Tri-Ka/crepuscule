cd /home/datch/projects/Crépuscule/jeu-cartes
until [ -f art/planches/logs/codex-nains-hommes-fin.txt ]; do sleep 10; done
codex exec --skip-git-repo-check -s workspace-write -C "$PWD" - < art/prompts/nains-hommes-02.txt > art/planches/logs/codex-nains-hommes-02b.txt 2>&1
echo Terminé >> art/planches/logs/codex-nains-hommes-02b.txt
