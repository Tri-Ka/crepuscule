// ELFES — extension 5 (50 cartes à débloquer dans les packs). Même barème que src/cards/elfes.ts.
// Thèmes mis en avant : les AÏEUX (tertres, esprits des anciens, morts qui reviennent en main ou en jeu, bonus par
// allié mort), le sous-bois aux CHAMPIGNONS (spores, venins, poisons qui endorment), les chasseurs de précision
// (archers de 2e ligne, flèche qui achève, chasse aux faucons), et les bêtes de la forêt qui vont en meute.

import { NAMES_EN } from './names-en.ts';
import { atk, builder, hp } from './helpers.ts';

/** Noms anglais (ids complets). Fusionnés dans NAMES_EN AVANT la construction des cartes. */
export const NAMES_EN_ELFES5: Record<string, string> = {
    el_oeuf_faucon: 'Falcon Egg',
    el_cepe: 'Prankster Porcini',
    el_herisson: 'Prickly Hedgehog',
    el_veilleuse_tertres: 'Barrow Watcher',
    el_s_pomme_pin: 'Falling Pinecone',
    el_s_ecorce: 'Barkskin',
    el_goupil: 'Sly Fox',
    el_archere_jumelle: 'Twin Archer',
    el_glaneuse: 'Gleaner of Memories',
    el_marcassin: 'Charging Piglet',
    el_parasol: 'Parasol Mushroom',
    el_ame_clairiere: 'Glade Spirit',
    el_lynx: 'Snow Lynx',
    el_rainette: 'Poison Tree Frog',
    el_s_fleche_chasseur: "Hunter's Arrow",
    el_s_souvenir: 'Ancestral Memory',
    el_chasseuse_faucon: 'Hawk Huntress',
    el_traqueuse: 'Troll Tracker',
    el_druidesse_spores: 'Spore Druid',
    el_tronc_creux: 'Hollow Trunk',
    el_mere_ourse: 'Mother Bear',
    el_chantre: 'Cantor of the Forebears',
    el_archere_cigue: 'Hemlock Archer',
    el_licorneau: 'Unicorn Foal',
    el_noisette: 'Hazel, Squirrel Chieftain',
    el_s_etreinte: 'Grasp of the Roots',
    el_s_veillee: "Forebears' Vigil",
    el_s_vesse: 'Puffball Burst',
    el_archer_feuillages: 'Foliage Archer',
    el_elan: 'Grumpy Elk',
    el_chamane_morilles: 'Morel Shaman',
    el_aieul: 'Returning Forebear',
    el_siffleuse: 'Pack Whistler',
    el_chene_lanterne: 'Lantern Oak',
    el_jaguar: 'Midnight Jaguar',
    el_gardien_tumulus: 'Barrow Guardian',
    el_s_battue: 'Grand Hunt',
    el_s_danse_saisons: 'Dance of the Seasons',
    el_chasseresse_cimes: 'Treetop Huntress',
    el_laie: 'Furious Sow',
    el_cerf_brumes: 'Mist Stag',
    el_treant_champi: 'Mushroom-Capped Ent',
    el_morillon: 'Morillon, Mushroom King',
    el_nimue: 'Nimue, Mother of Forebears',
    el_s_communion: 'Communion of Forebears',
    el_fenrel: 'Fenrel, the Ghost Wolf',
    el_ysandre: 'Ysandre, Twilight Eye',
    el_orme: 'Venerable Elm, the Forefather',
    el_s_tempete_feuilles: 'Leaf Storm',
    el_papy_grizzly: 'Grandpa Grizzly',
};
Object.assign(NAMES_EN, NAMES_EN_ELFES5);

const { creature: c, spell: s, sid } = builder('elfes');

export const ELFES5 = [
    // ----- 1 -----
    // l'œuf éclot quand on le casse
    c('oeuf_faucon', 'Œuf de faucon', 1, 0, 1, { tags: ['bete'], onDeath: [{ t: 'summon', id: sid('faucon'), n: 1 }] }),
    // en mourant, le cèpe lâche ses spores sur l'ennemi le plus fort
    c('cepe', 'Cèpe farceur', 1, 1, 1, { tags: ['esprit'], onDeath: [{ t: 'poisonEnemy' }] }),
    c('herisson', 'Hérisson piquant', 1, 0, 2, { tags: ['bete'], scaling: [atk(1, { c: 'front' })] }),
    c('veilleuse_tertres', 'Veilleuse des tertres', 1, 1, 1, { tags: ['druide'], scaling: [atk(1, { c: 'dead' })] }),
    s('pomme_pin', 'Chute de pomme de pin', 1, 'enemy', [{ t: 'hitTarget', n: 2 }]),
    s('ecorce', 'Peau d’écorce', 1, 'ally', [{ t: 'armorTarget' }]),

    // ----- 2 -----
    // le goupil file avec la dernière carte piochée par l'adversaire
    c('goupil', 'Goupil le malin', 2, 2, 1, { tags: ['bete'], onPlay: [{ t: 'discardEnemy', n: 1 }] }),
    c('archere_jumelle', 'Archère jumelle', 2, 1, 3, {
        tags: ['archer'],
        scaling: [atk(1, { c: 'adjTag', tag: 'archer' })],
    }),
    c('glaneuse', 'Glaneuse de souvenirs', 2, 1, 2, { tags: ['druide'], onPlay: [{ t: 'returnFromGrave', n: 1 }] }),
    c('marcassin', 'Marcassin fonceur', 2, 3, 1, { tags: ['bete'], kw: ['raid'] }),
    c('parasol', 'Champignon-parasol', 2, 0, 3, {
        tags: ['sylvain'],
        kw: ['rempart'],
        onPlay: [{ t: 'buffAdjacent', atk: 0, hp: 1 }],
    }),
    c('ame_clairiere', 'Âme de la clairière', 2, 2, 2, {
        tags: ['esprit'],
        onDeath: [{ t: 'summon', id: sid('follet'), n: 1 }],
    }),
    c('lynx', 'Lynx des neiges', 2, 2, 2, { tags: ['bete'], scaling: [hp(1, { c: 'night' })] }),
    c('rainette', 'Rainette venimeuse', 2, 2, 1, { tags: ['bete'], kw: ['venin'] }),
    s('fleche_chasseur', 'Flèche du chasseur', 2, 'enemy', [{ t: 'killTargetIfHpLE', n: 3 }]),
    s('souvenir', 'Souvenir des aïeux', 2, 'none', [
        { t: 'returnFromGrave', n: 1 },
        { t: 'draw', n: 1 },
    ]),

    // ----- 3 -----
    c('chasseuse_faucon', 'Chasseuse au faucon', 3, 2, 2, {
        tags: ['archer'],
        onPlay: [{ t: 'summon', id: sid('faucon'), n: 1 }],
    }),
    c('traqueuse', 'Traqueuse de trolls', 3, 3, 3, { tags: ['rodeur'], kw: ['perforant'] }),
    // les spores empoisonnent puis assomment la cible
    c('druidesse_spores', 'Druidesse des spores', 3, 2, 2, {
        tags: ['druide'],
        onPlay: [{ t: 'poisonEnemy' }, { t: 'sleepEnemy' }],
    }),
    // le vieux tronc recrache le dernier allié tombé
    c('tronc_creux', 'Tronc creux', 3, 1, 3, {
        tags: ['sylvain'],
        kw: ['rempart'],
        onDeath: [{ t: 'returnFromGrave', n: 1 }],
    }),
    c('mere_ourse', 'Mère ourse', 3, 3, 3, { tags: ['bete'], scaling: [atk(1, { c: 'adjTag', tag: 'bete' })] }),
    c('chantre', 'Chantre des aïeux', 3, 3, 3, { tags: ['druide'], scaling: [atk(1, { c: 'dead' })] }),
    c('archere_cigue', 'Archère à la ciguë', 3, 1, 2, {
        tags: ['archer'],
        kw: ['venin'],
        onPlay: [{ t: 'hitEnemy', n: 1 }],
    }),
    c('licorneau', 'Licorneau', 3, 2, 3, { tags: ['bete'], onPlay: [{ t: 'healHeart', n: 1 }] }),
    // la cheffe des écureuils ordonne un tir de glands sur toute la ligne ennemie
    c('noisette', 'Noisette, cheffe des écureuils', 3, 3, 3, {
        tags: ['bete'],
        onPlay: [{ t: 'hitAllEnemies', n: 1 }],
    }),
    s('etreinte', 'Étreinte des racines', 3, 'enemy', [{ t: 'hitTarget', n: 2 }, { t: 'sleepTarget' }]),
    s('veillee', 'Veillée des aïeux', 3, 'none', [{ t: 'returnFromGrave', n: 2 }]),
    s('vesse', 'Vesse-de-loup', 3, 'none', [{ t: 'hitAllEnemies', n: 1 }, { t: 'poisonEnemy' }]),

    // ----- 4 -----
    c('archer_feuillages', 'Archer des feuillages', 4, 3, 3, {
        tags: ['archer'],
        kw: ['perforant'],
        onPlay: [{ t: 'hitEnemy', n: 1 }],
    }),
    c('elan', 'Élan bourru', 4, 3, 5, { tags: ['bete'], kw: ['rempart'] }),
    c('chamane_morilles', 'Chamane des morilles', 4, 3, 3, {
        tags: ['druide'],
        onPlay: [{ t: 'poisonEnemy' }, { t: 'hitEnemy', n: 1 }],
    }),
    // un ancêtre revient d'entre les morts et ramène avec lui le dernier allié tombé
    c('aieul', 'Aïeul revenant', 4, 2, 3, { tags: ['esprit'], onPlay: [{ t: 'reviveFromGrave', n: 1 }] }),
    c('siffleuse', 'Siffleuse de meute', 4, 3, 2, {
        tags: ['rodeur'],
        onPlay: [{ t: 'summon', id: sid('loup'), n: 1 }],
    }),
    c('chene_lanterne', 'Chêne-lanterne', 4, 2, 4, {
        tags: ['sylvain'],
        kw: ['rempart'],
        onPlay: [{ t: 'summon', id: sid('follet'), n: 1 }],
    }),
    c('jaguar', 'Jaguar de minuit', 4, 4, 2, { tags: ['bete'], kw: ['raid'], scaling: [atk(1, { c: 'night' })] }),
    c('gardien_tumulus', 'Gardien du tumulus', 4, 3, 3, {
        tags: ['sylvain'],
        onDeath: [{ t: 'summon', id: sid('sylvain'), n: 1 }],
    }),
    s('battue', 'Grande battue', 4, 'none', [
        { t: 'summon', id: sid('loup'), n: 1 },
        { t: 'summon', id: sid('faucon'), n: 1 },
        { t: 'draw', n: 1 },
    ]),
    s('danse_saisons', 'Danse des saisons', 4, 'none', [
        { t: 'buffAllies', atk: 1, hp: 1 },
        { t: 'healHeart', n: 1 },
    ]),

    // ----- 5 -----
    c('chasseresse_cimes', 'Chasseresse des cimes', 5, 4, 3, {
        tags: ['archer'],
        scaling: [atk(1, { c: 'back' })],
        onPlay: [{ t: 'hitEnemy', n: 2 }],
    }),
    c('laie', 'Laie furibonde', 5, 5, 5, { tags: ['bete'], kw: ['raid'] }),
    c('cerf_brumes', 'Cerf des brumes', 5, 4, 5, { tags: ['bete'], onPlay: [{ t: 'sleepEnemy' }] }),
    // à sa mort, le vieux tréant libère un nuage de spores
    c('treant_champi', 'Tréant champignonneux', 5, 3, 5, {
        tags: ['sylvain'],
        kw: ['rempart'],
        onDeath: [{ t: 'poisonEnemy' }],
    }),
    // pleine illustration
    c('morillon', 'Morillon, roi des champignons', 5, 3, 4, { tags: ['esprit'], onPlay: [{ t: 'poisonAllEnemies' }] }),
    // carte d'or
    c('nimue', 'Nimue, mère des aïeux', 5, 3, 4, {
        tags: ['druide'],
        onPlay: [
            { t: 'returnFromGrave', n: 1 },
            { t: 'healHeart', n: 1 },
        ],
    }),
    s('communion', 'Communion des aïeux', 5, 'none', [{ t: 'reviveFromGrave', n: 2 }]),

    // ----- 6 -----
    // le vieux grizzly laisse en partant de quoi raconter des histoires
    c('papy_grizzly', 'Papy Grizzly', 6, 6, 6, { tags: ['bete'], onDeath: [{ t: 'draw', n: 1 }] }),
    // pleine illustration
    c('fenrel', 'Fenrel, le Loup-fantôme', 6, 5, 5, {
        tags: ['bete'],
        kw: ['raid'],
        scaling: [atk(1, { c: 'allyTag', tag: 'bete' })],
    }),
    c('ysandre', 'Ysandre, l’Œil-du-Crépuscule', 6, 4, 4, {
        tags: ['archer'],
        kw: ['perforant'],
        scaling: [atk(1, { c: 'back' })],
        onPlay: [{ t: 'hitEnemy', n: 3 }],
    }),
    // carte d'or
    c('orme', 'Vénérable Orme, l’Aïeul', 6, 3, 6, {
        tags: ['sylvain'],
        kw: ['rempart'],
        onPlay: [{ t: 'reviveFromGrave', n: 1 }],
    }),
    s('tempete_feuilles', 'Tempête de feuilles', 6, 'none', [
        { t: 'hitAllEnemies', n: 3 },
        { t: 'draw', n: 1 },
    ]),
];

/** Raretés (les absentes sont classiques). */
export const RARITY_ELFES5: Record<string, 'rare' | 'legendaire'> = {
    el_goupil: 'rare',
    el_rainette: 'rare',
    el_druidesse_spores: 'rare',
    el_chantre: 'rare',
    el_archere_cigue: 'rare',
    el_s_etreinte: 'rare',
    el_aieul: 'rare',
    el_chamane_morilles: 'rare',
    el_gardien_tumulus: 'rare',
    el_s_battue: 'rare',
    el_chasseresse_cimes: 'rare',
    el_cerf_brumes: 'rare',
    el_treant_champi: 'rare',
    el_s_communion: 'rare',
    el_s_tempete_feuilles: 'rare',
    el_noisette: 'legendaire',
    el_morillon: 'legendaire',
    el_nimue: 'legendaire',
    el_fenrel: 'legendaire',
    el_ysandre: 'legendaire',
    el_orme: 'legendaire',
};

/** Légendaires au design pleine illustration (les cartes d'or en font aussi partie). */
export const FULL_ART_ELFES5 = new Set<string>(['el_morillon', 'el_fenrel', 'el_nimue', 'el_orme']);

/** Cartes d'or : illustration gravée dorée. */
export const FULL_GOLD_ELFES5 = new Set<string>(['el_nimue', 'el_orme']);

/** Réaction au cycle Jour / Nuit (cartes sans effet de cycle propre). */
export const CYCLE_ELFES5: Record<string, ['atk' | 'hp', number, 'day' | 'night']> = {
    el_cepe: ['hp', 1, 'night'], // les champignons poussent la nuit
    el_goupil: ['atk', 1, 'night'], // le renard chasse à la nuit tombée
    el_marcassin: ['atk', 1, 'night'], // les sangliers fouillent le sous-bois la nuit
    el_licorneau: ['hp', 1, 'day'], // sa corne brille au soleil
    el_elan: ['atk', -1, 'night'], // myope comme une taupe dans le noir
    el_chene_lanterne: ['atk', 1, 'night'], // ses lanternes s'allument
    el_laie: ['hp', 1, 'day'], // fait la sieste au soleil et reprend des forces
};

/** Description de l'illustration (style cartoon comique, voir art/prompts/cartes.mjs). */
export const ART_ELFES5: [string, string][] = [
    [
        'el_oeuf_faucon',
        'Œuf de faucon : gros œuf moucheté posé dans un nid de brindilles, une fissure sur le dessus d’où dépasse un petit bec qui pépie, une plume collée sur la coquille.',
    ],
    [
        'el_cepe',
        'Cèpe farceur : petit champignon cèpe au chapeau brun avec deux yeux malicieux et des bras minuscules, qui ricane en lâchant un nuage de spores sur un gobelin qui éternue.',
    ],
    [
        'el_herisson',
        'Hérisson piquant : hérisson roulé en boule au milieu du chemin, piquants hérissés, une pomme plantée sur le dos, un orc qui saute à cloche-pied en se tenant le pied.',
    ],
    [
        'el_veilleuse_tertres',
        'Veilleuse des tertres : jeune druidesse elfe assise sur un petit tertre herbeux sous la lune, lanterne à la main, qui raconte des histoires à des pierres levées couvertes de mousse.',
    ],
    [
        'el_s_pomme_pin',
        'Chute de pomme de pin (sort) : énorme pomme de pin qui tombe d’un sapin pile sur le casque d’un chevalier ennemi, des étoiles tournent autour de sa tête, un écureuil siffle innocemment.',
    ],
    [
        'el_s_ecorce',
        'Peau d’écorce (sort) : la peau d’un elfe se couvre d’écorce de chêne comme une armure, il toque sur son propre bras d’un air ravi, une flèche rebondit dessus.',
    ],
    [
        'el_goupil',
        'Goupil le malin : renard roux en petit gilet qui s’éloigne sur la pointe des pattes avec une carte à jouer dans la gueule, clin d’œil complice, un ogre fouille ses poches derrière lui.',
    ],
    [
        'el_archere_jumelle',
        'Archère jumelle : deux archères elfes identiques dos à dos, mêmes tresses, même grimace concentrée, qui tirent en miroir chacune de leur côté.',
    ],
    [
        'el_glaneuse',
        'Glaneuse de souvenirs : druidesse elfe qui ramasse des feuilles mortes lumineuses dans un panier, chaque feuille montre le visage souriant d’un ancien camarade.',
    ],
    [
        'el_marcassin',
        'Marcassin fonceur : petit marcassin rayé qui charge tête baissée, les pattes en moulinet, un nuage de poussière derrière lui et une fleur coincée sur le groin.',
    ],
    [
        'el_parasol',
        'Champignon-parasol : grand champignon élancé au chapeau en ombrelle sous lequel deux petits elfes s’abritent de la pluie, le champignon a l’air très fier de rendre service.',
    ],
    [
        'el_ame_clairiere',
        'Âme de la clairière : petit esprit elfe translucide et lumineux qui danse au milieu d’une clairière, des feux follets qui tournent autour de lui comme des lucioles.',
    ],
    [
        'el_lynx',
        'Lynx des neiges : lynx au pelage gris pommelé et aux grands pinceaux sur les oreilles, assis dans la neige sous la lune, qui fait la moue avec un flocon sur la moustache.',
    ],
    [
        'el_rainette',
        'Rainette venimeuse : minuscule grenouille bleue et jaune vif sur une feuille de nénuphar, qui gonfle sa gorge d’un air menaçant, une mouche s’enfuit en criant.',
    ],
    [
        'el_s_fleche_chasseur',
        'Flèche du chasseur (sort) : une flèche elfique à plumes vertes file en ligne droite vers un troll déjà tout cabossé et couvert de pansements, qui ouvre de grands yeux.',
    ],
    [
        'el_s_souvenir',
        'Souvenir des aïeux (sort) : un vieil album de feuilles séchées s’ouvre tout seul, un petit elfe fantôme en sort en saluant et retourne dans la main d’une druidesse.',
    ],
    [
        'el_chasseuse_faucon',
        'Chasseuse au faucon : archère elfe au gant de cuir levé d’où s’envole un faucon, elle bande son arc de l’autre main, le faucon lui a piqué son chapeau à plume.',
    ],
    [
        'el_traqueuse',
        'Traqueuse de trolls : rôdeuse elfe encapuchonnée qui suit d’énormes empreintes de pas à la loupe, une lance perçante sur l’épaule, sans voir le troll endormi juste derrière elle.',
    ],
    [
        'el_druidesse_spores',
        'Druidesse des spores : druidesse elfe au chapeau-champignon qui souffle dans une vesse-de-loup comme dans une trompette, un nuage vert endort un ennemi qui tousse.',
    ],
    [
        'el_tronc_creux',
        'Tronc creux : vieux tronc d’arbre creux au visage ridé, bouche grande ouverte, d’où ressort en titubant un petit elfe tout ébouriffé couvert de toiles d’araignée.',
    ],
    [
        'el_mere_ourse',
        'Mère ourse : grosse ourse brune en tablier fleuri, deux oursons accrochés à ses jambes, qui gronde en brandissant une cuillère en bois pleine de miel.',
    ],
    [
        'el_chantre',
        'Chantre des aïeux : druide elfe barbu qui chante à pleins poumons devant des pierres tombales moussues, des petits fantômes d’elfes reprennent le refrain en chœur.',
    ],
    [
        'el_archere_cigue',
        'Archère à la ciguë : archère elfe accroupie dans les herbes hautes qui trempe délicatement la pointe de sa flèche dans une fleur de ciguë, en se pinçant le nez.',
    ],
    [
        'el_licorneau',
        'Licorneau : bébé licorne tout pataud aux sabots trop grands, corne minuscule qui brille, qui trébuche dans un champ de fleurs en semant des petites étoiles.',
    ],
    [
        'el_noisette',
        'Noisette, cheffe des écureuils : écureuil roux en casque de gland et écharpe de commandant, debout sur une branche, qui pointe son épée-brindille tandis qu’une armée d’écureuils bombarde l’ennemi de noisettes.',
    ],
    [
        'el_s_etreinte',
        'Étreinte des racines (sort) : de grosses racines sortent du sol et enlacent un orc comme dans un câlin trop serré, il bâille et s’endort, le visage écrasé contre une racine.',
    ],
    [
        'el_s_veillee',
        'Veillée des aïeux (sort) : feu de camp sous les étoiles où deux elfes fantômes lumineux se lèvent de leurs tombes en s’étirant et viennent se réchauffer les mains.',
    ],
    [
        'el_s_vesse',
        'Vesse-de-loup (sort) : un gros champignon rond explose comme un ballon sous le pied d’un ogre, un nuage de poussière verte enveloppe toute la rangée ennemie qui tousse.',
    ],
    [
        'el_archer_feuillages',
        'Archer des feuillages : archer elfe entièrement camouflé de feuilles et de branchages, seuls ses yeux et la pointe de sa flèche dépassent d’un buisson, un oiseau fait son nid sur sa tête.',
    ],
    [
        'el_elan',
        'Élan bourru : énorme élan aux bois gigantesques, l’air ronchon, planté au milieu d’un pont de bois, des petits ennemis coincés dans ses bois qui gigotent.',
    ],
    [
        'el_chamane_morilles',
        'Chamane des morilles : chamane elfe à la barbe de mousse coiffé d’une morille géante, qui agite un bâton à grelots-champignons au-dessus d’une marmite verte qui bouillonne.',
    ],
    [
        'el_aieul',
        'Aïeul revenant : vieil elfe fantôme translucide à longue barbe flottante, qui tend la main à un jeune elfe qui sort de terre en époussetant sa tunique, l’air surpris d’être de retour.',
    ],
    [
        'el_siffleuse',
        'Siffleuse de meute : rôdeuse elfe qui siffle avec deux doigts dans la bouche, un loup surgit à toute vitesse des fougères, la langue au vent et la queue en hélice.',
    ],
    [
        'el_chene_lanterne',
        'Chêne-lanterne : chêne vivant trapu aux branches couvertes de petites lanternes en papier, un feu follet se pose sur son nez et il louche pour le regarder.',
    ],
    [
        'el_jaguar',
        'Jaguar de minuit : jaguar noir aux taches presque invisibles qui bondit hors de l’ombre sous la lune, seuls ses yeux jaunes et ses crocs brillent dans la nuit.',
    ],
    [
        'el_gardien_tumulus',
        'Gardien du tumulus : grand sylvain couvert de lierre posé comme un menhir sur un tumulus herbeux, des jeunes pousses de sylvain qui dépassent du sol à ses pieds.',
    ],
    [
        'el_s_battue',
        'Grande battue (sort) : rabatteurs elfes qui tapent sur des casseroles dans les bois, un loup et un faucon surgissent ensemble, un sanglier effrayé file dans l’autre sens.',
    ],
    [
        'el_s_danse_saisons',
        'Danse des saisons (sort) : ronde d’elfes qui dansent main dans la main, au-dessus d’eux le ciel passe du printemps fleuri à l’hiver neigeux en un seul tourbillon de feuilles.',
    ],
    [
        'el_chasseresse_cimes',
        'Chasseresse des cimes : chasseresse elfe suspendue la tête en bas à une haute branche par les jambes, qui tire calmement une flèche vers le sol, ses cheveux pendent vers le bas.',
    ],
    [
        'el_laie',
        'Laie furibonde : énorme laie aux défenses recourbées qui fonce en soufflant de la vapeur par les naseaux, une ribambelle de marcassins qui courent derrière elle en file.',
    ],
    [
        'el_cerf_brumes',
        'Cerf des brumes : grand cerf gris argenté à demi fondu dans un banc de brume, ses bois portent des toiles d’araignée perlées de rosée, un ennemi bâille en le regardant.',
    ],
    [
        'el_treant_champi',
        'Tréant champignonneux : vieux tréant voûté au tronc couvert de champignons de toutes les couleurs, qui éternue un nuage de spores dans un grand mouchoir de feuilles.',
    ],
    [
        'el_morillon',
        'Morillon, roi des champignons : petit roi champignon à chapeau de morille couronné d’or, dans la moitié haute de l’image, juché sur un trône de champignons géants dans un sous-bois humide ; il lève son sceptre et des nuages de spores vertes et violettes se déversent sur une plaine où une armée ennemie tousse et verdit, sous un ciel de crépuscule brumeux.',
    ],
    [
        'el_nimue',
        'Nimue, mère des aïeux : grande druidesse elfe âgée aux cheveux blancs tressés de feuilles, dans la moitié haute de l’image, debout entre les racines d’un arbre immense, bras ouverts ; autour d’elle s’élèvent des âmes lumineuses d’elfes qui reviennent, et en contrebas une clairière parsemée de pierres levées baignée d’une lumière dorée de fin de jour.',
    ],
    [
        'el_s_communion',
        'Communion des aïeux (sort) : cercle de pierres levées illuminé sous la lune, deux grands guerriers elfes fantômes se reforment au centre et retrouvent leurs couleurs.',
    ],
    [
        'el_fenrel',
        'Fenrel, le Loup-fantôme : immense loup spectral blanc bleuté aux yeux d’argent, dans la moitié haute de l’image, hurlant au sommet d’un rocher sous une pleine lune énorme ; derrière lui une meute de loups et de bêtes de la forêt surgit d’une forêt de pins noirs enneigée, brume au ras du sol.',
    ],
    [
        'el_ysandre',
        'Ysandre, l’Œil-du-Crépuscule : archère elfe légendaire à la capuche violette, un œil doré qui brille, perchée au sommet d’un grand arbre, qui décoche une flèche dorée à travers trois pommes alignées.',
    ],
    [
        'el_orme',
        'Vénérable Orme, l’Aïeul : orme gigantesque et millénaire au visage sage et à la longue barbe de lichen, dans la moitié haute de l’image, ses branches immenses étendues comme des bras protecteurs ; à ses racines, de petits elfes et des sylvains se relèvent de l’herbe, au milieu d’une vallée boisée sous un ciel doré du soir.',
    ],
    [
        'el_papy_grizzly',
        'Papy Grizzly : vieux grizzly à lunettes rondes et pull tricoté, assis dans un fauteuil à bascule devant sa caverne, qui raconte une histoire à des oursons en agitant une patte énorme.',
    ],
    [
        'el_s_tempete_feuilles',
        'Tempête de feuilles (sort) : immense tourbillon de feuilles d’automne tranchantes qui balaie le champ de bataille, des ennemis tournoient dedans comme dans une machine à laver.',
    ],
];
