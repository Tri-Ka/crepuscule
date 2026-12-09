// Extension « Grand Horizon » des Dragons : 43 cartes, pour atteindre 300 (complétion des peuples).
// Les Dragons restent peu nombreux mais puissants : les grands wyrms sont chers et écrasants, les kobolds, wyvernes et
// dragonniers font le reste. L'extension leur donne ce qui manquait : souffles acides (poisons), berceuses de vieux
// dragon (sommeil), coups d'aile qui balaient l'ennemi (renvoi en main), couvées qui éclosent (invocations), et
// l'ossuaire de l'antre d'où reviennent les morts. Peuple un peu faible après la refonte 1–7 : cartes calées de 0 à
// +0,5 Lueur au barème (outils/bareme.ts).
import { builder, blessNear, trapAll, grow } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';
import type { Card, Effect } from '../types.ts';

const { creature: c, spell: s } = builder('dragons');

/**
 * Invoque un jeton des Dragons (définis dans dragons.ts : kobold 1/1, dragonnet 2/2…).
 *
 * @param {string} jeton nom court du jeton (« kobold », « dragonnet »…)
 * @param {number} n nombre d'exemplaires
 * @returns {Effect}
 */
const invoque = (jeton: string, n = 1): Effect => ({ t: 'summon', id: `dr_x_${jeton}`, n });

Object.assign(NAMES_EN, {
    dr_s_morsure_wyrm: 'Wyrm’s Bite',
    dr_s_trait_flamme: 'Flame Lance',
    dr_s_bave_acide: 'Wyrm’s Acid Drool',
    dr_s_souffle_vert: 'Green Breath',
    dr_s_ecaille_empoisonnee: 'Poisoned Scale',
    dr_s_ronronnement: 'Dragon’s Purr',
    dr_s_nichee: 'Nestful',
    dr_s_appel_anciens: 'Call of the Elders',
    dr_s_battement_ailes: 'Wingbeat',
    dr_s_coup_aile: 'Wing Slap',
    dr_s_renaissance_braises: 'Rebirth in the Embers',
    dr_s_ossements_antre: 'Bones of the Lair',
    dr_s_soin_couveuse: 'Brooder’s Care',
    dr_s_oeil_dragon: 'Dragon’s Eye',
    dr_s_piece_ensorcelee: 'Enchanted Gold Coin',
    dr_wyverne_scorpion: 'Scorpion Wyvern',
    dr_kobold_berceur: 'Kobold Lullabier',
    dr_kobold_racketteur: 'Kobold Racketeer',
    dr_oeuf_double_jaune: 'Double-Yolk Egg',
    dr_kobold_collets: 'Kobold Snare-Setter',
    dr_vieille_dragonne: 'Old War Dragoness',
    dr_kobold_fossoyeur: 'Kobold Gravedigger',
    dr_wyrm_miasmes: 'Miasma Wyrm',
    dr_dragon_songes: 'Dragon of Dreams',
    dr_mere_kobold: 'Kobold Brood-Mother',
    dr_patriarche_couvee: 'Patriarch of the Clutch',
    dr_kobold_cor: 'Kobold Horn-Blower',
    dr_dragonnier_instructeur: 'Dragon-Rider Instructor',
    dr_dragon_bourrasques: 'Gale Dragon',
    dr_wyverne_ravisseuse: 'Snatching Wyvern',
    dr_dracoliche: 'The Dracolich',
    dr_gardienne_ossements: 'Keeper of Bones',
    dr_wyrm_montagne: 'Wyrm Under the Mountain',
    dr_drake_perce: 'Scale-Piercer Drake',
    dr_wyverne_eclair: 'Lightning Wyvern',
    dr_dragon_corail: 'Coral Dragon',
    dr_drake_garde: 'Guard Drake',
    dr_dragonnet_farceur: 'Prankster Whelp',
    dr_kobold_apprenti: 'Apprentice Kobold',
    dr_kobold_flanc: 'Lazybones Kobold',
    dr_drake_sans_lune: 'Moonless-Night Drake',
    dr_dragon_argent: 'Silver Dragon',
    dr_dragon_forgeron: 'Smith Dragon',
});

export const DRAGONS4: Card[] = [
    // ===== Souffles et sorts =====
    s('morsure_wyrm', 'Morsure du wyrm', 3, 'enemy', [{ t: 'killTargetIfHpLE', n: 4 }]),
    s('trait_flamme', 'Trait de flamme', 2, 'none', [{ t: 'hitEnemy', n: 3 }]),
    s('bave_acide', 'Bave acide du wyrm', 2, 'none', [{ t: 'poisonEnemy' }, { t: 'draw', n: 1 }]),
    s('souffle_vert', 'Souffle vert', 3, 'none', [{ t: 'poisonAllEnemies' }]),
    s('ecaille_empoisonnee', 'Écaille empoisonnée', 1, 'enemy', [{ t: 'poisonTarget' }]),
    s('ronronnement', 'Ronronnement du dragon', 2, 'none', [{ t: 'sleepEnemy' }, { t: 'healHeart', n: 1 }]),
    s('nichee', 'Nichée', 3, 'none', [invoque('dragonnet'), invoque('kobold')]),
    s('appel_anciens', 'Appel des Anciens', 4, 'none', [{ t: 'summonFromDeck', n: 2 }]),
    s('battement_ailes', 'Battement d’ailes', 4, 'none', [{ t: 'bounceAllEnemies', maxCost: 2 }]),
    s('coup_aile', 'Coup d’aile', 2, 'enemy', [{ t: 'bounceTarget' }]),
    s('renaissance_braises', 'Renaissance dans les braises', 5, 'none', [{ t: 'reviveFromGrave', n: 2 }]),
    s('ossements_antre', 'Ossements de l’antre', 2, 'none', [{ t: 'returnFromGrave', n: 2 }]),
    s('soin_couveuse', 'Soin de la couveuse', 1, 'ally', [
        { t: 'healTarget', n: 2 },
        { t: 'buffTarget', atk: 1, hp: 1 },
    ]),
    s('oeil_dragon', 'Œil du dragon', 4, 'enemy', [{ t: 'hitTarget', n: 4 }, { t: 'draw', n: 1 }]),
    s('piece_ensorcelee', 'Pièce d’or ensorcelée', 1, 'none', [
        { t: 'draw', n: 1 },
        { t: 'healHeart', n: 1 },
    ]),

    // ===== Kobolds et wyvernes qui frappent en tombant =====
    c('wyverne_scorpion', 'Wyverne-scorpion', 3, 3, 3, {
        tags: ['wyverne'],
        onDeath: [{ t: 'poisonEnemy' }],
        weapon: 'crocs',
        figures: [{ kind: 'monstre' }],
    }),
    c('kobold_berceur', 'Kobold berceur', 2, 2, 2, {
        tags: ['kobold'],
        onDeath: [{ t: 'sleepEnemy' }],
        weapon: 'mains',
        figures: [{ kind: 'reptile' }],
    }),
    c('kobold_racketteur', 'Kobold racketteur', 2, 2, 2, {
        tags: ['kobold'],
        onDeath: [{ t: 'discardEnemy', n: 1 }],
        weapon: 'contondant',
        figures: [{ kind: 'reptile' }],
    }),
    c('oeuf_double_jaune', 'Œuf à double jaune', 2, 0, 3, {
        tags: ['oeuf'],
        onDeath: [invoque('dragonnet')],
        figures: [{ kind: 'objet' }],
    }),
    c('kobold_collets', 'Kobold poseur de collets', 3, 2, 4, {
        tags: ['kobold'],
        onDeath: [trapAll({ dmg: 1 })],
        weapon: 'mains',
        figures: [{ kind: 'reptile' }],
    }),
    c('vieille_dragonne', 'Vieille dragonne de guerre', 6, 6, 7, {
        tags: ['dragon'],
        onDeath: [{ t: 'buffAllies', atk: 1, hp: 1 }],
        weapon: 'crocs',
        figures: [{ kind: 'monstre' }],
    }),
    c('kobold_fossoyeur', 'Kobold fossoyeur', 3, 3, 3, {
        tags: ['kobold'],
        onDeath: [{ t: 'returnFromGrave', n: 1 }],
        weapon: 'contondant',
        figures: [{ kind: 'reptile' }],
    }),

    // ===== Ce qu'ils font en arrivant =====
    c('wyrm_miasmes', 'Wyrm des miasmes', 6, 5, 7, {
        tags: ['dragon'],
        onPlay: [{ t: 'poisonAllEnemies' }],
        weapon: 'crocs',
        figures: [{ kind: 'monstre' }],
    }),
    c('mere_kobold', 'Mère kobold', 3, 2, 3, {
        tags: ['kobold'],
        onPlay: [invoque('kobold', 2)],
        weapon: 'contondant',
        figures: [{ kind: 'reptile' }, { kind: 'reptile', n: 2 }],
    }),
    c('kobold_cor', 'Kobold sonneur de cor', 4, 3, 3, {
        tags: ['kobold'],
        onPlay: [{ t: 'summonFromDeck', n: 1 }],
        weapon: 'mains',
        figures: [{ kind: 'reptile' }],
    }),
    c('dragonnier_instructeur', 'Dragonnier instructeur', 3, 2, 4, {
        tags: ['dragonnier'],
        onPlay: [{ t: 'buffAdjacent', atk: 1, hp: 1 }],
        weapon: 'lance',
        figures: [{ kind: 'femme' }, { kind: 'monstre' }],
    }),
    c('dragon_bourrasques', 'Dragon des bourrasques', 6, 5, 6, {
        tags: ['dragon'],
        onPlay: [{ t: 'bounceAllEnemies', maxCost: 2 }],
        weapon: 'griffes',
        figures: [{ kind: 'monstre' }],
    }),
    c('wyverne_ravisseuse', 'Wyverne ravisseuse', 4, 3, 4, {
        tags: ['wyverne'],
        onPlay: [{ t: 'bounceEnemy' }],
        weapon: 'griffes',
        figures: [{ kind: 'monstre' }, { kind: 'homme' }],
    }),
    c('gardienne_ossements', 'Gardienne des ossements', 3, 2, 4, {
        tags: ['dragonnier'],
        onPlay: [{ t: 'returnFromGrave', n: 1 }],
        weapon: 'contondant',
        figures: [{ kind: 'femme' }],
    }),

    // ===== Écailles, crocs et cornes =====
    c('drake_perce', 'Drake perce-écailles', 5, 5, 6, {
        tags: ['dragon'],
        kw: ['perforant'],
        weapon: 'crocs',
        figures: [{ kind: 'monstre' }],
    }),
    c('wyverne_eclair', 'Wyverne-éclair', 4, 4, 4, {
        tags: ['wyverne'],
        kw: ['raid'],
        weapon: 'griffes',
        figures: [{ kind: 'monstre' }],
    }),
    c('dragon_corail', 'Dragon de corail', 5, 5, 6, {
        tags: ['dragon'],
        kw: ['armure'],
        weapon: 'crocs',
        figures: [{ kind: 'monstre' }],
    }),
    c('drake_garde', 'Drake de garde', 4, 2, 7, {
        tags: ['dragon'],
        kw: ['rempart'],
        weapon: 'griffes',
        figures: [{ kind: 'monstre' }],
    }),
    c('dragonnet_farceur', 'Dragonnet farceur', 2, 2, 3, {
        tags: ['dragon'],
        grow: [grow('atk', 1, 'day')],
        weapon: 'crocs',
        figures: [{ kind: 'monstre' }],
    }),
    c('kobold_apprenti', 'Kobold apprenti', 1, 1, 2, {
        tags: ['kobold'],
        onPlay: [blessNear({ atk: 1 })],
        weapon: 'mains',
        figures: [{ kind: 'reptile' }],
    }),
    c('kobold_flanc', 'Kobold tire-au-flanc', 1, 2, 3, {
        tags: ['kobold'],
        sleeps: 'day',
        weapon: 'contondant',
        figures: [{ kind: 'reptile' }],
    }),
    c('drake_sans_lune', 'Drake des nuits sans lune', 5, 7, 7, {
        tags: ['dragon'],
        sleeps: 'day',
        weapon: 'griffes',
        figures: [{ kind: 'monstre' }],
    }),
    c('dragon_argent', 'Dragon d’argent', 6, 6, 7, {
        tags: ['dragon'],
        kw: ['armure'],
        weapon: 'crocs',
        figures: [{ kind: 'monstre' }],
    }),
    c('dragon_forgeron', 'Dragon-forgeron', 6, 5, 7, {
        tags: ['dragon'],
        onPlay: [{ t: 'buffAllies', atk: 1, hp: 1 }],
        weapon: 'contondant',
        figures: [{ kind: 'monstre' }, { kind: 'reptile', n: 2 }],
    }),

    // ===== Les Anciens (Lueur 7) =====
    c('dragon_songes', 'Dragon des songes', 7, 6, 7, {
        tags: ['dragon'],
        onPlay: [{ t: 'sleepAllEnemies' }],
        weapon: 'crocs',
        figures: [{ kind: 'monstre' }],
    }),
    c('patriarche_couvee', 'Patriarche de la couvée', 7, 6, 6, {
        tags: ['dragon'],
        onPlay: [invoque('dragonnet', 2)],
        weapon: 'crocs',
        figures: [{ kind: 'monstre' }, { kind: 'monstre', n: 2 }],
    }),
    c('dracoliche', 'La Dracoliche', 7, 5, 6, {
        tags: ['dragon', 'mort'],
        onPlay: [{ t: 'reviveFromGrave', n: 2 }],
        weapon: 'griffes',
        figures: [{ kind: 'mort' }],
    }),
    c('wyrm_montagne', 'Le Wyrm sous la montagne', 7, 7, 8, {
        tags: ['dragon', 'tresor'],
        kw: ['rempart'],
        onPlay: [{ t: 'healHeart', n: 2 }],
        weapon: 'crocs',
        figures: [{ kind: 'monstre' }, { kind: 'homme' }],
    }),
];

/** Raretés (les autres cartes sont classiques). */
export const RARITY_DRAGONS4: Record<string, 'rare' | 'legendaire'> = {
    dr_s_morsure_wyrm: 'rare',
    dr_s_souffle_vert: 'rare',
    dr_s_appel_anciens: 'rare',
    dr_s_battement_ailes: 'rare',
    dr_s_renaissance_braises: 'rare',
    dr_vieille_dragonne: 'rare',
    dr_wyrm_miasmes: 'rare',
    dr_dragon_bourrasques: 'rare',
    dr_wyverne_ravisseuse: 'rare',
    dr_drake_perce: 'rare',
    dr_dragon_corail: 'rare',
    dr_drake_sans_lune: 'rare',
    dr_dragon_argent: 'rare',
    dr_dragon_forgeron: 'rare',
    dr_dragon_songes: 'legendaire',
    dr_patriarche_couvee: 'legendaire',
    dr_dracoliche: 'legendaire',
    dr_wyrm_montagne: 'legendaire',
};

/**
 * Description de chaque illustration (planches Codex). Une dizaine de clins d'œil : Le Wyrm sous la montagne, Kobold
 * sonneur de cor, Drake de garde et Dracoliche (Seigneur des Anneaux), Wyverne-éclair et Kobold apprenti (Star Wars),
 * Dragon d’argent et Vieille dragonne de guerre (Game of Thrones), Dragon-forgeron (Marvel), Pièce d’or ensorcelée
 * (Pirates des Caraïbes).
 */
export const ART_DRAGONS4: [string, string][] = [
    ['dr_s_morsure_wyrm', 'Morsure du wyrm : énorme mâchoire de dragon qui se referme sur un chevalier ennemi déjà blessé, gros plan, crocs luisants.'],
    ['dr_s_trait_flamme', 'Trait de flamme : un dragon rouge crache un jet de feu fin et droit comme une lance, qui frappe le bouclier d’un géant ennemi.'],
    ['dr_s_bave_acide', 'Bave acide du wyrm : une goutte de bave verte tombe de la gueule d’un wyrm et ronge une armure ennemie en fumant.'],
    ['dr_s_souffle_vert', 'Souffle vert : un dragon vert souffle un nuage toxique sur un camp ennemi, soldats qui toussent et se bouchent le nez.'],
    ['dr_s_ecaille_empoisonnee', 'Écaille empoisonnée : un kobold sournois lance une écaille de dragon tranchante enduite de poison violet, comme un shuriken.'],
    ['dr_s_ronronnement', 'Ronronnement du dragon : vieux dragon couché qui ronronne, gorge vibrante, un guerrier ennemi bâille et s’assoupit contre sa patte.'],
    ['dr_s_nichee', 'Nichée : un nid de branches et de pièces d’or où un dragonnet et un kobold sortent ensemble de leurs coquilles, surpris de se voir.'],
    ['dr_s_appel_anciens', 'Appel des Anciens : sur un pic au crépuscule, un dragonnier souffle dans une corne d’os, des silhouettes de dragons apparaissent dans les nuages.'],
    ['dr_s_battement_ailes', 'Battement d’ailes : un dragon déploie ses ailes au ras du sol, la bourrasque emporte des petits soldats ennemis comme des feuilles.'],
    ['dr_s_coup_aile', 'Coup d’aile : un dragon gifle d’un revers d’aile un capitaine ennemi qui s’envole hors de l’image, casque qui tombe.'],
    ['dr_s_renaissance_braises', 'Renaissance dans les braises : deux dragons morts se relèvent d’un lit de braises rougeoyantes, écailles qui se reforment en flammes.'],
    ['dr_s_ossements_antre', 'Ossements de l’antre : un kobold pousse une brouette pleine d’ossements de dragons dans une grotte, des lueurs dansent sur les crânes.'],
    ['dr_s_soin_couveuse', 'Soin de la couveuse : une dragonne lèche tendrement la plaie d’un dragonnet blessé, qui fait la grimace.'],
    ['dr_s_oeil_dragon', 'Œil du dragon : un œil de dragon doré immense s’ouvre dans l’obscurité d’une caverne, un rayon brûlant en sort vers un chevalier voleur en cotte de mailles qui serre un calice d’or.'],
    ['dr_s_piece_ensorcelee', 'Pièce d’or ensorcelée : un kobold tient une pièce d’or gravée d’une tête de mort, sous le rayon de lune sa main devient squelette, il regarde, horrifié.'],
    ['dr_wyverne_scorpion', 'Wyverne-scorpion : wyverne au dard de scorpion recourbé au bout de la queue, perchée sur un rocher, dard levé et brillant de venin.'],
    ['dr_kobold_berceur', 'Kobold berceur : petit kobold en bonnet de nuit qui joue de la flûte, assis sur une pile de pièces, yeux mi-clos.'],
    ['dr_kobold_racketteur', 'Kobold racketteur : kobold baraqué à gros gourdin qui tend la main paume ouverte vers un marchand médiéval apeuré, en tunique et chaperon de laine, une besace de cuir à l’épaule.'],
    ['dr_oeuf_double_jaune', 'Œuf à double jaune : gros œuf fêlé où deux petites têtes de dragonnets dépassent et se disputent la sortie.'],
    ['dr_kobold_collets', 'Kobold poseur de collets : kobold accroupi qui tend un collet de corde entre deux rochers, langue tirée de concentration.'],
    ['dr_vieille_dragonne', 'Vieille dragonne de guerre : immense dragonne noire aux ailes rouges, couverte de cicatrices, qui survole une cité en flammes, une petite silhouette aux cheveux d’argent sur son dos.'],
    ['dr_kobold_fossoyeur', 'Kobold fossoyeur : kobold sous une cape de laine brune à capuche, avec une pelle trop grande, qui creuse sous la pluie, une lanterne posée à côté de lui.'],
    ['dr_wyrm_miasmes', 'Wyrm des miasmes : wyrm gris-vert enroulé dans un marais pourri, sa respiration fait monter des volutes de brume toxique.'],
    ['dr_mere_kobold', 'Mère kobold : kobold ronde en tablier qui porte deux bébés kobolds sous les bras, l’air épuisé et décidé.'],
    ['dr_kobold_cor', 'Kobold sonneur de cor : kobold debout sur un rempart qui souffle de toutes ses forces dans un grand cor fendu, joues gonflées.'],
    ['dr_dragonnier_instructeur', 'Dragonnier instructeur : dragonnière sévère avec un sifflet et une lance, qui montre à deux jeunes dragons comment se tenir en formation.'],
    ['dr_dragon_bourrasques', 'Dragon des bourrasques : dragon bleu pâle aux ailes immenses qui fend une tempête, des tourbillons d’air autour de lui.'],
    ['dr_wyverne_ravisseuse', 'Wyverne ravisseuse : wyverne qui emporte un soldat ennemi dans ses serres, il gigote au-dessus du vide en criant.'],
    ['dr_gardienne_ossements', 'Gardienne des ossements : vieille dragonnière en capuche qui veille un cimetière de squelettes de dragons, bâton à crâne à la main.'],
    ['dr_wyrm_montagne', 'Le Wyrm sous la montagne : immense dragon rouge couché sur une montagne d’or dans une salle souterraine, un tout petit voleur caché derrière une coupe dorée.'],
    ['dr_drake_perce', 'Drake perce-écailles : drake à la corne nasale en vrille qui transperce le bouclier d’un chevalier ennemi.'],
    ['dr_wyverne_eclair', 'Wyverne-éclair : wyverne fuselée qui file en rase-mottes dans un canyon étroit, entre les parois de roche, en laissant une traînée d’éclairs.'],
    ['dr_dragon_corail', 'Dragon de corail : dragon marin couvert de coraux colorés et de coquillages, qui sort de la mer, poissons autour de lui.'],
    ['dr_drake_garde', 'Drake de garde : drake trapu couché en travers de l’entrée d’une grotte, une patte posée devant lui, regard qui dit « on ne passe pas ».'],
    ['dr_dragonnet_farceur', 'Dragonnet farceur : dragonnet qui crache une petite flamme sur la queue d’un kobold endormi, en ricanant.'],
    ['dr_kobold_apprenti', 'Kobold apprenti : jeune kobold en équilibre sur une main, les yeux fermés, un très vieux kobold minuscule et ridé assis sur ses pieds, une canne à la main.'],
    ['dr_kobold_flanc', 'Kobold tire-au-flanc : kobold qui ronfle dans un hamac tendu entre deux stalagmites, un panneau « ne pas déranger » accroché dessus.'],
    ['dr_drake_sans_lune', 'Drake des nuits sans lune : drake noir à peine visible dans la nuit, seuls ses yeux violets et l’éclat de ses dents trahissent sa présence.'],
    ['dr_dragon_argent', 'Dragon d’argent : dragon aux écailles d’argent pâle et aux yeux bleu glacé qui crache un feu bleu sur un immense mur de glace, des silhouettes minuscules au pied du mur.'],
    ['dr_dragon_forgeron', 'Dragon-forgeron : dragon qui chauffe de son souffle une forge géante, deux kobolds forgerons y martèlent une hache-marteau qui crépite d’éclairs.'],
    ['dr_dragon_songes', 'Dragon des songes : dragon nacré translucide qui flotte au-dessus d’un champ de bataille endormi, poussière d’étoiles sous ses ailes.'],
    ['dr_patriarche_couvee', 'Patriarche de la couvée : très vieux dragon barbu qui veille sur deux dragonnets jouant entre ses pattes, l’air bienveillant mais terrible.'],
    ['dr_dracoliche', 'La Dracoliche : squelette de dragon aux os noircis, flammes vertes dans les orbites, monté par un cavalier en armure noire couronné et sans visage, au-dessus d’une crypte.'],
];
