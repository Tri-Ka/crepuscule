// LÉGENDES « pleine illustration » : 2 cartes légendaires par faction (82 cartes par faction), au design full art
// (l'illustration couvre toute la carte, voir src/game/card.ts). Même barème que les autres légendaires.

import { atk, builder } from './helpers.ts';
import { DEFIS } from './defis.ts';
import { FULL_ART_HUMAINS4, FULL_GOLD_HUMAINS4 } from './humains4.ts';
import { FULL_ART_ORCS4, FULL_GOLD_ORCS4 } from './orcs4.ts';
import { FULL_ART_SQUELETTES4, FULL_GOLD_SQUELETTES4 } from './squelettes4.ts';
import { FULL_ART_ELFES4, FULL_GOLD_ELFES4 } from './elfes4.ts';
import { FULL_ART_NAINS4, FULL_GOLD_NAINS4 } from './nains4.ts';
import { FULL_ART_DEMONS4, FULL_GOLD_DEMONS4 } from './demons4.ts';
import { FULL_ART_FEES, FULL_GOLD_FEES } from './fees.ts';
import { FULL_ART_SAURIENS, FULL_GOLD_SAURIENS } from './sauriens.ts';
import { FULL_ART_PIRATES, FULL_GOLD_PIRATES } from './pirates.ts';
import { FULL_ART_DRAGONS, FULL_GOLD_DRAGONS } from './dragons.ts';
import { FULL_ART_HUMAINS5, FULL_GOLD_HUMAINS5 } from './humains5.ts';
import { FULL_ART_ORCS5, FULL_GOLD_ORCS5 } from './orcs5.ts';
import { FULL_ART_SQUELETTES5, FULL_GOLD_SQUELETTES5 } from './squelettes5.ts';
import { FULL_ART_ELFES5, FULL_GOLD_ELFES5 } from './elfes5.ts';
import { FULL_ART_NAINS5, FULL_GOLD_NAINS5 } from './nains5.ts';
import { FULL_ART_DEMONS5, FULL_GOLD_DEMONS5 } from './demons5.ts';
import { FULL_ART_FEES2, FULL_GOLD_FEES2 } from './fees2.ts';
import { FULL_ART_SAURIENS2, FULL_GOLD_SAURIENS2 } from './sauriens2.ts';
import { FULL_ART_PIRATES2, FULL_GOLD_PIRATES2 } from './pirates2.ts';
import { FULL_ART_DRAGONS2, FULL_GOLD_DRAGONS2 } from './dragons2.ts';

const H = builder('humains'),
    O = builder('orcs'),
    SQ = builder('squelettes'),
    EL = builder('elfes'),
    NA = builder('nains'),
    DE = builder('demons');

export const LEGENDES = [
    H.creature('aldric', 'Aldric, le Haut-Paladin', 6, 5, 6, {
        tags: ['chevalier'],
        kw: ['armure'],
        onPlay: [{ t: 'buffAllies', atk: 0, hp: 2 }],
    }),
    H.creature('griffon_royal', 'Le Griffon royal', 5, 5, 4, { tags: ['bete'], kw: ['raid', 'perforant'] }),
    O.creature('krag', 'Krag le Massacreur', 6, 6, 5, { tags: ['brute'], kw: ['raid', 'perforant'] }),
    O.creature('shaka', 'Shaka, chamane des ancêtres', 5, 3, 4, {
        tags: ['chaman'],
        onPlay: [
            { t: 'hitAllEnemies', n: 1 },
            { t: 'hurtHeart', n: 1 },
        ],
    }),
    SQ.creature('necromant', 'Le Nécromant éternel', 6, 3, 5, {
        tags: ['sorcier'],
        onPlay: [
            { t: 'summon', id: SQ.sid('golem'), n: 1 },
            { t: 'summon', id: SQ.sid('os'), n: 1 },
        ],
    }),
    SQ.creature('reine_banshee', 'La Reine banshee', 5, 4, 4, {
        tags: ['esprit'],
        onPlay: [{ t: 'hitAllEnemies', n: 1 }],
        onDeath: [{ t: 'hitAllEnemies', n: 1 }],
    }),
    EL.creature('sylvaine', 'Sylvaine, gardienne d’Éternelune', 6, 4, 6, {
        tags: ['sylvain'],
        kw: ['rempart'],
        onPlay: [{ t: 'healHeart', n: 2 }],
    }),
    EL.creature('faucon_tempete', 'Le Faucon-tempête', 5, 4, 3, {
        tags: ['bete'],
        kw: ['raid', 'perforant'],
        onPlay: [{ t: 'hitEnemy', n: 2 }],
    }),
    NA.creature('ignar', 'Ignar, la Forge vivante', 6, 5, 7, {
        tags: ['golem'],
        kw: ['armure'],
        onPlay: [{ t: 'buffAllies', atk: 1, hp: 1 }],
    }),
    NA.creature('thordin', 'Thordin l’Aviateur', 5, 4, 4, {
        tags: ['artilleur'],
        kw: ['raid'],
        onPlay: [{ t: 'hitAllEnemies', n: 1 }],
    }),
    DE.creature('baal', 'Baal, dévoreur de mondes', 6, 7, 6, { tags: ['demon'], onPlay: [{ t: 'hurtHeart', n: 1 }] }),
    DE.creature('nyx', 'Nyx, mère des cauchemars', 5, 3, 4, {
        tags: ['demoniste'],
        onPlay: [
            { t: 'summon', id: DE.sid('diablotin'), n: 2 },
            { t: 'buffAllies', atk: 1, hp: 0 },
        ],
    }),
    // ----- cartes d'or : illustration gravée en relief, entièrement dorée -----
    H.creature('valeria', 'Valeria, Lame du soleil', 5, 4, 5, {
        tags: ['chevalier'],
        kw: ['armure'],
        onPlay: [{ t: 'buffAllies', atk: 1, hp: 0 }],
    }),
    O.creature('urzag', 'Urzag, le Roi doré', 6, 5, 5, {
        tags: ['brute'],
        kw: ['raid'],
        scaling: [atk(1, { c: 'dead' })],
    }),
    SQ.creature('pharaon', 'Le Pharaon d’or', 6, 4, 6, {
        tags: ['mortvivant'],
        kw: ['rempart'],
        onDeath: [{ t: 'summon', id: SQ.sid('golem'), n: 2 }],
    }),
    EL.creature('aurelia', 'Aurélia, l’Arc d’or', 5, 3, 4, { tags: ['archer'], onPlay: [{ t: 'hitEnemy', n: 3 }] }),
    NA.creature('roi_tresors', 'Le Roi des trésors', 6, 5, 6, {
        tags: ['nain'],
        kw: ['armure'],
        onPlay: [{ t: 'draw', n: 2 }],
    }),
    DE.creature('mammon', 'Mammon, démon de l’or', 6, 5, 5, {
        tags: ['demon'],
        onPlay: [
            { t: 'hurtHeart', n: 1 },
            { t: 'hitEnemy', n: 2 },
        ],
    }),
    // ----- cartes prismatiques (au-dessus de l'or) : cadre de diamant, reflets arc-en-ciel -----
    H.creature('alexis', 'Alexis le Grand', 6, 7, 6, { tags: ['chevalier'], kw: ['raid', 'armure'], sleeps: 'night' }),
    SQ.creature('trika', 'Nosfe-TriKa', 6, 5, 5, {
        tags: ['mortvivant'],
        onPlay: [
            { t: 'summon', id: SQ.sid('mignonne'), n: 1 },
            { t: 'summon', id: SQ.sid('mignon'), n: 1 },
        ],
    }),
    SQ.summoned('mignonne', 'Petite squelette', 2, 2, { tags: ['mortvivant'] }),
    SQ.summoned('mignon', 'Petit squelette', 2, 2, { tags: ['mortvivant'] }),
];

/** Cartes d'or (une par faction) : illustration gravée dorée, design entièrement or. */
export const FULL_GOLD = new Set(['h_valeria', 'o_urzag', 'sq_pharaon', 'el_aurelia', 'na_roi_tresors', 'de_mammon']);

/** Cartes prismatiques : la plus haute rareté (cadre de diamant). */
export const FULL_PRISM = new Set(['h_alexis', 'sq_trika', SQ.sid('mignonne'), SQ.sid('mignon')]); // les deux mignons de Trika aussi

/** Cartes au design pleine illustration. */
export const FULL_ART = new Set(LEGENDES.map((c) => c.id));
// exclusives du mode Défi : pleine illustration
for (const c of DEFIS) FULL_ART.add(c.id);
FULL_ART.add('de_porte_couronne');
FULL_ART.add('pi_fend_maree');
FULL_ART.add('sa_leviathan_marees');
for (const id of [
    'sq_liche_siege',
    'h_griffon_solmar',
    'h_gardien_sceaux',
    'dr_zyrathiel_ancestral',
    'de_rejeton_abimes',
    'h_soleil_citadelle',
    'de_fil_eclipse',
    'fe_eclat_reflet',
])
    FULL_ART.add(id);
for (const s of [
    FULL_ART_HUMAINS4,
    FULL_GOLD_HUMAINS4,
    FULL_ART_ORCS4,
    FULL_GOLD_ORCS4,
    FULL_ART_SQUELETTES4,
    FULL_GOLD_SQUELETTES4,
    FULL_ART_ELFES4,
    FULL_GOLD_ELFES4,
    FULL_ART_NAINS4,
    FULL_GOLD_NAINS4,
    FULL_ART_DEMONS4,
    FULL_GOLD_DEMONS4,
])
    for (const id of s) FULL_ART.add(id);
for (const s of [
    FULL_GOLD_HUMAINS4,
    FULL_GOLD_ORCS4,
    FULL_GOLD_SQUELETTES4,
    FULL_GOLD_ELFES4,
    FULL_GOLD_NAINS4,
    FULL_GOLD_DEMONS4,
])
    for (const id of s) FULL_GOLD.add(id);

for (const s of [
    FULL_ART_FEES,
    FULL_GOLD_FEES,
    FULL_ART_SAURIENS,
    FULL_GOLD_SAURIENS,
    FULL_ART_PIRATES,
    FULL_GOLD_PIRATES,
    FULL_ART_DRAGONS,
    FULL_GOLD_DRAGONS,
])
    for (const id of s) FULL_ART.add(id);
for (const s of [FULL_GOLD_FEES, FULL_GOLD_SAURIENS, FULL_GOLD_PIRATES, FULL_GOLD_DRAGONS])
    for (const id of s) FULL_GOLD.add(id);
// extension « 5 »
for (const s of [
    FULL_ART_HUMAINS5,
    FULL_GOLD_HUMAINS5,
    FULL_ART_ORCS5,
    FULL_GOLD_ORCS5,
    FULL_ART_SQUELETTES5,
    FULL_GOLD_SQUELETTES5,
    FULL_ART_ELFES5,
    FULL_GOLD_ELFES5,
    FULL_ART_NAINS5,
    FULL_GOLD_NAINS5,
    FULL_ART_DEMONS5,
    FULL_GOLD_DEMONS5,
    FULL_ART_FEES2,
    FULL_GOLD_FEES2,
    FULL_ART_SAURIENS2,
    FULL_GOLD_SAURIENS2,
    FULL_ART_PIRATES2,
    FULL_GOLD_PIRATES2,
    FULL_ART_DRAGONS2,
    FULL_GOLD_DRAGONS2,
])
    for (const id of s) FULL_ART.add(id);
for (const s of [
    FULL_GOLD_HUMAINS5,
    FULL_GOLD_ORCS5,
    FULL_GOLD_SQUELETTES5,
    FULL_GOLD_ELFES5,
    FULL_GOLD_NAINS5,
    FULL_GOLD_DEMONS5,
    FULL_GOLD_FEES2,
    FULL_GOLD_SAURIENS2,
    FULL_GOLD_PIRATES2,
    FULL_GOLD_DRAGONS2,
])
    for (const id of s) FULL_GOLD.add(id);

for (const id of [
    'fe_couronne_mortelle',
    'sa_coeur_tzalok',
    'dr_premiere_eclosion',
    'sq_tombe_royale',
    'sa_colere_tzalok',
    'na_forge_eternelle',
])
    FULL_ART.add(id);
