// Extension « Marques » : pièges et bénédictions d'emplacement (voir SlotMark dans types.ts).
// Une marque attend sur un emplacement VIDE ; la prochaine créature qui s'y pose en subit l'effet, puis elle disparaît.
// Un emplacement ne porte qu'une marque : une nouvelle remplace l'ancienne.
//   - piège : sort à cible 'enemySlot' (un emplacement vide adverse) ou markEnemySlots (tous) ;
//   - bénédiction : sort à cible 'allySlot', markAllySlots, ou créature qui bénit ses voisins (markAdjacentSlots)
//     ou laisse une bénédiction sur son emplacement à sa mort (markOwnSlot).

import { builder, trap, bless, trapAll, blessAll, blessNear, blessOwn } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';
import type { Card } from '../types.ts';

const H = builder('humains');
const O = builder('orcs');
const SQ = builder('squelettes');
const EL = builder('elfes');
const NA = builder('nains');
const DE = builder('demons');
const FE = builder('fees');
const SA = builder('sauriens');

Object.assign(NAMES_EN, {
    h_s_terre_consacree: 'Hallowed Ground',
    h_porte_etendard_camp: 'Camp Standard-Bearer',
    h_s_benediction_remparts: 'Blessing of the Ramparts',
    o_s_chausse_trappes: 'Caltrops',
    o_gobelin_poseur_pieges: 'Goblin Trapper',
    o_s_trou_loup: 'Wolf Pit',
    sq_s_tombe_ouverte: 'Open Grave',
    sq_gisant_crypte: 'Crypt Effigy',
    sq_s_terre_maudite: 'Cursed Earth',
    el_poseuse_collets: 'Snare Setter',
    el_s_ronces_eveillees: 'Waking Brambles',
    na_s_rune_enclume: 'Anvil Rune',
    na_tailleur_dalles: 'Slab Cutter',
    na_s_galerie_piegee: 'Rigged Tunnel',
    de_s_sceau_infernal: 'Infernal Seal',
    de_s_cercle_invocation: 'Summoning Circle',
    de_diablotin_sceaux: 'Seal-Scratching Imp',
    fe_s_rond_fees: 'Fairy Ring',
    fe_jardiniere_ronds: 'Ring Gardener',
    fe_s_poussiere_piegee: 'Booby-Trapped Dust',
    sa_s_sables_mouvants: 'Quicksand',
    sa_s_nid_chaud: 'Warm Nest',
    sa_couveuse_marais: 'Marsh Brooder',
});

export const MARQUES: Card[] = [
    // Humains : terre bénie, l'étendard qui rallie les voisins, les remparts qui protègent tout le camp
    H.spell('terre_consacree', 'Terre consacrée', 1, 'allySlot', [bless({ hp: 2, armor: true })]),
    H.creature('porte_etendard_camp', 'Porte-étendard du camp', 3, 2, 3, {
        tags: ['soldat'],
        onPlay: [blessNear({ atk: 1, hp: 1 })],
    }),
    H.spell('benediction_remparts', 'Bénédiction des remparts', 3, 'none', [blessAll({ hp: 1, armor: true })]),

    // Orcs : pièges brutaux (chausse-trappes, trou de loup)
    O.spell('chausse_trappes', 'Chausse-trappes', 1, 'enemySlot', [trap({ dmg: 2 })]),
    O.creature('gobelin_poseur_pieges', 'Gobelin poseur de pièges', 3, 2, 2, {
        tags: ['gobelin'],
        onPlay: [trapAll({ dmg: 1 })],
    }),
    O.spell('trou_loup', 'Trou de loup', 3, 'enemySlot', [trap({ dmg: 3, sleep: true })]),

    // Squelettes : les tombes ouvertes attendent un nouvel occupant ; un gisant laisse sa place à plus fort
    SQ.spell('tombe_ouverte', 'Tombe ouverte', 2, 'allySlot', [bless({ atk: 1, hp: 1 }), { t: 'draw', n: 1 }]),
    SQ.creature('gisant_crypte', 'Gisant de la crypte', 2, 1, 3, {
        tags: ['squelette'],
        onDeath: [blessOwn({ atk: 2, hp: 1 })],
    }),
    SQ.spell('terre_maudite', 'Terre maudite', 2, 'enemySlot', [trap({ atk: -1, poison: true })]),

    // Elfes : collets et ronces (le Collet existant, dans elfes4.ts, devient un piège)
    EL.creature('poseuse_collets', 'Poseuse de collets', 3, 2, 3, {
        tags: ['rodeur'],
        onPlay: [trapAll({ sleep: true })],
    }),
    EL.spell('ronces_eveillees', 'Ronces éveillées', 2, 'enemySlot', [trap({ dmg: 1, poison: true })]),

    // Nains : runes gravées dans la pierre, et une galerie de mine bourrée de poudre
    NA.spell('rune_enclume', 'Rune d’enclume', 1, 'allySlot', [bless({ atk: 1, hp: 2 })]),
    NA.creature('tailleur_dalles', 'Tailleur de dalles', 3, 2, 3, {
        tags: ['artisan'],
        onPlay: [blessNear({ armor: true })],
    }),
    NA.spell('galerie_piegee', 'Galerie piégée', 2, 'enemySlot', [trap({ dmg: 3 })]),

    // Démons : sceaux qui rongent, cercles d'invocation qui lâchent la bête aussitôt
    DE.spell('sceau_infernal', 'Sceau infernal', 1, 'enemySlot', [trap({ atk: -1, hp: -1 })]),
    DE.spell('cercle_invocation', 'Cercle d’invocation', 2, 'allySlot', [bless({ atk: 2, raid: true })]),
    DE.creature('diablotin_sceaux', 'Diablotin graveur de sceaux', 2, 1, 2, {
        tags: ['diablotin'],
        onDeath: [trapAll({ dmg: 1 })],
    }),

    // Fées : ronds de fées où l'on s'endort, et poussière semée partout
    FE.spell('rond_fees', 'Rond de fées', 1, 'enemySlot', [trap({ atk: -1, sleep: true })]),
    FE.creature('jardiniere_ronds', 'Jardinière des ronds', 3, 2, 3, {
        tags: ['fee'],
        onPlay: [blessNear({ hp: 2 })],
    }),
    FE.spell('poussiere_piegee', 'Poussière piégée', 3, 'none', [trapAll({ sleep: true })]),

    // Sauriens : sables mouvants du marais, nids tièdes qui font éclore plus fort
    SA.spell('sables_mouvants', 'Sables mouvants', 2, 'enemySlot', [trap({ dmg: 1, sleep: true })]),
    SA.spell('nid_chaud', 'Nid bien chaud', 1, 'allySlot', [bless({ atk: 1, hp: 2 })]),
    SA.creature('couveuse_marais', 'Couveuse du marais', 3, 2, 3, {
        tags: ['saurien'],
        onPlay: [blessNear({ atk: 1, hp: 1 })],
    }),
];

export const RARITY_MARQUES: Record<string, 'rare' | 'legendaire'> = {
    h_s_benediction_remparts: 'rare',
    o_s_trou_loup: 'rare',
    o_gobelin_poseur_pieges: 'rare',
    el_poseuse_collets: 'rare',
    na_tailleur_dalles: 'rare',
    de_s_cercle_invocation: 'rare',
    fe_s_poussiere_piegee: 'rare',
    sa_couveuse_marais: 'rare',
};

/**
 * Descriptions d'illustration (planches : art/prompts/cartes-marques.mjs).
 * Une pose, une expression et un cadrage différents par carte ; scènes de piège : la victime est surprise ou vexée,
 * jamais blessée de façon gore.
 */
export const ART_MARQUES: [string, string][] = [
    [
        'h_s_terre_consacree',
        'Terre consacrée : vieux prêtre humain à genoux qui verse de l’eau bénite sur une dalle de pierre, la dalle s’illumine d’un cercle doré, il a l’air recueilli et concentré.',
    ],
    [
        'h_porte_etendard_camp',
        'Porte-étendard du camp : petit soldat humain qui plante fièrement un grand étendard bleu nuit et or dans le sol, deux cercles dorés brillent par terre à sa gauche et à sa droite, menton levé.',
    ],
    [
        'h_s_benediction_remparts',
        'Bénédiction des remparts : prêtresse humaine debout sur un créneau, bras écartés, une pluie de lumière dorée tombe sur trois dalles vides au pied du mur, expression sereine.',
    ],
    [
        'o_s_chausse_trappes',
        'Chausse-trappes : main d’orc gris-vert qui sème des pointes de fer rouillées sur le sol, gros plan, sourire de coin du gobelin qui l’accompagne en arrière-plan.',
    ],
    [
        'o_gobelin_poseur_pieges',
        'Gobelin poseur de pièges : gobelin accroupi qui arme un piège à mâchoires avec un bâton, langue tirée de concentration, d’autres pièges dépassent de son sac.',
    ],
    [
        'o_s_trou_loup',
        'Trou de loup : un orc balourd qui camoufle un trou rond avec des branchages et un tapis d’herbe, vu de trois quarts, il pose un doigt sur ses lèvres en clignant de l’œil.',
    ],
    [
        'sq_s_tombe_ouverte',
        'Tombe ouverte : squelette fossoyeur appuyé sur sa pelle devant une tombe fraîchement creusée qui brille de violet, il fait un geste d’invitation, air poli.',
    ],
    [
        'sq_gisant_crypte',
        'Gisant de la crypte : statue de chevalier squelette couchée sur un tombeau de pierre, un œil violet ouvert qui regarde le spectateur, toiles d’araignée.',
    ],
    [
        'sq_s_terre_maudite',
        'Terre maudite : sol craquelé d’où monte une fumée verte et violette, des mains squelettiques rouillées dépassent de la terre, un corbeau inquiet sur une croix penchée.',
    ],
    [
        'el_poseuse_collets',
        'Poseuse de collets : elfe rôdeuse accroupie dans les fougères, de profil, qui tend un collet de liane argentée entre deux racines, regard attentif, doigt sur les lèvres.',
    ],
    [
        'el_s_ronces_eveillees',
        'Ronces éveillées : ronces vertes aux épines violettes qui sortent du sol comme des serpents, des gouttes de poison au bout des épines, sous-bois au clair de lune.',
    ],
    [
        'na_s_rune_enclume',
        'Rune d’enclume : nain barbu qui grave au marteau et au burin une rune lumineuse sur une dalle, vu de trois quarts dos, étincelles orange.',
    ],
    [
        'na_tailleur_dalles',
        'Tailleur de dalles : vieux nain à la barbe tressée et lunettes de forge, à genoux, qui ajuste au niveau une dalle de pierre gravée d’un bouclier bleu, air satisfait et un peu fier.',
    ],
    [
        'na_s_galerie_piegee',
        'Galerie piégée : galerie de mine étayée de poutres, tonnelets de poudre cachés sous des planches, une mèche qui court par terre, un nain qui file sur la pointe des pieds en se bouchant les oreilles.',
    ],
    [
        'de_s_sceau_infernal',
        'Sceau infernal : sceau rouge et noir gravé dans la pierre qui fume, un diablotin agenouillé le termine avec une griffe, sourire en coin, yeux plissés.',
    ],
    [
        'de_s_cercle_invocation',
        'Cercle d’invocation : cercle de flammes au sol d’où jaillit une patte griffue de démon, un démon cornu en robe lève les bras en lisant un grimoire, l’air exalté.',
    ],
    [
        'de_diablotin_sceaux',
        'Diablotin graveur de sceaux : petit diablotin à queue fourchue qui gribouille des sceaux rougeoyants partout sur le sol avec une craie de braise, regard espiègle par-dessus l’épaule.',
    ],
    [
        'fe_s_rond_fees',
        'Rond de fées : cercle de petits champignons lumineux dans l’herbe, un ogre balourd au milieu qui s’effondre endormi sur le côté, une fée assise sur un champignon l’observe en bâillant.',
    ],
    [
        'fe_jardiniere_ronds',
        'Jardinière des ronds : fée rondouillarde avec un arrosoir qui fait pousser des champignons lumineux en cercle autour d’elle, plan en légère plongée, air appliqué.',
    ],
    [
        'fe_s_poussiere_piegee',
        'Poussière piégée : lutin qui saupoudre de la poussière bleue scintillante sur un chemin vide depuis un sac troué, vu de dos, il regarde derrière lui d’un air malicieux.',
    ],
    [
        'sa_s_sables_mouvants',
        'Sables mouvants : soldat orc ennemi enfoncé jusqu’à la taille dans un sable boueux du marais, bras levés, yeux globuleux affolés, une grenouille le regarde depuis un nénuphar.',
    ],
    [
        'sa_s_nid_chaud',
        'Nid bien chaud : gros nid de roseaux et de plumes posé sur une pierre chaude, trois œufs tachetés turquoise qui fument doucement, petite saurienne qui le couve d’un regard tendre.',
    ],
    [
        'sa_couveuse_marais',
        'Couveuse du marais : saurienne trapue à crête jaune assise sur une grosse couvée, bras croisés, regard sévère vers le spectateur, deux nids plus petits à ses côtés.',
    ],
];
