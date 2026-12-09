// Extension « Grand Horizon » des Démons : 39 cartes, pour atteindre 300 (complétion des peuples).
// Les abîmes comblent leurs manques : regards qui pétrifient, murmures qui endorment, éclairs qui achèvent, bénédictions
// de soufre, cuirasses d'obsidienne, appels aux légions et marchandages avec la mort, démons du jour qui dorment la
// nuit, et serviteurs qui servent encore en tombant. Peuple au milieu du classement : cartes calées au barème
// (outils/bareme.ts), de 0 à +0,3 Lueur.
import { builder, blessAll, grow } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';
import type { Card, Effect } from '../types.ts';

const { creature: c, spell: s, sid } = builder('demons');

/**
 * Invoque des jetons infernaux (définis dans demons.ts : diablotin 1/1, molosse 2/1 Raid).
 *
 * @param {string} jeton nom court du jeton
 * @param {number} n nombre d'exemplaires
 * @returns {Effect}
 */
const invoque = (jeton: string, n = 1): Effect => ({ t: 'summon', id: sid(jeton), n });

Object.assign(NAMES_EN, {
    de_s_pouvoir_illimite: 'Unlimited Power',
    de_s_benediction_soufre: 'Sulfur Blessing',
    de_s_cuirasse_obsidienne: 'Obsidian Cuirass',
    de_s_ecaille_grise: 'Greyscale',
    de_s_murmure_roi: 'Whisper in the King’s Ear',
    de_s_oeil_sans_paupiere: 'Gaze of the Lidless Eye',
    de_s_appel_legions: 'Call of the Legions',
    de_s_marchandage: 'Endless Bargain',
    de_s_baume_soufre: 'Sulfur Balm',
    de_brasero_vivant: 'Living Brazier',
    de_diablotin_bailleur: 'Yawning Imp',
    de_porte_etendard_abimes: 'Standard-Bearer of the Abyss',
    de_coffre_coeur: 'Chest with a Beating Heart',
    de_pretresse_flamme: 'Priestess of the Red Flame',
    de_heraut_legions: 'Herald of the Legions',
    de_demon_solaire: 'Noon Demon',
    de_salamandre_midi: 'Midday Salamander',
    de_fleau_ponts: 'The Bane of Bridges',
    de_geant_couronne: 'The Giant with the Crown of Fire',
    de_double_lame: 'Double-Bladed Demon',
    de_porte_torche: 'Torch-Bearing Imp',
    de_molosse_deux_tetes: 'Two-Headed Hound',
    de_gardien_fournaise: 'Furnace Keeper',
    de_cuirasse_obsidienne: 'Obsidian-Armored Demon',
    de_couveur_rage: 'Brooding Demon',
    de_penitent_braise: 'Ember Penitent',
    de_lanceur_soufre: 'Sulfur Slinger',
    de_saigneur: 'Infernal Bloodletter',
    de_diablotin_fouineur: 'Snooping Imp',
    de_tentateur_croisee: 'Crossroads Tempter',
    de_devoreur_sorts: 'Spell-Eating Demon',
    de_necromancien_cendres: 'Ash Necromancer',
    de_invocateur_molosses: 'Hound Summoner',
    de_diablotin_couve: 'Brood of Imps',
    de_crocs_verts: 'Green-Fanged Demon',
    de_empaleur: 'Impaler Demon',
    de_bruleur_remparts: 'Rampart Burner',
    de_fosse_ardente: 'Burning Pit Demon',
    de_archidemon_croisee: 'Archdemon of the Crossroads',
});

export const DEMONS7: Card[] = [
    // ===== Sorts des abîmes =====
    s('pouvoir_illimite', 'Pouvoir illimité', 3, 'enemy', [{ t: 'killTargetIfHpLE', n: 4 }]),
    s('benediction_soufre', 'Bénédiction de soufre', 2, 'none', [blessAll({ atk: 1, hp: 1 })]),
    s('cuirasse_obsidienne', 'Cuirasse d’obsidienne', 2, 'ally', [
        { t: 'armorTarget' },
        { t: 'buffTarget', atk: 1, hp: 1 },
    ]),
    s('ecaille_grise', 'Écaille grise', 1, 'enemy', [{ t: 'poisonTarget' }]),
    s('murmure_roi', 'Murmure à l’oreille du roi', 2, 'none', [{ t: 'sleepEnemy' }, { t: 'discardEnemy', n: 1 }]),
    s('oeil_sans_paupiere', 'Regard de l’Œil sans paupière', 4, 'none', [{ t: 'sleepAllEnemies' }]),
    s('appel_legions', 'Appel des légions', 4, 'none', [{ t: 'summonFromDeck', n: 2 }]),
    s('marchandage', 'Marchandage sans fin', 3, 'none', [{ t: 'reviveFromGrave', n: 1 }]),
    s('baume_soufre', 'Baume de soufre', 1, 'ally', [{ t: 'healTarget', n: 3 }, { t: 'buffTarget', atk: 1, hp: 0 }]),

    // ===== Ils servent les abîmes jusqu'au bout =====
    c('brasero_vivant', 'Brasero vivant', 4, 4, 5, {
        tags: ['demon'],
        onDeath: [blessAll({ atk: 1, hp: 1 })],
        weapon: 'mains',
        figures: [{ kind: 'objet' }],
    }),
    c('diablotin_bailleur', 'Diablotin bâilleur', 2, 2, 2, {
        tags: ['diablotin'],
        onDeath: [{ t: 'sleepEnemy' }],
        weapon: 'griffes',
        figures: [{ kind: 'monstre' }],
    }),
    c('porte_etendard_abimes', 'Porte-étendard des abîmes', 5, 5, 5, {
        tags: ['demon'],
        onDeath: [{ t: 'buffAllies', atk: 1, hp: 1 }],
        weapon: 'lance',
        figures: [{ kind: 'monstre' }],
    }),
    c('coffre_coeur', 'Coffre au cœur battant', 3, 1, 6, {
        tags: ['demon'],
        onDeath: [{ t: 'returnFromGrave', n: 1 }],
        weapon: 'crocs',
        figures: [{ kind: 'objet' }],
    }),
    c('diablotin_couve', 'Couvée de diablotins', 2, 1, 1, {
        tags: ['diablotin'],
        onDeath: [invoque('diablotin', 2)],
        weapon: 'griffes',
        figures: [{ kind: 'monstre', n: 3 }],
    }),
    c('fosse_ardente', 'Démon de la fosse ardente', 3, 2, 3, {
        tags: ['demon'],
        onDeath: [{ t: 'hitAllEnemies', n: 1 }],
        weapon: 'griffes',
        figures: [{ kind: 'monstre' }],
    }),

    // ===== Ce qu'ils font en arrivant =====
    c('pretresse_flamme', 'Prêtresse de la flamme rouge', 4, 3, 3, {
        tags: ['demoniste'],
        onPlay: [{ t: 'summonFromDeck', n: 1 }],
        weapon: 'mains',
        figures: [{ kind: 'femme' }],
    }),
    c('heraut_legions', 'Héraut des légions', 6, 4, 5, {
        tags: ['demon'],
        onPlay: [{ t: 'summonFromDeck', n: 2 }],
        weapon: 'lance',
        figures: [{ kind: 'monstre' }],
    }),
    c('lanceur_soufre', 'Lanceur de soufre', 3, 2, 3, {
        tags: ['demoniste'],
        onPlay: [{ t: 'hitEnemy', n: 2 }],
        weapon: 'mains',
        figures: [{ kind: 'homme' }],
    }),
    c('saigneur', 'Saigneur infernal', 3, 2, 4, {
        tags: ['demoniste'],
        onPlay: [{ t: 'healHeart', n: 2 }],
        weapon: 'lame',
        figures: [{ kind: 'homme' }],
    }),
    c('diablotin_fouineur', 'Diablotin fouineur', 2, 2, 1, {
        tags: ['diablotin'],
        onPlay: [{ t: 'draw', n: 1 }],
        weapon: 'griffes',
        figures: [{ kind: 'monstre' }],
    }),
    c('tentateur_croisee', 'Tentateur de la croisée des chemins', 3, 2, 4, {
        tags: ['demon'],
        onPlay: [{ t: 'discardEnemy', n: 1 }],
        weapon: 'mains',
        figures: [{ kind: 'monstre' }],
    }),
    c('devoreur_sorts', 'Démon dévoreur de sorts', 4, 3, 4, {
        tags: ['demon'],
        onPlay: [{ t: 'bounceEnemy' }],
        weapon: 'crocs',
        figures: [{ kind: 'monstre' }],
    }),
    c('necromancien_cendres', 'Nécromancien des cendres', 4, 3, 5, {
        tags: ['demoniste'],
        onPlay: [{ t: 'returnFromGrave', n: 1 }],
        weapon: 'mains',
        figures: [{ kind: 'homme' }],
    }),
    c('invocateur_molosses', 'Invocateur de molosses', 4, 2, 2, {
        tags: ['demoniste'],
        onPlay: [invoque('molosse', 2)],
        weapon: 'mains',
        figures: [{ kind: 'homme' }, { kind: 'animal', n: 2 }],
    }),
    c('crocs_verts', 'Démon aux crocs verts', 3, 2, 3, {
        tags: ['demon'],
        onPlay: [{ t: 'poisonEnemy' }],
        weapon: 'crocs',
        figures: [{ kind: 'monstre' }],
    }),
    c('bruleur_remparts', 'Brûleur de remparts', 4, 3, 4, {
        tags: ['demon'],
        onPlay: [{ t: 'hurtHeart', n: 2 }],
        weapon: 'mains',
        figures: [{ kind: 'monstre' }],
    }),
    c('archidemon_croisee', 'Archidémon de la croisée', 6, 6, 7, {
        tags: ['demon'],
        onPlay: [{ t: 'sleepEnemy' }],
        weapon: 'griffes',
        figures: [{ kind: 'monstre' }],
    }),

    // ===== Démons du jour, gardes et bêtes =====
    c('demon_solaire', 'Démon de midi', 3, 5, 5, {
        tags: ['demon'],
        sleeps: 'night',
        weapon: 'griffes',
        figures: [{ kind: 'monstre' }],
    }),
    c('salamandre_midi', 'Salamandre de midi', 2, 3, 3, {
        tags: ['bete'],
        sleeps: 'night',
        weapon: 'crocs',
        figures: [{ kind: 'reptile' }],
    }),
    c('double_lame', 'Démon à la lame double', 4, 5, 3, {
        tags: ['demon'],
        kw: ['perforant'],
        weapon: 'lame',
        figures: [{ kind: 'monstre' }],
    }),
    c('porte_torche', 'Diablotin porte-torche', 1, 1, 1, {
        tags: ['diablotin'],
        kw: ['raid'],
        onDeath: [{ t: 'hitEnemy', n: 1 }],
        weapon: 'mains',
        figures: [{ kind: 'monstre' }],
    }),
    c('molosse_deux_tetes', 'Molosse à deux têtes', 3, 3, 3, {
        tags: ['bete'],
        kw: ['venin'],
        weapon: 'crocs',
        figures: [{ kind: 'animal' }],
    }),
    c('gardien_fournaise', 'Gardien de la fournaise', 4, 2, 7, {
        tags: ['demon'],
        kw: ['rempart'],
        weapon: 'hache',
        figures: [{ kind: 'monstre' }],
    }),
    c('cuirasse_obsidienne', 'Démon cuirassé d’obsidienne', 5, 4, 7, {
        tags: ['demon'],
        kw: ['armure'],
        weapon: 'hache',
        figures: [{ kind: 'monstre' }],
    }),
    c('couveur_rage', 'Démon qui couve sa rage', 2, 2, 2, {
        tags: ['demon'],
        grow: [grow('atk', 1, 'night')],
        weapon: 'griffes',
        figures: [{ kind: 'monstre' }],
    }),
    c('penitent_braise', 'Pénitent de braise', 2, 1, 3, {
        tags: ['demoniste'],
        grow: [grow('hp', 1, 'day')],
        weapon: 'mains',
        figures: [{ kind: 'homme' }],
    }),
    c('empaleur', 'Démon empaleur', 5, 6, 5, {
        tags: ['demon'],
        kw: ['perforant'],
        weapon: 'lance',
        figures: [{ kind: 'monstre' }],
    }),

    // ===== Les grands des abîmes =====
    c('fleau_ponts', 'Le Fléau des ponts', 7, 5, 6, {
        tags: ['demon'],
        onPlay: [{ t: 'hitAllEnemies', n: 2 }],
        weapon: 'lame',
        figures: [{ kind: 'monstre' }],
    }),
    c('geant_couronne', 'Le Géant à la couronne de feu', 7, 6, 7, {
        tags: ['demon'],
        kw: ['armure'],
        onPlay: [{ t: 'hurtHeart', n: 3 }],
        weapon: 'lame',
        figures: [{ kind: 'monstre' }],
    }),
];

/** Raretés (les autres cartes sont classiques). */
export const RARITY_DEMONS7: Record<string, 'rare' | 'legendaire'> = {
    de_s_pouvoir_illimite: 'rare',
    de_s_oeil_sans_paupiere: 'rare',
    de_s_appel_legions: 'rare',
    de_s_marchandage: 'rare',
    de_porte_etendard_abimes: 'rare',
    de_coffre_coeur: 'rare',
    de_pretresse_flamme: 'rare',
    de_heraut_legions: 'rare',
    de_devoreur_sorts: 'rare',
    de_archidemon_croisee: 'rare',
    de_double_lame: 'rare',
    de_cuirasse_obsidienne: 'rare',
    de_empaleur: 'rare',
    de_fleau_ponts: 'legendaire',
    de_geant_couronne: 'legendaire',
};

/**
 * Description de chaque illustration (planches Codex). Dix clins d'œil : Murmure à l’oreille du roi, Regard de l’Œil
 * sans paupière et Le Fléau des ponts (Seigneur des Anneaux), Pouvoir illimité et Démon à la lame double (Star Wars),
 * Marchandage sans fin et Le Géant à la couronne de feu (Marvel), Écaille grise et Prêtresse de la flamme rouge (Game
 * of Thrones), Coffre au cœur battant (Pirates des Caraïbes).
 */
export const ART_DEMONS7: [string, string][] = [
    ['de_s_pouvoir_illimite', 'Pouvoir illimité : vieux démoniste encapuchonné au visage ridé et blafard, qui lance des éclairs violets du bout des doigts sur un chevalier ennemi, en ricanant.'],
    ['de_s_benediction_soufre', 'Bénédiction de soufre : un démon prêtre secoue un encensoir de soufre au-dessus de ses troupes, qui se redressent, gonflées à bloc.'],
    ['de_s_cuirasse_obsidienne', 'Cuirasse d’obsidienne : des éclats d’obsidienne noire et brillante se collent un à un sur le torse d’un démon ravi.'],
    ['de_s_ecaille_grise', 'Écaille grise : la main d’un soldat ennemi se couvre lentement d’écailles grises comme de la pierre, il la regarde, horrifié.'],
    ['de_s_murmure_roi', 'Murmure à l’oreille du roi : conseiller démon masculin, pâle et gras, aux cheveux noirs et gras plaqués, petites cornes, en robe noire, qui murmure à l’oreille d’un vieux roi qui s’endort sur son trône.'],
    ['de_s_oeil_sans_paupiere', 'Regard de l’Œil sans paupière : immense œil de feu sans paupière au sommet d’une tour noire, son regard balaie le champ de bataille, les ennemis se figent de terreur.'],
    ['de_s_appel_legions', 'Appel des légions : un démon souffle dans une corne tordue au bord d’un gouffre, des rangées de démons montent des profondeurs.'],
    ['de_s_marchandage', 'Marchandage sans fin : immense visage de flammes violettes dans le ciel, face à un petit sorcier qui revient sans cesse et répète « je suis venu marchander », le visage exaspéré.'],
    ['de_s_baume_soufre', 'Baume de soufre : un diablotin guérisseur, foulard noué sur les cornes et tablier de cuir taché (aucune croix ni coiffe d’infirmière), étale un baume jaune fumant sur la blessure d’un démon qui grimace.'],
    ['de_brasero_vivant', 'Brasero vivant : brasero de fer sur pattes avec un visage dans les flammes, qui s’éteint en soufflant des braises sur ses alliés.'],
    ['de_diablotin_bailleur', 'Diablotin bâilleur : diablotin qui bâille si fort que les ennemis autour bâillent aussi et s’endorment debout.'],
    ['de_porte_etendard_abimes', 'Porte-étendard des abîmes : grand démon qui tombe à genoux en plantant son étendard noir et rouge dans la roche, ses troupes rugissent.'],
    ['de_coffre_coeur', 'Coffre au cœur battant : vieux coffre de bois cerclé de fer et couvert de coquillages, posé sur une plage, de l’intérieur s’échappe un battement de cœur, la serrure palpite.'],
    ['de_diablotin_couve', 'Couvée de diablotins : un œuf noir fendu d’où dépassent trois diablotins qui se chamaillent pour sortir les premiers.'],
    ['de_fosse_ardente', 'Démon de la fosse ardente : démon trapu qui tombe dans une fosse de lave et éclabousse tous les ennemis autour.'],
    ['de_pretresse_flamme', 'Prêtresse de la flamme rouge : prêtresse démoniaque en robe rouge et collier à rubis, devant un grand bûcher, qui proclame que la nuit est sombre et pleine de terreurs.'],
    ['de_heraut_legions', 'Héraut des légions : démon en armure de héraut qui déroule un parchemin et appelle des noms, des démons sortent du sol à chaque nom.'],
    ['de_lanceur_soufre', 'Lanceur de soufre : démoniste qui fait tournoyer une fronde chargée d’une boule de soufre en flammes.'],
    ['de_saigneur', 'Saigneur infernal : démoniste en robe sombre qui recueille du sang dans une coupe et le verse sur un autel, une lueur rouge le soigne.'],
    ['de_diablotin_fouineur', 'Diablotin fouineur : diablotin à quatre pattes qui fouille dans un coffre de parchemins et en ressort un, ravi.'],
    ['de_tentateur_croisee', 'Tentateur de la croisée des chemins : démon élégant sous un arbre mort à une croisée de chemins, qui propose un marché à un voyageur ennemi qui lâche ses affaires.'],
    ['de_devoreur_sorts', 'Démon dévoreur de sorts : démon à la bouche immense qui avale une boule de magie et recrache le sorcier ennemi plus loin.'],
    ['de_necromancien_cendres', 'Nécromancien des cendres : démoniste qui souffle sur un petit tas de cendres, une silhouette de démon se reforme.'],
    ['de_invocateur_molosses', 'Invocateur de molosses : démoniste qui trace un cercle de feu au sol, deux molosses infernaux en bondissent.'],
    ['de_crocs_verts', 'Démon aux crocs verts : démon maigre aux crocs qui suintent un poison vert, qui mord le bras d’un chevalier ennemi.'],
    ['de_bruleur_remparts', 'Brûleur de remparts : démon qui lance une boule de feu par-dessus des remparts ennemis, la tour s’embrase.'],
    ['de_archidemon_croisee', 'Archidémon de la croisée : archidémon cornu immense à l’ombre d’une croisée de chemins, qui berce un roi ennemi d’un chant hypnotique.'],
    ['de_demon_solaire', 'Démon de midi : démon rouge écarlate qui se dore sur un rocher brûlant en plein soleil de midi, qui somnole dès que le soir tombe.'],
    ['de_salamandre_midi', 'Salamandre de midi : salamandre orange vif qui se prélasse sur une pierre chaude au soleil, la langue dehors.'],
    ['de_double_lame', 'Démon à la lame double : démon au visage tatoué de rouge et de noir, couronne de petites cornes, qui fait tournoyer un bâton à deux lames de feu.'],
    ['de_porte_torche', 'Diablotin porte-torche : diablotin qui court avec une torche plus grande que lui, en riant, prêt à tout incendier.'],
    ['de_molosse_deux_tetes', 'Molosse à deux têtes : chien infernal à deux têtes qui se disputent le même os, de la bave verte aux crocs.'],
    ['de_gardien_fournaise', 'Gardien de la fournaise : démon massif planté devant la porte d’une fournaise, hache en travers, qui ne laisse passer personne.'],
    ['de_cuirasse_obsidienne', 'Démon cuirassé d’obsidienne : démon couvert d’une armure d’obsidienne noire et brillante, les flèches s’y brisent.'],
    ['de_couveur_rage', 'Démon qui couve sa rage : petit démon boudeur assis dans un coin qui fume de plus en plus fort à mesure que la nuit avance.'],
    ['de_penitent_braise', 'Pénitent de braise : démoniste en robe de bure qui marche pieds nus sur des braises au lever du soleil, serein.'],
    ['de_empaleur', 'Démon empaleur : grand démon qui charge avec une lance à crochets, il traverse un bouclier ennemi.'],
    ['de_fleau_ponts', 'Le Fléau des ponts : démon colossal d’ombre et de flammes, fouet de feu à la main, face à un vieux magicien en gris planté sur un pont de pierre étroit.'],
    ['de_geant_couronne', 'Le Géant à la couronne de feu : démon géant de roche et de lave coiffé d’une couronne de flammes, une épée immense à la main, qui se dresse au-dessus d’une cité en feu.'],
];
