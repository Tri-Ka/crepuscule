// ORCS — extension « 4 » (47 cartes à débloquer dans les packs). Même barème que src/cards/orcs.ts.
// Thèmes : la horde fait le ménage à sa façon (brute qui balance l'ennemi par-dessus son épaule, ogre qui souffle,
// chamane qui chasse à coups de bâton, gobelin chapardeur qui déchire les cartes), loups et wargs, gobelins en
// pagaille, rage quand le Cœur est bas, lanceurs et chamans à distance, quelques gros dos en Rempart.

import { atk, builder, hp } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';

/** Noms anglais (ids complets). Déclarés avant les cartes : le builder les lit à la construction. */
export const NAMES_EN_ORCS4: Record<string, string> = {
    o_morveux: 'Snotty Goblin',
    o_marcassin: 'Ornery Piglet',
    o_cracheur: 'Phlegm Spitter',
    o_totem_crane: 'Little Skull Totem',
    o_s_grognement: 'Menacing Growl',
    o_chapardeur: 'Goblin Pilferer',
    o_cogneur: 'Tavern Brawler',
    o_mere_louve: 'Mother Wolf',
    o_pavois: 'Bone Shieldbearer',
    o_jeteur_bouses: 'Dung Flinger',
    o_enragee_borgne: 'One-Eyed Berserker',
    o_molosse: 'Skull-Collar Hound',
    o_s_par_dessus: 'Over the Shoulder',
    o_s_ragout: 'Dubious Stew',
    o_s_morsure: "Viper's Bite",
    o_cuistot: 'Horde Cook',
    o_archer_os: 'Bonebow Archer',
    o_goinfre: 'Greedy Ogreling',
    o_vieux_loup: 'Toothless Old Wolf',
    o_chamane_champignons: 'Mushroom Shaman',
    o_guetteuse: "Crow's Nest Lookout",
    o_crapaudiere: 'Toad Breeder',
    o_snik: 'Snik, King of Pilferers',
    o_s_baston: 'Free-for-All Brawl',
    o_s_festin: 'Horde Feast',
    o_s_chasse_meute: 'Pack Hunt',
    o_ogre_souffleur: 'Gusting Ogre',
    o_brute_tatouee: 'Tattooed Brute',
    o_chevaucheuse: 'Warg Rider',
    o_lanceur_rochers: 'Boulder Thrower',
    o_chamane_braises: 'Ember Shaman',
    o_porte_etendard: 'Horde Standard-Bearer',
    o_egorgeur: 'Swamp Cutthroat',
    o_mogra: 'Mogra Two-Clubs',
    o_s_fosse: 'Spike Pit',
    o_s_hurlement: 'Howl of the Horde',
    o_belier: 'Battering Brute',
    o_chef_pillards: 'Raider Captain',
    o_ours: 'War Bear',
    o_mere_baton: 'Mother Stick, Shaman',
    o_vashka: 'Vashka, Queen of Wargs',
    o_s_pluie_haches: 'Rain of Axes',
    o_bouldok: 'Bouldok, the Cave Colossus',
    o_borgnak: 'Borgnak Eats-It-All',
    o_zarakh: 'Zarakh, Warlord of the Great Horde',
    o_grakka: 'Grakka, the Golden Jaw',
    o_zlik: 'Zlik, the Gold-Stuffed Goblin',
};
Object.assign(NAMES_EN, NAMES_EN_ORCS4);

const { creature: c, spell: s, sid } = builder('orcs');

export const ORCS4 = [
    // ----- 1 -----
    c('morveux', 'Gobelin morveux', 1, 1, 1, { tags: ['gobelin'], onDeath: [{ t: 'hitEnemy', n: 1 }] }),
    c('marcassin', 'Marcassin teigneux', 1, 1, 1, { tags: ['bete'], kw: ['perforant'] }),
    c('cracheur', 'Cracheur de glaires', 1, 1, 1, { tags: ['gobelin', 'lanceur'], scaling: [hp(1, { c: 'back' })] }),
    c('totem_crane', 'Petit totem de crâne', 1, 0, 3, { tags: ['chaman'], scaling: [atk(1, { c: 'dead' })] }),
    s('grognement', 'Grognement menaçant', 1, 'enemy', [{ t: 'weakenTarget', atk: 2 }]),

    // ----- 2 -----
    // gobelin chapardeur : fauche la carte que l'adversaire vient de piocher
    c('chapardeur', 'Gobelin chapardeur', 2, 1, 2, { tags: ['gobelin'], onPlay: [{ t: 'discardEnemy', n: 1 }] }),
    c('cogneur', 'Cogneur de taverne', 2, 3, 2, { tags: ['grunt'] }),
    c('mere_louve', 'Mère louve', 2, 1, 1, { tags: ['bete'], onDeath: [{ t: 'summon', id: sid('louveteau'), n: 1 }] }),
    c('pavois', 'Porte-pavois en os', 2, 1, 3, { tags: ['grunt'], kw: ['rempart'] }),
    c('jeteur_bouses', 'Jeteur de bouses', 2, 1, 2, { tags: ['gobelin', 'lanceur'], onPlay: [{ t: 'poisonEnemy' }] }),
    c('enragee_borgne', 'Enragée borgne', 2, 2, 1, {
        tags: ['grunt'],
        kw: ['raid'],
        scaling: [atk(1, { c: 'heartLE', n: 3 })],
    }),
    c('molosse', 'Molosse à collier de crânes', 2, 2, 1, {
        tags: ['bete'],
        scaling: [atk(1, { c: 'allyTag', tag: 'bete' }), hp(1, { c: 'night' })],
    }),
    // la brute attrape l'ennemi et le balance par-dessus son épaule
    s('par_dessus', "Par-dessus l'épaule", 2, 'enemy', [{ t: 'bounceTarget' }]),
    s('ragout', 'Ragoût douteux', 2, 'ally', [
        { t: 'healTarget', n: 2 },
        { t: 'buffTarget', atk: 1, hp: 1 },
    ]),
    s('morsure', 'Morsure de vipère', 2, 'enemy', [{ t: 'hitTarget', n: 1 }, { t: 'poisonTarget' }]),

    // ----- 3 -----
    c('cuistot', 'Cuistot de la horde', 3, 2, 2, { tags: ['grunt'], onPlay: [{ t: 'buffAdjacent', atk: 1, hp: 1 }] }),
    c('archer_os', "Archère à l'arc d'os", 3, 3, 2, {
        tags: ['archer', 'grunt'],
        onPlay: [{ t: 'hitEnemy', n: 1 }],
        scaling: [hp(1, { c: 'back' })],
    }),
    c('goinfre', 'Ogrillon goinfre', 3, 3, 4, { tags: ['brute'] }),
    c('vieux_loup', 'Vieux loup édenté', 3, 2, 4, { tags: ['bete'], kw: ['rempart'] }),
    c('chamane_champignons', 'Chamane aux champignons', 3, 2, 3, { tags: ['chaman'], onPlay: [{ t: 'sleepEnemy' }] }),
    c('guetteuse', 'Guetteuse du nid de corbeau', 3, 2, 2, {
        tags: ['archer', 'gobelin'],
        onPlay: [{ t: 'hitEnemy', n: 2 }],
        scaling: [atk(1, { c: 'back' })],
    }),
    c('crapaudiere', 'Éleveuse de crapauds', 3, 2, 2, { tags: ['grunt'], kw: ['venin'] }),
    c('snik', 'Snik, roi des chapardeurs', 3, 2, 3, { tags: ['gobelin'], kw: ['raid'], onPlay: [{ t: 'draw', n: 1 }] }),
    s('baston', 'Baston générale', 3, 'none', [
        { t: 'hitAllEnemies', n: 1 },
        { t: 'buffAllies', atk: 1, hp: 0 },
    ]),
    s('festin', 'Festin de la horde', 3, 'none', [
        { t: 'buffAllies', atk: 0, hp: 2 },
        { t: 'draw', n: 1 },
    ]),
    s('chasse_meute', 'Chasse en meute', 3, 'none', [{ t: 'summon', id: sid('louveteau'), n: 2 }]),

    // ----- 4 -----
    // l'ogre prend une grande inspiration et souffle l'ennemi le plus costaud hors du plateau
    c('ogre_souffleur', 'Ogre souffleur', 4, 3, 3, { tags: ['brute'], onPlay: [{ t: 'bounceEnemy' }] }),
    c('brute_tatouee', 'Brute tatouée', 4, 4, 4, { tags: ['brute'], scaling: [atk(1, { c: 'heartLE', n: 5 })] }),
    c('chevaucheuse', 'Chevaucheuse de warg', 4, 4, 3, { tags: ['bete'], kw: ['raid'] }),
    c('lanceur_rochers', 'Lanceur de rochers', 4, 3, 3, {
        tags: ['brute', 'lanceur'],
        onPlay: [{ t: 'hitEnemy', n: 2 }],
        scaling: [hp(1, { c: 'back' })],
    }),
    c('chamane_braises', 'Chamane des braises', 4, 3, 3, {
        tags: ['chaman'],
        onPlay: [{ t: 'hitAllEnemies', n: 1 }],
        scaling: [hp(1, { c: 'back' })],
    }),
    c('porte_etendard', 'Porte-étendard de la horde', 4, 3, 4, {
        tags: ['grunt'],
        onPlay: [{ t: 'buffAllies', atk: 1, hp: 0 }],
    }),
    c('egorgeur', 'Égorgeur des marais', 4, 3, 3, { tags: ['gobelin'], kw: ['venin'] }),
    c('mogra', 'Mogra Deux-Gourdins', 4, 4, 4, { tags: ['brute'], kw: ['perforant'], onPlay: [{ t: 'sleepEnemy' }] }),
    s('fosse', 'Fosse à pieux', 4, 'enemy', [{ t: 'hitTarget', n: 5 }]),
    s('hurlement', 'Hurlement de la horde', 4, 'none', [{ t: 'sleepAllEnemies' }]),

    // ----- 5 -----
    c('belier', 'Brute-bélier', 5, 5, 4, { tags: ['brute'], kw: ['perforant'] }),
    c('chef_pillards', 'Chef des pillards', 5, 4, 4, {
        tags: ['grunt'],
        kw: ['raid'],
        onPlay: [{ t: 'summon', id: sid('gobelin'), n: 1 }],
    }),
    c('ours', 'Ours de guerre', 5, 6, 4, { tags: ['bete'], kw: ['raid'] }),
    // la chamane chasse à coups de bâton toute la piétaille ennemie
    c('mere_baton', 'Mère Bâton, la chamane', 5, 4, 4, {
        tags: ['chaman'],
        onPlay: [{ t: 'bounceAllEnemies', maxCost: 2 }],
    }),
    c('vashka', 'Vashka, reine des wargs', 5, 4, 4, {
        tags: ['bete'],
        kw: ['raid'],
        onPlay: [{ t: 'summon', id: sid('louveteau'), n: 1 }],
    }),
    s('pluie_haches', 'Pluie de haches', 6, 'none', [
        { t: 'hitAllEnemies', n: 2 },
        { t: 'hurtHeart', n: 1 },
    ]),

    // ----- 6 -----
    c('bouldok', 'Bouldok, le Colosse des cavernes', 6, 6, 7, { tags: ['brute'], kw: ['rempart'] }),
    c('borgnak', 'Borgnak Mange-Tout', 6, 6, 6, { tags: ['brute'], onPlay: [{ t: 'hitEnemy', n: 3 }] }),
    c('zarakh', 'Zarakh, chef de la Grande Horde', 6, 5, 5, {
        tags: ['grunt'],
        onPlay: [
            { t: 'buffAllies', atk: 1, hp: 1 },
            { t: 'summon', id: sid('gobelin'), n: 1 },
        ],
    }),
    c('grakka', "Grakka, la Mâchoire d'or", 6, 6, 6, {
        tags: ['bete'],
        kw: ['perforant'],
        onPlay: [{ t: 'hitEnemy', n: 2 }],
    }),
    c('zlik', "Zlik, le Gobelin cousu d'or", 6, 4, 4, {
        tags: ['gobelin'],
        onPlay: [
            { t: 'summon', id: sid('gobelin'), n: 3 },
            { t: 'draw', n: 1 },
        ],
    }),
];

/** Raretés (les absentes sont classiques). */
export const RARITY_ORCS4: Record<string, 'rare' | 'legendaire'> = {
    o_totem_crane: 'rare',
    o_enragee_borgne: 'rare',
    o_molosse: 'rare',
    o_s_morsure: 'rare',
    o_chamane_champignons: 'rare',
    o_guetteuse: 'rare',
    o_crapaudiere: 'rare',
    o_s_chasse_meute: 'rare',
    o_ogre_souffleur: 'rare',
    o_chevaucheuse: 'rare',
    o_chamane_braises: 'rare',
    o_porte_etendard: 'rare',
    o_egorgeur: 'rare',
    o_s_hurlement: 'rare',
    o_ours: 'rare',
    o_s_pluie_haches: 'rare',
    o_snik: 'legendaire',
    o_mogra: 'legendaire',
    o_mere_baton: 'legendaire',
    o_bouldok: 'legendaire',
    o_borgnak: 'legendaire',
    o_vashka: 'legendaire',
    o_zarakh: 'legendaire',
    o_grakka: 'legendaire',
    o_zlik: 'legendaire',
};

/** Légendaires au design pleine illustration (les cartes d'or en font aussi partie). */
export const FULL_ART_ORCS4 = new Set<string>(['o_vashka', 'o_zarakh', 'o_grakka', 'o_zlik']);
/** Cartes d'or : illustration gravée dorée. */
export const FULL_GOLD_ORCS4 = new Set<string>(['o_grakka', 'o_zlik']);

/** Réactions au cycle Jour / Nuit (cartes sans effet de cycle propre), voir src/cards/cycle.ts. */
export const CYCLE_ORCS4: Record<string, ['atk' | 'hp', number, 'day' | 'night']> = {
    o_cogneur: ['atk', 1, 'night'], // la bagarre de taverne, c'est après la fermeture
    o_goinfre: ['atk', -1, 'day'], // digère au soleil après le repas de midi
    o_chevaucheuse: ['atk', 1, 'night'], // les wargs chassent sous la lune
};

/** Description de l'illustration (style cartoon comique, voir art/prompts/cartes.mjs). */
export const ART_ORCS4: [string, string][] = [
    [
        'o_morveux',
        "Gobelin morveux : petit gobelin enrhumé à l'énorme nez rouge qui coule, il éternue si fort qu'une goutte de morve file comme un projectile vers un soldat humain dégoûté.",
    ],
    [
        'o_marcassin',
        'Marcassin teigneux : minuscule marcassin rayé, sourcils froncés, qui charge tête baissée et défonce une palissade en bois, un orc stupéfait derrière.',
    ],
    [
        'o_cracheur',
        'Cracheur de glaires : gobelin aux joues gonflées perché sur un tonneau qui crache un gros glaviot vert en cloche, un soldat humain lève son bouclier trop tard.',
    ],
    [
        'o_totem_crane',
        "Petit totem de crâne : petit poteau de bois surmonté d'un crâne d'orc souriant avec des plumes, deux bougies dans les orbites, des pièces et os déposés en offrande à ses pieds.",
    ],
    [
        'o_s_grognement',
        "Grognement menaçant (sort) : gros visage d'orc qui grogne en montrant ses défenses, un chevalier humain en face lâche son épée et tremble, les genoux qui s'entrechoquent.",
    ],
    [
        'o_chapardeur',
        "Gobelin chapardeur : gobelin filou qui arrache une carte des mains d'un mage humain et la déchire en deux en tirant la langue, morceaux de papier qui volent.",
    ],
    [
        'o_cogneur',
        "Cogneur de taverne : orc trapu en tablier de cuir, une chope dans une main et un tabouret cassé dans l'autre, chaises renversées autour, une lanterne de nuit au mur.",
    ],
    [
        'o_mere_louve',
        'Mère louve : grande louve grise couchée qui veille sur une portée de louveteaux qui lui mordillent les oreilles et la queue, regard fatigué mais tendre.',
    ],
    [
        'o_pavois',
        "Porte-pavois en os : orc maigrichon caché derrière un énorme bouclier fait d'une omoplate de mammouth, seuls ses pieds et le bout de son nez dépassent, flèches plantées dans le bouclier.",
    ],
    [
        'o_jeteur_bouses',
        "Jeteur de bouses : gobelin qui se bouche le nez d'une main et lance de l'autre une bouse fumante et verdâtre, des mouches tournent autour, un chevalier recule horrifié.",
    ],
    [
        'o_enragee_borgne',
        'Enragée borgne : orque à cache-œil et tresses rousses qui hurle en courant, deux haches levées, veines gonflées sur le front, de la vapeur lui sort des oreilles.',
    ],
    [
        'o_molosse',
        "Molosse à collier de crânes : gros chien de guerre gris-vert baveux portant un collier de petits crânes qui s'entrechoquent, qui remue la queue en rapportant un casque humain.",
    ],
    [
        'o_s_par_dessus',
        "Par-dessus l'épaule (sort) : brute orc musclée qui attrape un chevalier humain par la ceinture et le balance par-dessus son épaule, le chevalier vole en agitant les bras vers l'horizon.",
    ],
    [
        'o_s_ragout',
        "Ragoût douteux (sort) : orc cuistot qui tend une louche de ragoût gris où flotte une botte, un guerrier orc goûte et ses muscles gonflent d'un coup, regard surpris.",
    ],
    [
        'o_s_morsure',
        "Morsure de vipère (sort) : vipère verte qui jaillit d'un buisson et mord le mollet d'un soldat humain qui saute en l'air, la jambe qui vire au vert.",
    ],
    [
        'o_cuistot',
        'Cuistot de la horde : gros orc à toque en peau de bête qui touille une marmite géante, deux guerriers orcs de chaque côté tendent leurs gamelles en salivant.',
    ],
    [
        'o_archer_os',
        "Archère à l'arc d'os : orque concentrée qui tire la langue en visant avec un grand arc fait de côtes de mammouth, une flèche plantée dans une pomme sur la tête d'un gobelin terrifié.",
    ],
    [
        'o_goinfre',
        'Ogrillon goinfre : jeune ogre joufflu assis qui dévore un jambon entier, des miettes partout, ventre qui déborde de sa ceinture, une serviette à carreaux nouée au cou.',
    ],
    [
        'o_vieux_loup',
        "Vieux loup édenté : vieux loup gris à barbiche blanche, couché en travers d'un pont pour bloquer le passage, qui montre fièrement ses gencives sans dents à un soldat qui hésite.",
    ],
    [
        'o_chamane_champignons',
        "Chamane aux champignons : chamane orc aux yeux en spirale coiffée d'un énorme champignon à pois, qui souffle des spores roses qui endorment un ennemi ronflant.",
    ],
    [
        'o_guetteuse',
        "Guetteuse du nid de corbeau : gobeline perchée tout en haut d'un mât branlant, une longue-vue dans une main et un arc dans l'autre, un corbeau lui vole son chapeau.",
    ],
    [
        'o_crapaudiere',
        "Éleveuse de crapauds : orque en tablier qui berce un gros crapaud pustuleux comme un bébé, d'autres crapauds venimeux dans des paniers autour d'elle, l'un d'eux bave du venin vert.",
    ],
    [
        'o_snik',
        "Snik, roi des chapardeurs : gobelin légendaire coiffé d'une couronne volée trop grande, assis sur un tas de butin, des bourses et des cartes plein les poches, sourire en coin.",
    ],
    [
        'o_s_baston',
        "Baston générale (sort) : immense nuage de poussière d'où sortent des bras, des jambes, des étoiles et des casques, des orcs hilares au milieu d'une mêlée avec des soldats humains.",
    ],
    [
        'o_s_festin',
        "Festin de la horde (sort) : longue table de banquet chargée de cuissots et de chopes, des orcs qui festoient en chantant, l'un d'eux qui rote et fait trembler les bougies.",
    ],
    [
        'o_s_chasse_meute',
        "Chasse en meute (sort) : deux louveteaux surexcités qui jaillissent d'un buisson en trébuchant l'un sur l'autre, langues pendantes, sous la lune, à la poursuite d'un lapin.",
    ],
    [
        'o_ogre_souffleur',
        "Ogre souffleur : ogre gris-vert aux joues gonflées comme des ballons qui souffle de toutes ses forces, un soldat humain s'envole cul par-dessus tête avec son bouclier comme un cerf-volant.",
    ],
    [
        'o_brute_tatouee',
        "Brute tatouée : énorme orc couvert de tatouages tribaux, dont un cœur avec « MAMAN » sur le biceps, qui fait rouler ses muscles en serrant les poings, l'air de plus en plus fâché.",
    ],
    [
        'o_chevaucheuse',
        'Chevaucheuse de warg : orque qui galope sur un warg noir aux crocs énormes sous la pleine lune, lance pointée en avant, ses tresses qui flottent au vent.',
    ],
    [
        'o_lanceur_rochers',
        "Lanceur de rochers : brute orc qui soulève au-dessus de sa tête un rocher plus gros que lui, prêt à le lancer, ses jambes qui tremblent sous l'effort, langue tirée.",
    ],
    [
        'o_chamane_braises',
        'Chamane des braises : chamane orc ventru à collier de dents qui agite un bâton fumant, une pluie de braises tombe sur des soldats humains qui sautillent en se tenant les fesses.',
    ],
    [
        'o_porte_etendard',
        'Porte-étendard de la horde : orc fier qui brandit un grand étendard en peau à tête de loup peinte, il gonfle le torse, des orcs derrière lui lèvent leurs haches en hurlant.',
    ],
    [
        'o_egorgeur',
        "Égorgeur des marais : gobelin sournois qui sort de l'eau d'un marais, un couteau dégoulinant de venin vert entre les dents, une grenouille sur la tête en guise de camouflage.",
    ],
    [
        'o_mogra',
        'Mogra Deux-Gourdins : orque légendaire massive qui fait tournoyer un gourdin dans chaque main comme des moulinets, un chevalier humain assommé à ses pieds avec des oiseaux qui tournent.',
    ],
    [
        'o_s_fosse',
        "Fosse à pieux (sort) : chevalier humain qui marche sur un tapis de feuilles et tombe dans une fosse hérissée de pieux, son casque reste en l'air une seconde, gobelins hilares cachés au bord.",
    ],
    [
        'o_s_hurlement',
        "Hurlement de la horde (sort) : toute une horde d'orcs qui hurle en même temps, ondes de choc visibles, des soldats humains tombent assommés et endormis comme des quilles.",
    ],
    [
        'o_belier',
        'Brute-bélier : orc chauve au crâne bosselé qui fonce tête la première à travers une porte de château, échardes et boulons qui volent, un gardien humain écrasé derrière la porte.',
    ],
    [
        'o_chef_pillards',
        'Chef des pillards : chef orc à casque à cornes qui charge en brandissant une hache, un petit gobelin accroché à son dos qui porte le sac de butin plus gros que lui.',
    ],
    [
        'o_ours',
        "Ours de guerre : énorme ours brun en armure de cuir cloutée, monté par un orc minuscule qui tient les rênes et crie, l'ours rugit la gueule grande ouverte.",
    ],
    [
        'o_mere_baton',
        "Mère Bâton, la chamane : vieille chamane orc légendaire à chignon d'os et lunettes cassées qui chasse à grands coups de bâton une ribambelle de petits soldats humains qui fuient en pleurant.",
    ],
    [
        'o_vashka',
        'Vashka, reine des wargs (pleine illustration) : dans la moitié haute, une reine orque à la crinière sauvage et cape en fourrure, montée sur un warg colossal qui hurle, une meute de louveteaux à ses côtés ; décor de steppe rocheuse sous une immense pleine lune et des nuages déchirés, silhouettes de loups sur la crête au loin.',
    ],
    [
        'o_s_pluie_haches',
        "Pluie de haches (sort) : ciel rempli de haches qui tournoient en tombant, des soldats humains se cachent sous des marmites et des tonneaux, un orc sur une colline continue d'en lancer en riant.",
    ],
    [
        'o_bouldok',
        "Bouldok, le Colosse des cavernes : colosse orc gigantesque à la peau de pierre gris-vert couverte de mousse, adossé à l'entrée de sa caverne pour la boucher entièrement, un oiseau a fait son nid sur son crâne.",
    ],
    [
        'o_borgnak',
        'Borgnak Mange-Tout : ogre légendaire énorme à la bouche immense qui croque un chevalier humain entier en armure, seuls ses pieds dépassent, une serviette au cou et une fourchette géante à la main.',
    ],
    [
        'o_zarakh',
        "Zarakh, chef de la Grande Horde (pleine illustration) : dans la moitié haute, un seigneur de guerre orc en armure d'os et de fer, cape rouge déchirée, qui lève sa hache géante en hurlant debout sur un rocher ; décor d'une immense horde d'orcs, de gobelins et d'étendards qui déferle dans une plaine poussiéreuse au crépuscule, tambours et fumée.",
    ],
    [
        'o_grakka',
        "Grakka, la Mâchoire d'or : warg colossal en pleine charge, gueule grande ouverte montrant des crocs immenses, fourrure hérissée, une patte levée prête à écraser.",
    ],
    [
        'o_zlik',
        "Zlik, le Gobelin cousu d'or : vieux gobelin bedonnant assis sur un trône de coffres débordant de pièces, chaînes et bagues à tous les doigts, qui lance des pièces en l'air en ricanant, trois petits gobelins à ses pieds.",
    ],
];
