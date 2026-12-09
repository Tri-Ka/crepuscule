// NAINS — extension « 5 » (50 cartes à collectionner). Même barème que src/cards/nains.ts.
// Thèmes : le Livre des Rancunes (nains rancuniers qui forcissent à chaque allié mort, vengent et relèvent
// leurs défunts), horlogers et ingénieurs à vapeur (automates à ressort qui dorment la nuit, gyrocoptères,
// tonnelets), banquiers et usuriers du clan (dettes, saisies : l'adversaire défausse), et le dernier carré
// (têtus qui tiennent la ligne quand le Cœur faiblit ou qu'ils restent seuls).

import { atk, builder, grow, hp } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';

/** Noms anglais (ids complets). Déclarés avant les cartes : le builder les lit à la construction. */
export const NAMES_EN_NAINS5: Record<string, string> = {
    na_petit_rancunier: 'Little Grudgebearer',
    na_remonteuse: 'Spring Winder',
    na_collecteur: 'Debt Collector',
    na_gyro_jouet: 'Toy Gyrocopter',
    na_bouche_trou: 'Gap Filler',
    na_s_rancune: 'Lasting Grudge',
    na_horloger: 'Absent-Minded Clockmaker',
    na_automate: 'Clockwork Automaton',
    na_veuve: 'Grieving Avenger',
    na_garde_banque: 'Bank Guard',
    na_pilote_essai: 'Test Pilot',
    na_chauffeuse: 'Boiler Stoker',
    na_ermite: 'Hermit of the Peaks',
    na_s_creance: 'Debt Recovered',
    na_s_rivetage: 'Express Riveting',
    na_s_vengeance: 'Clan Vengeance',
    na_archiviste: 'Grudge Archivist',
    na_arb_vapeur: 'Steam Crossbowman',
    na_scaphandrier: 'Tunnel Diver',
    na_preteur: 'Pawnbroker',
    na_gardien_carre: 'Last Stand Warden',
    na_pleureuse: 'Clan Mourner',
    na_automate_garde: 'Guard Automaton',
    na_tueuse_geants: 'Giant Slayer',
    na_s_livre: 'The Book of Grudges',
    na_s_cle_molette: 'Monkey Wrench Whack',
    na_vengeur: 'Bearded Avenger',
    na_gyro_bombardier: 'Gyro-Bomber',
    na_banquier: 'Clan Banker',
    na_grand_automate: 'Great Automaton',
    na_veteran_carre: 'Last Stand Veteran',
    na_inventeuse: 'Crackpot Inventor',
    na_s_vapeur: 'Steam Cloud',
    na_s_dernier_carre: 'The Last Stand',
    na_gardien_livre: 'Keeper of the Book',
    na_scaphandre_guerre: 'War Diving Suit',
    na_gyro_lourd: 'Heavy Gyrocopter',
    na_usurier: 'Heartless Usurer',
    na_tueuse_dragons: 'Dragon Slayer',
    na_hargrim: 'Hargrim, Keeper of Grudges',
    na_s_saisie: 'Seizure of Assets',
    na_s_escadrille: 'Gyro Squadron',
    na_cliquetis: 'Master Clatter, Grand Clockmaker',
    na_brunwald: 'Brunwald the Grudgebearer',
    na_orsolde: "Lord Orsold, the King's Banker",
    na_aeronef: 'The Clan Airship',
    na_ulfgar: 'Ulfgar the Last Standing',
    na_colosse_vapeur: 'Steam Colossus',
    na_garde_tresor: 'Vault Warden',
    na_s_jugement: 'Judgment of the Ancestors',
};
Object.assign(NAMES_EN, NAMES_EN_NAINS5);

const { creature: c, spell: s, sid } = builder('nains');

export const NAINS5 = [
    // ----- 1 -----
    c('petit_rancunier', 'Petit rancunier', 1, 0, 2, { tags: ['nain'], scaling: [atk(1, { c: 'dead' })] }),
    c('remonteuse', 'Remonteur de ressorts', 1, 0, 2, {
        tags: ['forgeron'],
        onPlay: [{ t: 'buffAdjacent', atk: 0, hp: 1 }],
    }),
    // il laisse sa facture en mourant : l'adversaire paie en cartes
    c('collecteur', 'Collecteur de dettes', 1, 1, 1, { tags: ['nain'], onDeath: [{ t: 'discardEnemy', n: 1 }] }),
    c('gyro_jouet', 'Gyro-jouet', 1, 1, 1, { tags: ['artilleur'], kw: ['raid'] }),
    c('bouche_trou', 'Bouche-trou', 1, 1, 1, { tags: ['nain'], scaling: [hp(1, { c: 'front' })] }),
    s('rancune', 'Rancune tenace', 1, 'enemy', [{ t: 'weakenTarget', atk: 2 }]),
    s('creance', 'Créance recouvrée', 1, 'none', [{ t: 'discardEnemy', n: 1 }]),

    // ----- 2 -----
    c('horloger', 'Horloger distrait', 2, 1, 2, { tags: ['forgeron'], onPlay: [{ t: 'draw', n: 1 }] }),
    // le ressort se détend la nuit : l'automate s'arrête net
    c('automate', 'Automate à ressort', 2, 4, 4, { tags: ['golem'], sleeps: 'night' }),
    c('veuve', 'Vengeur endeuillé', 2, 2, 2, { tags: ['nain'], onDeath: [{ t: 'hitEnemy', n: 2 }] }),
    c('garde_banque', 'Garde de la banque', 2, 1, 3, { tags: ['nain'], kw: ['armure'] }),
    c('pilote_essai', 'Pilote d’essai', 2, 2, 2, { tags: ['artilleur'], kw: ['raid'] }),
    c('chauffeuse', 'Chauffeur de chaudière', 2, 1, 2, { tags: ['forgeron'], grow: [grow('atk', 1, 'night')] }),
    c('ermite', 'Ermite des cimes', 2, 2, 1, {
        tags: ['nain'],
        scaling: [atk(1, { c: 'alone' }), hp(1, { c: 'alone' })],
    }),
    s('rivetage', 'Rivetage express', 2, 'ally', [{ t: 'armorTarget' }, { t: 'buffTarget', atk: 1, hp: 1 }]),
    s('vengeance', 'Vengeance du clan', 2, 'enemy', [{ t: 'killTargetIfHpLE', n: 3 }]),

    // ----- 3 -----
    c('archiviste', 'Archiviste des rancunes', 3, 2, 2, {
        tags: ['nain'],
        scaling: [atk(1, { c: 'dead' })],
        onPlay: [{ t: 'draw', n: 1 }],
    }),
    c('arb_vapeur', 'Arbalétrier à vapeur', 3, 2, 3, {
        tags: ['arbaletrier'],
        scaling: [atk(1, { c: 'back' })],
        onPlay: [{ t: 'hitEnemy', n: 1 }],
    }),
    c('scaphandrier', 'Scaphandrier des galeries', 3, 2, 4, { tags: ['mineur'], kw: ['armure'] }),
    c('preteur', 'Prêteur sur gages', 3, 2, 3, { tags: ['nain'], onPlay: [{ t: 'discardEnemy', n: 1 }] }),
    c('gardien_carre', 'Gardien du dernier carré', 3, 1, 4, {
        tags: ['nain'],
        kw: ['rempart'],
        scaling: [hp(1, { c: 'heartLE', n: 7 })],
    }),
    c('pleureuse', 'Pleureur du clan', 3, 2, 3, { tags: ['nain'], onPlay: [{ t: 'returnFromGrave', n: 1 }] }),
    c('automate_garde', 'Automate de garde', 3, 2, 4, { tags: ['golem'], kw: ['rempart'] }),
    c('tueuse_geants', 'Tueur de géants', 3, 3, 3, { tags: ['nain'], scaling: [atk(1, { c: 'enemies' })] }),
    s('livre', 'Le Livre des Rancunes', 3, 'none', [
        { t: 'returnFromGrave', n: 1 },
        { t: 'draw', n: 1 },
    ]),
    s('cle_molette', 'Coup de clé à molette', 3, 'enemy', [
        { t: 'hitTarget', n: 3 },
        { t: 'weakenTarget', atk: 1 },
    ]),

    // ----- 4 -----
    c('vengeur', 'Vengeur barbu', 4, 3, 4, { tags: ['nain'], kw: ['perforant'], scaling: [atk(1, { c: 'dead' })] }),
    c('gyro_bombardier', 'Gyro-bombardier', 4, 2, 3, {
        tags: ['artilleur'],
        kw: ['raid'],
        onPlay: [{ t: 'hitAllEnemies', n: 1 }],
    }),
    c('banquier', 'Banquier du clan', 4, 2, 3, {
        tags: ['nain'],
        onPlay: [
            { t: 'draw', n: 1 },
            { t: 'discardEnemy', n: 1 },
        ],
    }),
    // grand ressort détendu la nuit : il dort, mais de jour c'est une montagne
    c('grand_automate', 'Grand automate', 4, 7, 7, { tags: ['golem'], sleeps: 'night' }),
    c('veteran_carre', 'Vétéran du dernier carré', 4, 3, 4, {
        tags: ['nain'],
        kw: ['rempart'],
        scaling: [atk(1, { c: 'heartLE', n: 7 })],
    }),
    c('inventeuse', 'Inventeur farfelu', 4, 2, 3, {
        tags: ['artilleur'],
        onPlay: [{ t: 'summon', id: sid('tonnelet'), n: 2 }],
    }),
    s('vapeur', 'Nuage de vapeur', 4, 'none', [{ t: 'sleepAllEnemies' }]),
    s('dernier_carre', 'Le Dernier Carré', 4, 'none', [
        { t: 'buffAllies', atk: 0, hp: 2 },
        { t: 'healHeart', n: 1 },
    ]),

    // ----- 5 -----
    c('gardien_livre', 'Gardien du Livre', 5, 3, 5, { tags: ['nain'], onPlay: [{ t: 'reviveFromGrave', n: 1 }] }),
    c('scaphandre_guerre', 'Scaphandre de guerre', 5, 4, 6, { tags: ['golem'], kw: ['armure'] }),
    c('gyro_lourd', 'Gyrocoptère lourd', 5, 4, 4, {
        tags: ['artilleur'],
        kw: ['raid'],
        onPlay: [{ t: 'hitEnemy', n: 1 }],
    }),
    c('usurier', 'Usurier sans cœur', 5, 3, 4, { tags: ['nain'], onPlay: [{ t: 'discardEnemy', n: 2 }] }),
    c('tueuse_dragons', 'Tueur de dragons', 5, 5, 4, {
        tags: ['nain'],
        kw: ['perforant'],
        scaling: [atk(1, { c: 'heartLE', n: 7 })],
    }),
    c('hargrim', 'Hargrim, Gardien des Rancunes', 5, 4, 4, {
        tags: ['nain'],
        scaling: [atk(1, { c: 'dead' })],
        onPlay: [{ t: 'returnFromGrave', n: 1 }],
    }),
    s('saisie', 'Saisie des biens', 5, 'none', [
        { t: 'discardEnemy', n: 2 },
        { t: 'draw', n: 1 },
    ]),
    s('escadrille', 'Escadrille de gyros', 5, 'none', [
        { t: 'hitAllEnemies', n: 1 },
        { t: 'hitEnemy', n: 4 },
    ]),

    // ----- 6 -----
    c('cliquetis', 'Maître Cliquetis, le Grand Horloger', 6, 4, 3, {
        tags: ['forgeron'],
        onPlay: [
            { t: 'summon', id: sid('golem'), n: 1 },
            { t: 'buffAllies', atk: 1, hp: 0 },
        ],
    }),
    c('brunwald', 'Brunwald le Rancunier', 6, 5, 5, {
        tags: ['nain'],
        scaling: [atk(1, { c: 'dead' })],
        onDeath: [{ t: 'hitAllEnemies', n: 1 }],
    }),
    c('orsolde', 'Sire Orsold, banquier du roi', 6, 3, 4, {
        tags: ['nain'],
        onPlay: [
            { t: 'discardEnemy', n: 2 },
            { t: 'draw', n: 1 },
        ],
    }),
    c('aeronef', 'L’Aéronef du clan', 6, 5, 6, {
        tags: ['artilleur'],
        kw: ['raid'],
        onPlay: [{ t: 'hitAllEnemies', n: 1 }],
    }),
    c('ulfgar', 'Ulfgar le Dernier Debout', 6, 5, 5, {
        tags: ['nain'],
        kw: ['rempart'],
        scaling: [atk(1, { c: 'heartLE', n: 7 }), hp(1, { c: 'heartLE', n: 7 })],
    }),
    // la chaudière s'éteint la nuit : le colosse dort, mais de jour il écrase tout
    c('colosse_vapeur', 'Colosse à vapeur', 6, 7, 9, { tags: ['golem'], kw: ['armure'], sleeps: 'night' }),
    c('garde_tresor', 'Gardien du coffre-fort', 6, 4, 6, { tags: ['nain'], kw: ['rempart', 'armure'] }),
    s('jugement', 'Jugement des ancêtres', 6, 'none', [
        { t: 'reviveFromGrave', n: 2 },
        { t: 'healHeart', n: 1 },
    ]),
];

/** Raretés (les absentes sont classiques). */
export const RARITY_NAINS5: Record<string, 'rare' | 'legendaire'> = {
    na_collecteur: 'rare',
    na_s_vengeance: 'rare',
    na_archiviste: 'rare',
    na_preteur: 'rare',
    na_s_livre: 'rare',
    na_vengeur: 'rare',
    na_gyro_bombardier: 'rare',
    na_banquier: 'rare',
    na_s_dernier_carre: 'rare',
    na_gardien_livre: 'rare',
    na_usurier: 'rare',
    na_tueuse_dragons: 'rare',
    na_s_saisie: 'rare',
    na_colosse_vapeur: 'rare',
    na_s_jugement: 'rare',
    na_hargrim: 'legendaire',
    na_cliquetis: 'legendaire',
    na_brunwald: 'legendaire',
    na_orsolde: 'legendaire',
    na_aeronef: 'legendaire',
    na_ulfgar: 'legendaire',
};

/** Légendaires au design pleine illustration (les cartes d'or en font aussi partie). */
export const FULL_ART_NAINS5 = new Set<string>(['na_cliquetis', 'na_aeronef', 'na_brunwald', 'na_ulfgar']);

/** Cartes d'or : illustration gravée dorée. */
export const FULL_GOLD_NAINS5 = new Set<string>(['na_brunwald', 'na_ulfgar']);

/** Réaction au cycle Jour / Nuit (voir src/cards/cycle.ts) : cartes sans effet de cycle propre. */
export const CYCLE_NAINS5: Record<string, ['atk' | 'hp', number, 'day' | 'night']> = {
    na_pilote_essai: ['atk', -1, 'night'], // vole à l'aveugle dans le noir
    na_gyro_lourd: ['atk', -1, 'night'], // le bombardier rate ses cibles sans lune
    na_scaphandrier: ['hp', 1, 'night'], // habitué au noir des galeries
    na_veuve: ['atk', 1, 'night'], // rumine sa rancune à la chandelle
    na_garde_tresor: ['hp', 1, 'night'], // veille sur le trésor quand les voleurs sortent
    na_banquier: ['hp', 1, 'day'], // aux heures d'ouverture, le coffre est bien gardé
};

/** Description de l'illustration (style cartoon comique, voir art/prompts/cartes.mjs). */
export const ART_NAINS5: [string, string][] = [
    [
        'na_petit_rancunier',
        'Petit rancunier : tout jeune nain boudeur, bras croisés, qui note un nom dans un minuscule carnet noir, langue tirée, une liste qui déborde jusqu’à ses bottes.',
    ],
    [
        'na_remonteuse',
        'Remonteur de ressorts : nain barbu en salopette qui tourne une énorme clé plantée dans le dos d’un petit nain raide comme un piquet, ressorts qui sautent partout.',
    ],
    [
        'na_collecteur',
        'Collecteur de dettes : nain maigre en chapeau melon qui tend une facture interminable à un orc affolé, boulier sous le bras, sourire carnassier.',
    ],
    [
        'na_gyro_jouet',
        'Gyro-jouet : minuscule gyrocoptère à ressort piloté par un nain gamin aux lunettes trop grandes, hélice qui tourne de travers, il fonce en zigzag.',
    ],
    [
        'na_bouche_trou',
        'Bouche-trou : nain trapu coincé pile dans une brèche d’un mur de pierre, bras écartés, joues écrasées, air très fier de lui.',
    ],
    [
        'na_s_rancune',
        'Rancune tenace (sort) : nain qui fusille du regard un ogre, des éclairs sortent de ses yeux, l’ogre lâche sa massue tout penaud.',
    ],
    [
        'na_horloger',
        'Horloger distrait : vieil horloger nain à loupe vissée sur l’œil, entouré de coucous qui sonnent tous en même temps, il cherche ses lunettes posées sur son front.',
    ],
    [
        'na_automate',
        'Automate à ressort : soldat nain mécanique en cuivre, grosse clé dans le dos, qui marche au pas ; un rond de lune le fait s’arrêter net, ressort qui pendouille.',
    ],
    [
        'na_veuve',
        'Vengeur endeuillé : nain barbu en voile noir et barbe tressée de rubans de deuil, hache serrée contre lui, mouchoir à la main, regard qui promet des représailles.',
    ],
    [
        'na_garde_banque',
        'Garde de la banque : nain en armure assis sur un coffre-fort, clé géante autour du cou, qui bâille d’ennui, une pièce d’or posée sur son casque.',
    ],
    [
        'na_pilote_essai',
        'Pilote d’essai : nain casque de cuir et lunettes d’aviateur qui décolle sur un gyrocoptère bricolé, écharpe au vent, des boulons tombent derrière lui.',
    ],
    [
        'na_chauffeuse',
        'Chauffeur de chaudière : nain barbu couvert de suie qui pellette du charbon dans une chaudière rougeoyante sous la lune, sourire tout noir, sueur qui fume.',
    ],
    [
        'na_ermite',
        'Ermite des cimes : vieux nain hirsute seul au sommet d’une montagne enneigée, barbe pleine de glaçons, hache plantée dans la neige, une chèvre le regarde.',
    ],
    [
        'na_s_creance',
        'Créance recouvrée (sort) : nain banquier qui arrache une carte des mains d’un gobelin et la range dans une bourse, un tampon « RÉGLÉ » rouge s’écrase sur le gobelin.',
    ],
    [
        'na_s_rivetage',
        'Rivetage express (sort) : deux nains à marteau qui rivettent des plaques d’acier sur un guerrier nain en pleine course, rivets qui volent.',
    ],
    [
        'na_s_vengeance',
        'Vengeance du clan (sort) : rangée de nains barbus furieux qui pointent tous du doigt un orc tout seul, un énorme marteau tombe du ciel sur lui.',
    ],
    [
        'na_archiviste',
        'Archiviste des rancunes : nain à lunettes perché sur une échelle dans une bibliothèque de grimoires noirs, qui ajoute une ligne à un livre plus grand que lui.',
    ],
    [
        'na_arb_vapeur',
        'Arbalétrier à vapeur : nain barbu qui tire avec une arbalète reliée à une petite chaudière dans son dos, sifflet qui hurle, carreau qui file en fumant.',
    ],
    [
        'na_scaphandrier',
        'Scaphandrier des galeries : nain dans un scaphandre de cuivre à hublot rond, lampe sur le casque, qui marche dans une galerie inondée, un poisson aveugle colle au hublot.',
    ],
    [
        'na_preteur',
        'Prêteur sur gages : nain bedonnant derrière un comptoir encombré d’objets mis en gage, qui pèse une épée d’orc sur une balance, air peu impressionné.',
    ],
    [
        'na_gardien_carre',
        'Gardien du dernier carré : nain bandé de partout derrière un bouclier criblé de flèches, une jambe de bois, qui refuse de bouger d’un pouce.',
    ],
    [
        'na_pleureuse',
        'Pleureur du clan : nain barbu en larmes qui sanglote dans sa barbe, ses larmes forment une flaque d’où un nain tombé se relève, surpris.',
    ],
    [
        'na_automate_garde',
        'Automate de garde : grand automate nain en fonte, bouclier-porte sur le bras, qui bloque un couloir, une petite clé qui tourne dans son dos.',
    ],
    [
        'na_tueuse_geants',
        'Tueur de géants : nain barbu minuscule à crête orange qui grimpe le long de la jambe d’un géant avec sa hache, le géant louche pour le voir.',
    ],
    [
        'na_s_livre',
        'Le Livre des Rancunes (sort) : énorme grimoire noir cerclé de fer qui s’ouvre tout seul, des noms rayés à l’encre rouge, un nain disparu ressort des pages.',
    ],
    [
        'na_s_cle_molette',
        'Coup de clé à molette (sort) : clé à molette géante qui s’abat sur le casque d’un orc, il voit des écrous tourner autour de sa tête.',
    ],
    [
        'na_vengeur',
        'Vengeur barbu : nain massif aux tresses de deuil, hache de guerre levée, un portrait de son cousin épinglé sur le plastron, yeux en flammes.',
    ],
    [
        'na_gyro_bombardier',
        'Gyro-bombardier : gyrocoptère nain qui lâche des tonnelets de poudre sur des ennemis qui courent, pilote qui rigole en se bouchant une oreille.',
    ],
    [
        'na_banquier',
        'Banquier du clan : nain en gilet doré et monocle, assis derrière une pile de pièces d’or, qui compte sur un boulier tout en piochant dans un coffre.',
    ],
    [
        'na_grand_automate',
        'Grand automate : géant mécanique nain en bronze à barbe de câbles, qui soulève un rocher en plein soleil, une clé de remontage géante dans le dos.',
    ],
    [
        'na_veteran_carre',
        'Vétéran du dernier carré : vieux nain borgne au bandeau, couvert de cicatrices, planté devant un étendard déchiré, qui crie « Pas un pas en arrière ! ».',
    ],
    [
        'na_inventeuse',
        'Inventeur farfelu : nain barbu aux cheveux en pétard et lunettes fumées qui sort deux tonnelets de poudre fumants d’une machine pleine de tuyaux, sourcils roussis.',
    ],
    [
        'na_s_vapeur',
        'Nuage de vapeur (sort) : une chaudière éclate et noie le champ de bataille dans un nuage blanc brûlant, ennemis qui bâillent et s’effondrent endormis en toussotant.',
    ],
    [
        'na_s_dernier_carre',
        'Le Dernier Carré (sort) : poignée de nains dos à dos en cercle serré, boucliers levés et barbes au vent, entourés d’ennemis, ils chantent à tue-tête.',
    ],
    [
        'na_gardien_livre',
        'Gardien du Livre : vieux nain solennel en robe de pierre qui frappe le sol d’un bâton runique, un guerrier nain tombé se relève en époussetant sa barbe.',
    ],
    [
        'na_scaphandre_guerre',
        'Scaphandre de guerre : énorme armure-scaphandre de cuivre et d’acier à hublot, un nain minuscule visible à l’intérieur qui actionne des leviers.',
    ],
    [
        'na_gyro_lourd',
        'Gyrocoptère lourd : gros gyrocoptère blindé à deux hélices, mitraille de carreaux sur le nez, nain mitrailleur en écharpe qui hurle de joie.',
    ],
    [
        'na_usurier',
        'Usurier sans cœur : nain sec et ridé aux doigts couverts de bagues, qui tire deux cartes des poches d’un ennemi en pleurs avec une pince, rire grinçant.',
    ],
    [
        'na_tueuse_dragons',
        'Tueur de dragons : nain barbu musclé à crête de cheveux rouges, hache double sur l’épaule, qui pose fièrement un pied sur la queue d’un petit dragon vexé.',
    ],
    [
        'na_hargrim',
        'Hargrim, Gardien des Rancunes : vieux nain légendaire à barbe blanche jusqu’aux pieds, enchaîné à un immense Livre des Rancunes qu’il porte sur le dos, plume d’acier à la main, regard implacable.',
    ],
    [
        'na_s_saisie',
        'Saisie des biens (sort) : huissiers nains qui vident la tente d’un chef orc, emportant coffres et cartes, l’orc reste en caleçon au milieu.',
    ],
    [
        'na_s_escadrille',
        'Escadrille de gyros (sort) : formation de gyrocoptères nains en V dans le ciel qui bombardent un champ de bataille, un gros ennemi reçoit un tonnelet sur la tête.',
    ],
    [
        'na_cliquetis',
        'Maître Cliquetis, le Grand Horloger : vieux nain horloger légendaire à monocle et barbe pleine d’engrenages, dans la moitié haute de l’image, perché au sommet d’une immense tour-horloge de cuivre au crépuscule ; en contrebas, un atelier géant où des golems de pierre et des automates à ressort sortent en rang des portes, rouages et vapeur partout.',
    ],
    [
        'na_brunwald',
        'Brunwald le Rancunier : guerrier nain massif à barbe noire tressée, un livre noir enchaîné à la ceinture, hache levée à deux mains, sourcils froncés, pose de défi implacable.',
    ],
    [
        'na_orsolde',
        'Sire Orsold, banquier du roi : nain barbu élégant au chignon tressé de chaînes d’or, assis sur une montagne de pièces, qui tamponne un parchemin pendant que deux ennemis vident leurs poches devant lui.',
    ],
    [
        'na_aeronef',
        'L’Aéronef du clan : immense dirigeable nain à coque de bois et d’acier, hélices et cheminées fumantes, dans la moitié haute de l’image, qui survole des montagnes enneigées au crépuscule ; des nains aux canons font feu depuis la nacelle et en bas des ennemis courent se mettre à l’abri.',
    ],
    [
        'na_ulfgar',
        'Ulfgar le Dernier Debout : vieux roi nain couvert de bandages et de cicatrices, couronne cabossée, bouclier fendu levé et hache dressée, debout de face, menton levé, regard qui refuse de tomber.',
    ],
    [
        'na_colosse_vapeur',
        'Colosse à vapeur : golem de fer géant à chaudière dans le ventre qui crache de la vapeur par les oreilles, un nain minuscule ronfle sur son épaule, le soleil se lève derrière.',
    ],
    [
        'na_garde_tresor',
        'Gardien du coffre-fort : nain énorme en armure dorée assis sur un tas d’or et de gemmes, bouclier en forme de porte de coffre, qui fusille du regard un voleur qui recule.',
    ],
    [
        'na_s_jugement',
        'Jugement des ancêtres (sort) : statues de vieux rois nains qui s’animent dans une grande salle de pierre et relèvent deux guerriers tombés, lumière dorée.',
    ],
];
