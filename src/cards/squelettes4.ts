// SQUELETTES — extension 4 (47 cartes : la faction passe de 103 à 150). Même barème que src/cards/squelettes.ts.
// Thèmes mis en avant : les morts qui font fuir (fantômes, banshee, vent glacé du tombeau : renvoi en main),
// mauvais sort sur la pioche (défausse), invocations d'os, vampires de nuit, malédictions, et beaucoup d'humour.

import { atk, builder, grow, hp } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';

/** Noms anglais (ids complets). Déclarés avant les cartes : le builder les lit à la construction. */
export const NAMES_EN_SQUELETTES4: Record<string, string> = {
    sq_kit: 'Flat-Pack Skeleton',
    sq_chandelle: 'Candle Novice',
    sq_taupe: 'Zombie Mole',
    sq_chat_noir: 'Black Cat',
    sq_s_mauvais_oeil: 'Evil Eye',
    sq_s_pelletee: 'One More Shovelful',
    sq_jardinier: 'Skeleton Gardener',
    sq_archer_bigleux: 'Cross-Eyed Archer',
    sq_momie: 'Loosely Wrapped Mummy',
    sq_vampire_stagiaire: 'Intern Vampire',
    sq_fantome_baillant: 'Yawning Ghost',
    sq_chevalier_rouille: 'Rusty Knight',
    sq_sangsue: 'Giant Leech',
    sq_gargouille: 'Vault Gargoyle',
    sq_s_hantise: 'Haunting',
    sq_s_colle_os: 'Bone Glue',
    sq_accordeoniste: 'Skeleton Accordionist',
    sq_goule_gourmande: 'Greedy Ghoul',
    sq_arbaletrier_spectral: 'Spectral Crossbowman',
    sq_bouilleur: 'Skull Boiler',
    sq_sans_tete: 'Headless Knight',
    sq_vampire_danseur: 'Dancing Vampire',
    sq_jongleur: 'Skeleton Juggler',
    sq_madame_os: 'Madame Bones, Seamstress',
    sq_s_cercueil_ressort: 'Jack-in-the-Coffin',
    sq_s_baiser: 'Vampire Kiss',
    sq_mammouth: 'Skeletal Mammoth',
    sq_necro_quartier: 'Neighborhood Necromancer',
    sq_garde_mausolee: 'Mausoleum Guard',
    sq_pleureuse: 'Keening Banshee',
    sq_liche_pantoufles: 'Lich in Slippers',
    sq_chevaucheur: 'Bat Rider',
    sq_gaspard: 'Gaspard, the Attic Ghost',
    sq_s_ruee: 'Rush of the Dead',
    sq_s_vent_glace: 'Icy Wind from the Tomb',
    sq_ver_sepultures: 'Burial Worm',
    sq_sorciere_lune: 'Black Moon Witch',
    sq_s_pluie_os: 'Bone Shower',
    sq_s_messe_noire: 'Black Mass',
    sq_velvetine: 'Velvetine, Vampire Duchess',
    sq_ophelie: 'Ophelia, Bride of the Mists',
    sq_midas: 'Midas, the Golden Bones',
    sq_carrosse: 'Phantom Carriage',
    sq_sire_rouille: 'Sir Rust, the Undying Knight',
    sq_morbius: 'Morbius, Puppeteer of Souls',
    sq_grimaldus: 'Grimaldus, Lord of the Ossuary',
    sq_aurelius: 'Aurelius, the Golden Vampire',
};
Object.assign(NAMES_EN, NAMES_EN_SQUELETTES4);

const { creature: c, spell: s, sid } = builder('squelettes');

export const SQUELETTES4 = [
    // ----- 1 -----
    c('kit', 'Squelette en kit', 1, 0, 1, { tags: ['squelette'], onPlay: [{ t: 'summon', id: sid('os'), n: 1 }] }),
    c('chandelle', 'Novice à la chandelle', 1, 1, 1, { tags: ['sorcier'], scaling: [atk(1, { c: 'night' })] }),
    c('taupe', 'Taupe zombie', 1, 2, 3, { tags: ['bete'], sleeps: 'day' }),
    // le chat noir porte malheur : l'adversaire perd sa dernière carte piochée
    c('chat_noir', 'Chat noir', 1, 0, 1, { tags: ['bete'], onPlay: [{ t: 'discardEnemy', n: 1 }] }),
    s('mauvais_oeil', 'Mauvais œil', 1, 'enemy', [
        { t: 'weakenTarget', atk: 1 },
        { t: 'draw', n: 1 },
    ]),
    s('pelletee', 'Encore une pelletée', 1, 'none', [{ t: 'returnFromGrave', n: 1 }]),

    // ----- 2 -----
    c('jardinier', 'Squelette jardinier', 2, 1, 2, { tags: ['squelette'], grow: [grow('hp', 1, 'night')] }),
    c('archer_bigleux', 'Archer bigleux', 2, 2, 1, {
        tags: ['archer', 'squelette'],
        onDeath: [{ t: 'summon', id: sid('os'), n: 1 }],
    }),
    c('momie', 'Momie mal bandée', 2, 1, 3, { tags: ['mortvivant'], kw: ['rempart'] }),
    c('vampire_stagiaire', 'Vampire stagiaire', 2, 1, 1, {
        tags: ['mortvivant'],
        onPlay: [{ t: 'summon', id: sid('chauve'), n: 1 }],
    }),
    c('fantome_baillant', 'Fantôme bâillant', 2, 1, 2, { tags: ['esprit'], onPlay: [{ t: 'sleepEnemy' }] }),
    c('chevalier_rouille', 'Chevalier rouillé', 2, 2, 1, { tags: ['squelette'], kw: ['armure'] }),
    c('sangsue', 'Sangsue géante', 2, 1, 1, { tags: ['bete'], kw: ['raid', 'venin'] }),
    c('gargouille', 'Gargouille du caveau', 2, 1, 2, { tags: ['gargouille'], kw: ['rempart', 'armure'] }),
    // un fantôme hante la créature ciblée : elle s'enfuit dans la main de son propriétaire
    s('hantise', 'Hantise', 2, 'enemy', [{ t: 'bounceTarget' }]),
    s('colle_os', 'Colle à os', 2, 'ally', [{ t: 'buffTarget', atk: 1, hp: 3 }]),

    // ----- 3 -----
    c('accordeoniste', 'Squelette accordéoniste', 3, 2, 2, {
        tags: ['squelette'],
        onPlay: [{ t: 'buffAllies', atk: 1, hp: 0 }],
    }),
    c('goule_gourmande', 'Goule gourmande', 3, 3, 3, {
        tags: ['mortvivant'],
        onDeath: [{ t: 'summon', id: sid('os'), n: 1 }],
    }),
    c('arbaletrier_spectral', 'Arbalétrier spectral', 3, 3, 2, {
        tags: ['archer', 'esprit'],
        scaling: [atk(1, { c: 'night' })],
    }),
    c('bouilleur', 'Bouilleur de crânes', 3, 2, 2, {
        tags: ['sorcier'],
        onPlay: [{ t: 'hitEnemy', n: 1 }, { t: 'poisonEnemy' }],
    }),
    c('sans_tete', 'Chevalier sans tête', 3, 3, 3, { tags: ['squelette'], kw: ['raid'] }),
    c('vampire_danseur', 'Vampire danseur', 3, 2, 3, { tags: ['mortvivant'], scaling: [atk(1, { c: 'adjAlly' })] }),
    c('jongleur', 'Squelette jongleur', 3, 2, 2, {
        tags: ['squelette'],
        onPlay: [{ t: 'summon', id: sid('os'), n: 1 }],
        onDeath: [{ t: 'summon', id: sid('os'), n: 1 }],
    }),
    c('madame_os', 'Madame Os, couturière', 3, 2, 2, {
        tags: ['sorcier'],
        onPlay: [
            { t: 'returnFromGrave', n: 1 },
            { t: 'draw', n: 1 },
        ],
    }),
    s('cercueil_ressort', 'Cercueil à ressort', 3, 'none', [{ t: 'summon', id: sid('golem'), n: 1 }]),
    s('baiser', 'Baiser du vampire', 3, 'enemy', [
        { t: 'hitTarget', n: 3 },
        { t: 'healHeart', n: 1 },
    ]),

    // ----- 4 -----
    c('mammouth', 'Mammouth squelette', 4, 4, 5, { tags: ['bete'] }),
    c('necro_quartier', 'Nécromancien de quartier', 4, 2, 3, {
        tags: ['sorcier'],
        onPlay: [{ t: 'summon', id: sid('os'), n: 2 }],
    }),
    c('garde_mausolee', 'Garde du mausolée', 4, 2, 5, {
        tags: ['squelette'],
        kw: ['rempart'],
        scaling: [hp(1, { c: 'night' })],
    }),
    // le cri de la banshee fait fuir la plus forte créature ennemie
    c('pleureuse', 'Banshee pleureuse', 4, 3, 2, { tags: ['esprit'], onPlay: [{ t: 'bounceEnemy' }] }),
    c('liche_pantoufles', 'Liche en pantoufles', 4, 3, 3, {
        tags: ['sorcier'],
        onPlay: [
            { t: 'draw', n: 1 },
            { t: 'hitEnemy', n: 1 },
        ],
    }),
    c('chevaucheur', 'Chevaucheur de chauve-souris', 4, 3, 2, {
        tags: ['mortvivant'],
        kw: ['raid'],
        onPlay: [{ t: 'summon', id: sid('chauve'), n: 1 }],
    }),
    c('gaspard', 'Gaspard, fantôme du grenier', 4, 3, 3, {
        tags: ['esprit'],
        onPlay: [{ t: 'sleepEnemy' }],
        onDeath: [{ t: 'summon', id: sid('spectre'), n: 1 }],
    }),
    s('ruee', 'Ruée des morts', 4, 'none', [
        { t: 'summon', id: sid('spectre'), n: 1 },
        { t: 'summon', id: sid('os'), n: 2 },
    ]),
    // le vent glacé du tombeau balaie les petites créatures ennemies jusque dans la main adverse
    s('vent_glace', 'Vent glacé du tombeau', 4, 'none', [{ t: 'bounceAllEnemies', maxCost: 2 }]),

    // ----- 5 -----
    c('ver_sepultures', 'Ver des sépultures', 5, 5, 4, {
        tags: ['bete'],
        onDeath: [{ t: 'summon', id: sid('os'), n: 1 }],
    }),
    c('sorciere_lune', 'Sorcière de la lune noire', 5, 3, 4, {
        tags: ['sorcier'],
        grow: [grow('atk', 1, 'night')],
        onPlay: [{ t: 'hitEnemy', n: 2 }],
    }),
    c('velvetine', 'Velvetine, duchesse vampire', 5, 4, 5, {
        tags: ['mortvivant'],
        scaling: [atk(1, { c: 'night' })],
        onPlay: [{ t: 'healHeart', n: 1 }],
    }),
    c('ophelie', 'Ophélie, mariée des brumes', 5, 4, 4, { tags: ['esprit'], onPlay: [{ t: 'sleepAllEnemies' }] }),
    c('midas', 'Midas, les Os d’or', 5, 4, 5, {
        tags: ['squelette'],
        kw: ['armure'],
        onDeath: [{ t: 'summon', id: sid('os'), n: 2 }],
    }),
    s('pluie_os', 'Pluie d’ossements', 5, 'none', [
        { t: 'hitAllEnemies', n: 2 },
        { t: 'summon', id: sid('os'), n: 1 },
    ]),
    s('messe_noire', 'Messe noire', 5, 'none', [
        { t: 'reviveFromGrave', n: 1 },
        { t: 'buffAllies', atk: 1, hp: 1 },
    ]),

    // ----- 6 -----
    c('carrosse', 'Carrosse fantôme', 6, 4, 4, {
        tags: ['esprit'],
        kw: ['raid'],
        onPlay: [{ t: 'summon', id: sid('spectre'), n: 1 }],
    }),
    c('sire_rouille', 'Sire Rouille, chevalier éternel', 6, 5, 4, {
        tags: ['squelette'],
        kw: ['armure'],
        onDeath: [{ t: 'summon', id: sid('golem'), n: 1 }],
    }),
    c('morbius', 'Morbius, marionnettiste des âmes', 6, 3, 4, {
        tags: ['sorcier'],
        onPlay: [{ t: 'reviveFromGrave', n: 2 }],
    }),
    c('grimaldus', 'Grimaldus, seigneur de l’ossuaire', 6, 5, 5, {
        tags: ['squelette'],
        kw: ['rempart'],
        onPlay: [{ t: 'summon', id: sid('os'), n: 2 }],
    }),
    c('aurelius', 'Aurélius, le Vampire d’or', 6, 5, 6, {
        tags: ['mortvivant'],
        kw: ['raid'],
        scaling: [atk(1, { c: 'night' })],
        onPlay: [{ t: 'healHeart', n: 1 }],
    }),
];

/** Raretés (les absentes sont classiques). */
export const RARITY_SQUELETTES4: Record<string, 'rare' | 'legendaire'> = {
    sq_chat_noir: 'rare',
    sq_sangsue: 'rare',
    sq_gargouille: 'rare',
    sq_s_hantise: 'rare',
    sq_sans_tete: 'rare',
    sq_vampire_danseur: 'rare',
    sq_jongleur: 'rare',
    sq_s_baiser: 'rare',
    sq_pleureuse: 'rare',
    sq_liche_pantoufles: 'rare',
    sq_chevaucheur: 'rare',
    sq_s_vent_glace: 'rare',
    sq_ver_sepultures: 'rare',
    sq_sorciere_lune: 'rare',
    sq_s_messe_noire: 'rare',
    sq_carrosse: 'rare',
    sq_madame_os: 'legendaire',
    sq_gaspard: 'legendaire',
    sq_velvetine: 'legendaire',
    sq_sire_rouille: 'legendaire',
    sq_morbius: 'legendaire',
    sq_ophelie: 'legendaire',
    sq_grimaldus: 'legendaire',
    sq_midas: 'legendaire',
    sq_aurelius: 'legendaire',
};

/** Légendaires au design pleine illustration (les cartes d'or en font aussi partie). */
export const FULL_ART_SQUELETTES4 = new Set<string>(['sq_ophelie', 'sq_grimaldus', 'sq_midas', 'sq_aurelius']);

/** Cartes d'or : illustration gravée dorée, design entièrement or. */
export const FULL_GOLD_SQUELETTES4 = new Set<string>(['sq_midas', 'sq_aurelius']);

/** Réactions au cycle Jour / Nuit (cartes sans effet de cycle propre), voir src/cards/cycle.ts. */
export const CYCLE_SQUELETTES4: Record<string, ['atk' | 'hp', number, 'day' | 'night']> = {
    sq_archer_bigleux: ['atk', -1, 'night'], // il vise déjà mal en plein jour…
    sq_mammouth: ['hp', 1, 'night'],
    sq_pleureuse: ['atk', 1, 'night'],
    sq_ver_sepultures: ['atk', 1, 'night'],
};

/** Description de l'illustration (style cartoon comique, voir art/prompts/cartes.mjs). */
export const ART_SQUELETTES4: [string, string][] = [
    [
        'sq_kit',
        'Squelette en kit : un tas d’os en vrac sur une notice de montage à moitié lue, une petite clé Allen à côté, le crâne posé dessus sourit, l’air confiant.',
    ],
    [
        'sq_chandelle',
        'Novice à la chandelle : tout petit sorcier squelette en robe violette trop grande, il protège la flamme de sa chandelle avec la main, une goutte de cire sur le crâne.',
    ],
    [
        'sq_taupe',
        'Taupe zombie : taupe grise rapiécée qui sort la tête d’une tombe, lunettes de soleil sur le museau, elle bâille en plein soleil.',
    ],
    [
        'sq_chat_noir',
        'Chat noir : chat noir maigre aux yeux violets qui traverse le chemin d’un chevalier, il pousse nonchalamment ses cartes à jouer par terre avec la patte.',
    ],
    [
        'sq_s_mauvais_oeil',
        'Mauvais œil (sort) : énorme œil violet injecté de sang qui fixe un guerrier ennemi, celui-ci trébuche et lâche son épée, une petite étoile de malchance au-dessus de lui.',
    ],
    [
        'sq_s_pelletee',
        'Encore une pelletée (sort) : main squelettique qui tient une pelle rouillée, la pelletée de terre contient un squelette ravi qui fait coucou.',
    ],
    [
        'sq_jardinier',
        'Squelette jardinier : squelette en salopette et chapeau de paille qui arrose un parterre de crânes, sous la lune, des fleurs violettes poussent dans les orbites.',
    ],
    [
        'sq_archer_bigleux',
        'Archer bigleux : archer squelette aux orbites qui louchent, il tire une flèche qui part complètement de travers, un corbeau s’écarte, vexé.',
    ],
    [
        'sq_momie',
        'Momie mal bandée : momie dont les bandelettes se déroulent de partout, elle tient la porte d’une crypte avec un air héroïque pendant que son pantalon de bandages tombe.',
    ],
    [
        'sq_vampire_stagiaire',
        'Vampire stagiaire : jeune vampire maigrichon en cape trop grande avec un badge « stagiaire », il porte un plateau de café, une chauve-souris lui chipe un sucre.',
    ],
    [
        'sq_fantome_baillant',
        'Fantôme bâillant : petit fantôme blanc en drap qui bâille à s’en décrocher la mâchoire, le chevalier ennemi devant lui bâille aussi et s’endort debout.',
    ],
    [
        'sq_chevalier_rouille',
        'Chevalier rouillé : squelette dans une armure orange de rouille qui grince, une burette d’huile à la main, des écailles de rouille tombent à chaque pas.',
    ],
    [
        'sq_sangsue',
        'Sangsue géante : sangsue violette et gluante, grosse comme un chien, qui bondit la bouche en ventouse grande ouverte, petites dents pointues dégoulinantes.',
    ],
    [
        'sq_gargouille',
        'Gargouille du caveau : gargouille de pierre trapue assise sur le toit d’un caveau, bras croisés, l’air bougon, un pigeon niche sur sa tête.',
    ],
    [
        'sq_s_hantise',
        'Hantise (sort) : un fantôme rigolard surgit d’un mur en faisant « BOUH ! », un orc terrifié s’enfuit en courant, les jambes à son cou, en laissant ses bottes.',
    ],
    [
        'sq_s_colle_os',
        'Colle à os (sort) : gros tube de colle violette pressé par une main osseuse, un squelette recolle son bras à l’envers, très fier de lui.',
    ],
    [
        'sq_accordeoniste',
        'Squelette accordéoniste : squelette en béret qui joue de l’accordéon dont le soufflet est fait de côtes, des notes violettes s’envolent et font danser d’autres squelettes.',
    ],
    [
        'sq_goule_gourmande',
        'Goule gourmande : goule ventrue avec une serviette nouée au cou, couteau et fourchette à la main, assise devant un énorme os de jambon.',
    ],
    [
        'sq_arbaletrier_spectral',
        'Arbalétrier spectral : fantôme bleuté translucide qui épaule une arbalète spectrale, il tire un carreau lumineux sous la pleine lune, un œil fermé pour viser.',
    ],
    [
        'sq_bouilleur',
        'Bouilleur de crânes : sorcier squelette en tablier qui touille un chaudron vert bouillonnant rempli de crânes qui font trempette comme dans un jacuzzi.',
    ],
    [
        'sq_sans_tete',
        'Chevalier sans tête : chevalier squelette au galop qui tient son propre crâne sous le bras, le crâne crie « Plus vite ! » en claquant des dents.',
    ],
    [
        'sq_vampire_danseur',
        'Vampire danseur : vampire élégant en queue-de-pie qui fait une pirouette de tango avec un squelette, une rose dans les crocs.',
    ],
    [
        'sq_jongleur',
        'Squelette jongleur : squelette en costume de bouffon qui jongle avec ses propres os, il lui manque un bras qui est en l’air avec les autres.',
    ],
    [
        'sq_madame_os',
        'Madame Os, couturière : vieille dame squelette à lunettes, mètre ruban au cou et pelote d’épingles sur le poignet, elle recoud un squelette en morceaux sur sa table.',
    ],
    [
        'sq_s_cercueil_ressort',
        'Cercueil à ressort (sort) : un cercueil s’ouvre d’un coup, un golem d’os en jaillit monté sur un gros ressort comme un diable en boîte, en faisant « TADAA ! ».',
    ],
    [
        'sq_s_baiser',
        'Baiser du vampire (sort) : vampire en cape qui envoie un baiser de la main, une chauve-souris rouge en forme de cœur file vers un soldat ennemi qui rougit et pâlit.',
    ],
    [
        'sq_mammouth',
        'Mammouth squelette : immense squelette de mammouth aux défenses fêlées qui barrit, un petit squelette assis sur sa tête tient les rênes en souriant.',
    ],
    [
        'sq_necro_quartier',
        'Nécromancien de quartier : sorcier squelette en pantoufles et peignoir violet qui sort ses poubelles, deux squelettes sortent du sac poubelle en saluant.',
    ],
    [
        'sq_garde_mausolee',
        'Garde du mausolée : grand squelette en armure lourde planté devant la porte d’un mausolée, hallebarde croisée, un panneau « Fermé » accroché à son casque.',
    ],
    [
        'sq_pleureuse',
        'Banshee pleureuse : banshee aux longs cheveux blancs qui hurle en sanglotant dans un mouchoir, l’onde de son cri souffle un chevalier ennemi en arrière.',
    ],
    [
        'sq_liche_pantoufles',
        'Liche en pantoufles : vieille liche en robe de chambre et pantoufles à pompons, tasse de thé fumante d’une main, de l’autre elle lance distraitement un petit éclair violet.',
    ],
    [
        'sq_chevaucheur',
        'Chevaucheur de chauve-souris : zombie casqué à califourchon sur une énorme chauve-souris, lunettes d’aviateur et écharpe au vent, il pique vers le sol.',
    ],
    [
        'sq_gaspard',
        'Gaspard, fantôme du grenier : gros fantôme en drap à carreaux avec une chaîne et un boulet, il agite un vieux réveil devant le visage d’un ennemi qui s’endort.',
    ],
    [
        'sq_s_ruee',
        'Ruée des morts (sort) : une horde de squelettes et un spectre dévalent une colline de tombes en courant, bras levés, comme des soldes qui commencent.',
    ],
    [
        'sq_s_vent_glace',
        'Vent glacé du tombeau (sort) : une bourrasque bleue et violette jaillit d’une tombe ouverte et emporte des petits soldats ennemis qui s’envolent comme des feuilles mortes.',
    ],
    [
        'sq_ver_sepultures',
        'Ver des sépultures : ver géant rose pâle qui surgit de terre au milieu des tombes, gueule ronde pleine de dents, une couronne de croix penchées autour de lui.',
    ],
    [
        'sq_sorciere_lune',
        'Sorcière de la lune noire : sorcière squelette sur un balai devant une lune noire cerclée de violet, elle lance un trait de feu violet, sa robe flotte au vent.',
    ],
    [
        'sq_s_pluie_os',
        'Pluie d’ossements (sort) : averse d’os qui tombent du ciel violet sur une armée ennemie qui ouvre ses parapluies, trop tard, un crâne rebondit sur un casque.',
    ],
    [
        'sq_s_messe_noire',
        'Messe noire (sort) : prêtre squelette derrière un autel aux bougies violettes, les bras levés, un mort se relève de son cercueil en applaudissant.',
    ],
    [
        'sq_velvetine',
        'Velvetine, duchesse vampire : vampire raffinée en robe de velours pourpre et éventail noir, un verre de vin rouge à la main, des chauves-souris lui servent de traîne.',
    ],
    [
        'sq_ophelie',
        'Ophélie, mariée des brumes : scène épique pleine illustration ; dans la moitié haute, une mariée fantôme au long voile déchiré flotte au-dessus d’un lac brumeux sous la pleine lune, un bouquet de roses fanées à la main ; en contrebas, un cimetière noyé de brume violette où toute une armée ennemie s’endort sur ses lances.',
    ],
    [
        'sq_midas',
        'Midas, les Os d’or : roi squelette couronné, drapé d’une cape royale, debout fièrement, une main tendue qui transforme en or un crâne qu’il tient, l’autre sur le pommeau d’un sceptre.',
    ],
    [
        'sq_carrosse',
        'Carrosse fantôme : carrosse noir translucide tiré par deux chevaux spectraux au galop, des lanternes violettes, un cocher squelette en haut-de-forme qui fouette l’air.',
    ],
    [
        'sq_sire_rouille',
        'Sire Rouille, chevalier éternel : grand chevalier squelette dans une armure rouillée cabossée, plume de casque déplumée, il brandit une épée ébréchée en criant « Encore une fois ! ».',
    ],
    [
        'sq_morbius',
        'Morbius, marionnettiste des âmes : nécromancien squelette en robe violette, perché sur une tombe, il tire des fils lumineux qui relèvent deux squelettes comme des pantins.',
    ],
    [
        'sq_grimaldus',
        'Grimaldus, seigneur de l’ossuaire : scène épique pleine illustration ; dans la moitié haute, un immense seigneur squelette couronné, armure d’os et cape violette en lambeaux, se dresse sur un trône de crânes ; en contrebas, une cathédrale souterraine aux murs tapissés d’os, éclairée de bougies violettes, où des squelettes sortent des niches en formant un mur de boucliers.',
    ],
    [
        'sq_aurelius',
        'Aurélius, le Vampire d’or : vampire seigneur en cape à haut col, crocs découverts dans un sourire, il lève un calice d’une main et déploie sa cape comme des ailes de chauve-souris de l’autre.',
    ],
];
