// Extension « Grand Horizon » des Nains : 40 cartes, pour atteindre 300 (complétion des peuples).
// Le clan comble ses manques : mineurs de nuit, obus qui visent le Cœur ennemi, gnôle frelatée et gaz vert, galeries
// minées, cors qui rappellent les cousins, et vieux nains qui servent encore en tombant (dettes payées, pièges posés,
// reliques transmises). Peuple au milieu du classement : cartes calées au barème (outils/bareme.ts), de 0 à +0,3 Lueur.
// Rappel : aucun nain féminin (tous barbus).
import { builder, blessAll, trapAll, grow } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';
import type { Card, Effect } from '../types.ts';

const { creature: c, spell: s } = builder('nains');

/**
 * Invoque des jetons du clan (définis dans nains.ts : apprenti 1/2, golem 2/3, bélier 2/2, tonnelet 0/2).
 *
 * @param {string} jeton nom court du jeton
 * @param {number} n nombre d'exemplaires
 * @returns {Effect}
 */
const invoque = (jeton: string, n = 1): Effect => ({ t: 'summon', id: `na_x_${jeton}`, n });

Object.assign(NAMES_EN, {
    na_s_metal_froid: 'Cold-Metal Bath',
    na_s_gnole_frelatee: 'Bootleg Firewater',
    na_s_obus_portee: 'Long-Range Shell',
    na_s_galeries_minees: 'Mined Tunnels',
    na_s_cor_montagne: 'Horn of the Mountain',
    na_s_coup_soufflet: 'Great Bellows Blast',
    na_s_marteau_dignes: 'Hammer of the Worthy',
    na_s_boussole: 'Compass That Points Not North',
    na_s_mortier_cible: 'Targeted Mortar Shot',
    na_s_dalle_acier: 'Steel Plate',
    na_paie_dettes: 'Dwarf Who Pays His Debts',
    na_forgeron_legataire: 'Bequeathing Old Smith',
    na_tonnelier_gnole: 'Moonshine Cooper',
    na_ronfleur: 'Barracks Snorer',
    na_maitre_golemiste: 'Master Golemist',
    na_sapeur_pieges: 'Trap-Setting Sapper',
    na_seigneur_tombe: 'Fallen Lord of the Deeps',
    na_porteur_reliques: 'Keeper of the Clan Relics',
    na_lanceur_nains: 'Dwarf Tosser',
    na_alchimiste_vert: 'Green-Fire Alchemist',
    na_sonneur_cor: 'Clan Horn-Blower',
    na_forgeron_etoiles: 'The Star Forger',
    na_automate_astro: 'Domed Mechanic Automaton',
    na_tonnelier_campagne: 'Field Cooper',
    na_medecin_clan: 'Clan Healer',
    na_canonnier_rempart: 'Rampart Gunner',
    na_mineur_nuits: 'Pitch-Dark Miner',
    na_chauve_souris: 'Tamed Cave Bat',
    na_gardien_seuils: 'Keeper of the Iron Thresholds',
    na_hachier: 'Two-Handed Axeman',
    na_chevaucheur_chevre: 'Fiery Goat Rider',
    na_carreaux_cuivre: 'Verdigris Bolt Crossbowman',
    na_jeune_forgeron: 'Toughening Young Smith',
    na_buveur_minuit: 'Midnight Drinker',
    na_cuirassier: 'Forge Cuirassier',
    na_grand_golem_garde: 'Great Guard Golem',
    na_grand_belier: 'The Great War Ram',
    na_prospecteur_chanceux: 'Lucky Prospector',
    na_seigneur_revenu: 'Cavern Lord Returned',
    na_barde_rancunes: 'Grudge Bard',
});

export const NAINS7: Card[] = [
    // ===== Sorts du clan =====
    s('metal_froid', 'Bain de métal froid', 2, 'none', [{ t: 'sleepEnemy' }, { t: 'healHeart', n: 1 }]),
    s('gnole_frelatee', 'Gnôle frelatée', 2, 'none', [{ t: 'poisonEnemy' }, { t: 'draw', n: 1 }]),
    s('obus_portee', 'Obus longue portée', 3, 'none', [{ t: 'hurtHeart', n: 3 }]),
    s('galeries_minees', 'Galeries minées', 3, 'none', [trapAll({ dmg: 2 })]),
    s('cor_montagne', 'Le Cor de la Montagne', 4, 'none', [{ t: 'summonFromDeck', n: 2 }]),
    s('coup_soufflet', 'Grand coup de soufflet', 4, 'none', [{ t: 'bounceAllEnemies', maxCost: 2 }]),
    s('marteau_dignes', 'Marteau des dignes', 3, 'ally', [
        { t: 'buffTarget', atk: 2, hp: 2 },
        { t: 'armorTarget' },
    ]),
    s('boussole', 'Boussole qui n’indique pas le nord', 2, 'none', [{ t: 'draw', n: 1 }, { t: 'healHeart', n: 2 }]),
    s('mortier_cible', 'Tir de mortier ciblé', 3, 'enemy', [{ t: 'hitTarget', n: 3 }, { t: 'hurtHeart', n: 1 }]),
    s('dalle_acier', 'Dalle d’acier', 2, 'ally', [
        { t: 'armorTarget' },
        { t: 'buffTarget', atk: 0, hp: 2 },
    ]),

    // ===== Ils servent le clan jusqu'au bout =====
    c('paie_dettes', 'Nain qui paie ses dettes', 3, 3, 2, {
        tags: ['nain'],
        onDeath: [{ t: 'hurtHeart', n: 2 }],
        weapon: 'hache',
        figures: [{ kind: 'homme' }],
    }),
    c('forgeron_legataire', 'Vieux forgeron légataire', 4, 4, 5, {
        tags: ['forgeron'],
        onDeath: [blessAll({ atk: 1, hp: 1 })],
        weapon: 'contondant',
        figures: [{ kind: 'homme' }],
    }),
    c('tonnelier_gnole', 'Tonnelier de gnôle', 2, 2, 2, {
        tags: ['nain'],
        onDeath: [{ t: 'poisonEnemy' }],
        weapon: 'contondant',
        figures: [{ kind: 'homme' }, { kind: 'objet' }],
    }),
    c('ronfleur', 'Ronfleur de chambrée', 2, 2, 2, {
        tags: ['nain'],
        onDeath: [{ t: 'sleepEnemy' }],
        weapon: 'mains',
        figures: [{ kind: 'homme' }],
    }),
    c('maitre_golemiste', 'Maître golémiste', 4, 3, 3, {
        tags: ['golem'],
        onDeath: [invoque('golem')],
        weapon: 'contondant',
        figures: [{ kind: 'homme' }],
    }),
    c('sapeur_pieges', 'Sapeur aux pièges', 3, 2, 4, {
        tags: ['mineur'],
        onDeath: [trapAll({ dmg: 1 })],
        weapon: 'hache',
        figures: [{ kind: 'homme' }],
    }),
    c('seigneur_tombe', 'Seigneur tombé des profondeurs', 5, 5, 6, {
        tags: ['nain'],
        onDeath: [{ t: 'buffAllies', atk: 1, hp: 1 }],
        weapon: 'hache',
        figures: [{ kind: 'homme' }],
    }),
    c('porteur_reliques', 'Gardien des reliques du clan', 3, 2, 4, {
        tags: ['nain'],
        onDeath: [{ t: 'returnFromGrave', n: 1 }],
        weapon: 'mains',
        figures: [{ kind: 'homme' }],
    }),

    // ===== Ce qu'ils font en arrivant =====
    c('lanceur_nains', 'Lanceur de nains', 4, 3, 4, {
        tags: ['nain'],
        onPlay: [{ t: 'hurtHeart', n: 2 }],
        weapon: 'mains',
        figures: [{ kind: 'homme', n: 2 }],
    }),
    c('alchimiste_vert', 'Alchimiste au feu vert', 5, 3, 6, {
        tags: ['artilleur'],
        onPlay: [{ t: 'poisonAllEnemies' }],
        weapon: 'mains',
        figures: [{ kind: 'homme' }],
    }),
    c('sonneur_cor', 'Sonneur de cor du clan', 4, 3, 3, {
        tags: ['nain'],
        onPlay: [{ t: 'summonFromDeck', n: 1 }],
        weapon: 'mains',
        figures: [{ kind: 'homme' }],
    }),
    c('automate_astro', 'Automate à dôme', 2, 2, 2, {
        tags: ['golem'],
        kw: ['armure'],
        weapon: 'mains',
        figures: [{ kind: 'golem' }],
    }),
    c('tonnelier_campagne', 'Tonnelier de campagne', 3, 2, 2, {
        tags: ['nain'],
        onPlay: [invoque('tonnelet', 2)],
        weapon: 'contondant',
        figures: [{ kind: 'homme' }, { kind: 'objet', n: 2 }],
    }),
    c('medecin_clan', 'Rebouteux du clan', 3, 2, 4, {
        tags: ['nain'],
        onPlay: [{ t: 'healHeart', n: 2 }],
        weapon: 'mains',
        figures: [{ kind: 'homme' }],
    }),
    c('canonnier_rempart', 'Canonnier de rempart', 4, 3, 4, {
        tags: ['artilleur'],
        onPlay: [{ t: 'hitEnemy', n: 2 }],
        weapon: 'contondant',
        figures: [{ kind: 'homme' }, { kind: 'objet' }],
    }),
    c('prospecteur_chanceux', 'Prospecteur chanceux', 2, 1, 3, {
        tags: ['mineur'],
        onPlay: [{ t: 'draw', n: 1 }],
        weapon: 'contondant',
        figures: [{ kind: 'homme' }],
    }),
    c('seigneur_revenu', 'Seigneur des cavernes revenu', 6, 4, 7, {
        tags: ['nain'],
        onPlay: [{ t: 'reviveFromGrave', n: 1 }],
        weapon: 'hache',
        figures: [{ kind: 'homme' }],
    }),
    c('barde_rancunes', 'Barde des rancunes', 3, 2, 4, {
        tags: ['nain'],
        onPlay: [{ t: 'discardEnemy', n: 1 }],
        weapon: 'mains',
        figures: [{ kind: 'homme' }],
    }),

    // ===== Mineurs, gardes et bêtes =====
    c('mineur_nuits', 'Mineur des nuits noires', 3, 5, 5, {
        tags: ['mineur'],
        sleeps: 'day',
        weapon: 'contondant',
        figures: [{ kind: 'homme' }],
    }),
    c('chauve_souris', 'Chauve-souris apprivoisée', 1, 2, 2, {
        tags: ['nain'],
        sleeps: 'day',
        weapon: 'crocs',
        figures: [{ kind: 'animal' }],
    }),
    c('gardien_seuils', 'Gardien des seuils de fer', 4, 2, 7, {
        tags: ['nain'],
        kw: ['rempart'],
        weapon: 'hache',
        figures: [{ kind: 'homme' }],
    }),
    c('hachier', 'Hachier à deux mains', 3, 3, 3, {
        tags: ['nain'],
        kw: ['perforant'],
        weapon: 'hache',
        figures: [{ kind: 'homme' }],
    }),
    c('chevaucheur_chevre', 'Chevaucheur de chèvre fougueux', 2, 3, 1, {
        tags: ['nain'],
        kw: ['raid'],
        weapon: 'hache',
        figures: [{ kind: 'homme' }, { kind: 'animal' }],
    }),
    c('carreaux_cuivre', 'Arbalétrier aux carreaux de vert-de-gris', 2, 1, 3, {
        tags: ['arbaletrier'],
        kw: ['venin'],
        weapon: 'lame',
        figures: [{ kind: 'homme' }],
    }),
    c('jeune_forgeron', 'Jeune forgeron qui s’endurcit', 2, 1, 3, {
        tags: ['forgeron'],
        grow: [grow('hp', 1, 'day')],
        weapon: 'contondant',
        figures: [{ kind: 'homme' }],
    }),
    c('buveur_minuit', 'Buveur de minuit', 2, 2, 2, {
        tags: ['nain'],
        grow: [grow('atk', 1, 'night')],
        weapon: 'contondant',
        figures: [{ kind: 'homme' }],
    }),
    c('cuirassier', 'Cuirassier des forges', 5, 4, 7, {
        tags: ['forgeron'],
        kw: ['armure'],
        weapon: 'contondant',
        figures: [{ kind: 'homme' }],
    }),
    c('grand_golem_garde', 'Grand golem de garde', 6, 4, 10, {
        tags: ['golem'],
        kw: ['rempart'],
        weapon: 'contondant',
        figures: [{ kind: 'golem' }],
    }),

    // ===== Les grands du clan =====
    c('forgeron_etoiles', 'Le Forgeron des étoiles', 7, 6, 8, {
        tags: ['forgeron'],
        onPlay: [
            { t: 'hitAllEnemies', n: 1 },
            { t: 'buffAllies', atk: 1, hp: 0 },
        ],
        weapon: 'contondant',
        figures: [{ kind: 'homme' }],
    }),
    c('grand_belier', 'Le Grand Bélier de guerre', 7, 6, 6, {
        tags: ['nain'],
        kw: ['raid'],
        onPlay: [invoque('belier')],
        weapon: 'contondant',
        figures: [{ kind: 'animal' }, { kind: 'homme' }],
    }),
];

/** Raretés (les autres cartes sont classiques). */
export const RARITY_NAINS7: Record<string, 'rare' | 'legendaire'> = {
    na_s_cor_montagne: 'rare',
    na_s_coup_soufflet: 'rare',
    na_s_marteau_dignes: 'rare',
    na_forgeron_legataire: 'rare',
    na_seigneur_tombe: 'rare',
    na_maitre_golemiste: 'rare',
    na_lanceur_nains: 'rare',
    na_alchimiste_vert: 'rare',
    na_seigneur_revenu: 'rare',
    na_cuirassier: 'rare',
    na_grand_golem_garde: 'rare',
    na_forgeron_etoiles: 'legendaire',
    na_grand_belier: 'legendaire',
};

/**
 * Description de chaque illustration (planches Codex). Dix clins d'œil : Le Cor de la Montagne, Seigneur tombé des
 * profondeurs et Lanceur de nains (Seigneur des Anneaux), Nain qui paie ses dettes et Alchimiste au feu vert (Game of
 * Thrones), Le Forgeron des étoiles et Marteau des dignes (Marvel), Bain de métal froid et Automate à dôme (Star Wars),
 * Boussole qui n’indique pas le nord (Pirates des Caraïbes).
 */
export const ART_NAINS7: [string, string][] = [
    ['na_s_metal_froid', 'Bain de métal froid : un ennemi figé debout dans un bloc de métal gris, les mains levées et la bouche ouverte, deux nains le déplacent sur un chariot.'],
    ['na_s_gnole_frelatee', 'Gnôle frelatée : nain barbu sournois qui tend une flasque fumante d’un vert douteux à un orc, la flasque porte trois croix.'],
    ['na_s_obus_portee', 'Obus longue portée : énorme boulet de fonte parfaitement rond, mèche fumante, tiré par une grosse bombarde de bronze, qui file très haut au-dessus des montagnes, un nain le suit à la longue-vue en mordant sa barbe.'],
    ['na_s_galeries_minees', 'Galeries minées : coupe d’une galerie de mine pleine de barils et de mèches, des ennemis marchent au-dessus sans se douter de rien.'],
    ['na_s_cor_montagne', 'Le Cor de la Montagne : vieux nain au sommet d’une tour de pierre qui souffle dans un cor immense, l’écho fait trembler la vallée et des nains sortent de partout.'],
    ['na_s_coup_soufflet', 'Grand coup de soufflet : deux nains écrasent un soufflet de forge géant, une bourrasque balaie de petits ennemis qui s’envolent.'],
    ['na_s_marteau_dignes', 'Marteau des dignes : marteau runique posé sur un rocher, des costauds échouent à le soulever, un jeune nain modeste le lève sans effort, éclairs.'],
    ['na_s_boussole', 'Boussole qui n’indique pas le nord : nain prospecteur à l’air rusé qui ouvre une vieille boussole, l’aiguille tourne et pointe vers un filon d’or caché.'],
    ['na_s_mortier_cible', 'Tir de mortier ciblé : trois nains autour d’un mortier trapu, l’un pointe la cible avec son pouce et ferme un œil.'],
    ['na_s_dalle_acier', 'Dalle d’acier : un nain cloue en vitesse une plaque d’acier sur le plastron d’un camarade, qui bombe le torse.'],
    ['na_paie_dettes', 'Nain qui paie ses dettes : nain barbu en armure rouge et or, à terre, qui jette sa dernière bourse d’or au visage de l’ennemi avec un sourire mauvais.'],
    ['na_forgeron_legataire', 'Vieux forgeron légataire : très vieux nain forgeron allongé près de son enclume, qui tend son marteau à un jeune apprenti nain ému, à la barbe rousse encore courte mais bien fournie.'],
    ['na_tonnelier_gnole', 'Tonnelier de gnôle : nain qui roule un tonnelet marqué d’une tête de mort, le bouchon saute et laisse échapper une vapeur verte.'],
    ['na_ronfleur', 'Ronfleur de chambrée : nain qui ronfle si fort dans son lit de camp que les ennemis autour bâillent et s’endorment.'],
    ['na_maitre_golemiste', 'Maître golémiste : vieux nain à lunettes qui grave la dernière rune sur un petit golem de pierre, la rune s’allume.'],
    ['na_sapeur_pieges', 'Sapeur aux pièges : nain à plat ventre qui enterre des pièges à mâchoires dans un sentier, une carotte en guise d’appât.'],
    ['na_seigneur_tombe', 'Seigneur tombé des profondeurs : tombeau de pierre éclairé par un rai de lumière dans une salle de mine immense, des nains en deuil l’entourent et lèvent leurs haches.'],
    ['na_porteur_reliques', 'Gardien des reliques du clan : nain qui porte sur son dos un coffre de reliques plus grand que lui, un vieux casque dépasse.'],
    ['na_lanceur_nains', 'Lanceur de nains : grand guerrier qui lance un nain furieux par-dessus une muraille, le nain crie « personne ne lance un nain ! ».'],
    ['na_alchimiste_vert', 'Alchimiste au feu vert : nain alchimiste aux sourcils roussis qui verse une jarre de feu vert liquide dans une galerie, flammes vertes.'],
    ['na_sonneur_cor', 'Sonneur de cor du clan : nain vu de trois quarts qui porte à ses lèvres un long cor en corne de bélier et souffle de toutes ses forces, sourcils froncés, la barbe soulevée par le souffle ; l’embouchure du cor cache sa bouche, aucune boule ni bulle devant son visage.'],
    ['na_forgeron_etoiles', 'Le Forgeron des étoiles : nain gigantesque aux mains brûlées qui forge une hache dans le cœur d’une étoile mourante, au-dessus d’un anneau de métal.'],
    ['na_automate_astro', 'Automate à dôme : petit automate nain trapu au dôme de cuivre bleu et blanc, sur trois roulettes, qui siffle et fait tourner sa tête.'],
    ['na_tonnelier_campagne', 'Tonnelier de campagne : nain qui pose deux tonnelets au milieu du champ de bataille et s’assoit dessus, satisfait.'],
    ['na_medecin_clan', 'Rebouteux du clan : nain barbu en tablier de cuir (aucune croix sur ses vêtements) qui remet une épaule en place d’un coup sec, le patient pousse un cri.'],
    ['na_canonnier_rempart', 'Canonnier de rempart : nain derrière un petit canon sur un créneau, qui allume la mèche avec sa pipe.'],
    ['na_mineur_nuits', 'Mineur des nuits noires : nain mineur aux yeux qui brillent dans le noir total d’une galerie, pioche sur l’épaule.'],
    ['na_chauve_souris', 'Chauve-souris apprivoisée : chauve-souris dodue pendue la tête en bas par les pattes à une poutre de mine, un petit casque de nain coincé sur la tête qui pend vers le sol. TOUT son corps est à l’envers, visage compris : ses oreilles et son casque pointent vers le BAS, sa bouche est AU-DESSUS de ses yeux, comme une vraie chauve-souris suspendue.'],
    ['na_gardien_seuils', 'Gardien des seuils de fer : nain énorme planté devant une porte de fer, bouclier en avant, qui ne bougera pas.'],
    ['na_hachier', 'Hachier à deux mains : nain qui brandit une hache plus grande que lui et fend un bouclier en deux.'],
    ['na_chevaucheur_chevre', 'Chevaucheur de chèvre fougueux : nain sur une chèvre de montagne qui bondit de rocher en rocher, hache levée.'],
    ['na_carreaux_cuivre', 'Arbalétrier aux carreaux de vert-de-gris : nain qui charge une arbalète de carreaux en cuivre couverts de vert-de-gris.'],
    ['na_jeune_forgeron', 'Jeune forgeron qui s’endurcit : jeune nain à la barbe rousse courte mais bien fournie qui soulève une enclume au lever du soleil, en sueur.'],
    ['na_buveur_minuit', 'Buveur de minuit : nain accoudé au comptoir à minuit qui commande une chope de plus, de plus en plus costaud et bagarreur.'],
    ['na_cuirassier', 'Cuirassier des forges : nain entièrement couvert de plaques rivetées, les flèches rebondissent sur lui.'],
    ['na_grand_golem_garde', 'Grand golem de garde : golem de pierre colossal assis devant une porte de mine, les bras croisés.'],
    ['na_grand_belier', 'Le Grand Bélier de guerre : bélier géant cuirassé chevauché par un roi nain, un bélier plus petit charge à ses côtés.'],
    ['na_prospecteur_chanceux', 'Prospecteur chanceux : nain qui trébuche sur un caillou et découvre une pépite d’or énorme dessous.'],
    ['na_seigneur_revenu', 'Seigneur des cavernes revenu : vieux seigneur nain fantôme qui sort d’un tombeau de pierre et tend la main à un guerrier tombé.'],
    ['na_barde_rancunes', 'Barde des rancunes : nain barbu qui joue de la harpe en chantant une liste de rancunes, un ennemi déchire ses cartes de rage.'],
];
