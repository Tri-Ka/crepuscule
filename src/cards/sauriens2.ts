// SAURIENS — extension « 2 » (50 cartes à débloquer dans les packs). Même barème que src/cards/sauriens.ts.
// Thèmes : couvées et nurseries du marais (œufs, têtards, crocodileaux, grenouilles qui se soutiennent entre elles),
// pluies et moussons des chamans (soins du Cœur, PV pour tous), embuscades dans la vase (caméléons farceurs, cracheurs
// de 2e ligne, venin et sommeil) et grands ronfleurs qui grossissent au soleil pendant leur sieste.

import { atk, builder, grow, hp } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';
import './sauriens.ts'; // jetons (têtard, grenouille, œuf, crocodileau) : leurs noms doivent être connus avant nos cartes

/** Noms anglais (ids complets) : enregistrés avant la construction des cartes (le builder les lit). */
export const NAMES_EN_SAURIENS2: Record<string, string> = {
    sa_grenouille_cymbales: 'Cymbal Frog',
    sa_sarbacanier: 'Little Blowgunner',
    sa_lezard_lezardeur: 'Lounging Lizard',
    sa_tetard_glouton: 'Greedy Tadpole',
    sa_sangsue: 'Swamp Leech',
    sa_bebe_tortue: 'Baby Turtle',
    sa_s_gobe_mouche: 'Fly Snatch',
    sa_s_rosee: 'Morning Dew',
    sa_cameleon_farceur: 'Prankster Chameleon',
    sa_crocodileau_turbulent: 'Rowdy Croclet',
    sa_grenouille_pluie: 'Rain Frog',
    sa_cracheur_bulles: 'Bubble Spitter',
    sa_couveuse: 'Absent-Minded Brooder',
    sa_tortue_vases: 'Mud Turtle',
    sa_chaman_crapaud: 'Toad Shaman',
    sa_ronfleur_berges: 'Riverbank Snorer',
    sa_s_bave_collante: 'Sticky Drool',
    sa_s_coup_langue: 'Tongue Lash',
    sa_s_ponte_express: 'Express Hatching',
    sa_pecheur_harpon: 'Harpoon Fisher',
    sa_grenouille_tonnerre: 'Thunder Frog',
    sa_chamane_averses: 'Downpour Shamaness',
    sa_croco_nourrice: 'Nanny Croc',
    sa_iguane_crete_fer: 'Ironcrest Iguana',
    sa_ronfleuse_bayou: 'Bayou Snorer',
    sa_vipere_cils: 'Eyelash Viper',
    sa_mama_gloups: 'Mama Gloop, Tadpole Queen',
    sa_s_crue: 'Marsh Flood',
    sa_s_ecailles_dorees: 'Golden Scales',
    sa_alligator_videur: 'Bouncer Alligator',
    sa_cracheur_deux_gosiers: 'Two-Throated Spitter',
    sa_sorciere_tourbe: 'Peat Witch',
    sa_tortue_tambour: 'Drum Turtle',
    sa_lezard_lanterne: 'Lantern Lizard',
    sa_croco_bouee: 'Pool-Float Croc',
    sa_matrone_nids: 'Nest Matron',
    sa_zazou: 'Zazou, the Ghost Chameleon',
    sa_s_sieste_generale: 'Siesta for Everyone',
    sa_s_morsure_crepuscule: 'Twilight Bite',
    sa_caiman_passeur: 'Caiman Ferryman',
    sa_cracheur_pluie: 'Spray Spitter',
    sa_tortue_ilot: 'Islet Turtle',
    sa_varan_lutteur: 'Wrestler Monitor',
    sa_bouldo: 'Bouldo, the Bog Hermit',
    sa_s_mousson: 'Monsoon',
    sa_megadile: 'Megadile',
    sa_tlaloka: 'Tlaloka, Mother of Rains',
    sa_gromph: 'Gromph, the Mountain Toad',
    sa_s_maree_tetards: 'Tadpole Tide',
    sa_ombok: 'Ombok, the Crocodile God',
};
Object.assign(NAMES_EN, NAMES_EN_SAURIENS2);

const { creature: c, spell: s, sid } = builder('sauriens');

export const SAURIENS2 = [
    // ----- 1 -----
    c('grenouille_cymbales', 'Grenouille à cymbales', 1, 1, 1, {
        tags: ['saurien', 'grenouille'],
        onPlay: [{ t: 'buffAdjacent', atk: 1, hp: 0 }],
    }),
    c('sarbacanier', 'Petit sarbacanier', 1, 1, 1, {
        tags: ['saurien', 'cracheur'],
        onPlay: [{ t: 'hitEnemy', n: 1 }],
    }),
    c('lezard_lezardeur', 'Lézard lézardeur', 1, 3, 4, { tags: ['saurien'], sleeps: 'night' }),
    // les têtards se donnent du courage en bande
    c('tetard_glouton', 'Têtard glouton', 1, 1, 2, {
        tags: ['saurien', 'grenouille'],
        scaling: [atk(1, { c: 'allyTag', tag: 'grenouille' })],
    }),
    c('sangsue', 'Sangsue du marais', 1, 1, 1, { tags: ['bete'], onPlay: [{ t: 'poisonEnemy' }] }),
    c('bebe_tortue', 'Bébé tortue', 1, 0, 2, {
        tags: ['saurien', 'tortue'],
        kw: ['rempart'],
        grow: [grow('hp', 1, 'day')],
    }),
    s('gobe_mouche', 'Gobe-mouche', 1, 'enemy', [{ t: 'hitTarget', n: 1 }, { t: 'poisonTarget' }]),
    s('rosee', 'Rosée du matin', 1, 'ally', [
        { t: 'healTarget', n: 2 },
        { t: 'buffTarget', atk: 0, hp: 1 },
    ]),

    // ----- 2 -----
    // le caméléon farceur endort la plus grosse brute d'une berceuse avant de filer
    c('cameleon_farceur', 'Caméléon farceur', 2, 2, 2, {
        tags: ['saurien'],
        kw: ['raid'],
        onPlay: [{ t: 'sleepEnemy' }],
    }),
    c('crocodileau_turbulent', 'Crocodileau turbulent', 2, 2, 2, { tags: ['saurien', 'croco'], kw: ['raid'] }),
    c('grenouille_pluie', 'Grenouille de pluie', 2, 2, 3, {
        tags: ['saurien', 'grenouille'],
        scaling: [atk(1, { c: 'night' })],
    }),
    c('cracheur_bulles', 'Cracheur de bulles', 2, 2, 2, {
        tags: ['saurien', 'cracheur'],
        onDeath: [{ t: 'poisonEnemy' }],
    }),
    c('couveuse', 'Couveuse distraite', 2, 1, 3, {
        tags: ['saurien', 'croco'],
        onPlay: [{ t: 'summon', id: sid('oeuf'), n: 1 }],
    }),
    c('tortue_vases', 'Tortue des vases', 2, 1, 4, { tags: ['saurien', 'tortue'], kw: ['armure'] }),
    c('chaman_crapaud', 'Chaman-crapaud', 2, 1, 3, {
        tags: ['saurien', 'grenouille', 'chaman'],
        onPlay: [{ t: 'healHeart', n: 1 }],
    }),
    // fait la sieste… mais grossit au soleil pendant ce temps
    c('ronfleur_berges', 'Ronfleur des berges', 2, 4, 5, {
        tags: ['saurien'],
        sleeps: 'night',
        grow: [grow('atk', 1, 'day')],
    }),
    s('bave_collante', 'Bave collante', 2, 'enemy', [{ t: 'weakenTarget', atk: 1 }, { t: 'sleepTarget' }]),
    s('coup_langue', 'Coup de langue', 2, 'enemy', [
        { t: 'hitTarget', n: 2 },
        { t: 'healHeart', n: 1 },
    ]),
    s('ponte_express', 'Ponte express', 2, 'none', [{ t: 'summon', id: sid('tetard'), n: 2 }]),

    // ----- 3 -----
    c('pecheur_harpon', 'Pêcheur au harpon', 3, 3, 4, { tags: ['saurien'], onPlay: [{ t: 'hitEnemy', n: 2 }] }),
    c('grenouille_tonnerre', 'Grenouille-tonnerre', 3, 2, 3, {
        tags: ['saurien', 'grenouille'],
        kw: ['raid'],
        onPlay: [{ t: 'sleepEnemy' }],
    }),
    c('chamane_averses', 'Chamane des averses', 3, 2, 4, {
        tags: ['saurien', 'chaman'],
        onPlay: [{ t: 'buffAllies', atk: 0, hp: 1 }],
    }),
    c('croco_nourrice', 'Croco nourrice', 3, 2, 3, {
        tags: ['saurien', 'croco'],
        onDeath: [{ t: 'summon', id: sid('crocodileau'), n: 1 }],
    }),
    c('iguane_crete_fer', 'Iguane à crête de fer', 3, 2, 5, { tags: ['saurien'], kw: ['rempart'] }),
    c('ronfleuse_bayou', 'Ronfleuse du bayou', 3, 7, 6, { tags: ['saurien'], sleeps: 'night' }),
    c('vipere_cils', 'Vipère à cils', 3, 2, 2, {
        tags: ['saurien', 'bete'],
        kw: ['venin'],
        scaling: [atk(1, { c: 'night' })],
    }),
    // la reine des têtards : plus il y a de grenouilles autour d'elle, plus elle frappe fort
    c('mama_gloups', 'Mama Gloups, reine des têtards', 3, 1, 4, {
        tags: ['saurien', 'grenouille'],
        scaling: [atk(1, { c: 'allyTag', tag: 'grenouille' })],
        onPlay: [{ t: 'summon', id: sid('tetard'), n: 2 }],
    }),
    s('crue', 'Crue du marais', 3, 'none', [
        { t: 'hitAllEnemies', n: 1 },
        { t: 'healHeart', n: 1 },
    ]),
    s('ecailles_dorees', 'Écailles dorées', 3, 'ally', [{ t: 'buffTarget', atk: 2, hp: 1 }, { t: 'armorTarget' }]),

    // ----- 4 -----
    c('alligator_videur', 'Alligator videur', 4, 4, 6, { tags: ['saurien', 'croco'], kw: ['rempart'] }),
    c('cracheur_deux_gosiers', 'Cracheur à deux gosiers', 4, 3, 4, {
        tags: ['saurien', 'cracheur'],
        onPlay: [{ t: 'hitEnemy', n: 2 }, { t: 'poisonEnemy' }],
    }),
    c('sorciere_tourbe', 'Sorcière de la tourbe', 4, 3, 5, {
        tags: ['saurien', 'sorcier'],
        onPlay: [{ t: 'sleepEnemy' }, { t: 'poisonEnemy' }],
    }),
    c('tortue_tambour', 'Tortue à tambour', 4, 2, 6, {
        tags: ['saurien', 'tortue'],
        kw: ['rempart'],
        onPlay: [{ t: 'buffAdjacent', atk: 1, hp: 0 }],
    }),
    c('lezard_lanterne', 'Lézard-lanterne', 4, 3, 5, { tags: ['saurien'], scaling: [hp(2, { c: 'night' })] }),
    c('croco_bouee', 'Croco en bouée', 4, 8, 8, { tags: ['saurien', 'croco'], sleeps: 'night' }),
    c('matrone_nids', 'Matrone des nids', 4, 2, 5, {
        tags: ['saurien', 'croco'],
        onPlay: [
            { t: 'summon', id: sid('oeuf'), n: 1 },
            { t: 'healHeart', n: 2 },
        ],
    }),
    c('zazou', 'Zazou, le Caméléon fantôme', 4, 4, 4, {
        tags: ['saurien'],
        kw: ['raid'],
        scaling: [atk(1, { c: 'back' })],
        onPlay: [{ t: 'hitEnemy', n: 2 }],
    }),
    s('sieste_generale', 'Sieste générale', 4, 'none', [{ t: 'sleepAllEnemies' }, { t: 'buffAllies', atk: 0, hp: 1 }]),
    s('morsure_crepuscule', 'Morsure du crépuscule', 4, 'enemy', [
        { t: 'hitTarget', n: 3 },
        { t: 'poisonTarget' },
        { t: 'weakenTarget', atk: 1 },
    ]),

    // ----- 5 -----
    c('caiman_passeur', 'Caïman passeur', 5, 4, 6, {
        tags: ['saurien', 'croco'],
        onPlay: [{ t: 'summon', id: sid('crocodileau'), n: 1 }],
    }),
    c('cracheur_pluie', 'Cracheur en pluie', 5, 5, 6, {
        tags: ['saurien', 'cracheur'],
        onPlay: [{ t: 'hitAllEnemies', n: 1 }],
    }),
    c('tortue_ilot', 'Tortue-îlot', 5, 3, 8, {
        tags: ['saurien', 'tortue'],
        kw: ['rempart'],
        grow: [grow('hp', 1, 'day')],
    }),
    c('varan_lutteur', 'Varan lutteur', 5, 5, 6, { tags: ['saurien'], kw: ['raid'], scaling: [atk(1, { c: 'day' })] }),
    c('bouldo', "Bouldo, l'Ermite des tourbières", 5, 3, 6, {
        tags: ['saurien', 'tortue'],
        kw: ['rempart'],
        onPlay: [
            { t: 'healHeart', n: 2 },
            { t: 'buffAllies', atk: 0, hp: 1 },
        ],
    }),
    s('mousson', 'Mousson', 5, 'none', [
        { t: 'healHeart', n: 3 },
        { t: 'buffAllies', atk: 0, hp: 2 },
    ]),

    // ----- 6 -----
    c('megadile', 'Mégadile', 6, 11, 10, { tags: ['saurien', 'croco'], sleeps: 'night' }),
    c('tlaloka', 'Tlaloka, Mère des Pluies', 6, 4, 6, {
        tags: ['saurien', 'chaman'],
        onPlay: [
            { t: 'healHeart', n: 2 },
            { t: 'buffAllies', atk: 1, hp: 1 },
        ],
    }),
    c('gromph', 'Gromph, le Crapaud-Montagne', 6, 6, 8, {
        tags: ['saurien', 'grenouille'],
        onPlay: [{ t: 'summon', id: sid('grenouille'), n: 2 }],
    }),
    s('maree_tetards', 'Marée de têtards', 6, 'none', [
        { t: 'summon', id: sid('tetard'), n: 3 },
        { t: 'buffAllies', atk: 1, hp: 1 },
    ]),

    // le dieu-crocodile dort la nuit au fond du marais, grossit à chaque Jour, et son réveil empoisonne tout le camp adverse
    c('ombok', 'Ombok, le Dieu-Crocodile', 6, 9, 9, {
        tags: ['saurien', 'croco'],
        kw: ['venin'],
        sleeps: 'night',
        grow: [grow('atk', 1, 'day'), grow('hp', 1, 'day')],
        onPlay: [{ t: 'poisonAllEnemies' }],
    }),
];

/** Raretés (les absentes sont classiques). */
export const RARITY_SAURIENS2: Record<string, 'rare' | 'legendaire'> = {
    sa_tetard_glouton: 'rare',
    sa_cameleon_farceur: 'rare',
    sa_couveuse: 'rare',
    sa_ronfleur_berges: 'rare',
    sa_s_ponte_express: 'rare',
    sa_croco_nourrice: 'rare',
    sa_vipere_cils: 'rare',
    sa_s_ecailles_dorees: 'rare',
    sa_cracheur_deux_gosiers: 'rare',
    sa_sorciere_tourbe: 'rare',
    sa_matrone_nids: 'rare',
    sa_s_sieste_generale: 'rare',
    sa_cracheur_pluie: 'rare',
    sa_s_mousson: 'rare',
    sa_s_maree_tetards: 'rare',
    sa_mama_gloups: 'legendaire',
    sa_zazou: 'legendaire',
    sa_bouldo: 'legendaire',
    sa_tlaloka: 'legendaire',
    sa_gromph: 'legendaire',
    sa_ombok: 'legendaire',
};

/** Légendaires au design pleine illustration (les cartes d'or en font aussi partie). */
export const FULL_ART_SAURIENS2 = new Set<string>(['sa_bouldo', 'sa_tlaloka', 'sa_gromph', 'sa_ombok']);

/** Cartes d'or : illustration gravée dorée. */
export const FULL_GOLD_SAURIENS2 = new Set<string>(['sa_tlaloka', 'sa_ombok']);

/** Effets de Jour / Nuit à ajouter (voir src/cards/cycle.ts) : cartes sans effet de cycle propre. */
export const CYCLE_SAURIENS2: Record<string, ['atk' | 'hp', number, 'day' | 'night']> = {
    sa_grenouille_cymbales: ['atk', 1, 'night'], // concert de grenouilles sous la lune
    sa_sarbacanier: ['atk', 1, 'day'], // vise mieux au soleil
    sa_tortue_vases: ['hp', 1, 'day'], // carapace chauffée au soleil
    sa_pecheur_harpon: ['atk', -1, 'night'], // ne voit plus les poissons dans le noir
    sa_alligator_videur: ['atk', 1, 'night'], // un videur, ça travaille la nuit
    sa_caiman_passeur: ['hp', 1, 'day'], // traverse le marais au grand jour, en pleine forme
    sa_cracheur_pluie: ['atk', -1, 'night'], // crache à l'aveugle dans la brume nocturne
};

/** Description de l'illustration (style cartoon comique, voir art/prompts/cartes.mjs). */
export const ART_SAURIENS2: [string, string][] = [
    [
        'sa_grenouille_cymbales',
        'Grenouille à cymbales : petite grenouille verte en gilet de fanfare qui frappe deux cymbales en nénuphar doré, les yeux qui tournent, ses voisins lézards sautent de surprise.',
    ],
    [
        'sa_sarbacanier',
        "Petit sarbacanier : tout petit lézard caché dans les roseaux qui souffle dans une sarbacane trop longue, les joues gonflées, une fléchette qui file vers le casque d'un orc.",
    ],
    [
        'sa_lezard_lezardeur',
        'Lézard lézardeur : lézard dodu étalé sur une pierre chaude, lunettes de soleil en feuille et chapeau de paille, qui ronfle déjà alors que la lune se lève derrière lui.',
    ],
    [
        'sa_tetard_glouton',
        "Têtard glouton : gros têtard joufflu qui engloutit une mouche entière, la queue frétillante, entouré d'autres têtards qui l'encouragent en faisant des bulles.",
    ],
    [
        'sa_sangsue',
        "Sangsue du marais : sangsue grasse à grands yeux innocents collée au mollet d'un chevalier qui sautille en hurlant, elle fait un clin d'œil au spectateur.",
    ],
    [
        'sa_bebe_tortue',
        "Bébé tortue : minuscule tortue qui sort à peine de sa coquille d'œuf, un morceau de coquille sur la tête comme un casque, qui barre le passage en écartant ses petites pattes.",
    ],
    [
        'sa_s_gobe_mouche',
        "Gobe-mouche (sort) : immense langue de lézard qui jaillit d'un buisson et gifle un ennemi au passage, une mouche verdâtre collée au bout, l'ennemi devient tout vert.",
    ],
    [
        'sa_s_rosee',
        "Rosée du matin (sort) : grosses gouttes de rosée qui tombent d'une feuille de nénuphar sur un lézard blessé au lever du soleil, il sourit, ses pansements s'envolent.",
    ],
    [
        'sa_cameleon_farceur',
        "Caméléon farceur : caméléon à rayures arc-en-ciel qui chante une berceuse en jouant du ukulélé à un ogre qui s'endort, puis file en courant sur la pointe des pieds.",
    ],
    [
        'sa_crocodileau_turbulent',
        'Crocodileau turbulent : bébé crocodile encore en couche-culotte de feuilles qui fonce tête la première en mordant tout, des dents de lait qui volent partout.',
    ],
    [
        'sa_grenouille_pluie',
        "Grenouille de pluie : grenouille ronde sous un parapluie en feuille de bananier, qui danse sous l'averse nocturne, des gouttes rebondissent sur sa tête.",
    ],
    [
        'sa_cracheur_bulles',
        "Cracheur de bulles : lézard qui souffle d'énormes bulles vertes depuis la 2e ligne, une bulle a emprisonné un casque d'orc qui flotte dedans.",
    ],
    [
        'sa_couveuse',
        "Couveuse distraite : lézarde en bigoudis qui lit un roman en couvant distraitement un gros œuf de crocodile, sans voir qu'il commence à se fendiller sous elle.",
    ],
    [
        'sa_tortue_vases',
        'Tortue des vases : tortue couverte de boue séchée comme une armure de terre cuite, seuls ses yeux méfiants dépassent, une grenouille fait la sieste sur sa carapace.',
    ],
    [
        'sa_chaman_crapaud',
        "Chaman-crapaud : vieux crapaud verruqueux coiffé d'un crâne de poisson qui agite un hochet de coquillages au-dessus d'un petit cœur lumineux, sa langue pend de concentration.",
    ],
    [
        'sa_ronfleur_berges',
        "Ronfleur des berges : gros lézard vautré sur la berge, ventre à l'air, qui ronfle si fort que les roseaux se couchent, il gonfle à vue d'œil sous le soleil.",
    ],
    [
        'sa_s_bave_collante',
        'Bave collante (sort) : énorme filet de bave gluante qui colle un guerrier au sol, ses bras tout englués, ses paupières qui tombent de sommeil.',
    ],
    [
        'sa_s_coup_langue',
        "Coup de langue (sort) : lézard qui fouette un ennemi d'un grand coup de langue rose, l'ennemi tourne sur lui-même comme une toupie, le lézard se lèche les babines.",
    ],
    [
        'sa_s_ponte_express',
        "Ponte express (sort) : deux têtards qui jaillissent d'une grappe d'œufs comme des bouchons de champagne, une lézarde sage-femme chronomètre avec un sablier.",
    ],
    [
        'sa_pecheur_harpon',
        "Pêcheur au harpon : lézard en ciré jaune debout dans une pirogue qui lance un harpon, il a raté le poisson et embroché le bouclier d'un chevalier.",
    ],
    [
        'sa_grenouille_tonnerre',
        'Grenouille-tonnerre : grosse grenouille bleue qui bondit au milieu des éclairs, crête électrique dressée, elle atterrit en faisant « BOUM » sur un pauvre gobelin.',
    ],
    [
        'sa_chamane_averses',
        'Chamane des averses : chamane lézarde à coiffe de plumes de héron qui danse en tirant sur des nuages comme des cerfs-volants, la pluie tombe sur ses camarades ravis.',
    ],
    [
        'sa_croco_nourrice',
        "Croco nourrice : grosse croco en tablier à fleurs qui donne le biberon à trois crocodileaux, l'un d'eux lui mord le nez, elle sourit quand même.",
    ],
    [
        'sa_iguane_crete_fer',
        "Iguane à crête de fer : iguane trapu dont la crête est une rangée de lames de fer rouillées, planté en travers d'un pont de lianes, bras croisés.",
    ],
    [
        'sa_ronfleuse_bayou',
        "Ronfleuse du bayou : énorme lézarde en bonnet de nuit qui dort dans un hamac de lianes au-dessus du bayou, le hamac plie dangereusement vers l'eau.",
    ],
    [
        'sa_vipere_cils',
        'Vipère à cils : vipère jaune aux longs cils maquillés qui fait les yeux doux à un chevalier, crocs dégoulinants de venin cachés derrière un éventail.',
    ],
    [
        'sa_mama_gloups',
        'Mama Gloups, reine des têtards : immense grenouille maternelle couronnée de nénuphars, assise dans une mare comme dans un bain, des dizaines de têtards accrochés à elle qui crient « Maman ! ».',
    ],
    [
        'sa_s_crue',
        'Crue du marais (sort) : vague de boue verte qui déferle sur le camp ennemi, des orcs emportés sur des tonneaux, un lézard fait du surf dessus.',
    ],
    [
        'sa_s_ecailles_dorees',
        "Écailles dorées (sort) : lézard maigrichon dont les écailles se changent une à une en pièces d'or étincelantes, il gonfle les muscles devant un miroir.",
    ],
    [
        'sa_alligator_videur',
        "Alligator videur : alligator baraqué en débardeur noir et lunettes de soleil, bras croisés devant une hutte de roseaux, qui refuse l'entrée à un gobelin vexé.",
    ],
    [
        'sa_cracheur_deux_gosiers',
        'Cracheur à deux gosiers : lézard à deux gorges gonflées comme des ballons qui crache un jet vert et un jet jaune en même temps, il louche dans deux directions.',
    ],
    [
        'sa_sorciere_tourbe',
        'Sorcière de la tourbe : vieille sorcière lézarde au chapeau pointu en mousse qui touille un chaudron de tourbe fumante, une fumée verte endort et empoisonne un orc.',
    ],
    [
        'sa_tortue_tambour',
        'Tortue à tambour : tortue qui tape sur sa propre carapace comme sur un tambour de guerre, les lézards voisins brandissent leurs lances en rythme.',
    ],
    [
        'sa_lezard_lanterne',
        "Lézard-lanterne : lézard au ventre lumineux comme une lanterne qui éclaire le marais de nuit, des papillons de nuit tournent autour de lui, il a l'air un peu gêné.",
    ],
    [
        'sa_croco_bouee',
        'Croco en bouée : gros crocodile qui flotte endormi dans une bouée en forme de canard, un cocktail de nénuphar posé sur le ventre, il dérive vers les ennemis.',
    ],
    [
        'sa_matrone_nids',
        'Matrone des nids : vieille croco à lunettes et châle qui veille sur une rangée de nids numérotés, elle range un œuf de plus dans un panier en osier.',
    ],
    [
        'sa_zazou',
        "Zazou, le Caméléon fantôme : caméléon presque transparent dont on ne voit que le sourire et les yeux, qui surgit derrière un chevalier et lui tapote l'épaule, le chevalier sursaute.",
    ],
    [
        'sa_s_sieste_generale',
        "Sieste générale (sort) : grand gong de bronze frappé par un lézard en pyjama, toute l'armée ennemie s'effondre en ronflant, des oreillers tombent du ciel.",
    ],
    [
        'sa_s_morsure_crepuscule',
        "Morsure du crépuscule (sort) : mâchoire de crocodile violette qui surgit de l'eau au coucher du soleil et croque le bouclier d'un orc qui en lâche son épée.",
    ],
    [
        'sa_caiman_passeur',
        'Caïman passeur : caïman à casquette de batelier qui transporte des passagers sur son dos à travers le marais, un crocodileau joue au capitaine sur son museau.',
    ],
    [
        'sa_cracheur_pluie',
        "Cracheur en pluie : lézard perché en haut d'un arbre qui crache vers le ciel, une pluie de gouttes vertes retombe sur toute l'armée ennemie qui ouvre des parapluies.",
    ],
    [
        'sa_tortue_ilot',
        "Tortue-îlot : tortue si grande qu'un palmier, un hamac et une cabane poussent sur sa carapace, des lézards en vacances y prennent le soleil.",
    ],
    [
        'sa_varan_lutteur',
        'Varan lutteur : varan musclé en slip de lutteur et ceinture de champion qui fait une prise à un troll, la langue tirée, sous un soleil éclatant.',
    ],
    [
        'sa_bouldo',
        "Bouldo, l'Ermite des tourbières : vieille tortue ermite à longue barbe de mousse et lanterne à la main, dans la moitié haute de l'image, assise au sommet d'un tertre de tourbe fumante ; autour d'elle une tourbière brumeuse au crépuscule, des feux follets, des lézards pèlerins qui gravissent le chemin pour lui demander conseil.",
    ],
    [
        'sa_s_mousson',
        'Mousson (sort) : nuages énormes qui crèvent au-dessus du marais, une pluie tiède et dorée tombe sur tout un clan de lézards qui dansent, langue tendue pour boire.',
    ],
    [
        'sa_megadile',
        'Mégadile : crocodile gigantesque endormi dans la vase, si grand que son dos est pris pour une colline, des lézards y ont planté un panneau « Ne pas réveiller ».',
    ],
    [
        'sa_tlaloka',
        "Tlaloka, Mère des Pluies : grande chamane lézarde en manteau de plumes bleues et masque de jade, dans la moitié haute de l'image, debout sur un rocher, bras levés vers un ciel d'orage d'où tombe une pluie dorée ; en bas, le marais reverdit, les nénuphars fleurissent et tout un peuple de lézards danse sous l'averse.",
    ],
    [
        'sa_gromph',
        "Gromph, le Crapaud-Montagne : crapaud colossal couvert de mousse, de rochers et de cascades, dans la moitié haute de l'image, assis comme une montagne au milieu du marais, bouche entrouverte d'où sautent des grenouilles bleues venimeuses ; en bas, des villages sur pilotis et des pirogues minuscules au soleil couchant.",
    ],
    [
        'sa_s_maree_tetards',
        'Marée de têtards (sort) : immense vague faite de centaines de têtards qui déferle sur le champ de bataille, les lézards surfent dessus en brandissant leurs lances.',
    ],
    [
        'sa_ombok',
        "Ombok, le Dieu-Crocodile : dieu crocodile titanesque à couronne de pierre et collier d'or, dans la moitié haute de l'image, qui émerge d'un fleuve brumeux, les yeux mi-clos comme s'il se réveillait, des temples en ruines sur ses épaules ; en bas, des lézards minuscules se prosternent sur les marches d'une pyramide avec des offrandes de poissons.",
    ],
];
