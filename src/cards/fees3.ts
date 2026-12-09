// Extension « Ronds de sorcières » des Fées : 30 cartes. Le petit peuple endort et empoisonne : cercles de
// champignons, pollen, piqûres ; ses rosées bénissent la relève.
import { builder, atk, grow, trap, bless, trapAll, blessAll, blessNear, blessOwn } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';
import type { Card } from '../types.ts';

const { creature: c, spell: s } = builder('fees');

Object.assign(NAMES_EN, {
    fe_s_ronde_amanites: 'Amanita Ring',
    fe_s_perles_rosee: 'Dew Pearls',
    fe_s_pluie_pollen: 'Pollen Shower',
    fe_s_berceuse_fees: 'Fairy Lullaby',
    fe_s_piqure_guepe: 'Wasp Sting',
    fe_s_anneau_lune: 'Moon Ring',
    fe_s_farce_lutin: 'Sprite’s Prank',
    fe_s_miel_dore: 'Golden Honey',
    fe_lutin_cueilleur: 'Gathering Sprite',
    fe_coccinelle_geante: 'Giant Ladybug',
    fe_fee_luciole: 'Firefly Fairy',
    fe_champignon_dormeur: 'Slumbering Toadstool',
    fe_scolopendre: 'Hedgerow Centipede',
    fe_korrigan_farceur: 'Trickster Korrigan',
    fe_farfadet_semeur: 'Sowing Farfadet',
    fe_sphinx_nuit: 'Night Hawk-Moth',
    fe_korrigan_dolmen: 'Dolmen Korrigan',
    fe_fee_chardon: 'Thistle Fairy',
    fe_bousier_blinde: 'Armored Dung Beetle',
    fe_capricorne_chenes: 'Oak Longhorn',
    fe_fee_aurore: 'Dawn Fairy',
    fe_reine_libellules: 'Dragonfly Queen',
    fe_fee_givre: 'Frost Fairy',
    fe_geant_mousse: 'Moss Giant',
    fe_champignon_geant: 'Giant Toadstool',
    fe_sylphe_orages: 'Storm Sylph',
    fe_obeline: 'Obéline, Queen of the Rings',
    fe_vieux_chene_reve: 'The Old Dreaming Oak',
    fe_pimprenelle: 'Pimprenelle, Harvest Sprite',
    fe_mordrac: 'Mordrac, Wasp King',
});

export const FEES3: Card[] = [
    // --- sorts ---
    s('ronde_amanites', 'Ronde d’amanites', 2, 'enemySlot', [trap({ sleep: true, poison: true })]),
    s('perles_rosee', 'Perles de rosée', 1, 'allySlot', [bless({ atk: 1, hp: 2 })]),
    s('pluie_pollen', 'Pluie de pollen', 2, 'none', [{ t: 'sleepEnemy' }, { t: 'draw', n: 1 }]),
    s('berceuse_fees', 'Berceuse des fées', 3, 'none', [{ t: 'sleepEnemy' }, { t: 'healHeart', n: 2 }]),
    s('piqure_guepe', 'Piqûre de guêpe', 1, 'enemy', [{ t: 'poisonTarget' }, { t: 'hitTarget', n: 1 }]),
    s('anneau_lune', 'Anneau de lune', 2, 'none', [blessAll({ atk: 1, hp: 1 })]),
    s('farce_lutin', 'Farce de lutin', 3, 'enemy', [{ t: 'bounceTarget' }]),
    s('miel_dore', 'Miel doré', 2, 'ally', [{ t: 'healTarget', n: 3 }, { t: 'buffTarget', atk: 1, hp: 1 }]),

    // --- créatures ---
    c('lutin_cueilleur', 'Lutin cueilleur', 1, 1, 1, { tags: ['lutin'], onDeath: [blessOwn({ atk: 1, hp: 1 })] }),
    c('coccinelle_geante', 'Coccinelle géante', 1, 1, 2, { tags: ['insecte'], kw: ['rempart'] }),
    c('fee_luciole', 'Fée luciole', 2, 1, 2, { tags: ['fee'], onPlay: [blessNear({ atk: 1, hp: 1 })] }),
    c('champignon_dormeur', 'Champignon dormeur', 2, 1, 3, {
        tags: ['champignon'],
        onDeath: [trapAll({ sleep: true })],
    }),
    c('scolopendre', 'Scolopendre des talus', 2, 2, 1, { tags: ['insecte'], kw: ['venin'] }),
    c('korrigan_farceur', 'Korrigan farceur', 2, 2, 2, { tags: ['korrigan'], onPlay: [{ t: 'discardEnemy', n: 1 }] }),
    c('farfadet_semeur', 'Farfadet semeur', 3, 2, 3, { tags: ['farfadet'], onPlay: [trapAll({ atk: -1 })] }),
    c('sphinx_nuit', 'Sphinx de la nuit', 3, 4, 3, { tags: ['papillon'], sleeps: 'day' }),
    c('korrigan_dolmen', 'Korrigan du dolmen', 3, 2, 4, { tags: ['korrigan'], onPlay: [blessNear({ armor: true })] }),
    c('fee_chardon', 'Fée du chardon', 3, 3, 2, { tags: ['fee'], onPlay: [{ t: 'poisonEnemy' }] }),
    c('bousier_blinde', 'Bousier blindé', 4, 3, 6, { tags: ['insecte'], kw: ['armure'] }),
    c('capricorne_chenes', 'Capricorne des chênes', 4, 3, 5, { tags: ['insecte'], kw: ['rempart'] }),
    c('fee_aurore', 'Fée de l’aurore', 4, 3, 3, {
        tags: ['fee'],
        onPlay: [blessAll({ hp: 1 }), { t: 'healHeart', n: 2 }],
    }),
    c('reine_libellules', 'Reine des libellules', 4, 3, 4, {
        tags: ['insecte'],
        kw: ['raid'],
        onPlay: [{ t: 'hitEnemy', n: 1 }],
    }),
    c('fee_givre', 'Fée du givre', 4, 3, 5, { tags: ['fee'], onPlay: [{ t: 'sleepEnemy' }] }),
    c('geant_mousse', 'Géant de mousse', 5, 5, 7, { tags: ['geant'], kw: ['rempart'], grow: [grow('hp', 1, 'day')] }),
    c('champignon_geant', 'Champignon géant', 5, 3, 8, {
        tags: ['champignon'],
        kw: ['rempart'],
        onDeath: [trapAll({ sleep: true, poison: true })],
    }),
    c('sylphe_orages', 'Sylphe des orages', 5, 5, 5, {
        tags: ['fee'],
        kw: ['raid'],
        scaling: [atk(1, { c: 'night' })],
    }),

    // --- légendaires ---
    c('obeline', 'Obéline, Reine des ronds', 5, 4, 6, {
        tags: ['fee'],
        onPlay: [trapAll({ sleep: true, atk: -1 })],
    }),
    c('vieux_chene_reve', 'Le Vieux Chêne-qui-rêve', 6, 5, 10, {
        tags: ['geant'],
        kw: ['rempart'],
        onPlay: [blessAll({ hp: 2, armor: true })],
    }),
    c('pimprenelle', 'Pimprenelle, Lutine des moissons', 3, 2, 3, {
        tags: ['lutin'],
        onPlay: [blessAll({ atk: 1, hp: 1 })],
    }),
    c('mordrac', 'Mordrac, Roi des guêpes', 4, 3, 4, {
        tags: ['insecte'],
        kw: ['venin', 'raid'],
        onPlay: [{ t: 'poisonAllEnemies' }],
    }),
];

export const RARITY_FEES3: Record<string, 'rare' | 'legendaire'> = {
    fe_s_berceuse_fees: 'rare',
    fe_s_anneau_lune: 'rare',
    fe_s_farce_lutin: 'rare',
    fe_korrigan_farceur: 'rare',
    fe_fee_aurore: 'rare',
    fe_reine_libellules: 'rare',
    fe_fee_givre: 'rare',
    fe_geant_mousse: 'rare',
    fe_champignon_geant: 'rare',
    fe_sylphe_orages: 'rare',
    fe_obeline: 'legendaire',
    fe_vieux_chene_reve: 'legendaire',
    fe_pimprenelle: 'legendaire',
    fe_mordrac: 'legendaire',
};

export const ART_FEES3: [string, string][] = [
    ['fe_s_ronde_amanites', 'Ronde d’amanites : cercle de champignons rouges à pois dans l’herbe de nuit, un soldat orc ennemi y est assis, endormi et verdâtre, une bulle au nez.'],
    ['fe_s_perles_rosee', 'Perles de rosée : gros plan sur une goutte de rosée géante au bout d’un brin d’herbe, une petite fée s’y regarde comme dans un miroir, lumière dorée de l’aube.'],
    ['fe_s_pluie_pollen', 'Pluie de pollen : nuage de pollen doré qui tombe d’une fleur géante, un chevalier ennemi éternue si fort que son casque s’envole.'],
    ['fe_s_berceuse_fees', 'Berceuse des fées : fée aux ailes de papillon qui joue d’une petite harpe sur un nénuphar, des notes bleues flottent, des soldats ennemis dorment couchés sur la berge.'],
    ['fe_s_piqure_guepe', 'Piqûre de guêpe : énorme guêpe qui pique le derrière d’un gobelin ennemi, il saute en l’air, yeux exorbités, bouche ouverte en cri.'],
    ['fe_s_anneau_lune', 'Anneau de lune : anneau de lumière argentée posé sur une clairière sous la pleine lune, des fées dansent en ronde autour, robes qui tournoient.'],
    ['fe_s_farce_lutin', 'Farce de lutin : lutin hilare qui tire un tapis de feuilles sous les pieds d’un troll ennemi qui bascule en arrière, bras qui moulinent.'],
    ['fe_s_miel_dore', 'Miel doré : une fée verse une cuillère de miel doré lumineux dans la bouche d’un lutin blessé couché sur une feuille, il sourit faiblement.'],
    ['fe_lutin_cueilleur', 'Lutin cueilleur : lutin au chapeau de feuille qui porte une mûre deux fois plus grosse que lui, il titube sous le poids, joues rouges.'],
    ['fe_coccinelle_geante', 'Coccinelle géante : coccinelle de la taille d’un chien, carapace rouge brillante, une fée assise dessus comme sur une selle, regard décidé.'],
    ['fe_fee_luciole', 'Fée luciole : petite fée dont le ventre s’illumine comme une luciole, elle vole dans la nuit en laissant des points lumineux sur le sol.'],
    ['fe_champignon_dormeur', 'Champignon dormeur : champignon bleu à visage endormi, bonnet de nuit sur le chapeau, il bâille et souffle des spores bleues.'],
    ['fe_scolopendre', 'Scolopendre des talus : longue scolopendre rouge et orange aux dizaines de pattes, enroulée autour d’une pierre moussue, elle dresse l’avant du corps et ouvre ses crochets venimeux luisants, regard sournois vers le spectateur.'],
    ['fe_korrigan_farceur', 'Korrigan farceur : korrigan barbu à bonnet pointu qui s’enfuit en serrant un sac de cartes volées, il se retourne pour faire une grimace.'],
    ['fe_farfadet_semeur', 'Farfadet semeur : farfadet en tablier vert qui jette des graines sombres à la volée, des épines poussent aussitôt là où elles tombent.'],
    ['fe_sphinx_nuit', 'Sphinx de la nuit : grand papillon de nuit brun aux ailes ornées d’yeux, posé sur l’écorce, ses antennes plumeuses frémissent, regard étrange.'],
    ['fe_korrigan_dolmen', 'Korrigan du dolmen : korrigan trapu assis sur un dolmen moussu, bras croisés, il protège l’entrée de pierre en fronçant ses gros sourcils.'],
    ['fe_fee_chardon', 'Fée du chardon : fée aux ailes épineuses et à la robe violette de chardon, elle lance une épine empoisonnée avec un sourire sournois.'],
    ['fe_bousier_blinde', 'Bousier blindé : gros scarabée noir aux reflets bleus métalliques, carapace épaisse, il pousse un caillou avec sa tête, obstiné.'],
    ['fe_capricorne_chenes', 'Capricorne des chênes : lucane cerf-volant aux mandibules énormes qui soulève un brin de bois en défiant le spectateur, posture fière.'],
    ['fe_fee_aurore', 'Fée de l’aurore : fée aux cheveux rose et or qui s’élève au-dessus d’une prairie au lever du soleil, des pétales tombent de ses mains.'],
    ['fe_reine_libellules', 'Reine des libellules : libellule bleue géante couronnée, une fée en armure de feuille sur le dos, elles foncent au ras de l’eau d’un étang.'],
    ['fe_fee_givre', 'Fée du givre : fée bleue pâle aux ailes de glace, elle souffle sur un guerrier ennemi qui se couvre de givre et s’endort debout.'],
    ['fe_geant_mousse', 'Géant de mousse : géant lent fait de terre et de mousse, des fleurs et des champignons poussent sur ses épaules, il protège un groupe de lutins.'],
    ['fe_champignon_geant', 'Champignon géant : champignon violet énorme au pied épais, des lutins y vivent dans des petites fenêtres, son chapeau lâche un nuage de spores.'],
    ['fe_sylphe_orages', 'Sylphe des orages : sylphe aux ailes translucides chargées d’éclairs, cheveux dressés par l’électricité, elle fonce à travers un ciel d’orage.'],
    ['fe_obeline', 'Obéline, Reine des ronds : reine fée majestueuse au centre d’un grand rond de champignons lumineux, couronne de fleurs nocturnes, regard envoûtant.'],
    ['fe_vieux_chene_reve', 'Le Vieux Chêne-qui-rêve : chêne immense au visage endormi dans l’écorce, des fées dorment dans le creux de ses branches, un sourire paisible.'],
    ['fe_pimprenelle', 'Pimprenelle, Lutine des moissons : lutine rousse qui porte une gerbe de blé plus haute qu’elle, elle sème des grains dorés lumineux en riant.'],
    ['fe_mordrac', 'Mordrac, Roi des guêpes : guêpe géante couronnée au dard immense, une armée de guêpes derrière elle, elle bourdonne menaçante au-dessus d’un nid.'],
];
