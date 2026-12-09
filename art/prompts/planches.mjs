// Outils communs aux scripts de planches de cartes : style du jeu, références par peuple, cadrage, prompt d'une
// planche et écriture du prompt + manifeste. Utilisé par cartes-marques.mjs et cartes-terres.mjs.
import fs from 'node:fs';
import path from 'node:path';

const { ALL_CARDS } = await import('../../src/cards/index.ts');

/** Sous-dossier de art/ des illustrations de chaque peuple (comme slice-art.mjs ; les autres sont dans art/autres). */
const ART_DIR = { h: 'humains', o: 'orcs', na: 'nains', de: 'demons', fe: 'fees', sa: 'sauriens', pi: 'pirates', dr: 'dragons' };

/** Chemin de l'illustration pleine taille d'une carte, ou null si elle n'est pas encore dessinée. */
function artPath(id) {
    const file = path.join('art', ART_DIR[id.split('_')[0]] ?? 'autres', `${id}.png`);
    return fs.existsSync(file) ? file : null;
}

/** Petit hachage stable : le choix des références ne change pas d'une exécution à l'autre. */
const hash = (s) => [...s].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);

/**
 * Illustration existante la plus proche d'une carte à dessiner : une carte déjà dessinée du même peuple, de même
 * nature (créature / sort) et partageant son premier type (dragon, kobold, sirène…), sinon de même nature.
 * Le générateur s'en inspire pour que la nouvelle carte ressemble aux cartes existantes.
 * @param {string} id carte à dessiner
 * @param {Set<string>} exclude cartes à ne pas proposer (celles de la planche)
 */
export function similarArt(id, exclude) {
    const card = ALL_CARDS.find((c) => c.id === id);
    if (!card) return null;
    const drawn = ALL_CARDS.filter(
        (c) => c.faction === card.faction && c.kind === card.kind && !exclude.has(c.id) && artPath(c.id),
    );
    const sameTag = drawn.filter((c) => card.tags[0] && c.tags.includes(card.tags[0]));
    const pool = sameTag.length ? sameTag : drawn;
    if (!pool.length) return null;
    return artPath(pool[hash(id) % pool.length].id);
}


/** Bloc de style commun à toutes les cartes du jeu (copie exacte de cartes-pioche2.mjs). */
/**
 * Univers du jeu, posé en tête de chaque prompt d'illustration : époque, technologie, tenues. Évite les anachronismes
 * (chapeau mou, sac à dos, moteur…) que le générateur ajoute dès qu'un personnage secondaire est décrit vaguement.
 */
export const UNIVERS = `Univers (impératif) : « Crépuscule » est un monde d'heroic fantasy médiévale, entre le Moyen Âge et les contes. Technologie : épées, haches, arcs, arbalètes, catapultes, magie, runes et potions ; les Nains seuls ont des machines de cuivre, de bois et de vapeur, et les Pirates des pistolets et canons à poudre d'époque. Tenues : armures, cottes de mailles, tuniques, capes à capuche, chaperons, robes, tricornes pour les pirates ; tout voyageur, marchand, paysan ou passant porte une cape ou un chaperon, une tunique et une besace de toile ou de cuir. Interdit : tout objet ou vêtement moderne (chapeau mou ou de randonneur, sac à dos, lunettes de soleil, casquette, costume-cravate, tee-shirt, montre, électricité, ampoule, moteur, laser, écran, robot, voiture, arme à feu moderne). Une référence à une œuvre moderne se transpose toujours en équivalent médiéval-fantastique.`;

/**
 * Format des illustrations de cartes : 3:2 (300 × 200), plus large que haut, comme la fenêtre des cartes en main, en collection et
 * en boutique (le jeu n'y coupe presque rien). Sur le plateau, la fenêtre est plus haute que large : le jeu montre alors
 * le milieu de l'image, zoomé (recadrage « cover », src/cards/overrides.ts → cropRect). D'où la consigne : l'essentiel
 * au centre, les côtés pour le décor. Formulé simplement, sans vocabulaire de cinéma (qui fait dériver vers l'anime).
 */
export const CADRAGE_CARTE = `Placement (impératif) : chaque case est une scène complète au format 3:2 (comme 300 × 200), plus large que haute, qui remplit toute la case. Rien d'important n'est coupé par le bord de la case (têtes, coiffes, cornes, armes, mains, objets clés). Le personnage principal et l'action sont au CENTRE de la case : sur le plateau de jeu, seule la moitié du milieu en largeur reste visible ; les côtés gauche et droit portent le décor et les éléments secondaires.`;

export const STYLE = `Style commun à toutes les cases (original, à ne pas copier d'un jeu existant) : cartoon comique et attachant de jeu mobile casual. Personnages trapus aux proportions exagérées (grosse tête, petit corps), formes rondes et simples, contours sombres épais et propres, aplats de couleurs vives avec un ombrage doux, expressions très marquées et un peu ridicules, petit gag visuel par case. Rendu net, lisible en très petit format. Fond simple uni ou dégradé léger aux couleurs du crépuscule (violet et ambre), sujet centré. ${CADRAGE_CARTE} Humains : petits soldats médiévaux bonhommes, couleurs bleu nuit, acier et or. Orcs : peau gris-vert, petites défenses, plus balourds que méchants, cuir brun et os. Squelettes : os blanc cassé, robes et lueurs violettes, rouille, plutôt rigolos que terrifiants. Elfes : élancés, longues oreilles, tons vert forêt, argent et or, ambiance de sous-bois et de lune. Nains : très trapus, barbes énormes souvent tressées, casques ronds et armures rivetées, tons acier, cuivre, or et rouge brique, ambiance de forge et de mine. Fées : petites fées et lutins rondouillards aux ailes translucides, tons rose, lilas, turquoise et or pâle, poussière scintillante, champignons et fleurs géantes, clairière au clair de lune, espiègles. Sauriens : hommes-lézards trapus à grosse tête, écailles vert vif, turquoise et jaune, crêtes colorées, parures de plumes et d'os, marais ensoleillé avec nénuphars et roseaux, langues qui dépassent et yeux globuleux. Pirates : pirates bonhommes à grosse tête, tricornes, bandeaux, jambes de bois, barbes tressées, rayures bleu et blanc, rouge vif, bois et or des trésors, ponts de navire et voiles. Dragons : dragons cartoon trapus et ronds à grosse tête, écailles rouge rubis, or, bronze ou vert émeraude, petites ailes, fumée aux naseaux ; kobolds minuscules à museau de lézard et casque trop grand ; montagnes volcaniques et grottes à trésors. Pour une carte de sort, illustrer l'effet en action avec un petit personnage de la faction.`;

/** Deux illustrations existantes par faction, que le générateur ouvre pour imiter le rendu (copie de cartes-pioche2.mjs). */
export const REF = {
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
export const CADRAGE = [
    'Cadrage (impératif) : comme sur les cartes existantes, le personnage principal est GRAND, centré, en buste ou en pied,',
    'et remplit la case ; décor réduit à un ou deux accessoires sur un fond simple en dégradé violet et ambre.',
    'Les indications de pose des descriptions (vu de dos, de profil, accroupi, plongée…) servent à varier les attitudes',
    'd’une case à l’autre, jamais à faire un plan large avec des personnages minuscules ni un décor détaillé.',
    'Chaque case a une pose et une expression différentes ; au plus une bouche qui crie sur la planche.',
].join(' ');

/**
 * Prompt complet d'une planche de cartes.
 * @param {string} tag nom de la planche (art/planches/<tag>.png)
 * @param {number} cols colonnes
 * @param {number} rows rangées
 * @param {[string, string][]} cards [id, description] dans l'ordre de lecture
 */
export function cardsPrompt(tag, cols, rows, cards) {
    const refs = [...new Set(cards.map(([id]) => REF[id.split('_')[0]]))].join(', ');
    const exclude = new Set(cards.map(([id]) => id));
    const near = cards.map(([id], i) => [i + 1, similarArt(id, exclude)]).filter(([, f]) => f);
    const nearText = near.length
        ? `\nCartes existantes proches (ouvre-les aussi : même peuple et même type de personnage, la case n° indiquée doit leur ressembler par le trait, les couleurs et les proportions) : ${near.map(([n, f]) => `case ${n} → ${f}`).join(', ')}.`
        : '';
    const list = cards.map(([, desc], i) => `${i + 1}. ${desc}`).join('\n');
    const shape = 'PNG paysage 1536 × 1024 (format 3:2)';
    const empty =
        cards.length < cols * rows
            ? ` Les ${cols * rows - cards.length} dernières cases (après la n° ${cards.length}) ne contiennent qu'un simple fond en dégradé violet et ambre, sans personnage.`
            : '';
    return `Génère UNE SEULE image avec ton outil de génération d'images : une planche d'illustrations pour le jeu de cartes original « Crépuscule ». Enregistre-la exactement à art/planches/${tag}.png (${shape}). Ne crée ni ne modifie aucun autre fichier.

Mise en page (impératif) : sur l'image paysage, grille stricte de ${cols} colonnes × ${rows} rangées, soit ${cols * rows} cases PAYSAGE au format 3:2 (plus larges que hautes, comme 300 × 200), toutes de même taille, séparées par des bandes NOIR PUR (#000000) bien droites et d'épaisseur uniforme, avec la même bande noire sur le pourtour. Chaque illustration remplit sa case de bord à bord sans déborder sur les bandes.${empty} Aucun texte, aucun numéro, aucun cadre de carte, aucun logo.

${UNIVERS}

${STYLE}
Références de style (ouvre ces images et garde EXACTEMENT le même rendu) : ${refs}.${nearText}
${CADRAGE}

Contenu, lu de gauche à droite puis de haut en bas :
${list}
`;
}

/** Grille d'une planche : 3 colonnes × 3 rangées sur une image paysage 1536 × 1024 donnent des cases au format 3:2. */
const SHEET_COLS = 3;
const SHEET_ROWS = 3;

/**
 * Écrit les planches 3 × 3 d’une liste de cartes (cases en trop laissées vides) : art/planches/<prefix>-NN.json
 * (manifeste lu par slice-art.mjs) et art/prompts/<prefix>-NN.txt (prompt à donner au générateur).
 * @param {string} prefix nom commun des planches
 * @param {[string, string][]} art [id, description]
 * @returns {string[]} noms des planches écrites
 */
export function writeSheets(prefix, art) {
    const tags = [];
    for (let i = 0, n = 1; i < art.length; i += SHEET_COLS * SHEET_ROWS, n++) {
        const cards = art.slice(i, i + SHEET_COLS * SHEET_ROWS);
        // toujours la grille entière : 3 × 3 cases 3:2 sur une image paysage 3:2 (les cases en trop restent vides)
        const cols = SHEET_COLS;
        const rows = SHEET_ROWS;
        const tag = `${prefix}-${String(n).padStart(2, '0')}`;
        fs.writeFileSync(
            `art/planches/${tag}.json`,
            JSON.stringify({ cols, rows, square: false, cards: cards.map(([id]) => id) }, null, 2) + '\n',
        );
        fs.writeFileSync(`art/prompts/${tag}.txt`, cardsPrompt(tag, cols, rows, cards));
        tags.push(tag);
    }
    return tags;
}
