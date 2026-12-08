// ORCS — extension « 5 » (50 cartes à débloquer dans les packs). Même barème que src/cards/orcs.ts.
// Thèmes : forges et ferraille de la horde (Armure, forgerons qui aiguisent les voisins), arène et fosse aux
// gladiateurs (filets qui assomment, champions qui grossissent avec le nombre d'ennemis, bookmakers et paris),
// engins gobelins bricolés qui explosent à la mort (lanceurs, catapultes, rouleau compresseur), et caravane de
// la steppe (rhinos, mammouths caparaçonnés, cochon de bât, chameau grincheux).

import { atk, builder, hp } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';

/** Noms anglais (ids complets). Déclarés avant les cartes : le builder les lit à la construction. */
export const NAMES_EN_ORCS5: Record<string, string> = {
    o_meche_courte: 'Short-Fuse Goblin',
    o_gladiateur_novice: 'Pint-Sized Gladiator',
    o_cochon_bat: 'Pack Pig',
    o_casserole: 'Saucepan Goblin',
    o_s_coup_boule: 'Headbutt',
    o_souffleur_forge: 'Forge Bellows Orc',
    o_gladiatrice: 'Pit Gladiatrix',
    o_bebe_rhino: 'Baby Rhino',
    o_catapulte_poche: 'Pocket Catapulter',
    o_chameau: 'Grumpy Camel',
    o_parieur: 'Betting Goblin',
    o_porte_enclume: 'Anvil Lugger',
    o_s_aiguisage: 'Quick Sharpening',
    o_s_armure_ferraille: 'Scrap Armor',
    o_s_caillou_botte: 'Pebble in the Boot',
    o_forgeronne: 'Anvil Blacksmith',
    o_gladiateur_filet: 'Net Gladiator',
    o_champion_fosse: 'Pit Champion',
    o_laie: 'Armored Sow',
    o_bricoleur: 'Goblin Tinkerer',
    o_chamane_forges: 'Forge Shaman',
    o_bookmaker: 'Arena Bookie',
    o_gobelin_tonneau: 'Barrel Goblin',
    o_s_bombe: 'Fused Bomb',
    o_s_forge_guerre: 'War Forge',
    o_s_quitte_double: 'Double or Nothing',
    o_rhino: 'War Rhino',
    o_gladiateur_chaines: 'Chain Gladiator',
    o_crieur_arene: 'Arena Announcer',
    o_cuirassier: 'Rusty Cuirassier',
    o_catapulte: 'Goblin Catapult',
    o_contremaitre: 'Goblin Foreman',
    o_troll_fosse: 'Pit Troll',
    o_krull: 'Krull the Chainbreaker',
    o_s_fauves: 'Release the Beasts!',
    o_s_boulons: 'Hail of Bolts',
    o_mammouth_caparacon: 'Barded Mammoth',
    o_grand_champion: 'Grand Arena Champion',
    o_rouleau: 'Goblin Steamroller',
    o_ghazra: 'Ghazra, the Steelforge',
    o_chaman_tonnerre: 'Thunder Shaman',
    o_ogre_lutteur: 'Wrestling Ogre',
    o_s_feu_artifice: 'Goblin Fireworks',
    o_s_revanche: 'Rematch!',
    o_golem_ferraille: 'Scrap Golem',
    o_rrok: 'Rrok, the Thunder Rhino',
    o_gazbag: 'Gazbag, the Grand Tinkerer',
    o_ulgrom: 'Ulgrom the Undefeated',
    o_gromm: 'Gromm, the Steppe Mammoth',
    o_s_explosion_forge: 'Forge Blast',
};
Object.assign(NAMES_EN, NAMES_EN_ORCS5);

const { creature: c, spell: s, sid } = builder('orcs');

export const ORCS5 = [
    // ----- 1 -----
    // la mèche est très courte : le gobelin saute avec sa bombe et éclabousse tout le monde
    c('meche_courte', 'Gobelin à la mèche courte', 1, 1, 1, {
        tags: ['gobelin', 'lanceur'],
        onDeath: [{ t: 'hitAllEnemies', n: 1 }],
    }),
    c('gladiateur_novice', 'Gladiateur en culottes courtes', 1, 1, 1, {
        tags: ['grunt'],
        scaling: [atk(1, { c: 'heartLE', n: 4 })],
    }),
    c('cochon_bat', 'Cochon de bât', 1, 0, 2, { tags: ['bete'], onDeath: [{ t: 'draw', n: 1 }] }),
    c('casserole', 'Gobelin en casserole', 1, 1, 1, { tags: ['gobelin'], kw: ['armure'] }),
    s('coup_boule', 'Coup de boule', 1, 'enemy', [
        { t: 'hitTarget', n: 1 },
        { t: 'weakenTarget', atk: 1 },
    ]),

    // ----- 2 -----
    c('souffleur_forge', 'Souffleur de forge', 2, 2, 3, {
        tags: ['grunt'],
        onPlay: [{ t: 'buffAdjacent', atk: 1, hp: 0 }],
    }),
    // plus il y a de monde dans l'arène, plus elle se donne en spectacle
    c('gladiatrice', 'Gladiatrice de la fosse', 2, 2, 3, { tags: ['grunt'], scaling: [atk(1, { c: 'enemies' })] }),
    c('bebe_rhino', 'Bébé rhino', 2, 3, 2, { tags: ['bete'], kw: ['perforant'] }),
    c('catapulte_poche', 'Catapulteur de poche', 2, 1, 2, {
        tags: ['gobelin', 'lanceur'],
        onPlay: [{ t: 'hitEnemy', n: 1 }],
        scaling: [atk(1, { c: 'back' })],
    }),
    // le chameau crache au visage du plus costaud d'en face
    c('chameau', 'Chameau grincheux', 2, 2, 2, { tags: ['bete'], onPlay: [{ t: 'hitEnemy', n: 1 }] }),
    // le parieur a misé contre lui-même : s'il tombe, l'adversaire paie
    c('parieur', 'Gobelin parieur', 2, 2, 1, { tags: ['gobelin'], onDeath: [{ t: 'hurtHeart', n: 1 }] }),
    c('porte_enclume', 'Porte-enclume', 2, 1, 4, { tags: ['brute'], kw: ['rempart'] }),
    s('aiguisage', 'Aiguisage express', 2, 'ally', [
        { t: 'buffTarget', atk: 2, hp: 0 },
        { t: 'draw', n: 1 },
    ]),
    s('armure_ferraille', 'Armure de ferraille', 2, 'ally', [{ t: 'armorTarget' }, { t: 'buffTarget', atk: 0, hp: 2 }]),
    s('caillou_botte', 'Caillou dans la botte', 2, 'enemy', [{ t: 'weakenTarget', atk: 3 }]),

    // ----- 3 -----
    c('forgeronne', "Forgeronne à l'enclume", 3, 3, 3, { tags: ['grunt'], kw: ['armure'] }),
    c('gladiateur_filet', 'Gladiateur au filet', 3, 3, 4, { tags: ['grunt'], onPlay: [{ t: 'sleepEnemy' }] }),
    c('champion_fosse', 'Champion de la fosse', 3, 2, 3, {
        tags: ['grunt'],
        kw: ['raid'],
        scaling: [atk(1, { c: 'enemies' })],
    }),
    c('laie', 'Laie cuirassée', 3, 3, 3, { tags: ['bete'], kw: ['armure'] }),
    c('bricoleur', 'Bricoleur gobelin', 3, 2, 3, {
        tags: ['gobelin', 'lanceur'],
        onPlay: [{ t: 'hitEnemy', n: 1 }],
        onDeath: [{ t: 'hitEnemy', n: 2 }],
    }),
    c('chamane_forges', 'Chamane des forges', 3, 2, 3, {
        tags: ['chaman'],
        onPlay: [{ t: 'buffAllies', atk: 1, hp: 0 }],
        scaling: [hp(1, { c: 'back' })],
    }),
    // le bookmaker prend les paris à l'entrée et règle les dettes à la sortie
    c('bookmaker', "Bookmaker de l'arène", 3, 1, 1, {
        tags: ['gobelin'],
        onPlay: [{ t: 'draw', n: 1 }],
        onDeath: [{ t: 'hurtHeart', n: 1 }],
    }),
    c('gobelin_tonneau', 'Gobelin-tonneau', 3, 2, 3, {
        tags: ['gobelin'],
        kw: ['rempart'],
        onDeath: [{ t: 'hitAllEnemies', n: 1 }],
    }),
    s('bombe', 'Bombe à mèche', 3, 'none', [
        { t: 'hitAllEnemies', n: 1 },
        { t: 'hitEnemy', n: 2 },
    ]),
    s('forge_guerre', 'Forge de guerre', 3, 'none', [
        { t: 'buffAllies', atk: 1, hp: 1 },
        { t: 'draw', n: 1 },
    ]),
    s('quitte_double', 'Quitte ou double', 3, 'none', [{ t: 'draw', n: 2 }]),

    // ----- 4 -----
    c('rhino', 'Rhino de guerre', 4, 4, 5, { tags: ['bete'], kw: ['perforant'] }),
    c('gladiateur_chaines', 'Gladiateur aux chaînes', 4, 4, 4, { tags: ['grunt'], onPlay: [{ t: 'hitEnemy', n: 2 }] }),
    c('crieur_arene', "Crieur de l'arène", 4, 3, 3, { tags: ['grunt'], onPlay: [{ t: 'hurtHeart', n: 1 }] }),
    c('cuirassier', 'Cuirassier rouillé', 4, 3, 5, { tags: ['grunt'], kw: ['armure'] }),
    c('catapulte', 'Catapulte gobeline', 4, 3, 4, {
        tags: ['gobelin', 'lanceur'],
        onPlay: [{ t: 'hitAllEnemies', n: 1 }],
        scaling: [atk(1, { c: 'back' })],
    }),
    c('contremaitre', 'Contremaître gobelin', 4, 3, 3, {
        tags: ['gobelin'],
        onPlay: [{ t: 'summon', id: sid('gobelin'), n: 2 }],
    }),
    // le troll de la fosse fait la grasse matinée, mais il bouche l'entrée en ronflant
    c('troll_fosse', 'Troll de la fosse', 4, 7, 6, { tags: ['brute'], kw: ['rempart'], sleeps: 'day' }),
    c('krull', 'Krull, Briseur de chaînes', 4, 4, 4, {
        tags: ['grunt'],
        kw: ['raid'],
        scaling: [atk(1, { c: 'enemies' })],
    }),
    s('fauves', 'Lâchez les fauves !', 4, 'none', [
        { t: 'summon', id: sid('louveteau'), n: 2 },
        { t: 'buffAllies', atk: 1, hp: 0 },
    ]),
    s('boulons', 'Grêle de boulons', 4, 'none', [
        { t: 'hitAllEnemies', n: 1 },
        { t: 'hurtHeart', n: 1 },
    ]),

    // ----- 5 -----
    c('mammouth_caparacon', 'Mammouth caparaçonné', 5, 4, 6, { tags: ['bete'], kw: ['armure'] }),
    c('grand_champion', "Grand champion de l'arène", 5, 5, 4, { tags: ['grunt'], kw: ['raid', 'perforant'] }),
    c('rouleau', 'Rouleau compresseur gobelin', 5, 3, 6, {
        tags: ['gobelin'],
        kw: ['rempart'],
        onDeath: [{ t: 'hitAllEnemies', n: 1 }],
    }),
    c('ghazra', "Ghazra, la Forge-d'acier", 5, 4, 5, {
        tags: ['grunt'],
        kw: ['armure'],
        onPlay: [{ t: 'buffAllies', atk: 1, hp: 0 }],
    }),
    c('chaman_tonnerre', 'Chaman du tonnerre', 5, 3, 5, {
        tags: ['chaman'],
        onPlay: [
            { t: 'hitEnemy', n: 2 },
            { t: 'hitAllEnemies', n: 1 },
        ],
    }),
    c('ogre_lutteur', 'Ogre lutteur', 5, 5, 6, { tags: ['brute'], onPlay: [{ t: 'sleepEnemy' }] }),
    s('feu_artifice', "Feu d'artifice gobelin", 5, 'none', [
        { t: 'hitAllEnemies', n: 2 },
        { t: 'hitEnemy', n: 2 },
    ]),
    s('revanche', 'Revanche !', 5, 'none', [
        { t: 'reviveFromGrave', n: 1 },
        { t: 'buffAllies', atk: 1, hp: 0 },
    ]),

    // ----- 6 -----
    c('golem_ferraille', 'Golem de ferraille', 6, 5, 8, { tags: ['gobelin'], kw: ['armure'] }),
    c('rrok', 'Rrok, le Rhino-Tonnerre', 6, 6, 6, { tags: ['bete'], kw: ['raid', 'perforant'] }),
    c('gazbag', 'Gazbag, le Grand Bricoleur', 6, 4, 5, {
        tags: ['gobelin', 'lanceur'],
        onPlay: [
            { t: 'hitAllEnemies', n: 1 },
            { t: 'summon', id: sid('gobelin'), n: 2 },
        ],
    }),
    // le champion invaincu de l'arène : plus la foule d'ennemis est grande, plus il cogne
    c('ulgrom', "Ulgrom l'Invaincu", 6, 6, 6, { tags: ['grunt'], kw: ['raid'], scaling: [atk(1, { c: 'enemies' })] }),
    c('gromm', 'Gromm, le Mammouth des steppes', 6, 5, 7, { tags: ['bete'], kw: ['rempart', 'armure'] }),
    s('explosion_forge', 'Explosion de la forge', 6, 'none', [{ t: 'hitAllEnemies', n: 3 }]),
];

/** Raretés (les absentes sont classiques). */
export const RARITY_ORCS5: Record<string, 'rare' | 'legendaire'> = {
    o_gladiatrice: 'rare',
    o_parieur: 'rare',
    o_s_armure_ferraille: 'rare',
    o_champion_fosse: 'rare',
    o_chamane_forges: 'rare',
    o_bookmaker: 'rare',
    o_s_forge_guerre: 'rare',
    o_catapulte: 'rare',
    o_troll_fosse: 'rare',
    o_s_fauves: 'rare',
    o_mammouth_caparacon: 'rare',
    o_chaman_tonnerre: 'rare',
    o_s_feu_artifice: 'rare',
    o_golem_ferraille: 'rare',
    o_s_explosion_forge: 'rare',
    o_krull: 'legendaire',
    o_ghazra: 'legendaire',
    o_rrok: 'legendaire',
    o_gazbag: 'legendaire',
    o_ulgrom: 'legendaire',
    o_gromm: 'legendaire',
};

/** Légendaires au design pleine illustration (les cartes d'or en font aussi partie). */
export const FULL_ART_ORCS5 = new Set<string>(['o_rrok', 'o_ulgrom', 'o_gazbag', 'o_gromm']);
/** Cartes d'or : illustration gravée dorée. */
export const FULL_GOLD_ORCS5 = new Set<string>(['o_gazbag', 'o_gromm']);

/** Réactions au cycle Jour / Nuit (cartes sans effet de cycle propre), voir src/cards/cycle.ts. */
export const CYCLE_ORCS5: Record<string, ['atk' | 'hp', number, 'day' | 'night']> = {
    o_cochon_bat: ['hp', 1, 'day'], // trotte gaiement sur la piste tant qu'il fait clair
    o_chameau: ['hp', 1, 'day'], // bête de la steppe brûlante : le soleil ne lui fait rien
    o_parieur: ['atk', 1, 'night'], // les tripots de l'arène n'ouvrent qu'à la nuit tombée
    o_forgeronne: ['atk', 1, 'night'], // la forge rougeoie toute la nuit, le marteau ne s'arrête pas
    o_cuirassier: ['atk', -1, 'day'], // l'armure rouillée chauffe au soleil, il cuit dedans
    o_rhino: ['atk', -1, 'night'], // myope comme une taupe : dans le noir, il charge les arbres
    o_ogre_lutteur: ['atk', 1, 'night'], // les combats clandestins se tiennent à la lueur des torches
};

/** Description de l'illustration (style cartoon comique, voir art/prompts/cartes.mjs). */
export const ART_ORCS5: [string, string][] = [
    [
        'o_meche_courte',
        'Gobelin à la mèche courte : gobelin aux yeux exorbités qui serre contre lui une bombe ronde dont la mèche minuscule crépite déjà, ses sourcils roussis et ses oreilles qui fument.',
    ],
    [
        'o_gladiateur_novice',
        'Gladiateur en culottes courtes : tout petit orc dans un casque de gladiateur trop grand qui lui tombe sur les yeux, glaive en bois et bouclier en couvercle de marmite, qui bombe le torse.',
    ],
    [
        'o_cochon_bat',
        'Cochon de bât : petit cochon rose rebondi qui trotte joyeusement, chargé de sacs, de casseroles et de cartes qui dépassent des sacoches, une sacoche se déchire et laisse tomber une carte.',
    ],
    [
        'o_casserole',
        'Gobelin en casserole : gobelin maigrichon caparaçonné de casseroles, poêles et couvercles ficelés sur tout le corps, une passoire en guise de casque, une flèche rebondit sur son ventre en faisant « bong ».',
    ],
    [
        'o_s_coup_boule',
        "Coup de boule (sort) : orc au front bosselé qui donne un grand coup de tête dans le casque d'un chevalier humain, le casque se plie en accordéon, étoiles et petits oiseaux qui tournent.",
    ],
    [
        'o_souffleur_forge',
        'Souffleur de forge : jeune orc boutonneux en tablier de cuir trop grand qui actionne un énorme soufflet de forge, les flammes jaillissent et font rougir les haches de ses voisins, ses sourcils ont brûlé.',
    ],
    [
        'o_gladiatrice',
        "Gladiatrice de la fosse : orque musclée en armure de cuir cloutée, trident en main, qui salue une foule invisible d'un grand geste, des roses et des tomates lui tombent dessus.",
    ],
    [
        'o_bebe_rhino',
        "Bébé rhino : petit rhinocéros gris tout rond avec une minuscule corne qui fonce tête baissée et transperce un bouclier humain, l'air très fier de lui.",
    ],
    [
        'o_catapulte_poche',
        "Catapulteur de poche : gobelin qui tire sur une petite catapulte en bois grande comme un tabouret, un caillou s'envole et frappe un casque humain au loin avec un « tong ».",
    ],
    [
        'o_chameau',
        "Chameau grincheux : chameau à deux bosses à la lèvre pendante et au regard blasé, chargé de tapis et de jarres, qui crache un énorme glaviot en plein visage d'un chevalier humain, un orc caravanier hilare derrière.",
    ],
    [
        'o_parieur',
        "Gobelin parieur : gobelin en visière verte de croupier qui agite une poignée de tickets de paris et une bourse, les poches qui débordent de pièces, clin d'œil malin.",
    ],
    [
        'o_porte_enclume',
        'Porte-enclume : brute orc trapue qui porte une énorme enclume sur le dos, ses genoux plient sous le poids, elle la pose en travers du chemin pour bloquer le passage.',
    ],
    [
        'o_s_aiguisage',
        "Aiguisage express (sort) : orc qui pédale comme un fou sur une meule à aiguiser, une hache en étincelles qui en ressort si tranchante qu'elle coupe une mouche en deux.",
    ],
    [
        'o_s_armure_ferraille',
        'Armure de ferraille (sort) : deux gobelins qui clouent à toute vitesse des plaques de métal rouillé, une roue de charrette et un seau sur un guerrier orc qui lève les bras.',
    ],
    [
        'o_s_caillou_botte',
        "Caillou dans la botte (sort) : chevalier humain qui sautille sur un pied en grimaçant, la botte à la main, pendant qu'un gobelin ricane derrière un rocher avec un sac de cailloux.",
    ],
    [
        'o_forgeronne',
        "Forgeronne à l'enclume : orque costaude aux tresses relevées, marteau levé au-dessus d'une enclume, en armure de plaques qu'elle a forgée elle-même, une goutte de sueur qui grésille.",
    ],
    [
        'o_gladiateur_filet',
        'Gladiateur au filet : orc gladiateur qui fait tournoyer un grand filet de pêche au-dessus de sa tête, un soldat humain déjà empêtré dedans ronfle comme un bébé.',
    ],
    [
        'o_champion_fosse',
        'Champion de la fosse : orc balafré torse nu, ceinture de champion en or autour de la taille, qui saute dans une fosse de sable en hurlant, poings levés vers la foule.',
    ],
    [
        'o_laie',
        'Laie cuirassée : grosse laie poilue en armure de plaques boulonnées, défenses en avant, qui charge en faisant voler la poussière, trois marcassins casqués trottinent derrière.',
    ],
    [
        'o_bricoleur',
        "Bricoleur gobelin : gobelin à lunettes de soudeur et ceinture pleine d'outils qui lance une clé à molette vers un ennemi, une bombe artisanale coincée dans sa poche arrière.",
    ],
    [
        'o_chamane_forges',
        "Chamane des forges : chamane orc à collier d'écrous et de dents qui danse autour d'un brasier, des étincelles magiques rouges se posent sur les armes des guerriers voisins.",
    ],
    [
        'o_bookmaker',
        "Bookmaker de l'arène : gobelin bedonnant en gilet rayé et chapeau melon, debout sur une caisse, qui note des paris sur une ardoise, une foule de gobelins agite des pièces vers lui.",
    ],
    [
        'o_gobelin_tonneau',
        "Gobelin-tonneau : gobelin enfermé dans un tonneau de poudre d'où dépassent seulement ses bras, ses jambes et sa tête, une mèche dépasse du couvercle, il sourit nerveusement.",
    ],
    [
        'o_s_bombe',
        'Bombe à mèche (sort) : grosse bombe noire qui roule au milieu de soldats humains paniqués, la mèche qui crépite, un gobelin se bouche les oreilles au loin en riant.',
    ],
    [
        'o_s_forge_guerre',
        'Forge de guerre (sort) : grande forge orc en pleine activité, des armes rougeoyantes qui sortent du feu et volent vers une file de guerriers orcs qui les attrapent au vol.',
    ],
    [
        'o_s_quitte_double',
        'Quitte ou double (sort) : gobelin croupier qui lance deux dés en os sur une table de jeu, deux cartes jaillissent du paquet, un orc joueur qui retient son souffle.',
    ],
    [
        'o_rhino',
        'Rhino de guerre : énorme rhinocéros gris en armure de cuir et de fer, corne pointue cerclée de métal, monté par un orc minuscule qui hurle, qui défonce une palissade.',
    ],
    [
        'o_gladiateur_chaines',
        'Gladiateur aux chaînes : orc gladiateur aux bras enroulés de chaînes terminées par des boulets, qui en fait tournoyer une au-dessus de sa tête vers un ennemi qui plonge au sol.',
    ],
    [
        'o_crieur_arene',
        "Crieur de l'arène : orc ventru en toge de présentateur qui hurle dans un énorme porte-voix en corne, l'onde sonore fait trembler le château ennemi au loin.",
    ],
    [
        'o_cuirassier',
        "Cuirassier rouillé : orc dans une armure de plaques toute rouillée qui grince à chaque pas, des boulons qui tombent, une burette d'huile accrochée à la ceinture.",
    ],
    [
        'o_catapulte',
        'Catapulte gobeline : grande catapulte de bois rafistolée avec des cordes et des clous tordus, un gobelin assis dans la cuillère avec une pluie de cailloux, deux autres tirent sur le levier.',
    ],
    [
        'o_contremaitre',
        'Contremaître gobelin : gobelin à casque de chantier et sifflet qui pointe du doigt en braillant des ordres, deux petits gobelins ouvriers accourent avec pelle et brouette.',
    ],
    [
        'o_troll_fosse',
        "Troll de la fosse : énorme troll gris-vert couché en travers de l'entrée d'une fosse d'arène, qui ronfle sous un bonnet de nuit en plein soleil, une mouche lui marche sur le nez.",
    ],
    [
        'o_krull',
        "Krull, Briseur de chaînes : orc gladiateur légendaire aux muscles immenses qui fait éclater ses chaînes d'un coup d'épaules, maillons qui volent, foule en délire derrière les grilles.",
    ],
    [
        'o_s_fauves',
        "Lâchez les fauves ! (sort) : orc qui tire la grille d'une cage d'arène, deux louveteaux surexcités en jaillissent en trébuchant, langue pendante, vers des gladiateurs humains qui reculent.",
    ],
    [
        'o_s_boulons',
        "Grêle de boulons (sort) : ciel plein de boulons, d'écrous et de clous qui pleuvent sur des soldats humains abrités sous leurs boucliers, un gros boulon rebondit jusqu'au château ennemi et fêle sa porte.",
    ],
    [
        'o_mammouth_caparacon',
        "Mammouth caparaçonné : énorme mammouth laineux couvert d'un caparaçon de cuir et de plaques de fer, une tour de guet branlante sur le dos avec trois orcs qui font coucou.",
    ],
    [
        'o_grand_champion',
        "Grand champion de l'arène : orc gladiateur couvert de médailles et de cicatrices, cape rouge, qui charge lance en avant à travers la porte de l'arène, des pétales qui volent.",
    ],
    [
        'o_rouleau',
        "Rouleau compresseur gobelin : énorme machine à vapeur rafistolée avec un rouleau de pierre à l'avant, pilotée par un gobelin hilare en lunettes, qui aplatit un casque humain comme une crêpe.",
    ],
    [
        'o_ghazra',
        "Ghazra, la Forge-d'acier : forgeronne orque légendaire en armure d'acier noir, marteau rougeoyant à la main, qui lance des haches toutes neuves à ses guerriers depuis son enclume fumante.",
    ],
    [
        'o_chaman_tonnerre',
        "Chaman du tonnerre : vieux chaman orc à barbe hérissée par l'électricité qui brandit un bâton en fer, un éclair frappe un ogre ennemi, des étincelles rebondissent sur les autres.",
    ],
    [
        'o_ogre_lutteur',
        "Ogre lutteur : énorme ogre en slip de lutte à motif léopard qui fait une prise de catch à un chevalier humain, le chevalier tout mou s'endort dans ses bras, des étoiles autour.",
    ],
    [
        'o_s_feu_artifice',
        "Feu d'artifice gobelin (sort) : fusées de toutes les couleurs qui explosent au-dessus des lignes ennemies, des soldats humains qui courent les fesses en feu, un gobelin allume la dernière fusée.",
    ],
    [
        'o_s_revanche',
        "Revanche ! (sort) : orc couvert de bandages qui ressort de la fosse de l'arène en remontant ses manches, poing levé, ses camarades orcs l'acclament et serrent les poings.",
    ],
    [
        'o_golem_ferraille',
        'Golem de ferraille : immense golem fait de chaudrons, de plaques rouillées et de roues dentées, un petit gobelin pilote assis dans sa tête qui tire sur des leviers en riant.',
    ],
    [
        'o_rrok',
        "Rrok, le Rhino-Tonnerre (pleine illustration) : dans la moitié haute, un rhinocéros colossal en armure de guerre orc, corne cerclée d'or, lancé en pleine charge, monté par un chef orc qui hurle, des éclairs crépitent autour de sa corne ; décor d'une steppe sèche sous un ciel d'orage, poussière soulevée, une caravane de la horde au loin.",
    ],
    [
        'o_gazbag',
        "Gazbag, le Grand Bricoleur : vieux gobelin génial aux énormes lunettes de soudeur et aux cheveux en pétard, assis aux commandes d'un trône mécanique bardé de canons et de tuyaux qui fument, une clé à molette dorée levée, deux petits gobelins accrochés au dossier.",
    ],
    [
        'o_ulgrom',
        "Ulgrom l'Invaincu (pleine illustration) : dans la moitié haute, un champion gladiateur orc colossal, casque à crête et ceinture de champion en or, qui lève sa hache et son poing vers le ciel debout au centre de l'arène ; décor d'un immense amphithéâtre de pierre bondé d'orcs et de gobelins en délire, bannières, torches et sable qui vole.",
    ],
    [
        'o_gromm',
        "Gromm, le Mammouth des steppes : mammouth colossal à l'épaisse fourrure brune, défenses immenses cerclées de bronze, de face, protégé d'une armure de plaques gravées, une petite tour de guerre orc sur le dos, regard calme et inébranlable.",
    ],
    [
        'o_s_explosion_forge',
        'Explosion de la forge (sort) : la forge orc explose dans un énorme champignon de flammes, des enclumes, des marteaux et des soldats humains volent dans tous les sens, un gobelin noirci tousse un rond de fumée.',
    ],
];
