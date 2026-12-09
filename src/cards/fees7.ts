// Extension « Grand Horizon » des Fées : 40 cartes, pour atteindre 300 (complétion des peuples).
// La clairière comble ses manques : épines lancées, nuages de sureau, fioles d'étoile, portails d'étincelles, larmes
// de sirène qui ramènent les disparus, petites bêtes qui piquent encore en tombant, et fées du jour qui dorment la
// nuit. Les Fées sont le peuple le plus fort : cartes volontairement modestes au barème (outils/bareme.ts), de −0,2 à
// 0 Lueur.
import { builder, blessAll, grow } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';
import type { Card, Effect } from '../types.ts';

const { creature: c, spell: s, sid } = builder('fees');

/**
 * Invoque des jetons de la clairière (définis dans fees.ts : luciole 1/1, champignon 0/2, papillon 1/1, farfadet 2/1).
 *
 * @param {string} jeton nom court du jeton
 * @param {number} n nombre d'exemplaires
 * @returns {Effect}
 */
const invoque = (jeton: string, n = 1): Effect => ({ t: 'summon', id: sid(jeton), n });

Object.assign(NAMES_EN, {
    fe_s_fiole_etoile: 'Star-Glass Phial',
    fe_s_piqure_chardon: 'Thistle Sting',
    fe_s_epine_lancee: 'Thrown Thorn',
    fe_s_nuage_sureau: 'Elderflower Cloud',
    fe_s_portail_etincelles: 'Portal of Sparks',
    fe_s_lumineux: 'Luminous Beings Are We',
    fe_s_larme_sirene: 'Mermaid’s Tear',
    fe_s_coupe_nectar: 'Cup of Nectar',
    fe_s_poudre_eternuement: 'Sneezing Powder',
    fe_s_bouclier_petales: 'Petal Shield',
    fe_ortie_vivante: 'Living Nettle',
    fe_lutin_cabanes: 'Treetop Hut Sprite',
    fe_rose_fane: 'Wilting Rose',
    fe_enfant_foret: 'Child of the Forest',
    fe_fee_sans_visage: 'Faceless Fairy',
    fe_ancetre_fees: 'Fairy Ancestor',
    fe_bouton_rose: 'Rosebud',
    fe_guepe_heroine: 'The Wasp',
    fe_joueuse_flute: 'Flute Player',
    fe_chanteur_saules: 'The Merry Singer of the Willows',
    fe_oisillon_falaises: 'Cliff Fledgling',
    fe_fee_soleil: 'Sun Fairy',
    fe_luciolier: 'Firefly Keeper',
    fe_fee_nacre: 'Mother-of-Pearl Fairy',
    fe_lutin_lance_epine: 'Thorn-Spear Sprite',
    fe_frelon_garde: 'Guard Hornet',
    fe_farfadet_coureur: 'Running Leprechaun',
    fe_araignee_tisserande: 'Weaver Spider',
    fe_bourgeon_eveil: 'Awakening Bud',
    fe_phalene_grandit: 'Growing Moth',
    fe_cloporte: 'Big Woodlouse',
    fe_chanteuse_etoiles: 'Star-Singing Fairy',
    fe_lutin_pique_assiette: 'Freeloading Sprite',
    fe_fee_echo: 'Echo Fairy',
    fe_herisson_fees: 'Fairy Hedgehog',
    fe_fee_vigie: 'Lookout Fairy',
    fe_cerf_fleuri: 'Flower-Antlered Stag',
    fe_ourse_fees: 'Great Fairy Bear',
    fe_reine_ete: 'The Summer Fairy Queen',
    fe_roi_hiver: 'The Winter King',
});

export const FEES7: Card[] = [
    // ===== Sorts de la clairière =====
    s('fiole_etoile', 'Fiole d’étoile', 1, 'ally', [{ t: 'armorTarget' }]),
    s('piqure_chardon', 'Piqûre de chardon', 3, 'enemy', [{ t: 'killTargetIfHpLE', n: 3 }]),
    s('epine_lancee', 'Épine lancée', 2, 'none', [{ t: 'hitEnemy', n: 2 }]),
    s('nuage_sureau', 'Nuage de sureau', 4, 'none', [{ t: 'poisonAllEnemies' }]),
    s('portail_etincelles', 'Portail d’étincelles', 5, 'none', [{ t: 'summonFromDeck', n: 2 }]),
    s('lumineux', 'Lumineux nous sommes', 3, 'none', [{ t: 'reviveFromGrave', n: 1 }]),
    s('larme_sirene', 'Larme de sirène', 1, 'none', [{ t: 'returnFromGrave', n: 1 }]),
    s('coupe_nectar', 'Coupe de nectar', 3, 'none', [{ t: 'healHeart', n: 3 }, { t: 'draw', n: 1 }]),
    s('poudre_eternuement', 'Poudre à éternuer', 2, 'none', [{ t: 'bounceEnemy' }]),
    s('bouclier_petales', 'Bouclier de pétales', 1, 'ally', [{ t: 'buffTarget', atk: 0, hp: 2 }]),

    // ===== Elles servent la clairière jusqu'au bout =====
    c('ortie_vivante', 'Ortie vivante', 2, 1, 2, {
        tags: ['champignon'],
        onDeath: [{ t: 'hitEnemy', n: 2 }],
        figures: [{ kind: 'plante' }],
    }),
    c('lutin_cabanes', 'Lutin des cabanes perchées', 3, 2, 3, {
        tags: ['lutin'],
        onDeath: [{ t: 'hitAllEnemies', n: 1 }],
        weapon: 'lance',
        figures: [{ kind: 'homme' }],
    }),
    c('rose_fane', 'Rose qui fane', 3, 2, 4, {
        tags: ['fee'],
        onDeath: [blessAll({ atk: 1, hp: 1 })],
        figures: [{ kind: 'plante' }],
    }),
    c('enfant_foret', 'Enfant de la forêt', 3, 3, 3, {
        tags: ['fee'],
        onDeath: [{ t: 'poisonEnemy' }],
        weapon: 'lame',
        figures: [{ kind: 'enfant' }],
    }),
    c('fee_sans_visage', 'Fée sans visage', 3, 3, 3, {
        tags: ['fee'],
        onDeath: [{ t: 'discardEnemy', n: 1 }],
        weapon: 'mains',
        figures: [{ kind: 'femme' }],
    }),
    c('ancetre_fees', 'Ancêtre des fées', 5, 4, 6, {
        tags: ['fee'],
        onDeath: [{ t: 'buffAllies', atk: 1, hp: 1 }],
        weapon: 'mains',
        figures: [{ kind: 'femme' }],
    }),
    c('bouton_rose', 'Bouton de rose', 2, 1, 2, {
        tags: ['fee'],
        onDeath: [{ t: 'returnFromGrave', n: 1 }],
        figures: [{ kind: 'plante' }],
    }),

    // ===== Ce qu'elles font en arrivant =====
    c('guepe_heroine', 'La Guêpe', 3, 1, 2, {
        tags: ['insecte'],
        onPlay: [{ t: 'hurtHeart', n: 2 }],
        weapon: 'mains',
        figures: [{ kind: 'femme' }],
    }),
    c('joueuse_flute', 'Joueuse de flûte', 4, 2, 3, {
        tags: ['fee'],
        onPlay: [{ t: 'summonFromDeck', n: 1 }],
        weapon: 'mains',
        figures: [{ kind: 'femme' }],
    }),
    c('chanteur_saules', 'Le Joyeux Chanteur des saules', 4, 3, 4, {
        tags: ['lutin'],
        onPlay: [{ t: 'returnFromGrave', n: 1 }],
        weapon: 'mains',
        figures: [{ kind: 'homme' }],
    }),
    c('luciolier', 'Luciolier', 3, 1, 3, {
        tags: ['lutin'],
        onPlay: [invoque('luciole', 2)],
        weapon: 'mains',
        figures: [{ kind: 'homme' }, { kind: 'insecte', n: 2 }],
    }),
    c('chanteuse_etoiles', 'Fée qui chante aux étoiles', 4, 2, 6, {
        tags: ['fee'],
        onPlay: [{ t: 'sleepEnemy' }],
        weapon: 'mains',
        figures: [{ kind: 'femme' }],
    }),
    c('lutin_pique_assiette', 'Lutin pique-assiette', 2, 1, 1, {
        tags: ['lutin'],
        onPlay: [{ t: 'draw', n: 1 }],
        weapon: 'mains',
        figures: [{ kind: 'homme' }],
    }),
    c('fee_echo', 'Fée de l’écho', 3, 2, 2, {
        tags: ['fee'],
        onPlay: [{ t: 'discardEnemy', n: 1 }],
        weapon: 'mains',
        figures: [{ kind: 'femme' }],
    }),
    c('fee_vigie', 'Fée vigie', 3, 1, 2, {
        tags: ['fee'],
        onPlay: [{ t: 'hitEnemy', n: 1 }],
        weapon: 'lance',
        figures: [{ kind: 'femme' }],
    }),

    // ===== Fées du jour, bêtes et gardes =====
    c('oisillon_falaises', 'Oisillon des falaises', 2, 3, 3, {
        tags: ['fee'],
        sleeps: 'night',
        weapon: 'crocs',
        figures: [{ kind: 'oiseau' }],
    }),
    c('fee_soleil', 'Fée du soleil', 4, 6, 7, {
        tags: ['fee'],
        sleeps: 'night',
        weapon: 'mains',
        figures: [{ kind: 'femme' }],
    }),
    c('fee_nacre', 'Fée cuirassée de nacre', 3, 2, 3, {
        tags: ['fee'],
        kw: ['armure'],
        weapon: 'lance',
        figures: [{ kind: 'femme' }],
    }),
    c('lutin_lance_epine', 'Lutin à la lance d’épine', 3, 3, 2, {
        tags: ['lutin'],
        kw: ['perforant'],
        weapon: 'lance',
        figures: [{ kind: 'homme' }],
    }),
    c('frelon_garde', 'Frelon de garde', 3, 1, 4, {
        tags: ['insecte'],
        kw: ['rempart', 'venin'],
        weapon: 'griffes',
        figures: [{ kind: 'insecte' }],
    }),
    c('farfadet_coureur', 'Farfadet coureur', 2, 3, 2, {
        tags: ['farfadet'],
        kw: ['raid'],
        sleeps: 'night',
        weapon: 'mains',
        figures: [{ kind: 'homme' }],
    }),
    c('araignee_tisserande', 'Araignée tisserande', 2, 1, 2, {
        tags: ['insecte'],
        kw: ['venin'],
        weapon: 'crocs',
        figures: [{ kind: 'insecte' }],
    }),
    c('bourgeon_eveil', 'Bourgeon qui s’éveille', 1, 0, 2, {
        tags: ['champignon'],
        grow: [grow('hp', 1, 'day')],
        figures: [{ kind: 'plante' }],
    }),
    c('phalene_grandit', 'Phalène qui grandit', 2, 1, 3, {
        tags: ['insecte'],
        grow: [grow('atk', 1, 'night')],
        weapon: 'griffes',
        figures: [{ kind: 'insecte' }],
    }),
    c('cloporte', 'Gros cloporte', 4, 3, 5, {
        tags: ['insecte'],
        kw: ['armure'],
        weapon: 'contondant',
        figures: [{ kind: 'insecte' }],
    }),
    c('herisson_fees', 'Hérisson des fées', 2, 1, 3, {
        tags: ['fee'],
        kw: ['armure'],
        weapon: 'griffes',
        figures: [{ kind: 'animal' }],
    }),
    c('cerf_fleuri', 'Cerf aux bois fleuris', 5, 5, 7, {
        tags: ['fee'],
        weapon: 'contondant',
        figures: [{ kind: 'animal' }],
    }),
    c('ourse_fees', 'Grande ourse des fées', 6, 5, 6, {
        tags: ['fee'],
        kw: ['rempart'],
        weapon: 'griffes',
        figures: [{ kind: 'animal' }],
    }),

    // ===== Les grands de la clairière =====
    c('reine_ete', 'La Reine des fées d’été', 7, 4, 5, {
        tags: ['fee'],
        onPlay: [
            { t: 'buffAllies', atk: 1, hp: 1 },
            invoque('luciole'),
        ],
        weapon: 'mains',
        figures: [{ kind: 'femme' }],
    }),
    c('roi_hiver', 'Le Roi de l’hiver', 7, 5, 5, {
        tags: ['fee'],
        onPlay: [{ t: 'sleepAllEnemies' }],
        weapon: 'lance',
        figures: [{ kind: 'homme' }],
    }),
];

/** Raretés (les autres cartes sont classiques). */
export const RARITY_FEES7: Record<string, 'rare' | 'legendaire'> = {
    fe_s_piqure_chardon: 'rare',
    fe_s_nuage_sureau: 'rare',
    fe_s_portail_etincelles: 'rare',
    fe_s_lumineux: 'rare',
    fe_lutin_cabanes: 'rare',
    fe_ancetre_fees: 'rare',
    fe_guepe_heroine: 'rare',
    fe_chanteur_saules: 'rare',
    fe_chanteuse_etoiles: 'rare',
    fe_fee_soleil: 'rare',
    fe_ourse_fees: 'rare',
    fe_reine_ete: 'legendaire',
    fe_roi_hiver: 'legendaire',
};

/**
 * Description de chaque illustration (planches Codex). Dix clins d'œil : Fiole d’étoile et Le Joyeux Chanteur des
 * saules (Seigneur des Anneaux), La Guêpe et Portail d’étincelles (Marvel), Lumineux nous sommes, Lutin des cabanes
 * perchées et Oisillon des falaises (Star Wars), Larme de sirène (Pirates des Caraïbes), Enfant de la forêt et Fée sans
 * visage (Game of Thrones).
 */
export const ART_FEES7: [string, string][] = [
    ['fe_s_fiole_etoile', 'Fiole d’étoile : petite fée qui brandit une fiole de cristal pleine de lumière d’étoile devant une araignée géante qui recule, éblouie.'],
    ['fe_s_piqure_chardon', 'Piqûre de chardon : fée qui pique du bout d’une épine de chardon un orc déjà tout cabossé, qui s’effondre.'],
    ['fe_s_epine_lancee', 'Épine lancée : lutin qui lance une épine de rose comme un javelot, elle se plante dans le casque d’un ennemi.'],
    ['fe_s_nuage_sureau', 'Nuage de sureau : fée qui secoue une grappe de fleurs de sureau, un nuage de pollen jaune fait éternuer toute une troupe ennemie.'],
    ['fe_s_portail_etincelles', 'Portail d’étincelles : fée magicienne qui fait tourner ses mains, un cercle d’étincelles orange s’ouvre et laisse passer d’autres fées.'],
    ['fe_s_lumineux', 'Lumineux nous sommes : tout petit vieux lutin vert ridé aux grandes oreilles, appuyé sur une canne, qui fait se relever une fée lumineuse en levant la main.'],
    ['fe_s_larme_sirene', 'Larme de sirène : petite sirène sur un rocher qui verse une larme dans une coupe d’argent, une fée disparue réapparaît dans la lumière.'],
    ['fe_s_coupe_nectar', 'Coupe de nectar : fée qui boit une coupe de nectar doré dans une fleur, ses ailes brillent de nouveau.'],
    ['fe_s_poudre_eternuement', 'Poudre à éternuer : lutin farceur qui souffle une poudre rose au nez d’un ennemi, l’ennemi éternue si fort qu’il s’envole.'],
    ['fe_s_bouclier_petales', 'Bouclier de pétales : des pétales de rose se collent en bouclier autour d’un lutin, une flèche rebondit dessus.'],
    ['fe_ortie_vivante', 'Ortie vivante : tige d’ortie dressée aux feuilles simples en forme de cœur allongé, opposées deux à deux, bord dentelé et couvertes de petits poils blancs (surtout pas de feuilles palmées en éventail), avec des yeux et une bouche boudeuse, qui pique les jambes d’un ennemi en tombant.'],
    ['fe_lutin_cabanes', 'Lutin des cabanes perchées : petit lutin poilu à capuche dans un village de cabanes perchées, qui coupe une corde, des troncs balancent vers les ennemis.'],
    ['fe_rose_fane', 'Rose qui fane : grande rose qui perd ses pétales, chaque pétale qui tombe fait pousser une fleur aux pieds de ses alliés.'],
    ['fe_enfant_foret', 'Enfant de la forêt : tout petit être de la forêt à la peau d’écorce et aux yeux verts, une dague de pierre noire et brillante à la main, sous un arbre blanc.'],
    ['fe_fee_sans_visage', 'Fée sans visage : fée en robe grise qui tient un masque de visage à la main, le visage dessous est vide, une pièce de fer entre les doigts.'],
    ['fe_ancetre_fees', 'Ancêtre des fées : très vieille fée aux ailes usées qui s’éteint doucement en lumière, les jeunes fées autour d’elle brillent plus fort.'],
    ['fe_bouton_rose', 'Bouton de rose : bouton de rose fermé qui s’ouvre en tombant, une petite fée endormie se réveille à l’intérieur.'],
    ['fe_guepe_heroine', 'La Guêpe : héroïne minuscule aux ailes de guêpe et casque à antennes, qui fonce sur les remparts ennemis en lançant des dards lumineux.'],
    ['fe_joueuse_flute', 'Joueuse de flûte : fée qui joue de la flûte de pan, une file de fées et de lutins la suit en dansant.'],
    ['fe_chanteur_saules', 'Le Joyeux Chanteur des saules : petit lutin jovial en veste bleue et bottes jaunes, plume au chapeau, qui chante et fait relâcher ses prises à un vieux saule.'],
    ['fe_luciolier', 'Luciolier : lutin berger qui guide deux lucioles au bout d’un bâton, comme des moutons.'],
    ['fe_chanteuse_etoiles', 'Fée qui chante aux étoiles : fée assise sur un croissant de lune qui chante, un soldat ennemi en bas s’endort contre un arbre.'],
    ['fe_lutin_pique_assiette', 'Lutin pique-assiette : lutin qui se glisse sous la table d’un banquet et file avec une part de gâteau.'],
    ['fe_fee_echo', 'Fée de l’écho : fée qui crie dans une grotte, l’écho fait tomber les cartes des mains d’un ennemi.'],
    ['fe_fee_vigie', 'Fée vigie : fée en casque de gland au sommet d’un brin d’herbe, qui lance une petite lance sur un ennemi.'],
    ['fe_oisillon_falaises', 'Oisillon des falaises : petit oisillon rond aux énormes yeux humides, au bord d’une falaise sur une île de pierre, qui piaille au soleil.'],
    ['fe_fee_soleil', 'Fée du soleil : fée dorée aux ailes de flamme qui rayonne en plein midi, elle bâille dès que le soleil se couche.'],
    ['fe_fee_nacre', 'Fée cuirassée de nacre : fée en armure de nacre irisée et casque de coquillage, lance d’épine à la main.'],
    ['fe_lutin_lance_epine', 'Lutin à la lance d’épine : lutin qui charge avec une longue épine de ronce, il transperce un bouclier de bois.'],
    ['fe_frelon_garde', 'Frelon de garde : gros frelon en casque de gland planté devant l’entrée d’un champignon, dard pointé, qui ne laisse passer personne.'],
    ['fe_farfadet_coureur', 'Farfadet coureur : farfadet à bonnet pointu qui court si vite en plein jour que ses bottes fument ; le soir, il s’effondre de fatigue.'],
    ['fe_araignee_tisserande', 'Araignée tisserande : petite araignée ronde à lunettes qui tisse une toile brillante, un crochet empoisonné tout prêt.'],
    ['fe_bourgeon_eveil', 'Bourgeon qui s’éveille : petit bourgeon vert qui bâille et s’étire au lever du soleil.'],
    ['fe_phalene_grandit', 'Phalène qui grandit : petite phalène poudrée qui devient de plus en plus grande à mesure que la nuit avance.'],
    ['fe_cloporte', 'Gros cloporte : cloporte géant roulé à moitié en boule, une fée assise sur son dos comme sur une tortue.'],
    ['fe_herisson_fees', 'Hérisson des fées : hérisson rond aux piquants ornés de fleurs, une petite fée dort contre lui.'],
    ['fe_cerf_fleuri', 'Cerf aux bois fleuris : cerf élégant dont les bois sont couverts de fleurs et de papillons, dans une clairière.'],
    ['fe_ourse_fees', 'Grande ourse des fées : ourse immense au pelage étoilé qui se dresse devant un cercle de champignons pour le protéger.'],
    ['fe_reine_ete', 'La Reine des fées d’été : reine fée couronnée de fleurs de soleil, sur un trône de tournesol, entourée d’une luciole et de fées qui dansent.'],
    ['fe_roi_hiver', 'Le Roi de l’hiver : roi fée pâle à la couronne de glace et à la lance de givre, son souffle endort sous la neige toute une armée ennemie.'],
];
