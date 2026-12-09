// Extension « Grand Horizon » des Elfes : 41 cartes, pour atteindre 300 (complétion des peuples).
// La forêt comble ses manques : chants de dryade qui endorment, lianes et ronces piégées, cors sylvains qui appellent
// des renforts, bêtes et sentinelles qui frappent encore en tombant, archers des remparts lointains qui visent le Cœur
// ennemi, et créatures du jour qui dorment la nuit. Peuple au milieu du classement : cartes calées au barème
// (outils/bareme.ts), de −0,1 à +0,2 Lueur.
import { builder, blessAll, blessNear, trapAll, grow } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';
import type { Card, Effect } from '../types.ts';

const { creature: c, spell: s } = builder('elfes');

/**
 * Invoque des jetons de la forêt (définis dans elfes.ts : loup 2/1, faucon 1/1, sylvain 1/2…).
 *
 * @param {string} jeton nom court du jeton
 * @param {number} n nombre d'exemplaires
 * @returns {Effect}
 */
const invoque = (jeton: string, n = 1): Effect => ({ t: 'summon', id: `el_x_${jeton}`, n });

Object.assign(NAMES_EN, {
    el_s_chant_dryade: 'Dryad’s Song',
    el_s_pieges_lianes: 'Vine Snares',
    el_s_cor_sylvain: 'Sylvan Horn Call',
    el_s_rafale_canopee: 'Canopy Gust',
    el_s_fleche_elfique: 'Elven Arrow',
    el_s_pain_route: 'Elven Waybread',
    el_s_brume_elfique: 'Elven Mist',
    el_s_tir_feuilles: 'Shot Through the Leaves',
    el_archer_tombe_cime: 'Archer Fallen from the Crown',
    el_nid_frelons: 'Hornet Nest',
    el_champignon_bombe: 'Bomb Mushroom',
    el_vieux_chene_mourant: 'Dying Old Oak',
    el_papillon_nuit: 'Moon Moth',
    el_pie_voleuse: 'Thieving Magpie',
    el_poseur_ronces: 'Bramble Setter',
    el_heros_tombe: 'Fallen Elven Hero',
    el_tireur_long_cours: 'Far-Range Archer',
    el_sonneuse_cor: 'Woodland Horn-Blower',
    el_faucon_jour: 'Day Falcon',
    el_cerf_solaire: 'Sun Stag',
    el_prince_bois: 'Prince of the Woodland Realm',
    el_cavaliere_riviere: 'River Rider',
    el_dame_lumiere: 'Lady of Light',
    el_archer_fleches_doubles: 'Double-Arrow Archer',
    el_garde_foret_or: 'Golden Wood Guard',
    el_treant_ecorce: 'Bark-Armored Treant',
    el_mere_loups: 'Mother of Wolves',
    el_fauconnier_royal: 'Royal Falconer',
    el_guerisseuse: 'Elven Healer',
    el_panthere_crepuscule: 'Twilight Panther',
    el_berger_arbres: 'Shepherd of the Trees',
    el_druide_rosee: 'Dew Druid',
    el_archere_nuit: 'Night-Growing Archer',
    el_chouette_blanche: 'White Owl',
    el_esprit_riviere: 'River Spirit',
    el_elfe_revenu: 'Elf Returned from the West',
    el_rodeuse_manteau: 'Elven-Cloak Ranger',
    el_sentinelle_arc_long: 'Longbow Sentinel',
    el_lynx_bondissant: 'Leaping Lynx',
    el_chanteuse_etoiles: 'Star Singer',
    el_oracle_racines: 'Oracle in the Roots',
});

export const ELFES7: Card[] = [
    // ===== Sorts de la forêt =====
    s('chant_dryade', 'Chant de la dryade', 2, 'none', [{ t: 'sleepEnemy' }, { t: 'draw', n: 1 }]),
    s('pieges_lianes', 'Pièges de lianes', 3, 'none', [trapAll({ dmg: 2 })]),
    s('cor_sylvain', 'Appel du cor sylvain', 4, 'none', [{ t: 'summonFromDeck', n: 2 }]),
    s('rafale_canopee', 'Rafale de la canopée', 4, 'none', [{ t: 'bounceAllEnemies', maxCost: 2 }]),
    s('fleche_elfique', 'Flèche elfique', 3, 'enemy', [{ t: 'hitTarget', n: 3 }, { t: 'draw', n: 1 }]),
    s('pain_route', 'Pain de route elfique', 2, 'none', [{ t: 'healHeart', n: 2 }, { t: 'draw', n: 1 }]),
    s('brume_elfique', 'Brume elfique', 1, 'ally', [{ t: 'armorTarget' }, { t: 'buffTarget', atk: 0, hp: 1 }]),
    s('tir_feuilles', 'Tir à travers les feuilles', 3, 'enemy', [{ t: 'killTargetIfHpLE', n: 4 }]),

    // ===== Ils servent la forêt jusqu'au bout =====
    c('archer_tombe_cime', 'Archer tombé de la cime', 3, 3, 2, {
        tags: ['archer'],
        onDeath: [{ t: 'hurtHeart', n: 2 }],
        weapon: 'lame',
        figures: [{ kind: 'homme' }],
    }),
    c('nid_frelons', 'Nid de frelons', 2, 1, 2, {
        tags: ['bete'],
        onDeath: [{ t: 'hitEnemy', n: 2 }],
        figures: [{ kind: 'insecte', n: 5 }],
    }),
    c('champignon_bombe', 'Champignon-bombe', 3, 2, 3, {
        tags: ['sylvain'],
        onDeath: [{ t: 'hitAllEnemies', n: 1 }],
        figures: [{ kind: 'plante' }],
    }),
    c('vieux_chene_mourant', 'Vieux chêne mourant', 4, 4, 5, {
        tags: ['sylvain'],
        onDeath: [blessAll({ atk: 1, hp: 1 })],
        weapon: 'contondant',
        figures: [{ kind: 'plante' }],
    }),
    c('papillon_nuit', 'Phalène des lunes', 2, 2, 1, {
        tags: ['bete'],
        onDeath: [{ t: 'sleepEnemy' }],
        figures: [{ kind: 'insecte' }],
    }),
    c('pie_voleuse', 'Pie voleuse', 2, 2, 2, {
        tags: ['bete'],
        onDeath: [{ t: 'discardEnemy', n: 1 }],
        weapon: 'crocs',
        figures: [{ kind: 'oiseau' }],
    }),
    c('poseur_ronces', 'Poseur de ronces', 3, 2, 4, {
        tags: ['druide'],
        onDeath: [trapAll({ dmg: 1 })],
        weapon: 'mains',
        figures: [{ kind: 'homme' }],
    }),
    c('heros_tombe', 'Héros elfe tombé', 5, 5, 5, {
        tags: ['archer'],
        onDeath: [{ t: 'buffAllies', atk: 1, hp: 1 }],
        weapon: 'lame',
        figures: [{ kind: 'homme' }],
    }),

    // ===== Ce qu'ils font en arrivant =====
    c('tireur_long_cours', 'Tireur au long cours', 4, 3, 4, {
        tags: ['archer'],
        onPlay: [{ t: 'hurtHeart', n: 2 }],
        weapon: 'lame',
        figures: [{ kind: 'femme' }],
    }),
    c('sonneuse_cor', 'Sonneuse de cor des bois', 4, 3, 3, {
        tags: ['rodeur'],
        onPlay: [{ t: 'summonFromDeck', n: 1 }],
        weapon: 'mains',
        figures: [{ kind: 'femme' }],
    }),
    c('prince_bois', 'Prince des bois sylvestres', 4, 3, 4, {
        tags: ['archer'],
        onPlay: [{ t: 'hitEnemy', n: 2 }],
        weapon: 'lame',
        figures: [{ kind: 'homme' }],
    }),
    c('cavaliere_riviere', 'Cavalière de la rivière', 5, 3, 5, {
        tags: ['rodeur'],
        onPlay: [{ t: 'bounceEnemy' }],
        weapon: 'lame',
        figures: [{ kind: 'femme' }, { kind: 'animal' }],
    }),
    c('mere_loups', 'Mère des loups', 5, 3, 4, {
        tags: ['bete'],
        onPlay: [invoque('loup', 2)],
        weapon: 'crocs',
        figures: [{ kind: 'animal' }, { kind: 'animal', n: 2 }],
    }),
    c('fauconnier_royal', 'Fauconnier royal', 3, 2, 3, {
        tags: ['rodeur'],
        onPlay: [invoque('faucon')],
        weapon: 'mains',
        figures: [{ kind: 'homme' }, { kind: 'oiseau', n: 2 }],
    }),
    c('guerisseuse', 'Guérisseuse elfe', 3, 2, 4, {
        tags: ['druide'],
        onPlay: [{ t: 'healHeart', n: 2 }],
        weapon: 'mains',
        figures: [{ kind: 'femme' }],
    }),
    c('chouette_blanche', 'Chouette blanche', 2, 1, 3, {
        tags: ['bete'],
        onPlay: [{ t: 'draw', n: 1 }],
        weapon: 'griffes',
        figures: [{ kind: 'oiseau' }],
    }),
    c('esprit_riviere', 'Esprit de la rivière', 4, 3, 4, {
        tags: ['esprit'],
        onPlay: [{ t: 'returnFromGrave', n: 1 }],
        weapon: 'mains',
        figures: [{ kind: 'femme' }],
    }),
    c('elfe_revenu', 'Elfe revenu de l’Ouest', 6, 4, 7, {
        tags: ['esprit'],
        onPlay: [{ t: 'reviveFromGrave', n: 1 }],
        weapon: 'lame',
        figures: [{ kind: 'homme' }],
    }),
    c('rodeuse_manteau', 'Rôdeuse au manteau elfique', 2, 2, 2, {
        tags: ['rodeur'],
        onPlay: [blessNear({ hp: 1 })],
        weapon: 'lame',
        figures: [{ kind: 'femme' }],
    }),
    c('chanteuse_etoiles', 'Chanteuse des étoiles', 5, 4, 6, {
        tags: ['druide'],
        onPlay: [{ t: 'sleepEnemy' }],
        weapon: 'mains',
        figures: [{ kind: 'femme' }],
    }),
    c('oracle_racines', 'Oracle des racines', 3, 2, 3, {
        tags: ['druide'],
        onPlay: [
            { t: 'draw', n: 1 },
            { t: 'healHeart', n: 1 },
        ],
        weapon: 'mains',
        figures: [{ kind: 'homme' }, { kind: 'plante' }],
    }),

    // ===== Bêtes, gardes et sylvains =====
    c('faucon_jour', 'Faucon du jour', 2, 3, 3, {
        tags: ['bete'],
        sleeps: 'night',
        weapon: 'griffes',
        figures: [{ kind: 'oiseau' }],
    }),
    c('cerf_solaire', 'Cerf solaire', 5, 7, 7, {
        tags: ['bete'],
        sleeps: 'night',
        weapon: 'contondant',
        figures: [{ kind: 'animal' }],
    }),
    c('archer_fleches_doubles', 'Archer aux flèches doubles', 3, 2, 4, {
        tags: ['archer'],
        kw: ['perforant'],
        weapon: 'lame',
        figures: [{ kind: 'homme' }],
    }),
    c('garde_foret_or', 'Garde de la forêt d’or', 4, 3, 6, {
        tags: ['archer'],
        kw: ['rempart'],
        weapon: 'lance',
        figures: [{ kind: 'homme' }],
    }),
    c('treant_ecorce', 'Tréant cuirassé d’écorce', 5, 4, 7, {
        tags: ['sylvain'],
        kw: ['armure'],
        weapon: 'contondant',
        figures: [{ kind: 'plante' }],
    }),
    c('panthere_crepuscule', 'Panthère du crépuscule', 3, 3, 3, {
        tags: ['bete'],
        kw: ['venin'],
        weapon: 'griffes',
        figures: [{ kind: 'animal' }],
    }),
    c('druide_rosee', 'Druide de rosée', 2, 1, 3, {
        tags: ['druide'],
        grow: [grow('hp', 1, 'day')],
        weapon: 'mains',
        figures: [{ kind: 'homme' }],
    }),
    c('archere_nuit', 'Archère des longues nuits', 2, 2, 2, {
        tags: ['archer'],
        grow: [grow('atk', 1, 'night')],
        weapon: 'lame',
        figures: [{ kind: 'femme' }],
    }),
    c('sentinelle_arc_long', 'Sentinelle à l’arc long', 5, 5, 6, {
        tags: ['archer'],
        kw: ['perforant'],
        weapon: 'lame',
        figures: [{ kind: 'femme' }],
    }),
    c('lynx_bondissant', 'Lynx bondissant', 2, 2, 2, {
        tags: ['bete'],
        kw: ['raid'],
        weapon: 'griffes',
        figures: [{ kind: 'animal' }],
    }),

    // ===== Les grands de la forêt =====
    c('berger_arbres', 'Le Berger des arbres', 7, 6, 7, {
        tags: ['sylvain'],
        kw: ['rempart'],
        onPlay: [invoque('sylvain', 2)],
        weapon: 'contondant',
        figures: [{ kind: 'plante' }, { kind: 'homme', n: 2 }],
    }),
    c('dame_lumiere', 'La Dame de lumière', 7, 5, 7, {
        tags: ['druide'],
        onPlay: [
            { t: 'buffAllies', atk: 1, hp: 1 },
            { t: 'healHeart', n: 3 },
        ],
        weapon: 'mains',
        figures: [{ kind: 'femme' }],
    }),
];

/** Raretés (les autres cartes sont classiques). */
export const RARITY_ELFES7: Record<string, 'rare' | 'legendaire'> = {
    el_s_cor_sylvain: 'rare',
    el_s_rafale_canopee: 'rare',
    el_s_tir_feuilles: 'rare',
    el_vieux_chene_mourant: 'rare',
    el_heros_tombe: 'rare',
    el_prince_bois: 'rare',
    el_cavaliere_riviere: 'rare',
    el_mere_loups: 'rare',
    el_elfe_revenu: 'rare',
    el_chanteuse_etoiles: 'rare',
    el_cerf_solaire: 'rare',
    el_treant_ecorce: 'rare',
    el_sentinelle_arc_long: 'rare',
    el_berger_arbres: 'legendaire',
    el_dame_lumiere: 'legendaire',
};

/**
 * Description de chaque illustration (planches Codex). Une dizaine de clins d'œil : Pain de route elfique, Héros elfe
 * tombé, Prince des bois sylvestres, Cavalière de la rivière, Le Berger des arbres et La Dame de lumière (Seigneur des
 * Anneaux), Oracle des racines (Game of Thrones), Panthère du crépuscule (Marvel), Esprit de la rivière (Pirates des
 * Caraïbes), Tir à travers les feuilles (Star Wars).
 */
export const ART_ELFES7: [string, string][] = [
    ['el_s_chant_dryade', 'Chant de la dryade : dryade aux cheveux de feuilles qui chante, assise sur une branche, un guerrier ennemi s’endort contre le tronc.'],
    ['el_s_pieges_lianes', 'Pièges de lianes : des lianes épineuses cachées sous les feuilles mortes se referment sur les chevilles d’éclaireurs ennemis.'],
    ['el_s_cor_sylvain', 'Appel du cor sylvain : elfe qui souffle dans un cor de bois sculpté au sommet d’un arbre, des archers apparaissent sur toutes les branches.'],
    ['el_s_rafale_canopee', 'Rafale de la canopée : une bourrasque de feuilles dorées balaie un chemin forestier, de petits soldats ennemis s’envolent.'],
    ['el_s_fleche_elfique', 'Flèche elfique : flèche à l’empennage blanc qui file en laissant une traînée argentée, gros plan sur la pointe.'],
    ['el_s_pain_route', 'Pain de route elfique : galette dorée enveloppée dans une feuille, une voyageuse elfe épuisée, en cape grise et besace de toile, en croque une bouchée et se sent rassasié pour la journée.'],
    ['el_s_brume_elfique', 'Brume elfique : une brume argentée enveloppe une archère qui devient presque invisible, seuls ses yeux brillent.'],
    ['el_s_tir_feuilles', 'Tir à travers les feuilles : jeune archer aux yeux bandés qui décoche une flèche à travers un rideau de feuilles et touche la cible, son vieux maître sourit.'],
    ['el_archer_tombe_cime', 'Archer tombé de la cime : archer qui chute d’un grand arbre en décochant une dernière flèche vers le camp ennemi.'],
    ['el_nid_frelons', 'Nid de frelons : nid de frelons accroché à une branche, un ennemi le frappe d’un bâton, l’essaim jaillit, furieux.'],
    ['el_champignon_bombe', 'Champignon-bombe : gros champignon rond tacheté qui gonfle et explose en nuage de spores sur des ennemis surpris.'],
    ['el_vieux_chene_mourant', 'Vieux chêne mourant : chêne immense qui s’effondre lentement, ses glands tombent et germent déjà autour de lui.'],
    ['el_papillon_nuit', 'Phalène des lunes : grand papillon de nuit aux ailes poudrées de lune, sa poussière fait bâiller un soldat ennemi.'],
    ['el_pie_voleuse', 'Pie voleuse : pie noire et blanche qui file avec une bague dans le bec, un ennemi furieux saute pour l’attraper.'],
    ['el_poseur_ronces', 'Poseur de ronces : vieux druide qui sème des graines de ronces derrière lui en marchant, elles poussent aussitôt.'],
    ['el_heros_tombe', 'Héros elfe tombé : capitaine elfe à la longue chevelure blonde qui s’effondre sur une muraille sous la pluie, entouré de ses archers en cape rouge.'],
    ['el_tireur_long_cours', 'Tireur au long cours : archère qui tire une flèche presque à la verticale, la flèche retombe sur les remparts ennemis au loin.'],
    ['el_sonneuse_cor', 'Sonneuse de cor des bois : elfe rousse qui souffle dans un cor de corne, des cavaliers elfes sortent du brouillard.'],
    ['el_prince_bois', 'Prince des bois sylvestres : prince elfe blond qui glisse sur un bouclier en dévalant un escalier de pierre, en tirant des flèches.'],
    ['el_cavaliere_riviere', 'Cavalière de la rivière : cavalière elfe aux cheveux noirs sur un cheval blanc, de l’autre côté d’une rivière ; derrière elle, les flots se soulèvent en chevaux d’écume.'],
    ['el_mere_loups', 'Mère des loups : grande louve argentée qui hurle à la lune, deux louveteaux surgissent des fougères à ses côtés.'],
    ['el_fauconnier_royal', 'Fauconnier royal : fauconnier elfe qui lève le bras, un faucon s’en envole en criant.'],
    ['el_guerisseuse', 'Guérisseuse elfe : guérisseuse qui pose des feuilles lumineuses sur la blessure d’un rôdeur, la plaie se referme.'],
    ['el_chouette_blanche', 'Chouette blanche : chouette blanche qui livre une lettre scellée de cire verte dans le bec, perchée sur un rebord de fenêtre.'],
    ['el_esprit_riviere', 'Esprit de la rivière : déesse de la rivière aux longs cheveux d’algues, qui grandit jusqu’au ciel et se dissout en une pluie de crabes d’eau douce.'],
    ['el_elfe_revenu', 'Elfe revenu de l’Ouest : seigneur elfe rayonnant d’une lumière blanche, revenu d’au-delà de la mer, épée levée face à une ombre.'],
    ['el_rodeuse_manteau', 'Rôdeuse au manteau elfique : rôdeuse accroupie qui se fond dans le décor sous un manteau tissé de vraies feuilles et de mousse, un ennemi passe à côté sans la voir.'],
    ['el_chanteuse_etoiles', 'Chanteuse des étoiles : elfe en robe bleu nuit qui chante sous les étoiles, les guerriers ennemis s’allongent dans l’herbe.'],
    ['el_oracle_racines', 'Oracle des racines : très vieil homme entrelacé dans les racines d’un arbre blanc aux feuilles rouges, un corbeau à trois yeux sur l’épaule.'],
    ['el_faucon_jour', 'Faucon du jour : faucon doré qui plonge en piqué dans un ciel de midi, serres en avant.'],
    ['el_cerf_solaire', 'Cerf solaire : cerf majestueux aux bois dorés qui brillent comme le soleil, dans une clairière en plein jour.'],
    ['el_archer_fleches_doubles', 'Archer aux flèches doubles : archer qui encoche deux flèches à la fois, elles transpercent le même bouclier.'],
    ['el_garde_foret_or', 'Garde de la forêt d’or : garde elfe en armure dorée sous des arbres aux feuilles d’or, lance croisée devant un sentier, l’air hautain.'],
    ['el_treant_ecorce', 'Tréant cuirassé d’écorce : tréant trapu à l’écorce épaisse comme une armure, des flèches ennemies plantées dedans, il ne sent rien.'],
    ['el_panthere_crepuscule', 'Panthère du crépuscule : panthère noire aux griffes d’argent et collier de crocs argentés, qui croise les pattes avant en salut royal.'],
    ['el_druide_rosee', 'Druide de rosée : jeune druide qui recueille la rosée du matin dans une feuille, assis sur un champignon.'],
    ['el_archere_nuit', 'Archère des longues nuits : jeune archère qui s’entraîne au clair de lune, ses flèches se plantent de plus en plus près du centre.'],
    ['el_sentinelle_arc_long', 'Sentinelle à l’arc long : sentinelle elfe au sommet d’une tour de bois blanc, qui bande un arc plus grand qu’elle.'],
    ['el_lynx_bondissant', 'Lynx bondissant : lynx aux oreilles à pinceaux qui saute d’un rocher sur un ennemi, griffes sorties.'],
    ['el_berger_arbres', 'Le Berger des arbres : immense homme-arbre à barbe de mousse qui marche lentement, deux tout petits voyageurs assis sur ses épaules.'],
    ['el_dame_lumiere', 'La Dame de lumière : reine elfe aux longs cheveux dorés baignée de lumière blanche, qui tend une petite fiole lumineuse à un voyageur.'],
];
