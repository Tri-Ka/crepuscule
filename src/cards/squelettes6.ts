// Extension « Terres maudites » des Squelettes : 30 cartes. Chaque mort prépare la suivante : les tombes ouvertes
// bénissent la relève, les malédictions empoisonnent le sol ennemi, et la fosse rend ce qu'on lui a donné.
import { builder, atk, trap, bless, trapAll, blessAll, blessOwn } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';
import type { Card } from '../types.ts';

const { creature: c, spell: s } = builder('squelettes');

Object.assign(NAMES_EN, {
    sq_s_tombe_fraiche: 'Fresh Grave',
    sq_s_brume_cimetiere: 'Graveyard Mist',
    sq_s_malediction_os: 'Bone Curse',
    sq_s_appel_tombe: 'Call of the Grave',
    sq_s_rituel_relevement: 'Rite of Raising',
    sq_s_murs_ossements: 'Walls of Bone',
    sq_s_main_sortie_terre: 'Hand from the Earth',
    sq_s_souffle_tombeau: 'Breath of the Tomb',
    sq_squelette_fossoyeur: 'Gravedigger Skeleton',
    sq_rat_ossuaire: 'Ossuary Rat',
    sq_squelette_lancier: 'Skeleton Spearman',
    sq_goule_affamee: 'Hungry Ghoul',
    sq_feu_follet_tombes: 'Tomb Will-o’-Wisp',
    sq_squelette_pavois: 'Pavise Skeleton',
    sq_sorcier_cendres: 'Ash Sorcerer',
    sq_archer_os: 'Bone Archer',
    sq_revenant_rancunier: 'Vengeful Revenant',
    sq_destrier_spectral: 'Spectral Steed',
    sq_spectre_hurleur: 'Howling Specter',
    sq_gardien_crypte: 'Crypt Guardian',
    sq_necromancien_fosses: 'Pit Necromancer',
    sq_pleureuse_tombes: 'Tomb Mourner',
    sq_chevalier_tombe: 'Fallen Knight',
    sq_golem_ossements: 'Bone Golem',
    sq_liche_marais: 'Marsh Lich',
    sq_wyrm_ossuaire: 'Ossuary Wyrm',
    sq_morvaine: 'Morvaine, Queen of the Pits',
    sq_fossoyeur_eternel: 'The Eternal Gravedigger',
    sq_ossanor: 'Ossanor, Colossus of the Catacombs',
    sq_soeur_cendre: 'Sister Ash, Voice of the Dead',
});

export const SQUELETTES6: Card[] = [
    // --- sorts ---
    s('tombe_fraiche', 'Tombe fraîche', 2, 'allySlot', [bless({ atk: 2, hp: 2 })]),
    s('brume_cimetiere', 'Brume du cimetière', 3, 'none', [trapAll({ atk: -1, sleep: true })]),
    s('malediction_os', 'Malédiction des os', 2, 'enemy', [{ t: 'weakenTarget', atk: 2 }, { t: 'poisonTarget' }]),
    s('appel_tombe', 'Appel de la tombe', 3, 'none', [{ t: 'returnFromGrave', n: 2 }]),
    s('rituel_relevement', 'Rituel du relèvement', 5, 'none', [{ t: 'reviveFromGrave', n: 2 }]),
    s('murs_ossements', 'Murs d’ossements', 3, 'none', [blessAll({ hp: 2 })]),
    s('main_sortie_terre', 'Main sortie de terre', 1, 'enemySlot', [trap({ dmg: 1, sleep: true })]),
    s('souffle_tombeau', 'Souffle du tombeau', 4, 'none', [{ t: 'hitAllEnemies', n: 1 }, { t: 'poisonAllEnemies' }]),

    // --- créatures ---
    c('squelette_fossoyeur', 'Squelette fossoyeur', 1, 1, 1, {
        tags: ['squelette'],
        onDeath: [blessOwn({ atk: 1, hp: 1 })],
    }),
    c('rat_ossuaire', 'Rat d’ossuaire', 1, 1, 1, { tags: ['bete'], kw: ['venin'] }),
    c('squelette_lancier', 'Squelette lancier', 2, 2, 2, { tags: ['squelette'], onDeath: [blessOwn({ atk: 2 })] }),
    c('goule_affamee', 'Goule affamée', 2, 2, 2, { tags: ['mortvivant'], scaling: [atk(1, { c: 'dead' })] }),
    c('feu_follet_tombes', 'Feu follet des tombes', 2, 1, 2, { tags: ['esprit'], onDeath: [trapAll({ atk: -1 })] }),
    c('squelette_pavois', 'Squelette au pavois', 3, 2, 5, { tags: ['squelette'], kw: ['rempart'] }),
    c('sorcier_cendres', 'Sorcier des cendres', 3, 2, 3, { tags: ['sorcier'], onPlay: [{ t: 'poisonEnemy' }] }),
    c('archer_os', 'Archer d’os', 3, 3, 2, {
        tags: ['squelette', 'archer'],
        kw: ['perforant'],
        scaling: [atk(1, { c: 'back' })],
    }),
    c('revenant_rancunier', 'Revenant rancunier', 3, 3, 3, {
        tags: ['mortvivant'],
        onDeath: [{ t: 'hitEnemy', n: 2 }],
    }),
    c('destrier_spectral', 'Destrier spectral', 3, 3, 2, { tags: ['esprit', 'bete'], kw: ['raid'] }),
    c('spectre_hurleur', 'Spectre hurleur', 4, 3, 4, { tags: ['esprit'], onPlay: [{ t: 'sleepEnemy' }] }),
    c('gardien_crypte', 'Gardien de crypte', 4, 3, 6, {
        tags: ['squelette'],
        kw: ['rempart'],
        onDeath: [blessOwn({ atk: 2, hp: 2 })],
    }),
    c('necromancien_fosses', 'Nécromancien des fosses', 4, 2, 4, {
        tags: ['sorcier'],
        onPlay: [{ t: 'reviveFromGrave', n: 1 }],
    }),
    c('pleureuse_tombes', 'Pleureuse des tombes', 4, 3, 3, {
        tags: ['esprit'],
        onPlay: [trapAll({ atk: -1, hp: -1 })],
    }),
    c('chevalier_tombe', 'Chevalier tombé', 5, 5, 5, { tags: ['mortvivant'], kw: ['armure'] }),
    c('golem_ossements', 'Golem d’ossements', 5, 4, 8, { tags: ['mortvivant'], kw: ['rempart'] }),
    c('liche_marais', 'Liche des marais', 5, 4, 5, {
        tags: ['sorcier'],
        onPlay: [{ t: 'hitAllEnemies', n: 1 }, trapAll({ poison: true })],
    }),
    c('wyrm_ossuaire', 'Wyrm d’ossuaire', 6, 6, 7, { tags: ['mortvivant'], onDeath: [blessOwn({ atk: 3, hp: 3 })] }),

    // --- légendaires ---
    c('morvaine', 'Morvaine, Reine des fosses', 6, 5, 7, {
        tags: ['sorcier'],
        onPlay: [{ t: 'reviveFromGrave', n: 2 }],
    }),
    c('fossoyeur_eternel', 'Le Fossoyeur éternel', 4, 3, 5, {
        tags: ['mortvivant'],
        onPlay: [blessAll({ atk: 1, hp: 1 })],
        onDeath: [{ t: 'returnFromGrave', n: 1 }],
    }),
    c('ossanor', 'Ossanor, Colosse des catacombes', 6, 7, 9, {
        tags: ['squelette'],
        kw: ['rempart'],
        onDeath: [blessAll({ atk: 2, hp: 2 })],
    }),
    c('soeur_cendre', 'Sœur Cendre, la Voix des morts', 3, 2, 4, {
        tags: ['esprit'],
        onPlay: [trapAll({ poison: true })],
    }),
];

export const RARITY_SQUELETTES6: Record<string, 'rare' | 'legendaire'> = {
    sq_s_brume_cimetiere: 'rare',
    sq_s_rituel_relevement: 'rare',
    sq_s_murs_ossements: 'rare',
    sq_s_souffle_tombeau: 'rare',
    sq_spectre_hurleur: 'rare',
    sq_gardien_crypte: 'rare',
    sq_necromancien_fosses: 'rare',
    sq_pleureuse_tombes: 'rare',
    sq_liche_marais: 'rare',
    sq_wyrm_ossuaire: 'rare',
    sq_morvaine: 'legendaire',
    sq_fossoyeur_eternel: 'legendaire',
    sq_ossanor: 'legendaire',
    sq_soeur_cendre: 'legendaire',
};

export const ART_SQUELETTES6: [string, string][] = [
    ['sq_s_tombe_fraiche', 'Tombe fraîche : grande fosse de terre ouverte dans un cimetière brumeux, des mains osseuses dépassent du fond et s’agrippent au bord, une pelle plantée à côté.'],
    ['sq_s_brume_cimetiere', 'Brume du cimetière : brume verdâtre qui rampe entre les tombes penchées, un chevalier humain s’y enfonce jusqu’aux genoux et bâille, ses paupières tombent.'],
    ['sq_s_malediction_os', 'Malédiction des os : une main squelettique trace un symbole violet dans l’air, un guerrier elfe en face se tient le bras qui noircit, grimace de douleur.'],
    ['sq_s_appel_tombe', 'Appel de la tombe : deux squelettes sortent de leur cercueil en s’étirant comme au réveil, l’un se gratte le crâne, l’autre cherche sa mâchoire par terre.'],
    ['sq_s_rituel_relevement', 'Rituel du relèvement : cercle de bougies noires dans une crypte, au centre des os se rassemblent en spirale violette pour former un guerrier, un sorcier lève les bras.'],
    ['sq_s_murs_ossements', 'Murs d’ossements : murs d’une crypte entièrement faits de crânes empilés, une lueur violette brille dans chaque orbite, une allée de dalles au centre.'],
    ['sq_s_main_sortie_terre', 'Main sortie de terre : une main squelettique jaillit du sol et attrape la cheville d’un soldat nain qui sursaute, les yeux exorbités.'],
    ['sq_s_souffle_tombeau', 'Souffle du tombeau : la porte d’un mausolée s’ouvre et un souffle vert empoisonné balaie un groupe d’ennemis qui toussent et se couvrent le nez.'],
    ['sq_squelette_fossoyeur', 'Squelette fossoyeur : squelette coiffé d’un chapeau mou qui creuse une tombe, il s’arrête pour s’appuyer sur sa pelle et regarde le spectateur, mâchoire pendante.'],
    ['sq_rat_ossuaire', 'Rat d’ossuaire : gros rat galeux aux yeux verts qui sort d’une orbite de crâne, il ronge un os en montrant des dents jaunâtres.'],
    ['sq_squelette_lancier', 'Squelette lancier : squelette en casque rouillé qui pointe une longue lance vers l’avant, posture de garde parfaite malgré ses os qui claquent.'],
    ['sq_goule_affamee', 'Goule affamée : goule grise accroupie sur une pierre tombale, elle renifle l’air, langue pendante, yeux blancs fixés sur une proie hors champ.'],
    ['sq_feu_follet_tombes', 'Feu follet des tombes : petite flamme verte à visage triste qui flotte au-dessus d’une tombe, elle laisse une traînée de lueurs qui tombent au sol.'],
    ['sq_squelette_pavois', 'Squelette au pavois : squelette accroupi derrière un grand bouclier rectangulaire cloué, seul son crâne dépasse, des flèches plantées dans le bois.'],
    ['sq_sorcier_cendres', 'Sorcier des cendres : sorcier émacié en robe grise qui souffle sur une poignée de cendres vertes dans sa paume, elles volent vers l’avant en nuage.'],
    ['sq_archer_os', 'Archer d’os : squelette archer perché sur un mur de cimetière, arc bandé, une flèche à pointe violette, un corbeau posé sur son épaule.'],
    ['sq_revenant_rancunier', 'Revenant rancunier : mort-vivant en lambeaux d’armure qui serre le poing, une lumière rouge de colère dans les yeux, il avance d’un pas lourd.'],
    ['sq_destrier_spectral', 'Destrier spectral : cheval squelette entouré de flammes bleues qui galope au-dessus du sol sans le toucher, crinière de fumée, naseaux fumants.'],
    ['sq_spectre_hurleur', 'Spectre hurleur : spectre translucide aux longs cheveux flottants, bouche démesurément ouverte en hurlement, des ondes bleues partent de sa bouche.'],
    ['sq_gardien_crypte', 'Gardien de crypte : grand squelette en armure lourde assis sur les marches d’une crypte, épée en travers des genoux, il relève lentement la tête.'],
    ['sq_necromancien_fosses', 'Nécromancien des fosses : nécromancien encapuchonné penché au bord d’une fosse, il tend une main d’où tombe une lumière violette vers les os du fond.'],
    ['sq_pleureuse_tombes', 'Pleureuse des tombes : spectre de femme voilée qui pleure à genoux devant une tombe, ses larmes noires coulent au sol et y forment des flaques fumantes.'],
    ['sq_chevalier_tombe', 'Chevalier tombé : chevalier mort-vivant en armure noire cabossée, visière fendue d’où sort une lueur bleue, épée longue tenue à deux mains, posture menaçante.'],
    ['sq_golem_ossements', 'Golem d’ossements : golem massif fait de centaines d’os soudés, une cage thoracique géante en guise de torse, il avance en écrasant des tombes.'],
    ['sq_liche_marais', 'Liche des marais : liche couronnée flottant au-dessus d’un marais noir, des bulles vertes éclatent autour d’elle, elle tend un sceptre tordu.'],
    ['sq_wyrm_ossuaire', 'Wyrm d’ossuaire : squelette de dragon gigantesque qui déploie des ailes faites d’os et de lambeaux de membrane, une lueur verte dans le crâne, rugissant.'],
    ['sq_morvaine', 'Morvaine, Reine des fosses : reine mort-vivante pâle à la couronne de fer noir, debout au bord d’une fosse immense d’où se relèvent des guerriers, regard froid.'],
    ['sq_fossoyeur_eternel', 'Le Fossoyeur éternel : vieux squelette voûté en manteau usé, lanterne à la main, il marche entre des milliers de tombes sous une lune pâle, résigné et patient.'],
    ['sq_ossanor', 'Ossanor, Colosse des catacombes : squelette géant dont le crâne touche la voûte d’une catacombe, il porte un bouclier fait d’une porte de tombeau, yeux violets.'],
    ['sq_soeur_cendre', 'Sœur Cendre, la Voix des morts : religieuse spectrale en robe grise, les yeux bandés, elle chante, et des volutes de cendres vertes s’échappent de sa bouche.'],
];
