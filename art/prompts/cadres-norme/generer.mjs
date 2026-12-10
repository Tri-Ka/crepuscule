// Prompts et manifestes des planches « cadres à la norme » : une planche par peuple (grille 4 × 2, cases 3:4),
// avec seulement ses cadres hors format. Usage (depuis jeu-cartes/) : node art/prompts/cadres-norme/generer.mjs
import fs from 'node:fs';

/** Cadres à refaire, par préfixe de peuple (mesure du 2026-12-10 : rapport largeur / hauteur loin de 3:4). */
const TODO = {
    de: ['creature', 'creature_rare', 'creature_leg', 'sort', 'sort_rare', 'sort_leg', 'plateau'],
    dr: ['creature', 'sort', 'sort_rare', 'sort_leg', 'plateau'],
    el: ['creature_rare', 'sort', 'sort_rare', 'sort_leg', 'plateau'],
    fe: ['creature', 'sort', 'sort_rare', 'sort_leg', 'plateau'],
    h: ['sort', 'sort_rare', 'sort_leg'],
    na: ['sort', 'sort_rare', 'sort_leg', 'plateau'],
    o: ['creature', 'creature_rare', 'sort', 'sort_rare', 'sort_leg'],
    pi: ['creature', 'creature_rare', 'creature_leg', 'sort', 'sort_rare', 'sort_leg', 'plateau'],
    sa: ['creature_rare', 'creature_leg', 'sort', 'sort_rare', 'plateau'],
    sq: ['sort', 'sort_rare', 'sort_leg', 'plateau'],
};

/** Ce que contient chaque sorte de cadre (géométrie à garder). */
const KIND = {
    creature: 'cadre de CRÉATURE classique',
    creature_rare: 'cadre de CRÉATURE rare',
    creature_leg: 'cadre de CRÉATURE légendaire',
    sort: 'cadre de SORT classique',
    sort_rare: 'cadre de SORT rare',
    sort_leg: 'cadre de SORT légendaire',
    plateau: 'cadre COMPACT du plateau (fenêtre sur presque toute la carte, fin bandeau de nom en bas, aucun encart de texte)',
};

const ORDER = ['1re', '2e', '3e', '4e', '5e', '6e', '7e', '8e'];

for (const [p, kinds] of Object.entries(TODO)) {
    const ids = kinds.map((k) => `cadre_${p}_${k}`);
    const cases = ids
        .map((id, i) => `${i + 1}. ${KIND[id.replace(`cadre_${p}_`, '')]} : modèle art/ui/${id}.png`)
        .join('\n');
    const prompt = `Génère UNE SEULE image avec ton outil de génération d'images, au format PAYSAGE 1536 × 1024 : des cadres de carte à jouer du jeu de cartes original « Crépuscule », REDESSINÉS au bon format. Enregistre-la exactement à art/planches/cadres-norme-${p}.png. Ne crée ni ne modifie aucun autre fichier, n'utilise pas rm.

Mise en page (impératif) : grille stricte de 4 colonnes × 2 rangées, 8 cases de même taille (384 × 512 chacune, format portrait 3:4), séparées par des bandes NOIR PUR (#000000) droites et fines, même bande noire sur le pourtour. Le fond de chaque case est un aplat uni MAGENTA PUR (#FF00FF). Ordre de lecture : de gauche à droite, rangée du haut puis rangée du bas. Les cases sans cadre restent entièrement magenta.

LA RÈGLE DE FORMAT, la plus importante : dans chaque case, le CORPS du cadre (le rectangle de la carte elle-même : ses bords extérieurs en bois, pierre, métal…, SANS compter les ornements qui dépassent) est un rectangle portrait de proportion EXACTE 3:4 (hauteur = 1,333 × largeur), CENTRÉ, qui occupe 84 % de la largeur et 84 % de la hauteur de la case. Il reste ainsi une MARGE magenta de 8 % de chaque côté : elle est réservée aux ornements qui dépassent (cimier, crâne, plumes, cornes, ailes, gemmes…). Les ornements peuvent déborder dans cette marge, mais JAMAIS toucher le bord de la case. Les côtés du cadre sont droits et pleins sur toute leur hauteur (pas de côté en retrait). Tous les cadres de la planche ont EXACTEMENT la même taille de corps.

Chaque cadre REPRODUIT FIDÈLEMENT le cadre existant dont le fichier est donné (ouvre-le) : mêmes matériaux, couleurs, motifs, ornements, même style cartoon à contours noirs épais, même niveau de détail ; c'est le même cadre, seulement redessiné à ces proportions (ne pas l'étirer : redessiner). Garde sa géométrie intérieure : fenêtre d'illustration en haut (forme identique au modèle), bandeau de nom vierge, encart de texte vierge (sauf pour le cadre du plateau). La FENÊTRE d'illustration est un aplat MAGENTA PUR, comme le fond. Aucune teinte rose ou magenta dans les cadres eux-mêmes. Aucun texte, aucune lettre, aucun médaillon rond vide.

Cases :
${cases}

Vérifie ensuite ta planche (proportion 3:4 de chaque corps, marge libre autour, fidélité au modèle) et régénère-la si un cadre est raté. À la fin, indique le chemin, les dimensions et ce que tu as refait.
`;
    fs.writeFileSync(`art/prompts/cadres-norme/${p}.txt`, prompt);
    // manifeste : découpe sans rognage (la norme est appliquée ensuite par normaliser.mjs)
    fs.writeFileSync(
        `art/planches/cadres-norme-${p}.json`,
        JSON.stringify({ cols: 4, rows: 2, dir: 'ui', key: '#ff00ff', clearEdges: true, square: false, inset: 0.004, webSize: 360, cards: ids }),
    );
}
console.log(Object.keys(TODO).join(' '));
