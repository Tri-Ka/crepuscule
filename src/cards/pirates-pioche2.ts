// Extension « Pioche 2 » des Pirates : 20 cartes, dont la plupart font piocher (modèle : humains-pioche2.ts).
import { builder } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';

const { creature: c, spell: s } = builder('pirates');

Object.assign(NAMES_EN, {
    pi_moussaillon_courrier: 'Mail-Carrying Cabin Boy',
    pi_vigie_longue_vue: 'Spyglass Lookout',
    pi_perroquet_rapporteur: 'Tattletale Parrot',
    pi_cartographe_bord: 'Ship’s Cartographer',
    pi_quartier_maitre_comptable: 'Bookkeeping Quartermaster',
    pi_capitaine_cartes_tresor: 'Treasure-Map Captain',
    pi_sirene_secrets: 'Siren of Secrets',
    pi_canonnier_borgne: 'One-Eyed Gunner',
    pi_flibustier_double_sabre: 'Twin-Cutlass Buccaneer',
    pi_cuisinier_ragout: 'Stew Cook',
    pi_tireur_gaillard: 'Forecastle Marksman',
    pi_fantome_epave: 'Ghost of the Wreck',
    pi_brute_cale: 'Hold Brute',
    pi_rat_soute: 'Bandana Rat',
    pi_corbeline_cartes: 'Captain Corbeline, Queen of Charts',
    pi_s_bouteille_mer: 'Message in a Bottle',
    pi_s_partage_butin: 'Splitting the Loot',
    pi_s_bordee_canons: 'Full Broadside',
    pi_s_carte_dechiree: 'Torn Treasure Map',
    pi_s_grappin_rouille: 'Rusty Grapnel',
});

export const PIOCHE2_PIRATES = [
    c('moussaillon_courrier', 'Moussaillon porte-courrier', 1, 1, 1, {
        tags: ['pirate', 'moussaillon'],
        onDeath: [{ t: 'draw', n: 1 }],
    }),
    c('vigie_longue_vue', 'Vigie à la longue-vue', 2, 1, 2, {
        tags: ['pirate', 'vigie'],
        onPlay: [{ t: 'draw', n: 1 }],
    }),
    c('perroquet_rapporteur', 'Perroquet rapporteur', 2, 1, 1, {
        tags: ['bete', 'perroquet'],
        kw: ['raid'],
        onDeath: [{ t: 'draw', n: 1 }],
    }),
    c('cartographe_bord', 'Cartographe de bord', 3, 2, 2, {
        tags: ['pirate'],
        onPlay: [
            { t: 'draw', n: 1 },
            { t: 'hitEnemy', n: 1 },
        ],
    }),
    c('quartier_maitre_comptable', 'Quartier-maître comptable', 4, 2, 3, {
        tags: ['pirate'],
        onPlay: [{ t: 'draw', n: 2 }],
    }),
    c('capitaine_cartes_tresor', 'Capitaine aux cartes au trésor', 5, 3, 4, {
        tags: ['pirate', 'capitaine'],
        onPlay: [{ t: 'draw', n: 2 }],
    }),
    c('sirene_secrets', 'Sirène aux secrets', 3, 2, 2, {
        tags: ['sirene'],
        onPlay: [{ t: 'sleepEnemy' }, { t: 'draw', n: 1 }],
    }),
    c('canonnier_borgne', 'Canonnier borgne', 3, 3, 2, {
        tags: ['pirate', 'canonnier'],
        onPlay: [{ t: 'hitEnemy', n: 2 }],
    }),
    c('flibustier_double_sabre', 'Flibustier au double sabre', 2, 3, 1, {
        tags: ['pirate', 'flibustier'],
        kw: ['raid'],
    }),
    c('cuisinier_ragout', 'Cuisinier du ragoût', 3, 2, 3, {
        tags: ['pirate', 'cuisinier'],
        onPlay: [{ t: 'buffAdjacent', atk: 1, hp: 1 }],
    }),
    c('tireur_gaillard', 'Tireur du gaillard d’avant', 4, 3, 3, {
        tags: ['pirate', 'mousquetaire'],
        kw: ['perforant'],
        onPlay: [{ t: 'hitEnemy', n: 1 }],
    }),
    c('fantome_epave', 'Fantôme de l’épave', 4, 3, 3, {
        tags: ['fantome'],
        kw: ['raid'],
        onDeath: [{ t: 'draw', n: 1 }],
    }),
    c('brute_cale', 'Brute de la cale', 5, 5, 6, { tags: ['pirate'] }),
    c('rat_soute', 'Rat de soute', 1, 2, 1, { tags: ['bete'], kw: ['raid'] }),
    c('corbeline_cartes', 'Capitaine Corbeline, Reine des cartes', 6, 5, 5, {
        tags: ['pirate', 'capitaine'],
        kw: ['raid'],
        onPlay: [{ t: 'draw', n: 2 }],
    }),
    s('bouteille_mer', 'Bouteille à la mer', 1, 'none', [{ t: 'draw', n: 1 }]),
    s('partage_butin', 'Partage du butin', 3, 'none', [
        { t: 'draw', n: 2 },
        { t: 'buffAllies', atk: 1, hp: 0 },
    ]),
    s('bordee_canons', 'Bordée de canons', 4, 'none', [
        { t: 'hitAllEnemies', n: 1 },
        { t: 'hurtHeart', n: 1 },
    ]),
    s('carte_dechiree', 'Carte au trésor déchirée', 2, 'none', [
        { t: 'draw', n: 1 },
        { t: 'discardEnemy', n: 1 },
    ]),
    s('grappin_rouille', 'Grappin rouillé', 2, 'enemy', [{ t: 'hitTarget', n: 3 }]),
];

export const RARITY_PIOCHE2_PIRATES: Record<string, 'rare' | 'legendaire'> = {
    pi_quartier_maitre_comptable: 'rare',
    pi_capitaine_cartes_tresor: 'rare',
    pi_sirene_secrets: 'rare',
    pi_s_partage_butin: 'rare',
    pi_s_bordee_canons: 'rare',
    pi_corbeline_cartes: 'legendaire',
};

export const ART_PIOCHE2_PIRATES: [string, string][] = [
    [
        'pi_moussaillon_courrier',
        'Moussaillon porte-courrier : jeune mousse qui glisse le long d’un cordage, une besace de lettres sur l’épaule, l’air paniqué.',
    ],
    [
        'pi_vigie_longue_vue',
        'Vigie à la longue-vue : pirate dans le nid-de-pie, plan large en plongée sur le pont, regarde dans une longue-vue tenue à l’envers.',
    ],
    [
        'pi_perroquet_rapporteur',
        'Perroquet rapporteur : perroquet vert penché vers l’oreille d’un capitaine, aile devant le bec comme pour chuchoter un secret.',
    ],
    [
        'pi_cartographe_bord',
        'Cartographe de bord : pirate à lunettes penché sur une table qui tangue, retient d’une main des cartes qui glissent, compas entre les dents.',
    ],
    [
        'pi_quartier_maitre_comptable',
        'Quartier-maître comptable : pirate rondouillard assis sur un coffre, compte les pièces sur un boulier, sourcils froncés.',
    ],
    [
        'pi_capitaine_cartes_tresor',
        'Capitaine aux cartes au trésor : capitaine qui déroule une immense carte au trésor sur le pont, vu de dessus, entouré de son équipage.',
    ],
    [
        'pi_sirene_secrets',
        'Sirène aux secrets : sirène assise sur un rocher dans la brume, un doigt sur les lèvres, coquillage contre l’oreille, regard mystérieux.',
    ],
    [
        'pi_canonnier_borgne',
        'Canonnier borgne : canonnier à bandeau qui allume la mèche d’un canon en se bouchant une oreille, grimace anticipée.',
    ],
    [
        'pi_flibustier_double_sabre',
        'Flibustier au double sabre : pirate qui saute d’un bastingage à l’autre, deux sabres croisés, vu en contre-plongée.',
    ],
    [
        'pi_cuisinier_ragout',
        'Cuisinier du ragoût : cuistot à jambe de bois qui touille une marmite fumante, une louche levée, sourire édenté.',
    ],
    [
        'pi_tireur_gaillard',
        'Tireur du gaillard d’avant : pirate un genou à terre derrière un tonneau, épaule son mousquet, fumée de poudre.',
    ],
    [
        'pi_fantome_epave',
        'Fantôme de l’épave : pirate fantôme qui sort d’une coque engloutie, translucide et verdâtre, regard triste, poissons autour.',
    ],
    [
        'pi_brute_cale',
        'Brute de la cale : colosse tatoué qui porte un canon entier sur ses épaules dans une cale sombre, vu de trois quarts.',
    ],
    [
        'pi_rat_soute',
        'Rat de soute : rat à bandana qui file entre des tonneaux avec un morceau de fromage, au ras du plancher.',
    ],
    [
        'pi_corbeline_cartes',
        'Capitaine Corbeline, Reine des cartes : capitaine pirate au tricorne à plume noire à la barre, cheveux au vent, des cartes au trésor volent autour d’elle, regard fier.',
    ],
    [
        'pi_s_bouteille_mer',
        'Bouteille à la mer : bouteille avec un message roulé qui flotte sur une vague au soleil couchant, gros plan.',
    ],
    [
        'pi_s_partage_butin',
        'Partage du butin : pirates assis en cercle autour d’un coffre ouvert, vue de dessus, chacun tend la main.',
    ],
    [
        'pi_s_bordee_canons',
        'Bordée de canons : flanc d’un navire pirate qui tire toute sa bordée en même temps, fumée et éclairs, plan large.',
    ],
    [
        'pi_s_carte_dechiree',
        'Carte au trésor déchirée : deux mains tirent chacune un côté d’une carte au trésor qui se déchire au milieu.',
    ],
    ['pi_s_grappin_rouille', 'Grappin rouillé : grappin de fer en plein vol avec sa corde, vers le spectateur, embruns.'],
];
