// Planches d'émotes, une par faction (6 émotes : salut, bravo, merci, oups, wow, grr), même mise en page.
// Usage : node art/prompts/emotes.mjs <faction>  → écrit art/prompts/emotes-<faction>.txt et art/planches/emotes-<faction>.json
import fs from 'node:fs';
const PERSO = {
  humains: "un petit écuyer humain trapu et jovial, casque rond en acier à plumet bleu, tabard bleu roi orné d'un soleil doré, joues rondes",
  orcs: "un petit orc grunt trapu à la peau vert olive, deux crocs qui dépassent, crâne rasé avec une crête noire, épaulière de cuir et d'os",
  squelettes: "un petit squelette rigolo à la grosse tête de crâne, yeux qui brillent d'une lueur violette, bout de cape violette en lambeaux",
  elfes: "une petite elfe archère à grandes oreilles pointues, capuche vert feuille, cheveux blonds, petite feuille dans les cheveux",
  nains: "un petit nain trapu à la longue barbe rousse tressée, casque de bronze à cornes courtes, gros nez rouge",
  demons: "un petit diablotin rouge vif à petites cornes noires, queue fourchue, ailes de chauve-souris minuscules, yeux jaunes",
};
const f = process.argv[2];
if (!PERSO[f]) throw new Error('faction ?');
const txt = `Génère UNE SEULE image avec ton outil de génération d'images, en t'inspirant du style de l'image de référence art/planches/nav-01.png (ouvre-la pour la regarder) : une planche d'émotes pour le jeu de cartes original « Crépuscule ». Enregistre-la exactement à art/planches/emotes-${f}.png (PNG paysage 3:2, la plus grande résolution disponible). Ne crée ni ne modifie aucun autre fichier.

Mise en page (impératif) : grille stricte de 3 colonnes × 2 rangées, 6 cases de même taille, séparées par des bandes NOIR PUR (#000000) bien droites et d'épaisseur uniforme, avec la même bande noire sur le pourtour. Le fond de CHAQUE case est un aplat uni MAGENTA PUR (#FF00FF), sans dégradé, sans ombre portée, sans décor. Un seul sujet par case, centré, occupant environ 80 % de la case, entièrement à l'intérieur. N'utilise aucune teinte rose ou magenta dans les sujets. Aucun texte, aucune lettre, aucun chiffre.

Personnage (le MÊME dans les 6 cases, reconnaissable) : ${PERSO[f]}. Style : autocollant d'émote de jeu mobile casual, cartoon comique très expressif, grosse tête, contours sombres épais, aplats vifs, ombrage doux, reflets brillants. Cadrage buste (tête et bras bien visibles), expressions exagérées et lisibles même en petit.

Les 6 émotes, de gauche à droite puis de haut en bas :
1. « Salut » : grand signe de la main, grand sourire joyeux, clin d'œil.
2. « Bien joué » : il applaudit, air admiratif, petites étoiles dorées autour.
3. « Merci » : il s'incline poliment, yeux fermés et sourire doux, un petit cœur rouge flotte au-dessus.
4. « Oups » : il se cache les yeux d'une main, gêné, une goutte de sueur sur la tempe.
5. « Waouh » : bouche grande ouverte, yeux énormes et brillants, petits traits de surprise.
6. « Grrr » : furieux, sourcils froncés, joues rouges, petit nuage de fumée noire au-dessus de la tête, poing levé.

À la fin, indique le chemin écrit, ses dimensions et la taille du fichier.
`;
fs.writeFileSync(`art/prompts/emotes-${f}.txt`, txt);
fs.writeFileSync(`art/planches/emotes-${f}.json`, JSON.stringify({ cols: 3, rows: 2, dir: 'decor', key: '#ff00ff', square: false, inset: 0.02, trim: true, webSize: 384, cards: ['salut', 'bravo', 'merci', 'oups', 'wow', 'grr'].map((e) => `emote_${f}_${e}`) }));
