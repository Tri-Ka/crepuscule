// Extension « Pioche 2 » des Orcs : 20 cartes, dont la plupart font piocher (modèle : humains-pioche2.ts).
import { builder } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';

const { creature: c, spell: s } = builder('orcs');

Object.assign(NAMES_EN, {
    o_gobelin_pilleur_sacs: 'Sack-Raiding Goblin',
    o_chaman_osselets: 'Knucklebone Shaman',
    o_eclaireur_loup_gris: 'Grey Wolf Scout',
    o_brute_affamee: 'Starving Brute',
    o_conteur_clan: 'Clan Storyteller',
    o_meneur_pillage: 'Plunder Leader',
    o_vieux_chaman_tempetes: 'Old Storm Shaman',
    o_gobelin_fureteur: 'Rummaging Goblin',
    o_lanceur_haches_noires: 'Black Axe Thrower',
    o_berserker_couture: 'Stitched Berserker',
    o_cavalier_phacochere: 'Warthog Rider',
    o_massacreur_crepuscule: 'Dusk Butcher',
    o_batteur_peaux: 'Hide-Drum Beater',
    o_pisteur_ravins: 'Ravine Tracker',
    o_grakka_grimoires: 'Grakka, Devourer of Grimoires',
    o_s_butin_partage: 'Shared Plunder',
    o_s_cri_ralliement: 'Rallying Roar',
    o_s_festin_victoire: 'Victory Feast',
    o_s_hachette_tournoyante: 'Spinning Hatchet',
    o_s_rage_sang: 'Blood Rage',
});

export const PIOCHE2_ORCS = [
    c('gobelin_pilleur_sacs', 'Gobelin pilleur de sacs', 1, 1, 1, {
        tags: ['gobelin'],
        onDeath: [{ t: 'draw', n: 1 }],
    }),
    c('chaman_osselets', 'Chaman aux osselets', 2, 1, 2, { tags: ['chaman'], onPlay: [{ t: 'draw', n: 1 }] }),
    c('eclaireur_loup_gris', 'Éclaireur au loup gris', 3, 2, 2, {
        tags: ['grunt', 'bete'],
        kw: ['raid'],
        onDeath: [{ t: 'draw', n: 1 }],
    }),
    c('brute_affamee', 'Brute affamée', 3, 3, 3, { tags: ['brute'], onDeath: [{ t: 'draw', n: 1 }] }),
    c('conteur_clan', 'Conteur du clan', 4, 2, 3, { tags: ['chaman'], onPlay: [{ t: 'draw', n: 2 }] }),
    c('meneur_pillage', 'Meneur de pillage', 5, 4, 4, {
        tags: ['grunt'],
        kw: ['raid'],
        onPlay: [{ t: 'draw', n: 1 }],
    }),
    c('vieux_chaman_tempetes', 'Vieux chaman des tempêtes', 6, 3, 4, {
        tags: ['chaman'],
        onPlay: [
            { t: 'draw', n: 2 },
            { t: 'hitAllEnemies', n: 1 },
        ],
    }),
    c('gobelin_fureteur', 'Gobelin fureteur', 2, 1, 1, {
        tags: ['gobelin'],
        onPlay: [{ t: 'draw', n: 1 }],
        onDeath: [{ t: 'summon', id: 'o_x_gobelin', n: 1 }],
    }),
    c('lanceur_haches_noires', 'Lanceur de haches noires', 2, 2, 2, {
        tags: ['lanceur'],
        onPlay: [{ t: 'hitEnemy', n: 1 }],
    }),
    c('berserker_couture', 'Berserker couturé', 4, 5, 3, {
        tags: ['brute'],
        scaling: [{ stat: 'atk', amount: 1, when: { c: 'heartLE', n: 12 } }],
    }),
    c('cavalier_phacochere', 'Cavalier phacochère', 3, 3, 2, { tags: ['grunt', 'bete'], kw: ['raid'] }),
    c('massacreur_crepuscule', 'Massacreur du crépuscule', 5, 5, 5, {
        tags: ['brute'],
        scaling: [{ stat: 'atk', amount: 1, when: { c: 'night' } }],
    }),
    c('batteur_peaux', 'Batteur des peaux', 3, 1, 2, {
        tags: ['grunt'],
        onPlay: [
            { t: 'buffAllies', atk: 1, hp: 0 },
            { t: 'draw', n: 1 },
        ],
    }),
    c('pisteur_ravins', 'Pisteur des ravins', 1, 1, 2, { tags: ['gobelin'] }),
    c('grakka_grimoires', 'Grakka, Dévoreuse de grimoires', 6, 5, 5, {
        tags: ['brute'],
        kw: ['raid'],
        onPlay: [{ t: 'draw', n: 2 }],
    }),
    s('butin_partage', 'Butin partagé', 2, 'none', [{ t: 'draw', n: 2 }]),
    s('cri_ralliement', 'Cri de ralliement', 3, 'none', [
        { t: 'buffAllies', atk: 1, hp: 0 },
        { t: 'draw', n: 1 },
    ]),
    s('festin_victoire', 'Festin de victoire', 4, 'none', [
        { t: 'draw', n: 2 },
        { t: 'healHeart', n: 2 },
    ]),
    s('hachette_tournoyante', 'Hachette tournoyante', 1, 'enemy', [{ t: 'hitTarget', n: 2 }]),
    s('rage_sang', 'Rage du sang', 2, 'ally', [
        { t: 'buffTarget', atk: 2, hp: 1 },
        { t: 'draw', n: 1 },
    ]),
];

export const RARITY_PIOCHE2_ORCS: Record<string, 'rare' | 'legendaire'> = {
    o_conteur_clan: 'rare',
    o_meneur_pillage: 'rare',
    o_vieux_chaman_tempetes: 'rare',
    o_s_butin_partage: 'rare',
    o_s_festin_victoire: 'rare',
    o_grakka_grimoires: 'legendaire',
};

export const ART_PIOCHE2_ORCS: [string, string][] = [
    [
        'o_gobelin_pilleur_sacs',
        'Gobelin pilleur de sacs : petit gobelin plié en deux sous un sac volé plus gros que lui, se faufile sur la pointe des pieds, regard sournois.',
    ],
    [
        'o_chaman_osselets',
        'Chaman aux osselets : chaman orc accroupi qui jette des osselets dans la poussière, vu en plongée, sourcils levés devant le présage.',
    ],
    [
        'o_eclaireur_loup_gris',
        'Éclaireur au loup gris : orc couché sur l’encolure d’un loup gris en plein bond par-dessus un ravin, plan large, vent dans les tresses.',
    ],
    [
        'o_brute_affamee',
        'Brute affamée : énorme orc assis par terre qui ronge un os géant, les joues pleines, regard méfiant vers le spectateur.',
    ],
    [
        'o_conteur_clan',
        'Conteur du clan : vieil orc assis près d’un feu, les bras grands ouverts pour raconter, des ombres de guerriers dansent sur la falaise derrière lui.',
    ],
    [
        'o_meneur_pillage',
        'Meneur de pillage : chef orc en contre-plongée debout sur un chariot renversé, hache pointée vers l’horizon, mâchoire serrée.',
    ],
    [
        'o_vieux_chaman_tempetes',
        'Vieux chaman des tempêtes : orc voûté à barbe blanche sur un rocher, bâton levé, la foudre tombe autour de lui, yeux blancs et graves.',
    ],
    [
        'o_gobelin_fureteur',
        'Gobelin fureteur : gobelin la tête plongée dans un coffre, seules ses jambes et son derrière dépassent, objets qui volent.',
    ],
    [
        'o_lanceur_haches_noires',
        'Lanceur de haches noires : orc de profil en pleine rotation, une hache noire quitte sa main, langue tirée de concentration.',
    ],
    [
        'o_berserker_couture',
        'Berserker couturé : orc couvert de cicatrices recousues, gros plan, rictus douloureux, serre ses deux haches contre son torse.',
    ],
    [
        'o_cavalier_phacochere',
        'Cavalier phacochère : orc qui s’accroche désespérément aux défenses d’un sanglier lancé au galop, vue de face, panique comique.',
    ],
    [
        'o_massacreur_crepuscule',
        'Massacreur du crépuscule : silhouette d’orc massif à contre-jour devant une lune rouge, couperet sur l’épaule, yeux luisants.',
    ],
    [
        'o_batteur_peaux',
        'Batteur des peaux : petit orc qui frappe un tambour deux fois plus grand que lui, vu de derrière, des guerriers au loin.',
    ],
    [
        'o_pisteur_ravins',
        'Pisteur des ravins : gobelin allongé dans l’herbe haute, renifle des traces de pas, nez au sol, une loupe à la main.',
    ],
    [
        'o_grakka_grimoires',
        'Grakka, Dévoreuse de grimoires : orque géante assise sur des livres déchirés, croque un grimoire, des pages volent, regard rusé et satisfait.',
    ],
    [
        'o_s_butin_partage',
        'Butin partagé : vue de dessus d’un tas de pièces et d’armes sur une peau de bête, quatre mains d’orcs tirent chacune un objet.',
    ],
    [
        'o_s_cri_ralliement',
        'Cri de ralliement : corne de guerre géante sonnée au sommet d’une colline, ondes de son visibles, bannières qui se lèvent.',
    ],
    [
        'o_s_festin_victoire',
        'Festin de victoire : longue table de bois chargée de viandes, orcs attablés qui trinquent, chopes qui débordent, ambiance chaude.',
    ],
    [
        'o_s_hachette_tournoyante',
        'Hachette tournoyante : gros plan sur une hache qui tournoie en plein vol vers le spectateur, traînée de vitesse.',
    ],
    [
        'o_s_rage_sang',
        'Rage du sang : poing d’orc serré entouré d’une aura rouge, veines gonflées, éclats de pierre autour.',
    ],
];
