// Extension « Sceaux de l'abîme » des Démons : 30 cartes. Les portails s'ouvrent sur des emplacements bénis qui
// lâchent la bête aussitôt, et les sceaux rongent le sol ennemi.
import { builder, atk, trap, bless, trapAll, blessAll, blessNear, blessOwn } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';
import type { Card } from '../types.ts';

const { creature: c, spell: s } = builder('demons');

Object.assign(NAMES_EN, {
    de_s_pacte_sang: 'Blood Pact',
    de_s_braises_infernales: 'Hellish Embers',
    de_s_porte_enfer: 'Hellgate',
    de_s_grele_soufre: 'Brimstone Hail',
    de_s_chaines_infernales: 'Infernal Chains',
    de_s_marque_bete: 'Mark of the Beast',
    de_s_pentacle_brise: 'Broken Pentacle',
    de_s_tribut_ames: 'Soul Tribute',
    de_diablotin_chahuteur: 'Rowdy Imp',
    de_diablotin_braises: 'Ember Imp',
    de_molosse_infernal: 'Infernal Mastiff',
    de_diablotin_scribe: 'Scribe Imp',
    de_diablotin_bombe: 'Bomb Imp',
    de_tentatrice: 'Temptress',
    de_demoniste_cercle: 'Circle Warlock',
    de_demon_cornes_torses: 'Twisted-Horn Demon',
    de_cracheur_soufre: 'Brimstone Spitter',
    de_fauve_infernal: 'Infernal Beast',
    de_demoniste_sceaux: 'Seal Warlock',
    de_tourmenteur_hache: 'Axe Tormentor',
    de_devoreuse_ames: 'Soul Devourer',
    de_prince_brasier: 'Prince of the Blaze',
    de_demon_enchaine: 'Chained Demon',
    de_gardien_portail: 'Portal Warden',
    de_baron_abysses: 'Baron of the Abyss',
    de_titan_lave_noire: 'Black Lava Titan',
    de_azgoroth: 'Azgoroth, Prince of Portals',
    de_vespera: 'Vespera, Mistress of Chains',
    de_grizzik: 'Grizzik, the Imp King',
    de_malcharn: 'Malcharn, Maw of the Abyss',
});

export const DEMONS6: Card[] = [
    // --- sorts ---
    s('pacte_sang', 'Pacte de sang', 1, 'none', [{ t: 'draw', n: 1 }, { t: 'hurtHeart', n: 1 }]),
    s('braises_infernales', 'Braises infernales', 2, 'enemySlot', [trap({ dmg: 2, poison: true })]),
    s('porte_enfer', 'Porte de l’enfer', 3, 'allySlot', [bless({ atk: 3, hp: 2, raid: true })]),
    s('grele_soufre', 'Grêle de soufre', 3, 'none', [{ t: 'hitAllEnemies', n: 1 }, { t: 'poisonEnemy' }]),
    s('chaines_infernales', 'Chaînes infernales', 2, 'enemy', [{ t: 'sleepTarget' }, { t: 'hitTarget', n: 2 }]),
    s('marque_bete', 'Marque de la bête', 2, 'ally', [{ t: 'buffTarget', atk: 2, hp: 2 }]),
    s('pentacle_brise', 'Pentacle brisé', 3, 'none', [trapAll({ atk: -1, hp: -1 })]),
    s('tribut_ames', 'Tribut d’âmes', 2, 'none', [{ t: 'returnFromGrave', n: 1 }, { t: 'draw', n: 1 }]),

    // --- créatures ---
    c('diablotin_chahuteur', 'Diablotin chahuteur', 1, 2, 1, { tags: ['diablotin'], onDeath: [{ t: 'hurtHeart', n: 1 }] }),
    c('diablotin_braises', 'Diablotin des braises', 1, 1, 1, { tags: ['diablotin'], kw: ['raid'] }),
    c('molosse_infernal', 'Molosse infernal', 2, 3, 2, { tags: ['demon', 'bete'], kw: ['raid'] }),
    c('diablotin_scribe', 'Diablotin scribe', 2, 2, 1, { tags: ['diablotin'], onDeath: [{ t: 'discardEnemy', n: 1 }] }),
    c('diablotin_bombe', 'Diablotin à la bombe', 2, 2, 1, {
        tags: ['diablotin'],
        onDeath: [{ t: 'hitEnemy', n: 2 }],
    }),
    c('tentatrice', 'Tentatrice', 3, 2, 4, { tags: ['demon'], onPlay: [{ t: 'sleepEnemy' }] }),
    c('demoniste_cercle', 'Démoniste du cercle', 3, 2, 3, { tags: ['demoniste'], onPlay: [blessNear({ atk: 2 })] }),
    c('demon_cornes_torses', 'Démon aux cornes torses', 3, 4, 3, { tags: ['demon'] }),
    c('cracheur_soufre', 'Cracheur de soufre', 3, 3, 3, { tags: ['demon'], onPlay: [{ t: 'hitEnemy', n: 2 }] }),
    c('fauve_infernal', 'Fauve infernal', 4, 5, 4, { tags: ['demon', 'bete'], kw: ['raid'] }),
    c('demoniste_sceaux', 'Démoniste des sceaux', 4, 3, 4, {
        tags: ['demoniste'],
        onPlay: [trapAll({ dmg: 1, atk: -1 })],
    }),
    c('tourmenteur_hache', 'Tourmenteur à la hache', 4, 4, 5, { tags: ['demon'], kw: ['perforant'] }),
    c('devoreuse_ames', 'Dévoreuse d’âmes', 4, 3, 5, { tags: ['demon'], scaling: [atk(1, { c: 'dead' })] }),
    c('prince_brasier', 'Prince du brasier', 5, 5, 6, {
        tags: ['demon'],
        onPlay: [{ t: 'hitAllEnemies', n: 1 }],
    }),
    c('demon_enchaine', 'Démon enchaîné', 5, 8, 7, { tags: ['demon'], sleeps: 'day' }),
    c('gardien_portail', 'Gardien du portail', 5, 4, 7, {
        tags: ['demon'],
        kw: ['rempart'],
        onDeath: [blessOwn({ atk: 3, raid: true })],
    }),
    c('baron_abysses', 'Baron des abysses', 6, 7, 7, { tags: ['demon'], kw: ['raid'] }),
    c('titan_lave_noire', 'Titan de lave noire', 6, 6, 9, { tags: ['demon'], kw: ['rempart'] }),

    // --- légendaires ---
    c('azgoroth', 'Azgoroth, Prince des portails', 6, 7, 8, {
        tags: ['demon'],
        onPlay: [blessAll({ atk: 2, raid: true })],
    }),
    c('vespera', 'Vespera, Maîtresse des chaînes', 4, 3, 5, {
        tags: ['demoniste'],
        onPlay: [{ t: 'sleepAllEnemies' }],
    }),
    c('grizzik', 'Grizzik, le Diablotin-Roi', 3, 3, 3, {
        tags: ['diablotin'],
        onPlay: [trapAll({ dmg: 2 })],
        onDeath: [{ t: 'hurtHeart', n: 2 }],
    }),
    c('malcharn', 'Malcharn, Bouche de l’abîme', 6, 6, 8, {
        tags: ['demon'],
        onPlay: [{ t: 'hitAllEnemies', n: 2 }, { t: 'hurtHeart', n: 1 }],
    }),
];

export const RARITY_DEMONS6: Record<string, 'rare' | 'legendaire'> = {
    de_s_porte_enfer: 'rare',
    de_s_grele_soufre: 'rare',
    de_s_pentacle_brise: 'rare',
    de_s_tribut_ames: 'rare',
    de_tentatrice: 'rare',
    de_demoniste_sceaux: 'rare',
    de_devoreuse_ames: 'rare',
    de_prince_brasier: 'rare',
    de_gardien_portail: 'rare',
    de_baron_abysses: 'rare',
    de_azgoroth: 'legendaire',
    de_vespera: 'legendaire',
    de_grizzik: 'legendaire',
    de_malcharn: 'legendaire',
};

export const ART_DEMONS6: [string, string][] = [
    ['de_s_pacte_sang', 'Pacte de sang : gros plan sur une main de démoniste qui signe un parchemin avec une plume trempée dans son propre sang, une griffe rouge tend le parchemin.'],
    ['de_s_braises_infernales', 'Braises infernales : un sol fissuré d’où suintent des braises vertes et rouges, un chevalier ennemi marche dessus et sautille, les bottes en fumée, grimaçant.'],
    ['de_s_porte_enfer', 'Porte de l’enfer : immense porte de pierre noire qui s’ouvre sur des flammes, un démon cornu en jaillit d’un bond, griffes en avant, rugissant.'],
    ['de_s_grele_soufre', 'Grêle de soufre : pluie de boules de soufre jaune enflammé qui s’abat sur un camp ennemi, des soldats courent se mettre à l’abri, tentes en feu.'],
    ['de_s_chaines_infernales', 'Chaînes infernales : des chaînes rougeoyantes surgissent du sol et ligotent un paladin ennemi, qui se débat en vain, le visage crispé.'],
    ['de_s_marque_bete', 'Marque de la bête : un démon aux muscles gonflés dont une marque runique brûle sur le torse, il serre les poings, ses yeux s’embrasent.'],
    ['de_s_pentacle_brise', 'Pentacle brisé : pentacle violet tracé sur des dalles fissurées, des fumées toxiques en sortent, un guerrier ennemi recule d’un pas, inquiet.'],
    ['de_s_tribut_ames', 'Tribut d’âmes : un démoniste encapuchonné tend un calice d’où montent des âmes bleues hurlantes vers une silhouette démoniaque géante dans l’ombre.'],
    ['de_diablotin_chahuteur', 'Diablotin chahuteur : petit diablotin rouge qui tire la langue, pendu par la queue à une branche, une tarte à la main prête à être lancée.'],
    ['de_diablotin_braises', 'Diablotin des braises : diablotin orange au corps de braise qui court à toute vitesse en laissant une traînée de flammes, sourire espiègle.'],
    ['de_molosse_infernal', 'Molosse infernal : molosse noir aux yeux de feu, la gueule pleine de flammes, il tire sur sa chaîne cassée en aboyant furieusement.'],
    ['de_diablotin_scribe', 'Diablotin scribe : diablotin à lunettes perché sur une pile de grimoires, il recopie un contrat avec une plume, la langue sortie, très appliqué.'],
    ['de_diablotin_bombe', 'Diablotin à la bombe : diablotin qui court en tenant une bombe noire à mèche allumée au-dessus de sa tête, éclat de rire fou.'],
    ['de_tentatrice', 'Tentatrice : démone élégante aux ailes de chauve-souris repliées, elle souffle sur un fil de fumée rose qui endort un soldat ennemi, sourire en coin.'],
    ['de_demoniste_cercle', 'Démoniste du cercle : démoniste agenouillé au bord d’un cercle runique rouge, il y verse de la poudre, les runes s’allument une à une, regard avide.'],
    ['de_demon_cornes_torses', 'Démon aux cornes torses : démon trapu aux immenses cornes recourbées, il charge tête baissée comme un taureau, sabots fendus qui creusent le sol.'],
    ['de_cracheur_soufre', 'Cracheur de soufre : démon ventru aux joues gonflées qui crache un jet de soufre enflammé, les yeux plissés par l’effort.'],
    ['de_fauve_infernal', 'Fauve infernal : grand félin démoniaque à la crinière de flammes, il bondit par-dessus des ruines, griffes sorties, rugissement.'],
    ['de_demoniste_sceaux', 'Démoniste des sceaux : démoniste maigre qui pose des sceaux de cire noire sur le sol, chacun s’enflamme d’une lueur violette, regard calculateur.'],
    ['de_tourmenteur_hache', 'Tourmenteur à la hache : démon massif encagoulé tenant une hache immense dont la lame rougeoie, il la pose sur son épaule, implacable.'],
    ['de_devoreuse_ames', 'Dévoreuse d’âmes : démone squelettique aux longs doigts qui aspire des âmes bleues par la bouche, ses yeux brillent de plus en plus fort.'],
    ['de_prince_brasier', 'Prince du brasier : démon fait de feu pur, couronne de flammes, il écarte les bras et une vague de feu part dans toutes les directions.'],
    ['de_demon_enchaine', 'Démon enchaîné : démon gigantesque endormi, ligoté par d’énormes chaînes clouées au sol, une narine fume, il ouvre un œil menaçant.'],
    ['de_gardien_portail', 'Gardien du portail : démon cuirassé debout devant un portail tournoyant, lance croisée devant lui, il barre le passage, regard de pierre.'],
    ['de_baron_abysses', 'Baron des abysses : démon aristocrate en armure noire à pointes et cape de flammes, il monte un destrier infernal cabré, épée levée.'],
    ['de_titan_lave_noire', 'Titan de lave noire : géant démoniaque fait de roche volcanique jaune et noire, de la lave coule de ses articulations, il avance pesamment.'],
    ['de_azgoroth', 'Azgoroth, Prince des portails : prince démon aux quatre cornes et aux ailes immenses, il ouvre d’un geste plusieurs portails de feu derrière lui, d’où surgissent des démons.'],
    ['de_vespera', 'Vespera, Maîtresse des chaînes : démone en armure noire qui tient une gerbe de chaînes rougeoyantes, des ennemis endormis enchaînés à ses pieds, regard dominateur.'],
    ['de_grizzik', 'Grizzik, le Diablotin-Roi : diablotin ventru couronné d’une couronne trop grande, assis sur un trône de crânes miniatures, il brandit une fourche avec un rire mauvais.'],
    ['de_malcharn', 'Malcharn, Bouche de l’abîme : démon monstrueux dont le ventre est une immense gueule ouverte sur les flammes, il surgit d’un gouffre, la terre s’effondre autour.'],
];
