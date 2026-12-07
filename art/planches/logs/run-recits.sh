cd /home/datch/projects/Crépuscule/jeu-cartes
run() { sed "s#__FICHIER__#$1#g; s#__QUOI__#$2#g" art/prompts/recit-epique-modele.txt > art/prompts/recit-$3.txt; codex exec --skip-git-repo-check -s workspace-write -C "$PWD" - < art/prompts/recit-$3.txt > art/planches/logs/codex-recit-$3.txt 2>&1; }
run src/game/campaign.ts "Campagne 1 — l’Éclipse (seulement les textes de récit et de dialogue)" eclipse
run src/game/campaign2-data.ts "Campagne 2 — les Éclats" eclats
run src/game/faction-stories.ts "Histoire des Humains — le Siège de Hautemure (et toute histoire écrite en ligne dans ce fichier)" humains
run src/game/story-fees.ts "Histoire des Fées — la Reine sous la terre" fees
run src/game/story-sauriens.ts "Histoire des Sauriens — l’Éveil du volcan" sauriens
run src/game/story-dragons.ts "Histoire des Dragons — le Dernier Œuf" dragons
run src/game/story-leviathan.ts "Histoire des Pirates — le Trésor du Léviathan" pirates
run src/game/story-empty-throne.ts "Histoire des Démons — la Moisson des âmes" demons
echo Terminé > art/planches/logs/recits-fin.txt
