// ELFES — extension 4 (47 cartes : la faction passe de 103 à 150 cartes jouables). Même barème que src/cards/elfes.ts.
// Thèmes mis en avant : le RENVOI (bourrasques, lianes, enchantements d'oubli, fées chapardeuses), archers perchés,
// druides des sources et des saisons, bêtes des sous-bois, sylvains Rempart, lune et nuit.

import { NAMES_EN } from './names-en.ts';
import { atk, builder, grow, hp } from './helpers.ts';

/** Noms anglais (ids complets). Fusionnés dans NAMES_EN AVANT la construction des cartes. */
export const NAMES_EN_ELFES4: Record<string, string> = {
    el_ecureuil: 'Acorn-Lobbing Squirrel',
    el_souche: 'Mossy Stump',
    el_novice_lune: 'Moon Novice',
    el_s_seve_vive: 'Sap Surge',
    el_fee_chapardeuse: 'Pilfering Fairy',
    el_s_bourrasque: 'Gust of Wind',
    el_archer_perche: 'Perched Archer',
    el_daguet: 'Young Stag',
    el_roncier: 'Living Bramble',
    el_druide_amanites: 'Toadstool Druid',
    el_s_collet: 'Snare',
    el_vipere: 'Fern Viper',
    el_archere_brumes: 'Mist Archer',
    el_arc_long: 'Longbow Archer',
    el_blaireau: 'Grumpy Badger',
    el_gardien_moussu: 'Mossy Warden',
    el_oracle_croissant: 'Crescent Oracle',
    el_s_germination: 'Sprouting',
    el_fee_lanterne: 'Lantern Fairy',
    el_eveilleuse: 'Root Waker',
    el_louve: 'Silver She-Wolf',
    el_tireuse_minuit: 'Midnight Sniper',
    el_s_vent_automne: 'Autumn Wind',
    el_glouton: 'Raging Wolverine',
    el_ambidextre: 'Ambidextrous Archer',
    el_saule: 'Weeping Willow',
    el_s_nuee_faucons: 'Falcon Flock',
    el_eclaireur_aile: 'Winged Scout',
    el_tisseuse: 'Vine Weaver',
    el_s_oubli: 'Spell of Forgetting',
    el_druide_saisons: 'Druid of Seasons',
    el_gardienne_sources: 'Keeper of the Springs',
    el_sylas: 'Sylas, Beast Whisperer',
    el_liriel: 'Liriel, Golden Harpist',
    el_hetre: 'Beech Soldier',
    el_astromancienne: 'Astromancer',
    el_tigre: 'White Snow Tiger',
    el_s_eclipse: 'Lunar Eclipse',
    el_pucelin: 'Pucelin, King of Sprites',
    el_meme_racine: 'Granny Rootwood',
    el_cerf_lune: 'The Moon Stag',
    el_s_migration: 'Great Migration',
    el_s_canopee: 'Canopy Song',
    el_zephyrine: 'Zephyrine, Queen of Winds',
    el_thalanor: 'Thalanor, Moonbow',
    el_elandra: 'Elandra, Twilight Keeper',
    el_solenne: 'Solenne, Golden Druid',
};
Object.assign(NAMES_EN, NAMES_EN_ELFES4);

const { creature: c, spell: s, sid } = builder('elfes');

export const ELFES4 = [
    // ----- 1 -----
    c('ecureuil', 'Écureuil lance-glands', 1, 1, 2, { tags: ['archer'] }),
    c('souche', 'Souche moussue', 1, 0, 2, { tags: ['sylvain'], kw: ['rempart'] }),
    c('novice_lune', 'Novice de la lune', 1, 1, 1, { tags: ['druide'], scaling: [hp(1, { c: 'night' })] }),
    s('seve_vive', 'Sève vive', 1, 'ally', [{ t: 'buffTarget', atk: 2, hp: 1 }]),
    // la fée escamote la dernière carte piochée par l'adversaire
    c('fee_chapardeuse', 'Fée chapardeuse', 1, 0, 1, { tags: ['esprit'], onPlay: [{ t: 'discardEnemy', n: 1 }] }),

    // ----- 2 -----
    // une bourrasque emporte la créature ennemie dans la main de son propriétaire
    s('bourrasque', 'Bourrasque', 2, 'enemy', [{ t: 'bounceTarget' }]),
    c('archer_perche', 'Archer perché', 2, 1, 2, {
        tags: ['archer'],
        scaling: [atk(1, { c: 'back' })],
        onPlay: [{ t: 'hitEnemy', n: 1 }],
    }),
    c('daguet', 'Daguet', 2, 2, 3, { tags: ['bete'] }),
    c('roncier', 'Roncier vivant', 2, 2, 2, { tags: ['sylvain'], kw: ['rempart'] }),
    c('druide_amanites', 'Druide des amanites', 2, 1, 1, { tags: ['druide'], onPlay: [{ t: 'poisonEnemy' }] }),
    // piège : la prochaine créature posée sur l'emplacement visé perd 2 ATQ et s'endort (extension « Marques »)
    s('collet', 'Collet', 1, 'enemySlot', [{ t: 'markEnemySlot', mark: { atk: -2, sleep: true } }]),
    c('vipere', 'Vipère des fougères', 2, 1, 2, { tags: ['bete'], kw: ['venin'] }),
    c('archere_brumes', 'Archère des brumes', 2, 2, 1, {
        tags: ['archer'],
        onPlay: [{ t: 'sleepEnemy' }],
        scaling: [atk(1, { c: 'night' })],
    }),

    // ----- 3 -----
    c('arc_long', 'Archer au long arc', 3, 3, 2, {
        tags: ['archer'],
        scaling: [atk(1, { c: 'back' })],
        onPlay: [{ t: 'hitEnemy', n: 1 }],
    }),
    c('blaireau', 'Blaireau grincheux', 3, 3, 3, { tags: ['bete'], scaling: [hp(1, { c: 'front' })] }),
    c('gardien_moussu', 'Gardien moussu', 3, 2, 4, { tags: ['sylvain'], kw: ['rempart'] }),
    c('oracle_croissant', 'Oracle du croissant', 3, 2, 2, {
        tags: ['druide'],
        onPlay: [{ t: 'draw', n: 1 }],
        scaling: [atk(1, { c: 'night' })],
    }),
    s('germination', 'Germination', 3, 'none', [
        { t: 'summon', id: sid('sylvain'), n: 1 },
        { t: 'draw', n: 1 },
    ]),
    c('fee_lanterne', 'Fée lanterne', 3, 1, 2, {
        tags: ['esprit'],
        onPlay: [{ t: 'draw', n: 1 }],
        scaling: [hp(1, { c: 'night' })],
    }),
    c('eveilleuse', 'Éveilleuse de racines', 3, 1, 3, {
        tags: ['druide'],
        onPlay: [{ t: 'summon', id: sid('sylvain'), n: 1 }],
    }),
    c('louve', 'Louve argentée', 3, 2, 3, {
        tags: ['bete'],
        kw: ['raid'],
        scaling: [atk(1, { c: 'allyTag', tag: 'bete' })],
    }),
    c('tireuse_minuit', 'Tireuse de minuit', 3, 1, 2, {
        tags: ['archer'],
        kw: ['venin'],
        scaling: [atk(1, { c: 'night' })],
    }),
    s('vent_automne', 'Vent d’automne', 3, 'none', [
        { t: 'hitAllEnemies', n: 1 },
        { t: 'draw', n: 1 },
    ]),

    // ----- 4 -----
    c('glouton', 'Glouton enragé', 4, 4, 3, { tags: ['bete'], kw: ['raid'] }),
    c('ambidextre', 'Archère ambidextre', 4, 3, 3, {
        tags: ['archer'],
        scaling: [atk(1, { c: 'back' })],
        onPlay: [{ t: 'hitEnemy', n: 2 }],
    }),
    c('saule', 'Saule pleureur', 4, 2, 6, { tags: ['sylvain'], kw: ['rempart'] }),
    s('nuee_faucons', 'Nuée de faucons', 4, 'none', [{ t: 'summon', id: sid('faucon'), n: 3 }]),
    c('eclaireur_aile', 'Éclaireur ailé', 4, 3, 2, {
        tags: ['rodeur'],
        kw: ['raid'],
        onPlay: [{ t: 'summon', id: sid('faucon'), n: 1 }],
    }),
    // les lianes traînent la créature ennemie la plus forte hors du champ de bataille
    c('tisseuse', 'Tisseuse de lianes', 4, 3, 3, { tags: ['druide'], onPlay: [{ t: 'bounceEnemy' }] }),
    // enchantement d'oubli : la cible repart en main, et l'adversaire oublie sa dernière carte piochée
    s('oubli', 'Sortilège d’oubli', 4, 'enemy', [{ t: 'bounceTarget' }, { t: 'discardEnemy', n: 1 }]),
    c('druide_saisons', 'Druide des saisons', 4, 3, 3, {
        tags: ['druide'],
        grow: [grow('atk', 1, 'day'), grow('hp', 1, 'night')],
    }),
    c('gardienne_sources', 'Gardienne des sources', 4, 2, 4, {
        tags: ['druide'],
        onPlay: [
            { t: 'healHeart', n: 1 },
            { t: 'buffAllies', atk: 0, hp: 1 },
        ],
    }),
    c('sylas', 'Sylas, Murmureur des bêtes', 4, 2, 3, {
        tags: ['rodeur'],
        kw: ['raid'],
        onPlay: [{ t: 'summon', id: sid('loup'), n: 1 }],
    }),
    // carte d'or
    c('liriel', 'Liriel, Harpiste d’or', 4, 2, 4, {
        tags: ['druide'],
        onPlay: [{ t: 'sleepEnemy' }, { t: 'draw', n: 1 }],
        scaling: [atk(1, { c: 'night' })],
    }),

    // ----- 5 -----
    c('hetre', 'Hêtre-soldat', 5, 4, 6, { tags: ['sylvain'], kw: ['rempart'] }),
    c('astromancienne', 'Astromancienne', 5, 3, 4, { tags: ['druide'], onPlay: [{ t: 'draw', n: 2 }] }),
    c('tigre', 'Tigre blanc des neiges', 5, 5, 4, { tags: ['bete'], kw: ['raid'], scaling: [atk(1, { c: 'night' })] }),
    s('eclipse', 'Éclipse de lune', 5, 'none', [{ t: 'sleepAllEnemies' }, { t: 'draw', n: 1 }]),
    c('pucelin', 'Pucelin, roi des farfadets', 5, 3, 4, {
        tags: ['esprit'],
        onPlay: [{ t: 'summon', id: sid('follet'), n: 3 }],
    }),
    c('meme_racine', 'Mémé Racine', 5, 2, 6, {
        tags: ['sylvain'],
        kw: ['rempart'],
        onPlay: [
            { t: 'healHeart', n: 1 },
            { t: 'buffAdjacent', atk: 0, hp: 1 },
        ],
    }),
    // pleine illustration
    c('cerf_lune', 'Le Cerf-Lune', 5, 5, 5, { tags: ['bete'], kw: ['raid'], grow: [grow('atk', 1, 'night')] }),

    // ----- 6 -----
    s('migration', 'Grande migration', 6, 'none', [
        { t: 'summon', id: sid('loup'), n: 2 },
        { t: 'summon', id: sid('faucon'), n: 2 },
    ]),
    s('canopee', 'Chant de la canopée', 6, 'none', [
        { t: 'buffAllies', atk: 1, hp: 1 },
        { t: 'draw', n: 2 },
    ]),
    // la reine des vents souffle toutes les petites créatures ennemies hors du plateau
    c('zephyrine', 'Zéphyrine, reine des vents', 6, 4, 5, {
        tags: ['druide'],
        onPlay: [{ t: 'bounceAllEnemies', maxCost: 2 }],
    }),
    c('thalanor', 'Thalanor, Arc-de-Lune', 6, 5, 4, {
        tags: ['archer'],
        kw: ['perforant'],
        onPlay: [{ t: 'hitAllEnemies', n: 1 }],
        scaling: [atk(1, { c: 'night' })],
    }),
    // pleine illustration
    c('elandra', 'Elandra, gardienne du Crépuscule', 6, 4, 5, {
        tags: ['druide'],
        onPlay: [
            { t: 'healHeart', n: 1 },
            { t: 'returnFromGrave', n: 1 },
        ],
    }),
    // carte d'or
    c('solenne', 'Solenne, Druidesse d’or', 6, 4, 5, {
        tags: ['druide'],
        onPlay: [
            { t: 'buffAllies', atk: 1, hp: 1 },
            { t: 'healHeart', n: 1 },
        ],
    }),
];

/** Raretés (les absentes sont classiques). */
export const RARITY_ELFES4: Record<string, 'rare' | 'legendaire'> = {
    el_fee_chapardeuse: 'rare',
    el_vipere: 'rare',
    el_archere_brumes: 'rare',
    el_fee_lanterne: 'rare',
    el_eveilleuse: 'rare',
    el_louve: 'rare',
    el_tireuse_minuit: 'rare',
    el_s_vent_automne: 'rare',
    el_tisseuse: 'rare',
    el_s_oubli: 'rare',
    el_druide_saisons: 'rare',
    el_gardienne_sources: 'rare',
    el_astromancienne: 'rare',
    el_tigre: 'rare',
    el_s_eclipse: 'rare',
    el_s_canopee: 'rare',
    el_sylas: 'legendaire',
    el_pucelin: 'legendaire',
    el_meme_racine: 'legendaire',
    el_zephyrine: 'legendaire',
    el_thalanor: 'legendaire',
    el_cerf_lune: 'legendaire',
    el_elandra: 'legendaire',
    el_liriel: 'legendaire',
    el_solenne: 'legendaire',
};

/** Légendaires au design pleine illustration (les cartes d'or en font aussi partie). */
export const FULL_ART_ELFES4 = new Set<string>(['el_cerf_lune', 'el_elandra', 'el_liriel', 'el_solenne']);

/** Cartes d'or : illustration gravée dorée. */
export const FULL_GOLD_ELFES4 = new Set<string>(['el_liriel', 'el_solenne']);

/** Réaction au cycle Jour / Nuit (cartes sans effet de cycle propre). */
export const CYCLE_ELFES4: Record<string, ['atk' | 'hp', number, 'day' | 'night']> = {
    el_ecureuil: ['atk', 1, 'day'],
    el_daguet: ['hp', 1, 'day'],
    el_blaireau: ['atk', -1, 'day'],
    el_glouton: ['atk', 1, 'night'],
    el_saule: ['hp', 1, 'night'],
    el_hetre: ['hp', 1, 'day'],
    el_vipere: ['atk', 1, 'day'],
};

/** Description de l'illustration (style cartoon comique, voir art/prompts/cartes.mjs). */
export const ART_ELFES4: [string, string][] = [
    [
        'el_ecureuil',
        'Écureuil lance-glands : écureuil roux perché sur une branche, mini-carquois de glands sur le dos, il vise avec une fronde en brindille en tirant la langue.',
    ],
    [
        'el_souche',
        'Souche moussue : vieille souche couverte de mousse avec deux petits yeux endormis, un champignon en guise de chapeau, qui bloque le passage en ronflant.',
    ],
    [
        'el_novice_lune',
        'Novice de la lune : jeune elfe aux longues oreilles trop grandes pour lui, robe de druide qui traîne, il essaie d’attraper un rayon de lune avec un filet à papillons.',
    ],
    [
        'el_s_seve_vive',
        'Sève vive (sort) : jet de sève dorée qui jaillit d’un tronc et éclabousse un elfe, ses muscles gonflent d’un coup et font craquer ses manches.',
    ],
    [
        'el_fee_chapardeuse',
        'Fée chapardeuse : minuscule fée espiègle qui s’enfuit en ricanant avec une carte à jouer plus grande qu’elle, un orc furieux tâte ses poches vides derrière.',
    ],
    [
        'el_s_bourrasque',
        'Bourrasque (sort) : rafale de vent pleine de feuilles mortes qui emporte un guerrier ennemi cul par-dessus tête, son casque s’envole dans l’autre sens.',
    ],
    [
        'el_archer_perche',
        'Archer perché : archer elfe en équilibre précaire sur la plus haute branche d’un pin, une jambe en l’air, qui tire quand même en plein dans le mille.',
    ],
    [
        'el_daguet',
        'Daguet : jeune cerf aux tout petits bois, très fier, qui pose de profil devant une flaque pour admirer son reflet.',
    ],
    [
        'el_roncier',
        'Roncier vivant : buisson de ronces aux bras épineux et au sourire plein de mûres, un gobelin coincé dedans qui crie « aïe aïe aïe ».',
    ],
    [
        'el_druide_amanites',
        'Druide des amanites : druide elfe au chapeau d’amanite rouge à pois blancs, qui tend un champignon douteux avec un sourire beaucoup trop gentil.',
    ],
    [
        'el_s_collet',
        'Collet (sort) : piège de corde elfique qui suspend un ennemi par la cheville la tête en bas, il bâille déjà, les poches qui se vident.',
    ],
    [
        'el_vipere',
        'Vipère des fougères : serpent vert émeraude enroulé dans une fougère, crochets brillants, qui sourit de toutes ses dents à une souris tétanisée.',
    ],
    [
        'el_archere_brumes',
        'Archère des brumes : elfe à moitié dissoute dans un banc de brume argentée sous la lune, seule sa flèche et ses yeux luisants dépassent.',
    ],
    [
        'el_arc_long',
        'Archer au long arc : elfe tout fin qui bande un arc trois fois plus grand que lui, un écureuil accroché au bout de l’arc pour faire contrepoids.',
    ],
    [
        'el_blaireau',
        'Blaireau grincheux : blaireau rayé en robe de chambre, bras croisés devant son terrier, sourcils froncés, qui refuse de laisser passer qui que ce soit.',
    ],
    [
        'el_gardien_moussu',
        'Gardien moussu : sylvain trapu couvert de mousse épaisse, bouclier en écorce, des oiseaux qui ont fait leur nid sur sa tête.',
    ],
    [
        'el_oracle_croissant',
        'Oracle du croissant : druidesse elfe qui lit l’avenir dans un croissant de lune posé sur une table comme une boule de cristal, l’air très sérieux.',
    ],
    [
        'el_s_germination',
        'Germination (sort) : une graine plantée par une elfe explose en jeune sylvain qui jaillit du sol en s’étirant, la jardinière tombe à la renverse.',
    ],
    [
        'el_fee_lanterne',
        'Fée lanterne : fée lumineuse qui porte une lanterne plus grande qu’elle dans un sous-bois nocturne, des papillons de nuit qui la suivent en file indienne.',
    ],
    [
        'el_eveilleuse',
        'Éveilleuse de racines : druidesse elfe qui chatouille le sol avec une plume, une racine se réveille en riant et se lève en petit sylvain.',
    ],
    [
        'el_louve',
        'Louve argentée : grande louve au pelage d’argent qui hurle à la lune, toute une ribambelle de bêtes de la forêt qui hurlent avec elle en chœur.',
    ],
    [
        'el_tireuse_minuit',
        'Tireuse de minuit : archère elfe encapuchonnée dans un arbre sous la lune, qui trempe sa flèche dans une fiole verte fumante avec un clin d’œil.',
    ],
    [
        'el_s_vent_automne',
        'Vent d’automne (sort) : tourbillon de feuilles rousses et coupantes qui fouette une rangée d’ennemis, l’un d’eux se retrouve emballé comme une momie de feuilles.',
    ],
    [
        'el_glouton',
        'Glouton enragé : glouton hirsute qui fonce bave aux lèvres, griffes en avant, la serviette encore autour du cou après son repas.',
    ],
    [
        'el_ambidextre',
        'Archère ambidextre : elfe qui tire avec deux arcs à la fois, un dans chaque main, les flèches partent en croix et elle louche un peu.',
    ],
    [
        'el_saule',
        'Saule pleureur : saule géant au visage triste qui pleure des cascades de larmes dans un mouchoir de feuilles, une grenouille fait du surf sur ses larmes.',
    ],
    [
        'el_s_nuee_faucons',
        'Nuée de faucons (sort) : trois faucons en formation de combat qui piquent ensemble en criant, des lunettes d’aviateur sur le bec.',
    ],
    [
        'el_eclaireur_aile',
        'Éclaireur ailé : éclaireur elfe accroché aux pattes d’un grand faucon qui le transporte en vol, il agite la main en passant.',
    ],
    [
        'el_tisseuse',
        'Tisseuse de lianes : druidesse elfe qui tricote des lianes vertes comme de la laine, les lianes s’enroulent autour d’un troll et le traînent hors du champ.',
    ],
    [
        'el_s_oubli',
        'Sortilège d’oubli (sort) : nuage de poussière argentée sur la tête d’un chevalier qui se gratte le crâne, perplexe, avec un point d’interrogation au-dessus.',
    ],
    [
        'el_druide_saisons',
        'Druide des saisons : druide elfe coupé en deux, une moitié en fleurs de printemps au soleil, l’autre moitié enneigée sous la lune, qui éternue.',
    ],
    [
        'el_gardienne_sources',
        'Gardienne des sources : druidesse elfe assise au bord d’une source claire, elle remplit les gourdes de ses alliés avec une cruche d’argent.',
    ],
    [
        'el_sylas',
        'Sylas, Murmureur des bêtes : rôdeur elfe aux cheveux en bataille qui chuchote à l’oreille d’un loup, le loup hoche la tête d’un air entendu.',
    ],
    [
        'el_liriel',
        'Liriel, Harpiste d’or : elfe gracieuse aux longues oreilles qui joue d’une grande harpe, les yeux fermés, une note de musique qui s’envole de ses doigts.',
    ],
    [
        'el_hetre',
        'Hêtre-soldat : arbre vivant au garde-à-vous, casque en coquille de noix, bouclier en écorce et branche en guise de lance.',
    ],
    [
        'el_astromancienne',
        'Astromancienne : elfe sur un balcon en bois au sommet d’un arbre, penchée sur un immense télescope en argent, des cartes du ciel qui s’envolent partout.',
    ],
    [
        'el_tigre',
        'Tigre blanc des neiges : grand tigre blanc rayé d’argent qui bondit dans la neige sous la lune, un flocon posé sur le bout du nez.',
    ],
    [
        'el_s_eclipse',
        'Éclipse de lune (sort) : la lune passe devant le soleil, toute une armée ennemie s’endort d’un coup en tas, avec des petits « zzz » qui montent.',
    ],
    [
        'el_pucelin',
        'Pucelin, roi des farfadets : petit roi farfadet à couronne de glands, assis sur un champignon-trône, entouré de feux follets qui lui servent de courtisans.',
    ],
    [
        'el_meme_racine',
        'Mémé Racine : vieille souche-grand-mère avec des lunettes et un chignon de branches, qui tricote une écharpe de mousse en surveillant ses petits sylvains.',
    ],
    [
        'el_cerf_lune',
        'Le Cerf-Lune : immense cerf blanc aux bois d’argent où brille un croissant de lune, qui bondit au sommet d’une colline au-dessus d’une forêt nocturne baignée de brume, ciel étoilé et pleine lune derrière lui.',
    ],
    [
        'el_s_migration',
        'Grande migration (sort) : déferlante de loups et de faucons qui traverse la forêt, un hérisson tient un panneau « priorité aux bêtes ».',
    ],
    [
        'el_s_canopee',
        'Chant de la canopée (sort) : chœur d’elfes perchés dans la canopée qui chantent, les arbres se mettent à danser et à pousser des bras.',
    ],
    [
        'el_zephyrine',
        'Zéphyrine, reine des vents : reine elfe aux cheveux qui flottent à l’horizontale, elle souffle et une tornade emporte des petits ennemis comme des feuilles mortes.',
    ],
    [
        'el_thalanor',
        'Thalanor, Arc-de-Lune : archer elfe légendaire aux cheveux argentés qui tire une pluie de flèches de lune depuis un arc en forme de croissant.',
    ],
    [
        'el_elandra',
        'Elandra, gardienne du Crépuscule : grande druidesse elfe debout sur un rocher au bord d’une falaise boisée, bâton levé, au moment où le soleil couchant et la lune se croisent dans un ciel orange et violet, des âmes lumineuses montent de la forêt en contrebas.',
    ],
    [
        'el_solenne',
        'Solenne, Druidesse d’or : druidesse elfe sereine, bras grands ouverts, un bâton orné de feuilles dans une main, des fleurs qui éclosent autour de ses pieds.',
    ],
];
