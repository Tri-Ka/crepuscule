// Planches de l'extension « Pioche 2 » (20 cartes par faction) : écrit un prompt complet et un manifeste par planche.
// Style : bloc STYLE et références REF repris à l'identique de art/prompts/cartes6.mjs (même rendu que les autres cartes).
// Usage : node art/prompts/cartes-pioche2.mjs, puis générer chaque planche (Codex), puis
//         node slice-art.mjs art/planches/planche-pioche2-01.png ...
import fs from 'node:fs';

const FACTIONS = [
    'humains',
    'orcs',
    'squelettes',
    'elfes',
    'nains',
    'demons',
    'fees',
    'sauriens',
    'pirates',
    'dragons',
];

/** Bloc de style commun à toutes les cartes du jeu (copie exacte de cartes6.mjs). */
const STYLE = `Style commun à toutes les cases (original, à ne pas copier d'un jeu existant) : cartoon comique et attachant de jeu mobile casual. Personnages trapus aux proportions exagérées (grosse tête, petit corps), formes rondes et simples, contours sombres épais et propres, aplats de couleurs vives avec un ombrage doux, expressions très marquées et un peu ridicules, petit gag visuel par case. Rendu net, lisible en très petit format. Fond simple uni ou dégradé léger aux couleurs du crépuscule (violet et ambre), sujet centré en buste ou en pied. Humains : petits soldats médiévaux bonhommes, couleurs bleu nuit, acier et or. Orcs : peau gris-vert, petites défenses, plus balourds que méchants, cuir brun et os. Squelettes : os blanc cassé, robes et lueurs violettes, rouille, plutôt rigolos que terrifiants. Elfes : élancés, longues oreilles, tons vert forêt, argent et or, ambiance de sous-bois et de lune. Nains : très trapus, barbes énormes souvent tressées, casques ronds et armures rivetées, tons acier, cuivre, or et rouge brique, ambiance de forge et de mine. Fées : petites fées et lutins rondouillards aux ailes translucides, tons rose, lilas, turquoise et or pâle, poussière scintillante, champignons et fleurs géantes, clairière au clair de lune, espiègles. Sauriens : hommes-lézards trapus à grosse tête, écailles vert vif, turquoise et jaune, crêtes colorées, parures de plumes et d'os, marais ensoleillé avec nénuphars et roseaux, langues qui dépassent et yeux globuleux. Pirates : pirates bonhommes à grosse tête, tricornes, bandeaux, jambes de bois, barbes tressées, rayures bleu et blanc, rouge vif, bois et or des trésors, ponts de navire et voiles. Dragons : dragons cartoon trapus et ronds à grosse tête, écailles rouge rubis, or, bronze ou vert émeraude, petites ailes, fumée aux naseaux ; kobolds minuscules à museau de lézard et casque trop grand ; montagnes volcaniques et grottes à trésors. Pour une carte de sort, illustrer l'effet en action avec un petit personnage de la faction.`;

/** Deux illustrations existantes par faction, que Codex ouvre pour imiter le rendu (copie de cartes6.mjs). */
const REF = {
    h: 'art/humains/h_roi.png, art/humains/h_chevalier.png',
    o: 'art/orcs/o_chef.png, art/orcs/o_gobelin.png',
    sq: 'art/autres/sq_squelette.png, art/autres/sq_vampire.png',
    el: 'art/autres/el_archere.png, art/autres/el_druidesse.png',
    na: 'art/nains/na_mineur.png, art/nains/na_forgeron.png',
    de: 'art/demons/de_farceur.png, art/demons/de_cornu.png',
    fe: 'art/fees/fe_abeille.png, art/fees/fe_amanite.png',
    sa: 'art/sauriens/sa_ancien_ecailleux.png, art/sauriens/sa_apothicaire_ecailleux.png',
    pi: 'art/pirates/pi_abordeur.png, art/pirates/pi_abordeur_chef.png',
    dr: 'art/dragons/dr_chef_meute.png, art/dragons/dr_chevaucheur_dragon.png',
};

/** Cadrage : les descriptions varient les poses, mais le rendu reste celui des cartes ordinaires. */
const CADRAGE = [
    'Cadrage (impératif) : comme sur les cartes existantes, le personnage principal est GRAND, centré, en buste ou en pied,',
    'et remplit la case ; décor réduit à un ou deux accessoires sur un fond simple en dégradé violet et ambre.',
    'Les indications de pose des descriptions (vu de dos, de profil, accroupi, plongée…) servent à varier les attitudes',
    'd’une case à l’autre, jamais à faire un plan large avec des personnages minuscules ni un décor détaillé.',
    'Chaque case a une pose et une expression différentes ; au plus une bouche qui crie sur la planche.',
].join(' ');

const arts = [];
for (const faction of FACTIONS) {
    const mod = await import(`../../src/cards/${faction}-pioche2.ts`);
    arts.push(...mod[`ART_PIOCHE2_${faction.toUpperCase()}`]);
}

/** Prompt complet d'une planche, prêt pour `codex exec`. */
function prompt(tag, cols, rows, cards) {
    const refs = [...new Set(cards.map(([id]) => REF[id.split('_')[0]]))].join(', ');
    const list = cards.map(([, desc], i) => `${i + 1}. ${desc}`).join('\n');
    const shape =
        cols === rows
            ? 'PNG carré, la plus grande résolution carrée disponible'
            : 'PNG paysage, la plus grande résolution disponible';
    return `Génère UNE SEULE image avec ton outil de génération d'images : une planche d'illustrations pour le jeu de cartes original « Crépuscule ». Enregistre-la exactement à art/planches/${tag}.png (${shape}). Ne crée ni ne modifie aucun autre fichier.

Mise en page (impératif) : grille stricte de ${cols} colonnes × ${rows} rangées, ${cols * rows} cases carrées de même taille, séparées par des bandes NOIR PUR (#000000) bien droites et d'épaisseur uniforme, avec la même bande noire sur le pourtour. Chaque illustration reste entièrement dans sa case, rien ne déborde sur les bandes. Aucun texte, aucun numéro, aucun cadre de carte, aucun logo.

${STYLE}
Références de style (ouvre ces images et garde EXACTEMENT le même rendu) : ${refs}.
${CADRAGE}

Contenu, lu de gauche à droite puis de haut en bas :
${list}
`;
}

for (let i = 0, n = 1; i < arts.length; i += 9, n++) {
    const cards = arts.slice(i, i + 9);
    const cols = Math.min(3, cards.length);
    const rows = Math.ceil(cards.length / 3);
    const tag = `planche-pioche2-${String(n).padStart(2, '0')}`;
    fs.writeFileSync(
        `art/planches/${tag}.json`,
        JSON.stringify({ cols, rows, cards: cards.map(([id]) => id) }, null, 2) + '\n',
    );
    fs.writeFileSync(`art/prompts/${tag}.txt`, prompt(tag, cols, rows, cards));
}
console.log(`${arts.length} illustrations, ${Math.ceil(arts.length / 9)} planches`);
