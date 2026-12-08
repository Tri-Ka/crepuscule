// Extension « L'Antre » des Dragons : 30 cartes. Peu de petites créatures (des kobolds qui préparent la place du
// maître en bénissant des emplacements), beaucoup de grands dragons, et des sorts qui préparent l'antre.
import { builder, atk, hp, trap, bless, trapAll, blessAll, blessNear, blessOwn } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';
import type { Card } from '../types.ts';

const { creature: c, spell: s } = builder('dragons');

Object.assign(NAMES_EN, {
    dr_s_antre: 'Lair',
    dr_s_nid_braises: 'Ember Nest',
    dr_s_tas_or: 'Bed of Gold',
    dr_s_fumees_antre: 'Lair Fumes',
    dr_s_souffle_cendres: 'Ash Breath',
    dr_s_rugissement_antre: 'Lair Roar',
    dr_s_ecailles_ancestrales: 'Ancestral Scales',
    dr_s_colere_wyrm: 'Wyrm’s Wrath',
    dr_kobold_balayeur: 'Sweeper Kobold',
    dr_kobold_porte_torche: 'Torchbearer Kobold',
    dr_kobold_ecailleur: 'Scale-Polisher Kobold',
    dr_gardienne_antre: 'Lair Keeper',
    dr_dragon_couvant: 'Brooding Dragon',
    dr_gardienne_nid: 'Nest Warden',
    dr_drake_fournaise: 'Furnace Drake',
    dr_wyverne_falaises: 'Cliff Wyvern',
    dr_dragonne_neiges: 'Snow Dragoness',
    dr_wyrm_antre: 'Lair Wyrm',
    dr_dragon_brumes: 'Mist Dragon',
    dr_dragon_basalte: 'Basalt Dragon',
    dr_dragonne_ambre: 'Amber Dragoness',
    dr_vieux_wyrm_dormeur: 'Old Sleeping Wyrm',
    dr_dragon_obsidienne: 'Obsidian Dragon',
    dr_dragon_tonnerre: 'Thunder Dragon',
    dr_dragon_montagne: 'Peak Dragon',
    dr_dragon_saphir: 'Sapphire Dragon',
    dr_ignaroth: 'Ignaroth, Mountain-Eater',
    dr_morgrath: 'Morgrath, Scourge of the Rifts',
    dr_sylvarys: 'Sylvarys, Mother of the Lair',
    dr_vaelgor: 'Vaëlgor, the Last Elder',
});

export const DRAGONS3: Card[] = [
    // --- préparer l'antre ---
    s('antre', 'Antre', 2, 'allySlot', [bless({ atk: 3, hp: 3 })]),
    s('nid_braises', 'Nid de braises', 2, 'allySlot', [bless({ atk: 2, raid: true })]),
    s('tas_or', 'Lit de pièces d’or', 3, 'none', [blessAll({ hp: 1, armor: true })]),
    s('fumees_antre', 'Fumées de l’antre', 2, 'enemySlot', [trap({ dmg: 2, sleep: true })]),
    s('souffle_cendres', 'Souffle de cendres', 3, 'none', [{ t: 'hitAllEnemies', n: 1 }, trapAll({ dmg: 1 })]),
    s('rugissement_antre', 'Rugissement de l’antre', 2, 'enemy', [{ t: 'sleepTarget' }, { t: 'weakenTarget', atk: 1 }]),
    s('ecailles_ancestrales', 'Écailles ancestrales', 3, 'ally', [{ t: 'armorTarget' }, { t: 'buffTarget', atk: 3, hp: 3 }]),
    s('colere_wyrm', 'Colère du wyrm', 4, 'enemy', [{ t: 'hitTarget', n: 6 }]),

    // --- les serviteurs : peu nombreux, ils font la place ---
    c('kobold_balayeur', 'Kobold balayeur', 1, 1, 2, { tags: ['kobold'], onDeath: [blessOwn({ atk: 2, hp: 1 })] }),
    c('kobold_porte_torche', 'Kobold porte-flambeau', 2, 2, 2, { tags: ['kobold'], onPlay: [blessNear({ atk: 1 })] }),
    c('kobold_ecailleur', 'Kobold écailleur', 2, 1, 3, {
        tags: ['kobold'],
        onDeath: [blessOwn({ hp: 2, armor: true })],
    }),
    c('gardienne_antre', 'Gardienne de l’antre', 3, 3, 4, { tags: ['dragonnier'], onPlay: [blessNear({ atk: 2 })] }),

    // --- les grands dragons ---
    c('dragon_couvant', 'Dragon couvant', 4, 3, 7, {
        tags: ['dragon'],
        kw: ['rempart'],
        onDeath: [blessOwn({ atk: 3, hp: 3 })],
    }),
    c('gardienne_nid', 'Gardienne du nid', 4, 4, 6, { tags: ['dragon'], onPlay: [blessAll({ atk: 1, hp: 1 })] }),
    c('drake_fournaise', 'Drake de la fournaise', 4, 5, 5, { tags: ['dragon'], onPlay: [{ t: 'hitEnemy', n: 1 }] }),
    c('wyverne_falaises', 'Wyverne des falaises', 4, 5, 4, { tags: ['wyverne'], kw: ['raid', 'perforant'] }),
    c('dragonne_neiges', 'Dragonne des neiges', 4, 4, 7, { tags: ['dragon'], onPlay: [trapAll({ atk: -1 })] }),
    c('wyrm_antre', 'Wyrm de l’antre', 5, 7, 7, { tags: ['dragon'], kw: ['rempart'] }),
    c('dragon_brumes', 'Dragon des brumes', 5, 6, 7, { tags: ['dragon'], onPlay: [trapAll({ sleep: true })] }),
    c('dragon_basalte', 'Dragon de basalte', 5, 5, 9, { tags: ['dragon'], kw: ['armure'] }),
    c('dragonne_ambre', 'Dragonne d’ambre', 5, 5, 7, { tags: ['dragon'], onPlay: [{ t: 'healHeart', n: 3 }] }),
    c('vieux_wyrm_dormeur', 'Vieux wyrm dormeur', 5, 9, 9, { tags: ['dragon'], sleeps: 'day' }),
    c('dragon_saphir', 'Dragon de saphir', 5, 6, 7, { tags: ['dragon'], onPlay: [{ t: 'sleepEnemy' }] }),
    c('dragon_obsidienne', 'Dragon d’obsidienne', 6, 8, 9, { tags: ['dragon'], kw: ['perforant'] }),
    c('dragon_tonnerre', 'Dragon du tonnerre', 6, 7, 8, { tags: ['dragon'], onPlay: [{ t: 'hitEnemy', n: 3 }] }),
    c('dragon_montagne', 'Dragon des cimes', 6, 8, 9, { tags: ['dragon'], scaling: [atk(2, { c: 'alone' })] }),

    // --- légendaires ---
    c('ignaroth', 'Ignaroth, Dévoreur de montagnes', 6, 9, 9, {
        tags: ['dragon'],
        kw: ['raid'],
        scaling: [atk(2, { c: 'alone' }), hp(2, { c: 'alone' })],
    }),
    c('morgrath', 'Morgrath, Fléau des failles', 6, 7, 8, { tags: ['dragon'], onPlay: [{ t: 'hitAllEnemies', n: 2 }] }),
    c('sylvarys', 'Sylvarys, Mère de l’antre', 5, 6, 7, { tags: ['dragon'], onPlay: [blessAll({ atk: 1, raid: true })] }),
    c('vaelgor', 'Vaëlgor, le Dernier Ancien', 6, 8, 9, { tags: ['dragon'], kw: ['rempart', 'armure'] }),
];

export const RARITY_DRAGONS3: Record<string, 'rare' | 'legendaire'> = {
    dr_s_tas_or: 'rare',
    dr_s_souffle_cendres: 'rare',
    dr_s_ecailles_ancestrales: 'rare',
    dr_dragon_couvant: 'rare',
    dr_gardienne_nid: 'rare',
    dr_wyverne_falaises: 'rare',
    dr_wyrm_antre: 'rare',
    dr_dragon_saphir: 'rare',
    dr_dragon_tonnerre: 'rare',
    dr_dragon_montagne: 'rare',
    dr_ignaroth: 'legendaire',
    dr_morgrath: 'legendaire',
    dr_sylvarys: 'legendaire',
    dr_vaelgor: 'legendaire',
};

/** Description de l'illustration de chaque carte (planches art/planches/planche-dragons3-*). */
export const ART_DRAGONS3: [string, string][] = [
    ['dr_s_antre', 'Antre : grotte de montagne vue depuis l’entrée, un tas d’or brille au fond, un kobold minuscule balaie le seuil en levant les yeux vers l’immense ombre d’un dragon qui approche, air respectueux.'],
    ['dr_s_nid_braises', 'Nid de braises : nid de pierres noires rempli de braises rougeoyantes, des étincelles montent en spirale, un dragonnet roux s’y étire en bâillant, yeux mi-clos.'],
    ['dr_s_tas_or', 'Lit de pièces d’or : énorme tas de pièces et de coupes dorées vu en contre-plongée, un kobold à plat ventre au sommet l’égalise avec une pelle, l’air très fier.'],
    ['dr_s_fumees_antre', 'Fumées de l’antre : fumée violette épaisse qui sort d’une crevasse, un aventurier humain en armure recule en toussant, les yeux qui pleurent, devant l’entrée d’une grotte.'],
    ['dr_s_souffle_cendres', 'Souffle de cendres : vue aérienne d’un champ de bataille où retombe une pluie de cendres grises et de braises, des soldats ennemis lèvent leurs boucliers au-dessus de leur tête, inquiets.'],
    ['dr_s_rugissement_antre', 'Rugissement de l’antre : gueule de dragon géante qui rugit depuis l’ombre d’une grotte, un chevalier ennemi au premier plan a lâché son épée et se bouche les oreilles, terrifié.'],
    ['dr_s_ecailles_ancestrales', 'Écailles ancestrales : gros plan sur une poitrine de dragon couverte d’écailles bronze qui s’illuminent une à une de runes dorées, une flèche ennemie se brise dessus.'],
    ['dr_s_colere_wyrm', 'Colère du wyrm : un wyrm écarlate plonge du ciel, gueule ouverte, sur un géant ennemi qui lève les bras en catastrophe, vue de profil, dramatique.'],
    ['dr_kobold_balayeur', 'Kobold balayeur : kobold au casque trop grand qui balaie une dalle de pierre avec un balai plus grand que lui, vu de dos, regard inquiet par-dessus l’épaule.'],
    ['dr_kobold_porte_torche', 'Kobold porte-flambeau : kobold qui brandit deux torches à bout de bras dans un couloir sombre, éclairé par en dessous, sourire nerveux.'],
    ['dr_kobold_ecailleur', 'Kobold écailleur : kobold assis sur la queue d’un dragon endormi, il frotte une écaille avec un chiffon, langue tirée de concentration.'],
    ['dr_gardienne_antre', 'Gardienne de l’antre : dragonnière humaine en armure d’écailles, lance plantée au sol, debout devant l’entrée d’une grotte, regard sévère vers le spectateur, un œil de dragon luit derrière elle.'],
    ['dr_dragon_couvant', 'Dragon couvant : gros dragon vert olive couché en rond sur un nid de rochers, ailes repliées en toit au-dessus de ses œufs, il grogne vers le spectateur, méfiant.'],
    ['dr_gardienne_nid', 'Gardienne du nid : dragonne émeraude trapue dressée sur ses pattes arrière, ailes déployées en bouclier au-dessus de trois œufs, grognement protecteur.'],
    ['dr_drake_fournaise', 'Drake de la fournaise : drake orange au corps craquelé de lave, il marche lourdement dans une forge naine en ruine, de la fumée sort de ses narines, regard buté.'],
    ['dr_wyverne_falaises', 'Wyverne des falaises : wyverne grise qui se jette en piqué depuis une falaise, serres en avant, vue de dessus, mouettes affolées autour.'],
    ['dr_dragonne_neiges', 'Dragonne des neiges : dragonne blanche et bleu glacé couchée dans la neige, elle souffle un givre qui recouvre le sol devant elle, regard calme et froid.'],
    ['dr_wyrm_antre', 'Wyrm de l’antre : wyrm bronze énorme couché devant l’entrée d’une grotte, menton posé sur ses pattes croisées, regard sévère, fumée lente aux naseaux.'],
    ['dr_dragon_brumes', 'Dragon des brumes : dragon gris perle à moitié dissous dans une brume épaisse au-dessus d’un lac, seuls ses yeux jaunes et ses cornes sont nets, inquiétant.'],
    ['dr_dragon_basalte', 'Dragon de basalte : dragon massif fait de colonnes de basalte noir, de la mousse pousse sur son dos, il avance d’un pas lent, des cailloux roulent sous ses pattes, impassible.'],
    ['dr_dragonne_ambre', 'Dragonne d’ambre : dragonne dorée translucide comme de l’ambre, des insectes figés dans ses écailles, elle penche la tête vers le spectateur avec bienveillance, lumière chaude.'],
    ['dr_vieux_wyrm_dormeur', 'Vieux wyrm dormeur : wyrm gigantesque et ridé qui ronfle couché sur un tas d’or, une bulle de fumée à la narine, des kobolds marchent sur la pointe des pieds autour de lui.'],
    ['dr_dragon_obsidienne', 'Dragon d’obsidienne : dragon noir aux écailles de verre volcanique tranchantes, il fend un rocher d’un coup de queue, des éclats brillants volent, regard féroce.'],
    ['dr_dragon_tonnerre', 'Dragon du tonnerre : dragon bleu nuit dans un ciel d’orage, la foudre jaillit de ses cornes vers le sol, ailes grandes ouvertes, rugissement furieux, vu en contre-plongée.'],
    ['dr_dragon_montagne', 'Dragon des cimes : dragon rubis colossal enroulé autour d’un pic enneigé, ailes repliées, il regarde le spectateur de haut d’un œil mi-clos, nuages à ses pieds.'],
    ['dr_dragon_saphir', 'Dragon de saphir : dragon bleu profond aux écailles taillées comme des gemmes, il pose une griffe sur un soldat ennemi endormi, l’air curieux, la tête penchée.'],
    ['dr_ignaroth', 'Ignaroth, Dévoreur de montagnes : dragon noir et or gigantesque qui croque le sommet d’une montagne comme un biscuit, des éclats de roche volent, regard affamé et furieux, vu en contre-plongée.'],
    ['dr_morgrath', 'Morgrath, Fléau des failles : dragon rouge sombre qui surgit d’une faille de lave ouverte dans la plaine, l’armée ennemie fuit de chaque côté, il hurle, ailes déchirées et immenses.'],
    ['dr_sylvarys', 'Sylvarys, Mère de l’antre : dragonne d’argent majestueuse debout au centre de son antre, elle étend une aile au-dessus de jeunes dragons qui la regardent avec admiration, regard noble.'],
    ['dr_vaelgor', 'Vaëlgor, le Dernier Ancien : dragon ancestral gris pierre, couvert de cicatrices et de lichens, couché sur les ruines d’une cité, il ouvre un œil immense et doré, sage et menaçant.'],
];
