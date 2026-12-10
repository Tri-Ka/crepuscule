// Cartes EXCLUSIVES du mode Défi : une légendaire par peuple, gagnée en remportant le défi « dur » de ce peuple
// (src/challenges.ts). Introuvables en pack, en légendaire offerte et dans les decks tirés au hasard.
// Même barème que les autres légendaires (node src/check.ts).

import { builder } from './helpers.ts';

const H = builder('humains'),
    O = builder('orcs'),
    SQ = builder('squelettes'),
    EL = builder('elfes'),
    NA = builder('nains'),
    DE = builder('demons');
const FE = builder('fees'),
    SA = builder('sauriens'),
    PI = builder('pirates'),
    DR = builder('dragons');

export const DEFIS = [
    H.creature('roi_archers', 'Le Roi des archers', 6, 4, 5, {
        tags: ['archer'],
        onPlay: [
            { t: 'hitAllEnemies', n: 1 },
            { t: 'hitEnemy', n: 2 },
        ],
    }),
    O.creature('gorbag', 'Gorbag Cogne-Tout', 6, 7, 5, { tags: ['brute'], kw: ['raid', 'perforant'] }),
    SQ.creature('grand_liche', 'Le Grand Liche', 6, 3, 5, {
        tags: ['sorcier'],
        onPlay: [{ t: 'reviveFromGrave', n: 2 }],
    }),
    EL.creature('arbre_ancien', 'L’Arbre-Ancien', 6, 4, 7, {
        tags: ['druide'],
        kw: ['rempart'],
        onPlay: [{ t: 'healHeart', n: 2 }],
    }),
    NA.creature('colosse_runes', 'Le Colosse des runes', 6, 5, 7, { tags: ['golem'], kw: ['armure', 'rempart'] }),
    DE.creature('archiduc', 'L’Archiduc des abîmes', 6, 6, 5, {
        tags: ['demon'],
        onPlay: [{ t: 'hitAllEnemies', n: 1 }],
    }),
    FE.creature('oberonne', 'Obéronne, reine des songes', 6, 4, 5, {
        tags: ['fee'],
        onPlay: [{ t: 'sleepAllEnemies' }],
    }),
    SA.creature('grand_croc', 'Le Grand Croc', 6, 6, 6, { tags: ['croco'], kw: ['venin'] }),
    PI.creature('capitaine_fantome', 'Le Capitaine fantôme', 6, 5, 5, {
        tags: ['fantome'],
        kw: ['raid'],
        onPlay: [{ t: 'discardEnemy', n: 1 }],
    }),
    DR.creature('wyrm_origines', 'Le Wyrm des origines', 6, 7, 7, { tags: ['dragon'], kw: ['raid'] }),
];
export const STORY_CARDS = [
    H.creature('defenseur_hautemure', 'Le Défenseur de Hautemure', 6, 4, 5, {
        tags: ['soldat'],
        kw: ['rempart', 'armure'],
        onDeath: [{ t: 'healHeart', n: 2 }],
    }),
    H.creature('passeuse_nuit', 'La Passeuse de nuit', 3, 2, 4, { tags: ['soldat'], kw: ['rempart'] }),
];
STORY_CARDS.push(
    O.creature('etendard_cendres', 'Le Khan couronné', 6, 6, 5, {
        tags: ['brute'],
        kw: ['raid'],
        onPlay: [{ t: 'buffAllies', atk: 1, hp: 0 }],
        onDeath: [{ t: 'hitAllEnemies', n: 1 }],
    }),
    O.creature('gardienne_braises', 'La Gardienne des esprits', 3, 2, 4, { tags: ['brute'], kw: ['rempart'] }),
);
STORY_CARDS.push(
    SQ.creature('serment_general', 'Le Porte-Serment', 6, 4, 5, {
        tags: ['sorcier'],
        onPlay: [
            { t: 'reviveFromGrave', n: 1 },
            { t: 'healHeart', n: 2 },
        ],
    }),
    SQ.creature('gardienne_tombes', 'La Veilleuse des tombes', 3, 2, 4, { tags: ['mortvivant'], kw: ['rempart'] }),
);
STORY_CARDS.push(
    EL.creature('trait_astre', 'Le Trait des astres', 6, 4, 5, {
        tags: ['archer'],
        kw: ['perforant'],
        onPlay: [
            { t: 'hitAllEnemies', n: 1 },
            { t: 'hitEnemy', n: 2 },
        ],
    }),
    EL.creature('arc_aurore', 'L’Arc de l’aurore', 3, 2, 4, { tags: ['archer'], kw: ['rempart'] }),
);
STORY_CARDS.push(
    NA.creature('rempart_profondeurs', 'Le Marteau des profondeurs', 6, 5, 5, {
        tags: ['nain'],
        kw: ['armure', 'rempart'],
        onPlay: [{ t: 'buffAdjacent', atk: 1, hp: 1 }],
    }),
    NA.creature('marteau_braise', 'Le Forgeron des braises', 3, 2, 4, { tags: ['nain'], kw: ['rempart'] }),
);
STORY_CARDS.push(
    DE.creature('porte_couronne', 'Le Porte-Couronne', 6, 5, 6, {
        tags: ['demon'],
        kw: ['rempart'],
        onDeath: [{ t: 'summon', id: DE.sid('diablotin'), n: 2 }],
    }),
);
// carte du boss Léviathan (histoire Pirates) : jouée par le boss seulement, hors collection (absente de CARDS_OF)
// cartes des boss des histoires de faction (une par boss) : jouées par le boss seulement, hors collection
STORY_CARDS.push(
    SQ.creature('liche_siege', 'La Liche du siège', 6, 4, 5, {
        tags: ['sorcier'],
        onPlay: [{ t: 'reviveFromGrave', n: 2 }],
    }),
);
STORY_CARDS.push(
    H.creature('griffon_solmar', 'Le Griffon de Solmar', 6, 5, 5, {
        tags: ['bete'],
        kw: ['raid', 'perforant'],
        onPlay: [{ t: 'hitEnemy', n: 2 }],
    }),
);
STORY_CARDS.push(
    H.creature('gardien_sceaux', 'Le Gardien des sceaux', 6, 4, 7, {
        tags: ['golem'],
        kw: ['rempart', 'armure'],
        onPlay: [{ t: 'buffAllies', atk: 0, hp: 2 }],
    }),
);
STORY_CARDS.push(
    DR.creature('zyrathiel_ancestral', 'Zyrathiel l’Ancestral', 6, 6, 6, {
        tags: ['dragon'],
        kw: ['raid'],
        onPlay: [{ t: 'hitAllEnemies', n: 1 }],
    }),
);
STORY_CARDS.push(
    DE.creature('rejeton_abimes', 'Le Rejeton des abîmes', 6, 6, 6, {
        tags: ['demon'],
        onPlay: [
            { t: 'hitAllEnemies', n: 1 },
            { t: 'hurtHeart', n: 1 },
        ],
    }),
);
STORY_CARDS.push(
    H.creature('soleil_citadelle', 'Le Champion du jour', 6, 5, 6, {
        tags: ['chevalier'],
        kw: ['armure'],
        onPlay: [{ t: 'healHeart', n: 2 }],
    }),
);
STORY_CARDS.push(
    SA.creature('leviathan_marees', 'Le Léviathan', 6, 5, 5, {
        tags: ['saurien', 'bete'],
        kw: ['venin'],
        onPlay: [{ t: 'hitAllEnemies', n: 1 }],
    }),
);
STORY_CARDS.push(
    PI.creature('fend_maree', 'Le Fend-Marée', 6, 5, 5, {
        tags: ['pirate', 'navire'],
        kw: ['raid'],
        onPlay: [
            { t: 'discardEnemy', n: 1 },
            { t: 'draw', n: 1 },
        ],
    }),
);
STORY_CARDS.push(
    FE.creature('couronne_mortelle', 'La Couronne mortelle', 6, 3, 5, {
        tags: ['fee'],
        onPlay: [{ t: 'sleepAllEnemies' }],
        onDeath: [{ t: 'healHeart', n: 2 }],
    }),
);
STORY_CARDS.push(
    SA.creature('coeur_tzalok', 'Le Cœur de Tzalok', 6, 5, 6, {
        tags: ['saurien'],
        kw: ['venin'],
        onPlay: [{ t: 'healHeart', n: 2 }],
    }),
);
STORY_CARDS.push(
    DR.creature('premiere_eclosion', 'La Première éclosion', 6, 6, 5, {
        tags: ['dragon'],
        kw: ['raid'],
        onPlay: [{ t: 'draw', n: 1 }],
        onDeath: [{ t: 'hitAllEnemies', n: 1 }],
    }),
);
STORY_CARDS.push(
    SQ.creature('tombe_royale', 'La Tombe royale', 6, 4, 6, {
        tags: ['mortvivant'],
        kw: ['rempart'],
        onPlay: [{ t: 'reviveFromGrave', n: 1 }],
    }),
);
STORY_CARDS.push(
    SA.creature('colere_tzalok', 'La Colère de Tzalok', 6, 6, 5, {
        tags: ['saurien'],
        onPlay: [{ t: 'hitAllEnemies', n: 1 }],
        onDeath: [
            { t: 'hitAllEnemies', n: 1 },
            { t: 'hurtHeart', n: 1 },
        ],
    }),
);
STORY_CARDS.push(
    NA.creature('forge_eternelle', 'La Forge éternelle', 6, 6, 5, {
        tags: ['nain'],
        kw: ['armure'],
        onPlay: [{ t: 'draw', n: 1 }],
    }),
);
// Les cartes de boss ne sont jamais disponibles dans la collection.
// Légendaires des boss finaux de campagne : chacune est dans le deck de son boss, et n'est offerte qu'en le battant.
STORY_CARDS.push(
    DE.creature('fil_eclipse', 'Le Fil de l’Éclipse', 6, 5, 5, {
        tags: ['demon'],
        onPlay: [
            { t: 'hitAllEnemies', n: 1 },
            { t: 'healHeart', n: 2 },
        ],
    }),
);
STORY_CARDS.push(
    FE.creature('eclat_reflet', 'L’Éclat du Reflet', 6, 4, 5, {
        tags: ['fee'],
        onPlay: [{ t: 'bounceAllEnemies', maxCost: 3 }],
    }),
);
for (const c of STORY_CARDS)
    if (['sq_tombe_royale', 'sa_colere_tzalok', 'na_forge_eternelle'].includes(c.id)) c.collectible = false;
// cartes des défis et des campagnes du code : exclusives d'origine (réglable carte par carte dans l'admin)
for (const c of [...DEFIS, ...STORY_CARDS]) c.exclusive = true;
export const RARITY_DEFIS = {
    ...Object.fromEntries(
        [
            ...DEFIS,
            STORY_CARDS[0],
            ...STORY_CARDS.filter((c) =>
                [
                    'fe_couronne_mortelle',
                    'sa_coeur_tzalok',
                    'dr_premiere_eclosion',
                    'sq_tombe_royale',
                    'sa_colere_tzalok',
                    'na_forge_eternelle',
                ].includes(c.id),
            ),
        ].map((c) => [c.id, 'legendaire' as const]),
    ),
    h_passeuse_nuit: 'rare' as const,
    o_etendard_cendres: 'legendaire' as const,
    o_gardienne_braises: 'rare' as const,
    sq_serment_general: 'legendaire' as const,
    sq_gardienne_tombes: 'rare' as const,
    na_rempart_profondeurs: 'legendaire' as const,
    na_marteau_braise: 'rare' as const,
    el_trait_astre: 'legendaire' as const,
    el_arc_aurore: 'rare' as const,
    de_porte_couronne: 'legendaire' as const,
    pi_fend_maree: 'legendaire' as const,
    sa_leviathan_marees: 'legendaire' as const,
    sq_liche_siege: 'legendaire' as const,
    h_griffon_solmar: 'legendaire' as const,
    h_gardien_sceaux: 'legendaire' as const,
    dr_zyrathiel_ancestral: 'legendaire' as const,
    de_rejeton_abimes: 'legendaire' as const,
    h_soleil_citadelle: 'legendaire' as const,
    de_fil_eclipse: 'legendaire' as const,
    fe_eclat_reflet: 'legendaire' as const,
};
