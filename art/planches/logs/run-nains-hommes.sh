cd /home/datch/projects/Crépuscule/jeu-cartes
for n in nains-hommes-01 nains-hommes-02 nains-hommes-03 nains-hommes-heros na_forge_eternelle-homme na_valda-homme; do
  codex exec --skip-git-repo-check -s workspace-write -C "$PWD" - < art/prompts/$n.txt > art/planches/logs/codex-$n.txt 2>&1
done
echo Terminé > art/planches/logs/codex-nains-hommes-fin.txt
