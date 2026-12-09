// Extension « Pioche 2 » des Démons : 20 cartes, dont la plupart font piocher (modèle : humains-pioche2.ts).
import { builder } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';

const { creature: c, spell: s } = builder('demons');

Object.assign(NAMES_EN, {
    de_diablotin_coursier: 'Courier Imp',
    de_demoniste_tremblant: 'Trembling Warlock',
    de_marchand_ames: 'Soul Merchant',
    de_molosse_soufre: 'Brimstone Hound',
    de_grimoire_vivant: 'Living Grimoire',
    de_seigneur_pactes: 'Lord of Pacts',
    de_archidemon_savoir: 'Archdemon of Forbidden Lore',
    de_tentatrice_braises: 'Ember Temptress',
    de_cracheur_braises: 'Ember Spitter',
    de_bourreau_infernal: 'Infernal Executioner',
    de_incendiaire_fou: 'Mad Arsonist',
    de_colosse_lave: 'Lava Colossus',
    de_chien_enfers_affame: 'Starving Hellhound',
    de_scribe_damne: 'Damned Scribe',
    de_malphas_bibliothecaire: 'Malphas, Librarian of the Abyss',
    de_s_contrat_sang: 'Blood Contract',
    de_s_pacte_soufre: 'Brimstone Pact',
    de_s_averse_soufre: 'Brimstone Downpour',
    de_s_bibliotheque_interdite: 'Forbidden Library',
    de_s_braise_chercheuse: 'Seeking Ember',
});

export const PIOCHE2_DEMONS = [
    c('diablotin_coursier', 'Diablotin coursier', 1, 1, 1, {
        tags: ['diablotin'],
        onDeath: [{ t: 'draw', n: 1 }],
    }),
    c('demoniste_tremblant', 'Démoniste tremblant', 2, 1, 2, { tags: ['demoniste'], onPlay: [{ t: 'draw', n: 1 }] }),
    c('marchand_ames', 'Marchand d’âmes', 3, 1, 2, {
        tags: ['demon'],
        onPlay: [
            { t: 'draw', n: 1 },
            { t: 'discardEnemy', n: 1 },
        ],
    }),
    c('molosse_soufre', 'Molosse de soufre', 3, 2, 2, {
        tags: ['bete', 'demon'],
        kw: ['raid'],
        onDeath: [{ t: 'draw', n: 1 }],
    }),
    c('grimoire_vivant', 'Grimoire vivant', 4, 2, 3, { tags: ['demon'], onPlay: [{ t: 'draw', n: 2 }] }),
    c('seigneur_pactes', 'Seigneur des pactes', 5, 3, 4, { tags: ['demon'], onPlay: [{ t: 'draw', n: 2 }] }),
    c('archidemon_savoir', 'Archidémon du savoir interdit', 6, 3, 5, {
        tags: ['demon'],
        onPlay: [
            { t: 'draw', n: 2 },
            { t: 'hitEnemy', n: 1 },
        ],
    }),
    c('tentatrice_braises', 'Tentatrice des braises', 2, 2, 1, { tags: ['demon'], onDeath: [{ t: 'draw', n: 1 }] }),
    c('cracheur_braises', 'Cracheur de braises', 2, 2, 2, {
        tags: ['diablotin'],
        onPlay: [{ t: 'hitEnemy', n: 1 }],
    }),
    c('bourreau_infernal', 'Bourreau infernal', 4, 4, 4, {
        tags: ['demon'],
        scaling: [{ stat: 'atk', amount: 1, when: { c: 'heartLE', n: 12 } }],
    }),
    c('incendiaire_fou', 'Incendiaire fou', 3, 3, 2, {
        tags: ['diablotin'],
        onPlay: [{ t: 'hitAllEnemies', n: 1 }],
    }),
    c('colosse_lave', 'Colosse de lave', 5, 5, 5, {
        tags: ['demon'],
        scaling: [{ stat: 'atk', amount: 1, when: { c: 'night' } }],
    }),
    c('chien_enfers_affame', 'Chien des enfers affamé', 1, 2, 1, { tags: ['bete'], kw: ['raid'] }),
    c('scribe_damne', 'Scribe damné', 4, 2, 3, {
        tags: ['demoniste'],
        onPlay: [{ t: 'draw', n: 1 }],
        onDeath: [{ t: 'draw', n: 1 }],
    }),
    c('malphas_bibliothecaire', 'Malphas, le Bibliothécaire des abysses', 6, 5, 5, {
        tags: ['demon'],
        onPlay: [{ t: 'draw', n: 3 }],
    }),
    s('contrat_sang', 'Contrat de sang', 1, 'none', [{ t: 'draw', n: 1 }]),
    s('pacte_soufre', 'Pacte de soufre', 3, 'none', [
        { t: 'draw', n: 2 },
        { t: 'hitEnemy', n: 1 },
    ]),
    s('averse_soufre', 'Averse de soufre', 4, 'none', [{ t: 'hitAllEnemies', n: 2 }]),
    s('bibliotheque_interdite', 'Bibliothèque interdite', 5, 'none', [
        { t: 'draw', n: 3 },
        { t: 'discardEnemy', n: 1 },
    ]),
    s('braise_chercheuse', 'Braise chercheuse', 2, 'enemy', [
        { t: 'hitTarget', n: 2 },
        { t: 'draw', n: 1 },
    ]),
];

export const RARITY_PIOCHE2_DEMONS: Record<string, 'rare' | 'legendaire'> = {
    de_grimoire_vivant: 'rare',
    de_seigneur_pactes: 'rare',
    de_archidemon_savoir: 'rare',
    de_s_averse_soufre: 'rare',
    de_s_bibliotheque_interdite: 'rare',
    de_malphas_bibliothecaire: 'legendaire',
};

export const ART_PIOCHE2_DEMONS: [string, string][] = [
    [
        'de_diablotin_coursier',
        'Diablotin coursier : diablotin ailé qui vole à toute allure, de profil, une enveloppe fumante dans les griffes, queue en flèche.',
    ],
    [
        'de_demoniste_tremblant',
        'Démoniste tremblant : jeune démoniste en robe qui recule, terrifié, devant le petit cercle magique qu’il vient de tracer et qui crache une flamme.',
    ],
    [
        'de_marchand_ames',
        'Marchand d’âmes : démon maigre en gilet derrière un comptoir, montre des fioles d’âmes lumineuses, sourire mielleux et calculateur.',
    ],
    [
        'de_molosse_soufre',
        'Molosse de soufre : chien démoniaque à la fourrure de braise qui bondit vers le spectateur, gueule ouverte, vapeur jaune.',
    ],
    [
        'de_grimoire_vivant',
        'Grimoire vivant : livre à crocs et à un œil qui flotte et claque ses pages, des chaînes cassées pendent, plan rapproché.',
    ],
    [
        'de_seigneur_pactes',
        'Seigneur des pactes : grand démon assis sur un trône de contrats roulés, tend une plume enflammée, regard froid.',
    ],
    [
        'de_archidemon_savoir',
        'Archidémon du savoir interdit : immense démon vu en contre-plongée, quatre bras tenant chacun un livre ouvert, cornes en spirale.',
    ],
    [
        'de_tentatrice_braises',
        'Tentatrice des braises : démone élégante adossée à une colonne de lave, fait danser une braise sur son doigt, regard moqueur.',
    ],
    [
        'de_cracheur_braises',
        'Cracheur de braises : diablotin trapu qui gonfle les joues avant de cracher, vu de face, joues rouges comme des tomates.',
    ],
    [
        'de_bourreau_infernal',
        'Bourreau infernal : démon cagoulé qui affûte une faux sur une meule, étincelles, vu de trois quarts dos.',
    ],
    [
        'de_incendiaire_fou',
        'Incendiaire fou : diablotin hilare qui court en tenant deux torches, des flammes partout derrière lui, plan large.',
    ],
    [
        'de_colosse_lave',
        'Colosse de lave : géant de roche en fusion qui sort lentement d’un lac de lave, seulement le haut du corps émerge, regard lourd.',
    ],
    [
        'de_chien_enfers_affame',
        'Chien des enfers affamé : chien démoniaque maigre assis qui supplie devant une gamelle vide, langue de feu pendante.',
    ],
    [
        'de_scribe_damne',
        'Scribe damné : humain enchaîné à un pupitre en enfer, écrit sans fin, cernes noirs, des pages brûlent autour de lui.',
    ],
    [
        'de_malphas_bibliothecaire',
        'Malphas, le Bibliothécaire des abysses : démon à tête de corbeau en robe pourpre au milieu d’une bibliothèque en flammes, un livre ouvert dans chaque main.',
    ],
    [
        'de_s_contrat_sang',
        'Contrat de sang : gros plan sur un parchemin qu’un doigt griffu signe d’une goutte de sang, lettres qui s’enflamment.',
    ],
    [
        'de_s_pacte_soufre',
        'Pacte de soufre : cercle de soufre jaune au sol, deux mains se serrent au-dessus d’un nuage de fumée.',
    ],
    [
        'de_s_averse_soufre',
        'Averse de soufre : ciel rouge d’où tombent des boules de feu sur une plaine, plan très large, villages au loin.',
    ],
    [
        'de_s_bibliotheque_interdite',
        'Bibliothèque interdite : porte gothique enchaînée entrouverte, des livres lumineux s’en échappent en volant comme des chauves-souris.',
    ],
    [
        'de_s_braise_chercheuse',
        'Braise chercheuse : petite flamme à visage malicieux qui file en zigzag vers sa cible, traînée de feu.',
    ],
];
