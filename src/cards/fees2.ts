// FÉES — extension « 2 » (50 cartes à débloquer dans les packs). Même barème que src/cards/fees.ts (coût c ≈ 2c+1).
// Thèmes : le marché de minuit (troc, pioche, et l'adversaire défausse ses cartes chapardées), le sous-bois piquant
// (guêpes, frelons, mantes : Venin et poison), la champignonnière (champignons farceurs, Rempart, invocations à la
// mort), berceuses et rêves (sommeil, renvoi en main, créatures qui grandissent la Nuit).

import { builder, grow, atk } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';

/** Noms anglais (ids complets) : enregistrés avant la construction des cartes (le builder les lit). */
export const NAMES_EN_FEES2: Record<string, string> = {
    fe_lutin_fouineur: 'Pocket-Rifling Sprite',
    fe_fourmi: 'Sentry Ant',
    fe_cepe: 'Snoozing Porcini',
    fe_ver_luisant: 'Glowworm',
    fe_fee_berceuse: 'Lullaby Fairy',
    fe_s_piqure: 'Nettle Sting',
    fe_s_troc: 'Midnight Swap',
    fe_guepe: 'Cranky Wasp',
    fe_colporteur: 'Peddler Sprite',
    fe_vesse_loup: 'Puffball',
    fe_bourdon: 'Clumsy Bumblebee',
    fe_chenille: 'Greedy Caterpillar',
    fe_korrigan_troqueur: 'Haggling Korrigan',
    fe_fee_allumeuse: 'Lamplighter Fairy',
    fe_farfadet_chatouilleur: 'Tickling Pixie',
    fe_s_berceuse_grillons: 'Cricket Lullaby',
    fe_s_spores: 'Spore Cloud',
    fe_brocanteuse: 'Junk-Dealer Fairy',
    fe_frelon: 'Grouchy Hornet',
    fe_morille: 'Guardian Morel',
    fe_parasol: 'Parasol Mushroom',
    fe_fee_revasseuse: 'Daydreaming Fairy',
    fe_grillon_crieur: 'Fairground Cricket',
    fe_sarbacane: 'Blowpipe Sprite',
    fe_cartomancienne: 'Fortune-Teller Korrigan',
    fe_grelot: 'Jingle, the Prankster Pixie',
    fe_s_marche_minuit: 'Midnight Market',
    fe_s_essaim: 'Wasp Swarm',
    fe_s_champignonniere: 'Mushroom Farm',
    fe_mante: 'Praying Mantis',
    fe_marchand_tapis: 'Carpet-Seller Sprite',
    fe_girolle: 'Potbellied Chanterelle',
    fe_korrigan_landes: 'Moorland Korrigan',
    fe_chouette: 'Lullaby Owl',
    fe_lucane: 'Horned Stag Beetle',
    fe_sphinx: "Death's-Head Hawkmoth",
    fe_fee_tisseuse: 'Weaver Fairy',
    fe_grigou: 'Grigou, King of the Black Market',
    fe_s_reve_eveille: 'Daydream',
    fe_s_pluie_spores: 'Spore Rain',
    fe_escarbot: 'Fortress Beetle',
    fe_geant_champignonnier: 'Mushroom-Picker Giant',
    fe_korrigan_tumulus: 'Barrow Korrigan',
    fe_frelonne: 'Dame Hornet, Swarm Captain',
    fe_bobine: 'Bobbin, the Dream Spinner',
    fe_s_braderie: 'Great Clearance Sale',
    fe_geant_ronfleur: 'Snoring Giant',
    fe_vieux_bolet: 'Old Bolete, Elder of the Mushrooms',
    fe_selena: 'Selena, Fairy of the Moon Tides',
    fe_s_mille_songes: 'Night of a Thousand Dreams',
};
Object.assign(NAMES_EN, NAMES_EN_FEES2);

const { creature: c, spell: s, sid } = builder('fees');
const night = (n: number) => atk(n, { c: 'night' });

export const FEES2 = [
    // ----- 1 -----
    // le lutin fouille les poches de l'adversaire : une carte de moins dans sa main
    c('lutin_fouineur', 'Lutin fouille-poches', 1, 0, 1, { tags: ['lutin'], onPlay: [{ t: 'discardEnemy', n: 1 }] }),
    c('fourmi', 'Fourmi sentinelle', 1, 1, 1, { tags: ['insecte'], kw: ['rempart'] }),
    c('cepe', 'Cèpe roupilleur', 1, 2, 4, { tags: ['champignon'], sleeps: 'day' }),
    c('ver_luisant', 'Ver luisant', 1, 1, 1, {
        tags: ['insecte'],
        onDeath: [{ t: 'summon', id: sid('luciole'), n: 1 }],
    }),
    c('fee_berceuse', 'Fée berceuse', 1, 1, 1, { tags: ['fee'], onPlay: [{ t: 'sleepEnemy' }] }),
    s('piqure', "Piqûre d'ortie", 1, 'enemy', [
        { t: 'hitTarget', n: 1 },
        { t: 'weakenTarget', atk: 1 },
    ]),
    s('troc', 'Troc de minuit', 1, 'none', [
        { t: 'draw', n: 1 },
        { t: 'discardEnemy', n: 1 },
    ]),

    // ----- 2 -----
    c('guepe', 'Guêpe teigneuse', 2, 1, 2, { tags: ['insecte'], kw: ['venin'] }),
    c('colporteur', 'Lutin colporteur', 2, 1, 2, { tags: ['lutin'], onPlay: [{ t: 'draw', n: 1 }] }),
    // en crevant, la vesse-de-loup souffle un nuage de spores soporifiques
    c('vesse_loup', 'Vesse-de-loup', 2, 1, 3, { tags: ['champignon'], onDeath: [{ t: 'sleepEnemy' }] }),
    c('bourdon', 'Bourdon pataud', 2, 2, 2, { tags: ['insecte'], kw: ['rempart'] }),
    c('chenille', 'Chenille goulue', 2, 1, 2, { tags: ['papillon'], grow: [grow('atk', 1, 'night')] }),
    c('korrigan_troqueur', 'Korrigan troqueur', 2, 1, 2, { tags: ['korrigan'], onPlay: [{ t: 'discardEnemy', n: 1 }] }),
    c('fee_allumeuse', 'Fée allumeuse', 2, 1, 2, {
        tags: ['fee'],
        onPlay: [{ t: 'summon', id: sid('luciole'), n: 1 }],
    }),
    c('farfadet_chatouilleur', 'Farfadet chatouilleur', 2, 2, 2, { tags: ['farfadet'], onPlay: [{ t: 'sleepEnemy' }] }),
    s('berceuse_grillons', 'Berceuse des grillons', 2, 'enemy', [{ t: 'sleepTarget' }, { t: 'draw', n: 1 }]),
    s('spores', 'Nuage de spores', 2, 'enemy', [{ t: 'poisonTarget' }, { t: 'draw', n: 1 }]),

    // ----- 3 -----
    c('brocanteuse', 'Fée brocanteuse', 3, 2, 3, { tags: ['fee'], onPlay: [{ t: 'discardEnemy', n: 1 }] }),
    c('frelon', 'Frelon grognon', 3, 2, 2, { tags: ['insecte'], kw: ['venin'] }),
    c('morille', 'Morille gardienne', 3, 1, 5, { tags: ['champignon'], kw: ['rempart'] }),
    c('parasol', 'Champignon-parasol', 3, 2, 3, {
        tags: ['champignon'],
        onDeath: [{ t: 'summon', id: sid('champignon'), n: 1 }],
    }),
    c('fee_revasseuse', 'Fée rêvasseuse', 3, 2, 3, { tags: ['fee'], grow: [grow('atk', 1, 'night')] }),
    c('grillon_crieur', 'Grillon crieur de foire', 3, 2, 3, { tags: ['insecte'], onPlay: [{ t: 'draw', n: 1 }] }),
    c('sarbacane', 'Lutin à sarbacane', 3, 2, 2, {
        tags: ['lutin'],
        onPlay: [{ t: 'hitEnemy', n: 1 }, { t: 'poisonEnemy' }],
    }),
    c('cartomancienne', 'Korrigane cartomancienne', 3, 2, 2, {
        tags: ['korrigan'],
        scaling: [night(1)],
        onPlay: [{ t: 'draw', n: 1 }],
    }),
    c('grelot', 'Grelot, le farfadet farceur', 3, 3, 2, {
        tags: ['farfadet'],
        kw: ['raid'],
        onPlay: [{ t: 'sleepEnemy' }],
    }),
    s('marche_minuit', 'Marché de minuit', 3, 'none', [
        { t: 'draw', n: 2 },
        { t: 'discardEnemy', n: 1 },
    ]),
    s('essaim', 'Essaim de guêpes', 3, 'none', [{ t: 'hitAllEnemies', n: 1 }, { t: 'poisonEnemy' }]),
    s('champignonniere', 'Champignonnière', 3, 'none', [{ t: 'summon', id: sid('champignon'), n: 3 }]),

    // ----- 4 -----
    c('mante', 'Mante religieuse', 4, 4, 3, { tags: ['insecte'], kw: ['venin'] }),
    c('marchand_tapis', 'Lutin marchand de tapis', 4, 2, 3, {
        tags: ['lutin'],
        onPlay: [
            { t: 'discardEnemy', n: 1 },
            { t: 'draw', n: 1 },
        ],
    }),
    c('girolle', 'Girolle bedonnante', 4, 2, 6, { tags: ['champignon'], kw: ['rempart'] }),
    c('korrigan_landes', 'Korrigan des landes', 4, 4, 4, { tags: ['korrigan'], scaling: [night(1)] }),
    c('chouette', 'Chouette berceuse', 4, 3, 4, { tags: ['bete'], onPlay: [{ t: 'sleepEnemy' }] }),
    c('lucane', 'Lucane cornu', 4, 4, 4, { tags: ['insecte'], kw: ['perforant'] }),
    c('sphinx', 'Sphinx tête-de-mort', 4, 3, 3, {
        tags: ['papillon'],
        grow: [grow('atk', 1, 'night')],
        onPlay: [{ t: 'sleepEnemy' }],
    }),
    c('fee_tisseuse', 'Fée tisseuse', 4, 2, 3, { tags: ['fee'], onPlay: [{ t: 'summon', id: sid('papillon'), n: 2 }] }),
    // le roi du marché noir rafle deux cartes dans la main adverse
    c('grigou', 'Grigou, roi du marché noir', 4, 2, 3, { tags: ['lutin'], onPlay: [{ t: 'discardEnemy', n: 2 }] }),
    s('reve_eveille', 'Rêve éveillé', 4, 'enemy', [{ t: 'bounceTarget' }, { t: 'draw', n: 1 }]),
    s('pluie_spores', 'Pluie de spores', 4, 'none', [
        { t: 'hitAllEnemies', n: 1 },
        { t: 'summon', id: sid('champignon'), n: 2 },
    ]),

    // ----- 5 -----
    c('escarbot', 'Escarbot-forteresse', 5, 3, 6, { tags: ['insecte'], kw: ['armure'] }),
    c('geant_champignonnier', 'Géant champignonnier', 5, 4, 5, {
        tags: ['geant'],
        onPlay: [{ t: 'summon', id: sid('champignon'), n: 1 }],
    }),
    c('korrigan_tumulus', 'Korrigan des tumulus', 5, 7, 7, { tags: ['korrigan'], sleeps: 'day', scaling: [night(1)] }),
    c('frelonne', "Dame Frelonne, capitaine de l'essaim", 5, 4, 4, { tags: ['insecte'], kw: ['venin', 'raid'] }),
    c('bobine', 'Bobine, la fileuse de rêves', 5, 3, 4, {
        tags: ['fee'],
        scaling: [night(1)],
        onPlay: [{ t: 'sleepAllEnemies' }],
    }),
    s('braderie', 'Grande braderie', 5, 'none', [
        { t: 'discardEnemy', n: 2 },
        { t: 'draw', n: 1 },
    ]),

    // ----- 6 -----
    c('geant_ronfleur', 'Géant ronfleur', 6, 8, 8, { tags: ['geant'], sleeps: 'day', grow: [grow('hp', 1, 'night')] }),
    c('vieux_bolet', 'Le Vieux Bolet, doyen des champignons', 6, 3, 7, {
        tags: ['champignon'],
        kw: ['rempart'],
        onDeath: [{ t: 'summon', id: sid('champignon'), n: 2 }],
    }),
    c('selena', 'Séléna, la fée des marées de lune', 6, 4, 5, {
        tags: ['fee'],
        scaling: [night(2)],
        onPlay: [{ t: 'bounceEnemy' }],
    }),
    s('mille_songes', 'Nuit des mille songes', 6, 'none', [{ t: 'sleepAllEnemies' }, { t: 'draw', n: 2 }]),
];

/** Raretés (les absentes sont classiques). */
export const RARITY_FEES2: Record<string, 'rare' | 'legendaire'> = {
    fe_ver_luisant: 'rare',
    fe_fee_berceuse: 'rare',
    fe_s_troc: 'rare',
    fe_guepe: 'rare',
    fe_korrigan_troqueur: 'rare',
    fe_sarbacane: 'rare',
    fe_cartomancienne: 'rare',
    fe_s_marche_minuit: 'rare',
    fe_mante: 'rare',
    fe_marchand_tapis: 'rare',
    fe_sphinx: 'rare',
    fe_s_reve_eveille: 'rare',
    fe_s_braderie: 'rare',
    fe_geant_ronfleur: 'rare',
    fe_s_mille_songes: 'rare',
    fe_grelot: 'legendaire',
    fe_grigou: 'legendaire',
    fe_frelonne: 'legendaire',
    fe_bobine: 'legendaire',
    fe_vieux_bolet: 'legendaire',
    fe_selena: 'legendaire',
};

/** Légendaires au design pleine illustration (les cartes d'or en font aussi partie). */
export const FULL_ART_FEES2 = new Set<string>(['fe_frelonne', 'fe_bobine', 'fe_vieux_bolet', 'fe_selena']);

/** Cartes d'or : illustration gravée dorée. */
export const FULL_GOLD_FEES2 = new Set<string>(['fe_vieux_bolet', 'fe_selena']);

/** Effets de Jour / Nuit à ajouter (voir src/cards/cycle.ts) : cartes sans effet de cycle propre. */
export const CYCLE_FEES2: Record<string, ['atk' | 'hp', number, 'day' | 'night']> = {
    fe_ver_luisant: ['atk', 1, 'night'], // il ne brille (et ne mord) que dans le noir
    fe_guepe: ['atk', 1, 'day'], // les guêpes sont teigneuses au grand soleil
    fe_bourdon: ['atk', 1, 'day'], // butine et fonce tant qu'il fait chaud
    fe_grillon_crieur: ['atk', 1, 'night'], // les grillons chantent (et crient) la nuit
    fe_chouette: ['atk', 1, 'night'], // chasseuse nocturne
    fe_mante: ['atk', -1, 'night'], // chasse à vue : perdue dans le noir
    fe_escarbot: ['hp', 1, 'day'], // sa carapace chauffe et durcit au soleil
};

/** Description de l'illustration (style cartoon comique, voir art/prompts/cartes.mjs). */
export const ART_FEES2: [string, string][] = [
    [
        'fe_lutin_fouineur',
        "Lutin fouille-poches : lutin minuscule au nez pointu, à moitié plongé dans la poche d'un chevalier qui ne se doute de rien, seules ses jambes gigotent dehors, une carte lumineuse déjà serrée dans sa main.",
    ],
    [
        'fe_fourmi',
        "Fourmi sentinelle : fourmi rousse au garde-à-vous, casque de gland sur la tête et lance en aiguille de pin, plantée devant l'entrée d'une fourmilière avec un panneau « on ne passe pas ».",
    ],
    [
        'fe_cepe',
        "Cèpe roupilleur : gros cèpe brun et joufflu qui ronfle en plein jour sous un bonnet de nuit, un escargot fait la sieste sur son chapeau, un « Zzz » s'échappe de sa bouche.",
    ],
    [
        'fe_ver_luisant',
        "Ver luisant : petit ver rondouillard au derrière qui s'allume comme une lanterne verte, il éclaire fièrement le chemin à une luciole qui porte des lunettes de soleil.",
    ],
    [
        'fe_fee_berceuse',
        'Fée berceuse : petite fée en chemise de nuit qui chante une berceuse en tenant une boîte à musique, des notes bleues endorment un ogre qui suce son pouce.',
    ],
    [
        'fe_s_piqure',
        "Piqûre d'ortie (sort) : grande feuille d'ortie qui pique le derrière d'un orc, il bondit en l'air en hurlant, son épée lui tombe des mains, un lutin ricane derrière.",
    ],
    [
        'fe_s_troc',
        "Troc de minuit (sort) : petite fée et lutin qui s'échangent des cartes lumineuses sur un tapis sous la lune, le lutin cache une carte de plus derrière son dos avec un clin d'œil.",
    ],
    [
        'fe_guepe',
        "Guêpe teigneuse : guêpe jaune et noire aux sourcils froncés, poings sur les hanches, le dard pointé en avant, qui poursuit un chevalier en sueur autour d'un pot de confiture.",
    ],
    [
        'fe_colporteur',
        "Lutin colporteur : lutin courbé sous une hotte énorme remplie de babioles, de champignons et de cartes, une casserole pendouille et tinte à chaque pas, une carte s'envole du dessus.",
    ],
    [
        'fe_vesse_loup',
        "Vesse-de-loup : champignon tout rond et blanc qui éclate en « pouf » dans un nuage de spores bleues, un gobelin à côté bâille à s'en décrocher la mâchoire et tombe endormi.",
    ],
    [
        'fe_bourdon',
        'Bourdon pataud : gros bourdon velu trop gros pour ses petites ailes, coincé dans une fleur, qui bouche le passage à toute une file de fées impatientes.',
    ],
    [
        'fe_chenille',
        "Chenille goulue : chenille verte dodue à grands yeux ronds qui dévore une feuille géante sous la lune, elle a déjà le ventre si rond qu'elle déborde de sa branche.",
    ],
    [
        'fe_korrigan_troqueur',
        'Korrigan troqueur : petit korrigan barbu à bonnet rouge, assis derrière un étal de cailloux brillants, qui tend un caillou à un orc en échange de sa plus belle carte, sourire roublard.',
    ],
    [
        'fe_fee_allumeuse',
        "Fée allumeuse : fée en casquette d'allumeur de réverbères qui grimpe sur une tige de pissenlit avec une longue perche, une luciole s'allume au bout comme une ampoule.",
    ],
    [
        'fe_farfadet_chatouilleur',
        "Farfadet chatouilleur : farfadet malicieux qui chatouille les pieds nus d'un troll avec une plume, le troll se tord de rire jusqu'à s'endormir épuisé, une larme au coin de l'œil.",
    ],
    [
        'fe_s_berceuse_grillons',
        "Berceuse des grillons (sort) : chorale de trois grillons en nœud papillon qui jouent du violon sous un brin d'herbe, un chevalier ennemi pique du nez sur son épée.",
    ],
    [
        'fe_s_spores',
        "Nuage de spores (sort) : nuage vert pomme qui sort d'un champignon et enveloppe un orc, il tousse en devenant tout vert, des petites têtes de mort dansent dans le nuage, une fée en masque à gaz prend des notes.",
    ],
    [
        'fe_brocanteuse',
        'Fée brocanteuse : fée à lunettes sur un étal croulant de bric-à-brac (dés à coudre, boutons, clés rouillées), qui arrache une carte à un nain en la remplaçant par un bouton.',
    ],
    [
        'fe_frelon',
        "Frelon grognon : gros frelon roux aux sourcils broussailleux, bras croisés, qui bourdonne de colère au-dessus d'un nid de papier, un écriteau « ne pas déranger » pendu au nid.",
    ],
    [
        'fe_morille',
        'Morille gardienne : morille brune toute ridée en forme de casque, bras croisés et mine sévère, plantée devant une porte de lutin, une hallebarde de brindille à la main.',
    ],
    [
        'fe_parasol',
        'Champignon-parasol : grand champignon-parasol élancé qui abrite trois lutins de la pluie sous son chapeau, un petit champignon farceur se cache entre ses pieds.',
    ],
    [
        'fe_fee_revasseuse',
        "Fée rêvasseuse : fée allongée sur un nuage, le menton dans les mains, les yeux dans les étoiles, une bulle de rêve au-dessus d'elle où elle se voit en géante musclée.",
    ],
    [
        'fe_grillon_crieur',
        'Grillon crieur de foire : grillon en canotier et gilet rayé, debout sur une caisse, qui hurle dans un porte-voix en feuille enroulée pour vanter des cartes en promotion.',
    ],
    [
        'fe_sarbacane',
        "Lutin à sarbacane : lutin camouflé sous une feuille, joues gonflées comme des ballons, qui souffle une fléchette verte dans le derrière d'un ogre, qui sursaute en se tenant les fesses.",
    ],
    [
        'fe_cartomancienne',
        "Korrigane cartomancienne : vieille korrigane à foulard étoilé et grandes boucles d'oreilles, penchée sur une boule de cristal-goutte de rosée, qui retourne une carte lumineuse sous la lune.",
    ],
    [
        'fe_grelot',
        "Grelot, le farfadet farceur : farfadet hilare au bonnet garni d'un énorme grelot doré, qui fait une cabriole sur la tête d'un chevalier endormi debout, en lui dessinant des moustaches.",
    ],
    [
        'fe_s_marche_minuit',
        'Marché de minuit (sort) : petit marché féerique illuminé de lanternes-champignons sous la lune, des fées et des lutins marchandent des cartes lumineuses, un orc se fait vider les poches.',
    ],
    [
        'fe_s_essaim',
        "Essaim de guêpes (sort) : nuée de guêpes en casques qui fond sur une troupe d'orcs qui courent dans tous les sens, le plus gros se fait piquer le nez qui gonfle comme une tomate.",
    ],
    [
        'fe_s_champignonniere',
        'Champignonnière (sort) : vieux lutin jardinier en tablier qui arrose une cave voûtée, trois champignons farceurs sortent de terre en même temps en se frottant les yeux.',
    ],
    [
        'fe_mante',
        "Mante religieuse : grande mante verte aux mains jointes comme pour prier, l'air faussement innocent, mais un sourire carnassier et un orc ficelé derrière son dos.",
    ],
    [
        'fe_marchand_tapis',
        'Lutin marchand de tapis : lutin en turban à pompon assis sur une pile de tapis roulés, qui déroule un tapis volant à un troll méfiant tout en lui chipant une carte de la poche.',
    ],
    [
        'fe_girolle',
        'Girolle bedonnante : girolle orange au ventre rond comme un tonneau, qui bloque toute une ruelle de lutins en se dandinant, un lutin pousse de toutes ses forces sans la faire bouger.',
    ],
    [
        'fe_korrigan_landes',
        "Korrigan des landes : korrigan trapu en manteau de bruyère, sourcils hérissés, qui court sur la lande sous la pleine lune, un gourdin en racine sur l'épaule, des moutons s'enfuient.",
    ],
    [
        'fe_chouette',
        "Chouette berceuse : grosse chouette blanche en bonnet de nuit qui hulule doucement sur une branche, un chevalier dans son ombre s'endort la tête sur son bouclier.",
    ],
    [
        'fe_lucane',
        'Lucane cornu : énorme lucane aux mandibules géantes en forme de cornes de cerf, un lutin en armure de noisette sur le dos, qui soulève un chevalier comme une crêpe.',
    ],
    [
        'fe_sphinx',
        'Sphinx tête-de-mort : gros papillon de nuit velu avec une tête de mort dessinée sur le dos qui fait « bouh ! » à un garde terrifié, qui tombe évanoui, endormi les yeux en croix.',
    ],
    [
        'fe_fee_tisseuse',
        "Fée tisseuse : fée assise à un rouet fait d'une toile d'araignée, qui tisse des fils de lune d'où s'envolent deux papillons lumineux, une araignée lui passe la laine.",
    ],
    [
        'fe_grigou',
        'Grigou, roi du marché noir : vieux lutin bossu à long nez et monocle, en manteau à mille poches qui débordent de cartes volées, assis sur un coffre, qui compte ses trésors en ricanant.',
    ],
    [
        'fe_s_reve_eveille',
        "Rêve éveillé (sort) : un ogre aux yeux rêveurs s'envole dans une grosse bulle rose vers sa maison au loin, une fée souffle la bulle avec une paille en lui faisant au revoir.",
    ],
    [
        'fe_s_pluie_spores',
        "Pluie de spores (sort) : averse de spores dorées qui tombe d'un champignon-nuage sur une armée d'orcs qui toussent, deux champignons farceurs poussent au milieu de leurs bottes.",
    ],
    [
        'fe_escarbot',
        'Escarbot-forteresse : scarabée noir monumental à carapace brillante comme une armure, avec des créneaux et un petit drapeau sur le dos, des flèches rebondissent dessus.',
    ],
    [
        'fe_geant_champignonnier',
        "Géant champignonnier : géant bonhomme couvert de mousse avec un panier d'osier au bras, qui cueille délicatement un champignon farceur qui lui chatouille les doigts.",
    ],
    [
        'fe_korrigan_tumulus',
        "Korrigan des tumulus : korrigan colossal et barbu qui dort en plein jour roulé sur un tertre de pierres moussues, son bonnet rouge en guise d'oreiller, ses ronflements font trembler les menhirs.",
    ],
    [
        'fe_frelonne',
        "Dame Frelonne, capitaine de l'essaim : frelonne guerrière en armure dorée et casque à plumet, dans la moitié haute de l'image, qui pointe son dard-épée vers l'avant en criant à la charge ; en bas, tout un essaim de guêpes et de frelons casqués fond sur un camp d'orcs affolés, devant un immense nid de papier sous un ciel d'orage.",
    ],
    [
        'fe_bobine',
        "Bobine, la fileuse de rêves : vieille fée ronde aux lunettes en demi-lune et ailes de papillon de nuit, dans la moitié haute de l'image, assise sur un croissant de lune, qui file à son rouet un fil d'étoiles ; le fil retombe en bas sur un champ de bataille où toute une armée ennemie s'endort enroulée dans les fils, sous un ciel nocturne constellé.",
    ],
    [
        'fe_s_braderie',
        'Grande braderie (sort) : grande foire des fées sous des guirlandes de lucioles, des lutins crient « tout doit disparaître ! », un orc ressort du marché en caleçon, sans plus une seule carte.',
    ],
    [
        'fe_geant_ronfleur',
        "Géant ronfleur : énorme géant moussu qui dort étalé dans une clairière en plein jour, des oiseaux nichent dans sa barbe, chaque ronflement envoie voler un lutin en l'air.",
    ],
    [
        'fe_vieux_bolet',
        "Le Vieux Bolet, doyen des champignons : vieux bolet majestueux à chapeau brun moucheté et longue barbe de mousse blanche, debout de face appuyé sur une canne en racine, de petits champignons farceurs accrochés à son pied, l'œil bienveillant sous ses sourcils broussailleux.",
    ],
    [
        'fe_selena',
        "Séléna, la fée des marées de lune : fée gracieuse aux longs cheveux argentés qui ondulent comme des vagues, ailes nacrées, debout de face, un croissant de lune en diadème, une main levée d'où coule une cascade de lumière argentée, sourire mystérieux.",
    ],
    [
        'fe_s_mille_songes',
        "Nuit des mille songes (sort) : ciel nocturne rempli de bulles de rêve où l'on voit des moutons, des gâteaux et des lits douillets, en dessous toute une armée ennemie ronfle en tas, une fée leur lit une histoire.",
    ],
];
