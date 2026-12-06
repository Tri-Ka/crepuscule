// Deux émotes de plus (« Attends… » et « Hein ? ») pour les 6 factions, sur 2 planches de 3 factions.
// Colonnes = factions, rangée 1 = attends, rangée 2 = hein.
// Usage : node art/prompts/emotes2.mjs a|b  → art/prompts/emotes2-<x>.txt et art/planches/emotes2-<x>.json
import fs from 'node:fs';
const PERSO = {
  humains: "le petit écuyer humain (casque rond à plumet bleu, tabard bleu au soleil doré)",
  orcs: "le petit orc grunt (peau vert olive, crocs, crête noire, épaulière de cuir et d'os)",
  squelettes: "le petit squelette (grosse tête de crâne, yeux violets lumineux, cape violette en lambeaux)",
  elfes: "la petite elfe archère (capuche vert feuille, cheveux blonds, oreilles pointues)",
  nains: "le petit nain (longue barbe rousse tressée, casque de bronze à cornes courtes, gros nez rouge)",
  demons: "le petit diablotin rouge (cornes noires, queue fourchue, petites ailes, yeux jaunes)",
};
const SETS = { a: ['humains', 'orcs', 'squelettes'], b: ['elfes', 'nains', 'demons'] };
const x = process.argv[2], fs3 = SETS[x];
if (!fs3) throw new Error('a ou b ?');
const txt = `Génère UNE SEULE image avec ton outil de génération d'images. Ouvre d'abord et regarde attentivement les images de référence ${fs3.map((f) => `art/planches/emotes-${f}.png`).join(', ')} : ce sont des planches d'émotes déjà faites pour le jeu de cartes original « Crépuscule ». Tu dois dessiner DEUX nouvelles émotes pour chacun de ces trois personnages, dans EXACTEMENT le même style, les mêmes couleurs et le même personnage que sur sa planche de référence. Enregistre l'image exactement à art/planches/emotes2-${x}.png (PNG paysage 3:2, la plus grande résolution disponible). Ne crée ni ne modifie aucun autre fichier.

Mise en page (impératif) : grille stricte de 3 colonnes × 2 rangées, 6 cases de même taille, séparées par des bandes NOIR PUR (#000000) bien droites et d'épaisseur uniforme, avec la même bande noire sur le pourtour. Le fond de CHAQUE case est un aplat uni MAGENTA PUR (#FF00FF), sans dégradé, sans ombre portée, sans décor. Un seul sujet par case, centré, occupant environ 80 % de la case, entièrement à l'intérieur. N'utilise aucune teinte rose ou magenta dans les sujets. Aucun texte, aucune lettre, aucun chiffre, aucun point d'interrogation écrit.

Colonnes (un personnage par colonne, le même dans ses deux cases) :
- colonne 1 : ${PERSO[fs3[0]]} ;
- colonne 2 : ${PERSO[fs3[1]]} ;
- colonne 3 : ${PERSO[fs3[2]]}.

Rangées :
1. « Attends… » (rangée du haut) : il patiente, impatient, bras croisés, tapote du pied, yeux mi-clos et moue blasée, un petit sablier doré flotte à côté de lui.
2. « Hein ? » (rangée du bas) : perplexe et déconcerté, tête penchée, un sourcil levé, se gratte la tête, petites spirales de confusion autour de la tête.

Style : autocollant d'émote de jeu mobile casual, cartoon comique très expressif, grosse tête, contours sombres épais, aplats vifs, ombrage doux, reflets brillants. Cadrage buste (tête et bras bien visibles), expressions exagérées et lisibles même en petit.

À la fin, indique le chemin écrit, ses dimensions et la taille du fichier.
`;
fs.writeFileSync(`art/prompts/emotes2-${x}.txt`, txt);
const cards = [...fs3.map((f) => `emote_${f}_attends`), ...fs3.map((f) => `emote_${f}_hein`)];
fs.writeFileSync(`art/planches/emotes2-${x}.json`, JSON.stringify({ cols: 3, rows: 2, dir: 'decor', key: '#ff00ff', square: false, inset: 0.02, trim: true, webSize: 384, cards }));
