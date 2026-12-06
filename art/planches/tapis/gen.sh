#!/bin/bash
# $1 = faction, $2 = décor imprimé, $3 = teinte du centre
cd /home/datch/projects/Crépuscule/jeu-cartes
source ~/.nvm/nvm.sh
codex exec --skip-git-repo-check -s workspace-write -C /home/datch/projects/Crépuscule/jeu-cartes - > art/planches/logs/run-tapis-$1.txt 2>&1 <<EOF
Génère UNE image avec ton outil de génération d'images, au format paysage le plus large possible, puis copie-la à art/planches/tapis/tapis_$1.png (rien d'autre à faire).

Sujet : un VRAI TAPIS DE JEU DE CARTES (playmat en néoprène, comme ceux des tournois de jeux de cartes à collectionner), vu exactement de dessus, à plat, bien droit, pour un jeu de cartes fantasy au style cartoon comique (traits encrés, couleurs saturées). Ce tapis est celui du peuple : $1.
- Forme : un long rectangle horizontal très allongé (environ 4 fois plus large que haut) aux COINS BIEN ARRONDIS ; il occupe presque toute la largeur de l'image, centré.
- Bord : une fine COUTURE SURJETÉE noire tout autour, régulière, identique sur les quatre côtés, sans rivet, cuir, bois ni métal.
- Surface : néoprène mat légèrement granuleux, avec une ILLUSTRATION IMPRIMÉE au crépuscule : $2. L'illustration se voit surtout aux extrémités gauche et droite (environ un cinquième de la largeur de chaque côté) ; elle se fond progressivement vers le centre, qui est presque uni et TRÈS SOMBRE ($3), pour que des cartes et des icônes posées dessus restent bien lisibles.
- Aucun texte, aucun logo, aucun personnage au premier plan, aucune zone de carte dessinée.
- Fond autour du tapis : MAGENTA PUR #FF00FF uni, sans ombre ni dégradé (il sera détouré).
EOF
echo Terminé >> art/planches/logs/run-tapis-$1.txt
