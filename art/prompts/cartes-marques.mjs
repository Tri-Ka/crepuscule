// Planches de l'extension « Marques » (pièges et bénédictions d'emplacement) : écrit un prompt complet et un
// manifeste par planche, pour les cartes (src/cards/marques.ts → ART_MARQUES) et pour les deux emplacements marqués
// de l'interface (emplacement_piege, emplacement_benediction).
// Style : bloc STYLE, références REF et CADRAGE repris à l'identique de art/prompts/cartes-pioche2.mjs.
// Usage (depuis jeu-cartes/) :
//   node art/prompts/cartes-marques.mjs
//   puis générer chaque planche à partir de art/prompts/planche-marques-NN.txt et emplacements-marques.txt
//   puis node slice-art.mjs art/planches/planche-marques-01.png … art/planches/emplacements-marques.png
import fs from 'node:fs';
import { REF, writeSheets } from './planches.mjs';

const { ART_MARQUES } = await import('../../src/cards/marques.ts');

// --- planches de cartes : 9 par planche (3 × 3), la dernière plus petite
writeSheets('planche-marques', ART_MARQUES);

// --- emplacements marqués de l'interface : une dalle illustrée par nature de marque, posée sur l'emplacement vide
// (à la place de art/ui/emplacement). Le jeu choisit celle de la marque la plus récente (src/game/scenes/play/marks.ts).
/**
 * Sol transformé qui remplit TOUT l'emplacement (format portrait), discret : il reste en arrière-plan sous les cartes.
 * Jamais une carte : pas de cadre, pas de bordure, pas de dalle encadrée.
 */
const EPARS =
    "un SOL de plateau transformé, vu exactement du dessus, qui remplit ENTIÈREMENT la case portrait de bord à bord (aucun magenta visible dans la case) ; DISCRET : couleurs sourdes et sombres, faible contraste, la couleur dominante seulement en reflets et en lueurs douces ; les éléments sont PETITS et ÉPARPILLÉS sur toute la surface, sans gros motif central, sans cercle ni anneau ; aucun cadre, aucune bordure, aucun liseré";
const SLOTS = [
    [
        'emplacement_piege_degats',
        `PIÈGE À DÉGÂTS : ${EPARS} : terre sombre fendue de quelques fissures de braise ; éparpillés sur toute la case, plusieurs petits chausse-trappes à quatre pointes, des clous tordus, deux ou trois petites mâchoires de piège en fer rouillé de taille modeste, une mèche qui fume dans un coin.`,
    ],
    [
        'emplacement_piege_poison',
        `PIÈGE EMPOISONNÉ : ${EPARS} : sol de marais sombre ; éparpillées sur toute la case, plusieurs petites flaques de poison vert sourd de tailles variées, des bulles, des gouttes, quelques ronces noires sur les bords, une toute petite tête de mort dans une des flaques.`,
    ],
    [
        'emplacement_piege_sommeil',
        `PIÈGE DE SOMMEIL : ${EPARS} : sol de mousse bleu nuit ; petits champignons bleus lumineux semés un peu partout en petits groupes, volutes de brume lavande éparses, petites étoiles de poussière.`,
    ],
    [
        'emplacement_piege_malus',
        `PIÈGE DE MALÉDICTION : ${EPARS} : pierre violette sombre ; éparpillés sur toute la case, plusieurs petites runes violettes isolées qui luisent faiblement, des bouts de chaîne noire posés au sol, deux ou trois petits yeux mi-clos dessinés sur la pierre, petites flammèches violettes. AUCUN cercle, aucun motif central.`,
    ],
    [
        'emplacement_benediction',
        `BÉNÉDICTION (PV, Armure) : ${EPARS} : un tapis serré de feuilles d'automne dorées, ocre et ambre ; éparpillés sur toute la case, des glands, de petites plumes blanches, de petits cœurs rouges bombés posés par terre comme des objets, des étincelles dorées discrètes et un ou deux petits boucliers en bois de chêne gravés d'une feuille. Dominante or, ocre et brun chaud : aucun vert, aucun rouge vif.`,
    ],
    [
        'emplacement_benediction_atq',
        `BÉNÉDICTION DE PUISSANCE (bonus d'attaque) : ${EPARS} : un champ de bataille de coquelicots et d'herbes rouge cramoisi ; éparpillés sur toute la case, de petites épées dorées plantées, des lambeaux de bannières rouges brodées d'or, des étincelles dorées. Rouge vif et or, pas de brun terne.`,
    ],
    [
        'emplacement_benediction_raid',
        `BÉNÉDICTION DE CHARGE : ${EPARS} : terre brune sombre ; éparpillées sur toute la case, plusieurs petites flèches dorées qui pointent vers le haut, des traînées de vent dorées, des petites braises et flammèches ambrées. AUCUNE grande flèche, aucun motif central.`,
    ],
];
fs.writeFileSync(
    'art/planches/emplacements-marques.json',
    JSON.stringify(
        { cols: 3, rows: 2, dir: 'ui', square: false, inset: 0.01, webSize: 360, cards: SLOTS.map(([id]) => id) },
        null,
        2,
    ) + '\n',
);
fs.writeFileSync(
    'art/prompts/emplacements-marques.txt',
    `Génère UNE SEULE image avec ton outil de génération d'images : une planche de sols de plateau pour le jeu de cartes original « Crépuscule ». Ouvre d’abord ces illustrations de cartes et garde EXACTEMENT leur style de dessin : ${REF.o}, ${REF.fe}, ${REF.h}. Enregistre-la exactement à art/planches/emplacements-marques.png (PNG CARRÉ, la plus grande résolution carrée disponible). Ne crée ni ne modifie aucun autre fichier.

Mise en page (impératif) : grille stricte de 3 colonnes × 2 rangées sur l'image carrée, donc 6 cases PORTRAIT (plus hautes que larges, 2:3) de même taille, séparées par des bandes NOIR PUR (#000000) bien droites et d'épaisseur uniforme, avec la même bande noire sur le pourtour. N'utilise aucune teinte rose ou magenta. Aucun texte, aucune lettre lisible, aucun chiffre.

Chaque case est ENTIÈREMENT remplie par son sol transformé, de bord à bord : rien de magenta ne doit rester dans la case. Ce sol sert d'arrière-plan sous les cartes : il doit rester DISCRET (tons sourds, sombres, peu contrastés, lueurs douces), avec des éléments petits et éparpillés partout, sans gros motif central, sans cercle ni anneau. PAS de cadre, PAS de liseré, PAS de bordure dessinée, rien qui ressemble à une carte à jouer. Style des cartes du jeu : cartoon comique de jeu mobile casual, contours sombres épais et propres, aplats de couleurs vives, ombrage doux, lisible en très petit sur téléphone. Chaque case se reconnaît quand même à sa couleur dominante, en tons sourds : rouille et braise, vert poison, bleu lavande, violet, blanc et or lumineux sur bleu nuit, rouge et or, ambre brun.

${SLOTS.map(([, d], i) => `${i + 1}. ${d}`).join('\n')}

À la fin, indique le chemin écrit, ses dimensions et la taille du fichier.
`,
);

console.log(`${ART_MARQUES.length} illustrations de cartes, ${Math.ceil(ART_MARQUES.length / 9)} planches + 1 planche d'emplacements (6 dalles)`);
