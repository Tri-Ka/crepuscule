// Extension « Sentiers cachés » des Elfes : 30 cartes. La forêt se défend : fosses sous les feuilles, collets,
// clairières qui soignent et sentiers qui portent les rôdeurs jusqu'au combat.
import { builder, atk, grow, trap, bless, trapAll, blessAll, blessNear, blessOwn } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';
import type { Card } from '../types.ts';

const { creature: c, spell: s } = builder('elfes');

Object.assign(NAMES_EN, {
    el_s_fosse_feuillue: 'Leaf-Covered Pit',
    el_s_clairiere_sacree: 'Sacred Glade',
    el_s_chant_sylvain: 'Sylvan Song',
    el_s_grele_fleches: 'Hail of Arrows',
    el_s_tir_precis: 'Precise Shot',
    el_s_sommeil_foret: 'Forest Slumber',
    el_s_seve_doree: 'Golden Sap',
    el_s_sentier_cache: 'Hidden Path',
    el_faon_clairieres: 'Glade Fawn',
    el_hibou_neiges: 'Snowy Owl',
    el_eclaireuse_cimes: 'Treetop Scout',
    el_archer_saule: 'Willow Archer',
    el_renard_argente: 'Silver Fox',
    el_druide_mousse: 'Moss Druid',
    el_rodeur_collets: 'Snaring Ranger',
    el_loup_sylvestre: 'Woodland Wolf',
    el_chasseur_ombre: 'Shadow Hunter',
    el_esprit_feuilles: 'Leaf Spirit',
    el_ours_brun: 'Brown Bear',
    el_sylvain_ecorce: 'Barkskin Sylvan',
    el_archere_nuits_claires: 'Clear-Night Archer',
    el_biche_lumineuse: 'Luminous Doe',
    el_druidesse_epines: 'Thorn Druidess',
    el_gardien_vieux_bosquet: 'Old Grove Guardian',
    el_veteran_arc: 'Veteran of the Sylvan Bow',
    el_vieil_if: 'Old Yew',
    el_aelwen: 'Aelwen, Voice of the Glades',
    el_eldrion: 'Eldrion, Bow of the Stars',
    el_grand_cerf: 'The Great Stag of Yr',
    el_nysee: 'Nysée, Snare Weaver',
});

export const ELFES6: Card[] = [
    // --- sorts ---
    s('fosse_feuillue', 'Fosse sous les feuilles', 2, 'enemySlot', [trap({ dmg: 2, sleep: true })]),
    s('clairiere_sacree', 'Clairière sacrée', 2, 'allySlot', [bless({ atk: 1, hp: 3 })]),
    s('chant_sylvain', 'Chant sylvain', 3, 'none', [blessAll({ atk: 1, hp: 1 })]),
    s('grele_fleches', 'Grêle de flèches', 3, 'none', [{ t: 'hitAllEnemies', n: 1 }, { t: 'hurtHeart', n: 1 }]),
    s('tir_precis', 'Tir précis', 1, 'enemy', [{ t: 'hitTarget', n: 2 }]),
    s('sommeil_foret', 'Sommeil de la forêt', 4, 'none', [{ t: 'sleepAllEnemies' }]),
    s('seve_doree', 'Sève dorée', 2, 'ally', [{ t: 'healTarget', n: 3 }, { t: 'buffTarget', atk: 1, hp: 2 }]),
    s('sentier_cache', 'Sentier caché', 1, 'allySlot', [bless({ atk: 1, raid: true })]),

    // --- créatures ---
    c('faon_clairieres', 'Faon des clairières', 1, 1, 2, { tags: ['bete'], onDeath: [blessOwn({ hp: 2 })] }),
    c('hibou_neiges', 'Hibou des neiges', 1, 1, 2, { tags: ['bete'], scaling: [atk(1, { c: 'night' })] }),
    c('eclaireuse_cimes', 'Éclaireuse des cimes', 2, 2, 2, { tags: ['rodeur'], onPlay: [{ t: 'hitEnemy', n: 1 }] }),
    c('archer_saule', 'Archer du saule', 2, 2, 2, { tags: ['archer'], kw: ['perforant'] }),
    c('renard_argente', 'Renard argenté', 2, 3, 1, { tags: ['bete'], kw: ['raid'] }),
    c('druide_mousse', 'Druide de la mousse', 3, 2, 4, { tags: ['druide'], onPlay: [blessNear({ hp: 2 })] }),
    c('rodeur_collets', 'Rôdeur aux collets', 3, 2, 3, { tags: ['rodeur'], onPlay: [trapAll({ dmg: 1 })] }),
    c('loup_sylvestre', 'Loup sylvestre', 3, 3, 3, { tags: ['bete'], kw: ['raid'] }),
    c('chasseur_ombre', 'Chasseur d’ombre', 3, 3, 3, { tags: ['rodeur'], kw: ['raid', 'perforant'] }),
    c('esprit_feuilles', 'Esprit des feuilles', 3, 2, 3, { tags: ['esprit'], onPlay: [{ t: 'sleepEnemy' }] }),
    c('ours_brun', 'Ours brun', 4, 5, 5, { tags: ['bete'] }),
    c('sylvain_ecorce', 'Sylvain à l’écorce', 4, 3, 6, {
        tags: ['sylvain'],
        kw: ['rempart'],
        grow: [grow('hp', 1, 'night')],
    }),
    c('archere_nuits_claires', 'Archère des nuits claires', 4, 4, 3, {
        tags: ['archer'],
        kw: ['perforant'],
        scaling: [atk(1, { c: 'night' })],
    }),
    c('biche_lumineuse', 'Biche lumineuse', 4, 3, 5, {
        tags: ['bete', 'esprit'],
        onPlay: [{ t: 'healHeart', n: 2 }, blessNear({ hp: 1 })],
    }),
    c('druidesse_epines', 'Druidesse des épines', 4, 3, 4, { tags: ['druide'], onPlay: [trapAll({ poison: true })] }),
    c('gardien_vieux_bosquet', 'Gardien du vieux bosquet', 5, 4, 7, {
        tags: ['sylvain'],
        kw: ['rempart'],
        onPlay: [blessNear({ armor: true })],
    }),
    c('veteran_arc', 'Vétéran de l’arc sylvain', 5, 4, 5, { tags: ['archer'], onPlay: [{ t: 'hitEnemy', n: 3 }] }),
    c('vieil_if', 'Vieil if', 6, 5, 10, { tags: ['sylvain'], kw: ['rempart'] }),

    // --- légendaires ---
    c('aelwen', 'Aelwen, Voix des clairières', 5, 4, 6, { tags: ['druide'], onPlay: [blessAll({ atk: 1, hp: 2 })] }),
    c('eldrion', 'Eldrion, Arc des étoiles', 6, 6, 6, {
        tags: ['archer'],
        kw: ['perforant'],
        onPlay: [{ t: 'hitEnemy', n: 4 }],
    }),
    c('grand_cerf', 'Le Grand Cerf d’Yr', 6, 6, 8, {
        tags: ['bete', 'esprit'],
        kw: ['raid'],
        onPlay: [{ t: 'healHeart', n: 3 }],
    }),
    c('nysee', 'Nysée, Tisseuse de collets', 3, 2, 4, {
        tags: ['rodeur'],
        onPlay: [trapAll({ dmg: 1, sleep: true })],
    }),
];

export const RARITY_ELFES6: Record<string, 'rare' | 'legendaire'> = {
    el_s_chant_sylvain: 'rare',
    el_s_grele_fleches: 'rare',
    el_s_sommeil_foret: 'rare',
    el_rodeur_collets: 'rare',
    el_chasseur_ombre: 'rare',
    el_archere_nuits_claires: 'rare',
    el_biche_lumineuse: 'rare',
    el_druidesse_epines: 'rare',
    el_gardien_vieux_bosquet: 'rare',
    el_veteran_arc: 'rare',
    el_aelwen: 'legendaire',
    el_eldrion: 'legendaire',
    el_grand_cerf: 'legendaire',
    el_nysee: 'legendaire',
};

export const ART_ELFES6: [string, string][] = [
    ['el_s_fosse_feuillue', 'Fosse sous les feuilles : un orc ennemi tombe à travers un tapis de feuilles mortes dans une fosse, bras écartés, l’air stupéfait, feuilles qui volent.'],
    ['el_s_clairiere_sacree', 'Clairière sacrée : clairière ronde baignée d’un rayon de soleil, des fleurs blanches au centre, un cerf boit à une source, atmosphère paisible.'],
    ['el_s_chant_sylvain', 'Chant sylvain : elfe aux longs cheveux assise sur une branche, elle chante les yeux fermés, des notes de lumière verte descendent vers le sol de la forêt.'],
    ['el_s_grele_fleches', 'Grêle de flèches : vue depuis le sol d’un ciel rempli de flèches elfiques qui retombent, une rangée d’archers au loin sur une crête.'],
    ['el_s_tir_precis', 'Tir précis : gros plan sur l’œil d’un elfe qui vise, la corde de l’arc touche sa joue, la pointe de la flèche brille au premier plan.'],
    ['el_s_sommeil_foret', 'Sommeil de la forêt : des soldats ennemis endormis au pied des arbres, des lianes douces les recouvrent, des lucioles flottent, calme inquiétant.'],
    ['el_s_seve_doree', 'Sève dorée : une druide presse l’écorce d’un arbre d’où coule une sève dorée lumineuse sur la blessure d’un rôdeur assis, il grimace puis soupire.'],
    ['el_s_sentier_cache', 'Sentier caché : des branches s’écartent comme un rideau pour révéler un sentier secret, un rôdeur elfe s’y glisse en courant, encapuchonné.'],
    ['el_faon_clairieres', 'Faon des clairières : faon tacheté couché dans l’herbe haute, il lève la tête, oreilles dressées, grands yeux humides et curieux.'],
    ['el_hibou_neiges', 'Hibou des neiges : hibou blanc posé sur une branche enneigée la nuit, ses yeux jaunes immenses fixent le spectateur, tête légèrement penchée.'],
    ['el_eclaireuse_cimes', 'Éclaireuse des cimes : elfe accroupie tout en haut d’un pin, une main en visière, elle pointe une cible au loin avec sa dague.'],
    ['el_archer_saule', 'Archer du saule : archer elfe à moitié caché derrière le rideau de branches d’un saule pleureur, il tire, la flèche fend les feuilles.'],
    ['el_renard_argente', 'Renard argenté : renard au pelage argent qui bondit par-dessus un tronc couché, queue en panache, regard malicieux.'],
    ['el_druide_mousse', 'Druide de la mousse : vieux druide barbu couvert de mousse et de petites fleurs, assis en tailleur, des champignons poussent autour de lui, serein.'],
    ['el_rodeur_collets', 'Rôdeur aux collets : rôdeur agenouillé qui tend un collet de corde entre deux racines, il lève un doigt devant sa bouche vers le spectateur, chut.'],
    ['el_loup_sylvestre', 'Loup sylvestre : loup brun et vert dont la fourrure se confond avec les fougères, il court à travers le sous-bois, langue au vent.'],
    ['el_chasseur_ombre', 'Chasseur d’ombre : elfe en cape sombre qui saute d’une branche, deux dagues en main, son ombre allongée tombe sur un ennemi qui ne l’a pas vu.'],
    ['el_esprit_feuilles', 'Esprit des feuilles : silhouette faite de feuilles d’automne tourbillonnantes, deux yeux verts lumineux, elle souffle une brise douce et endormante.'],
    ['el_ours_brun', 'Ours brun : gros ours brun dressé sur ses pattes arrière dans un ruisseau, un saumon dans la gueule, l’air surpris d’être vu.'],
    ['el_sylvain_ecorce', 'Sylvain à l’écorce : guerrier sylvain au corps d’écorce, des branches en guise de cheveux, il plante ses racines dans le sol, bras croisés, impassible.'],
    ['el_archere_nuits_claires', 'Archère des nuits claires : archère elfe sous une pleine lune énorme, arc d’argent bandé vers le ciel, sa flèche brille d’une lueur bleutée.'],
    ['el_biche_lumineuse', 'Biche lumineuse : cerf blanc lumineux aux bois couverts de petites fleurs, il marche dans une forêt sombre, la lumière éclaire le sol à chaque pas.'],
    ['el_druidesse_epines', 'Druidesse des épines : druidesse aux cheveux en ronces, elle tend la main et des tiges épineuses violettes sortent du sol devant elle, regard sévère.'],
    ['el_gardien_vieux_bosquet', 'Gardien du vieux bosquet : sylvain géant au tronc noueux qui étend ses branches au-dessus de jeunes arbres pour les protéger de la pluie, regard bienveillant.'],
    ['el_veteran_arc', 'Vétéran de l’arc sylvain : vieil elfe aux cheveux blancs, arc immense, il tire trois flèches à la fois avec une précision parfaite, regard calme.'],
    ['el_vieil_if', 'Vieil if : if millénaire au tronc tordu, un visage endormi se dessine dans l’écorce, des oiseaux nichent dans ses branches.'],
    ['el_aelwen', 'Aelwen, Voix des clairières : grande druidesse elfe en robe de feuilles, bras ouverts au centre d’une clairière, des fleurs éclosent tout autour d’elle, majestueuse.'],
    ['el_eldrion', 'Eldrion, Arc des étoiles : archer elfe légendaire debout au sommet d’une tour d’arbre, son arc est fait de lumière stellaire, la nuit étoilée derrière lui.'],
    ['el_grand_cerf', 'Le Grand Cerf d’Yr : cerf colossal aux bois immenses comme des arbres, il traverse une forêt brumeuse, les elfes s’inclinent sur son passage.'],
    ['el_nysee', 'Nysée, Tisseuse de collets : elfe agile suspendue la tête en bas à une branche, elle tisse un filet de cordes argentées entre les arbres, sourire concentré.'],
];
