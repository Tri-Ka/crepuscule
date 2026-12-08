// Extension « Pioche 2 » des Nains : 20 cartes, dont la plupart font piocher (modèle : humains-pioche2.ts).
// Rappel : aucun nain féminin, tous barbus.
import { builder } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';

const { creature: c, spell: s } = builder('nains');

Object.assign(NAMES_EN, {
    na_mineur_lanterne: 'Lantern Miner',
    na_apprenti_runiste: 'Apprentice Runesmith',
    na_prospecteur_barbu: 'Bearded Prospector',
    na_forgeron_chroniqueur: 'Chronicler Smith',
    na_maitre_runes_gravees: 'Master of Carved Runes',
    na_gardien_galeries: 'Keeper of the Galleries',
    na_ancien_clan: 'Clan Elder',
    na_artilleur_poudre_noire: 'Black Powder Gunner',
    na_golem_houille: 'Pit-Coal Golem',
    na_arbaletrier_tunnels: 'Tunnel Crossbowman',
    na_brasseur_courageux: 'Brave Brewer',
    na_marteleur_enclume: 'Anvil Hammerer',
    na_cartographe_profondeurs: 'Cartographer of the Deep',
    na_chevrier_montagnes: 'Mountain Goatherd',
    na_dorgrim_rancunes: 'Dorgrim, Keeper of the Book of Grudges',
    na_s_registre_clan: 'Clan Ledger',
    na_s_filon_decouvert: 'Vein Struck',
    na_s_tournee_patron: 'On the House',
    na_s_rune_protection: 'Rune of Warding',
    na_s_salve_canons: 'Cannon Volley',
});

export const PIOCHE2_NAINS = [
    c('mineur_lanterne', 'Mineur à la lanterne', 1, 1, 1, {
        tags: ['nain', 'mineur'],
        onDeath: [{ t: 'draw', n: 1 }],
    }),
    c('apprenti_runiste', 'Apprenti runiste', 2, 1, 2, {
        tags: ['nain', 'runiste'],
        onPlay: [{ t: 'draw', n: 1 }],
    }),
    c('prospecteur_barbu', 'Prospecteur barbu', 3, 2, 3, {
        tags: ['nain', 'mineur'],
        onPlay: [{ t: 'draw', n: 1 }],
    }),
    c('forgeron_chroniqueur', 'Forgeron chroniqueur', 3, 2, 2, {
        tags: ['nain', 'forgeron'],
        kw: ['armure'],
        onDeath: [{ t: 'draw', n: 1 }],
    }),
    c('maitre_runes_gravees', 'Maître des runes gravées', 4, 2, 3, {
        tags: ['nain', 'runiste'],
        onPlay: [{ t: 'draw', n: 2 }],
    }),
    c('gardien_galeries', 'Gardien des galeries', 5, 3, 5, {
        tags: ['nain'],
        kw: ['rempart'],
        onDeath: [{ t: 'draw', n: 1 }],
    }),
    c('ancien_clan', 'Ancien du clan', 6, 2, 5, { tags: ['nain', 'runiste'], onPlay: [{ t: 'draw', n: 3 }] }),
    c('artilleur_poudre_noire', 'Artilleur à la poudre noire', 3, 3, 2, {
        tags: ['nain', 'artilleur'],
        onPlay: [{ t: 'hitEnemy', n: 2 }],
    }),
    c('golem_houille', 'Golem de houille', 4, 3, 5, { tags: ['golem'], kw: ['rempart'] }),
    c('arbaletrier_tunnels', 'Arbalétrier des tunnels', 2, 2, 2, {
        tags: ['nain', 'arbaletrier'],
        kw: ['perforant'],
    }),
    c('brasseur_courageux', 'Brasseur courageux', 2, 1, 3, { tags: ['nain'], onPlay: [{ t: 'healHeart', n: 1 }] }),
    c('marteleur_enclume', 'Marteleur de l’enclume', 5, 4, 5, { tags: ['nain', 'forgeron'], kw: ['armure'] }),
    c('cartographe_profondeurs', 'Cartographe des profondeurs', 4, 2, 3, {
        tags: ['nain', 'mineur'],
        onPlay: [{ t: 'draw', n: 1 }],
        onDeath: [{ t: 'draw', n: 1 }],
    }),
    c('chevrier_montagnes', 'Chevrier des montagnes', 1, 1, 2, { tags: ['nain'] }),
    c('dorgrim_rancunes', 'Dorgrim, Gardien du Livre des Rancunes', 6, 4, 6, {
        tags: ['nain', 'runiste'],
        kw: ['armure'],
        onPlay: [{ t: 'draw', n: 2 }],
    }),
    s('registre_clan', 'Registre du clan', 1, 'none', [{ t: 'draw', n: 1 }]),
    s('filon_decouvert', 'Filon découvert', 3, 'none', [
        { t: 'draw', n: 2 },
        { t: 'healHeart', n: 1 },
    ]),
    s('tournee_patron', 'Tournée du patron', 4, 'none', [
        { t: 'draw', n: 2 },
        { t: 'buffAllies', atk: 0, hp: 1 },
    ]),
    s('rune_protection', 'Rune de protection', 2, 'ally', [{ t: 'armorTarget' }, { t: 'draw', n: 1 }]),
    s('salve_canons', 'Salve de canons', 4, 'none', [
        { t: 'hitAllEnemies', n: 1 },
        { t: 'draw', n: 1 },
    ]),
];

export const RARITY_PIOCHE2_NAINS: Record<string, 'rare' | 'legendaire'> = {
    na_maitre_runes_gravees: 'rare',
    na_gardien_galeries: 'rare',
    na_ancien_clan: 'rare',
    na_s_tournee_patron: 'rare',
    na_s_salve_canons: 'rare',
    na_dorgrim_rancunes: 'legendaire',
};

const BARBE = 'nain barbu (homme)';
export const ART_PIOCHE2_NAINS: [string, string][] = [
    [
        'na_mineur_lanterne',
        `Mineur à la lanterne : ${BARBE} qui rampe dans un boyau étroit, la lanterne tenue entre les dents, vu de face, yeux plissés.`,
    ],
    [
        'na_apprenti_runiste',
        `Apprenti runiste : jeune ${BARBE} à petite barbe qui grave une rune de travers, la langue tirée, étincelles bleues qui lui roussissent la barbe.`,
    ],
    [
        'na_prospecteur_barbu',
        `Prospecteur barbu : ${BARBE} accroupi au bord d’un torrent, tamise du gravier et découvre une pépite, yeux écarquillés.`,
    ],
    [
        'na_forgeron_chroniqueur',
        `Forgeron chroniqueur : ${BARBE} qui grave une chronique sur une plaque de métal avec un poinçon et un marteau, de profil, très appliqué.`,
    ],
    [
        'na_maitre_runes_gravees',
        `Maître des runes gravées : vieux ${BARBE} à barbe tressée jusqu’au sol, debout devant un mur de runes lumineuses, bras croisés, sévère.`,
    ],
    [
        'na_gardien_galeries',
        `Gardien des galeries : ${BARBE} massif en armure qui bloque une porte de mine avec son bouclier, vu en contre-plongée, inébranlable.`,
    ],
    [
        'na_ancien_clan',
        `Ancien du clan : très vieux ${BARBE} assis dans un fauteuil de pierre, raconte une histoire à de jeunes nains barbus assis par terre, plan large.`,
    ],
    [
        'na_artilleur_poudre_noire',
        `Artilleur à la poudre noire : ${BARBE} le visage noirci de suie après une explosion, barbe fumante, cligne des yeux, canon derrière lui.`,
    ],
    [
        'na_golem_houille',
        'Golem de houille : golem fait de blocs de charbon aux fissures rougeoyantes, porte un wagonnet sur l’épaule, vu de trois quarts.',
    ],
    [
        'na_arbaletrier_tunnels',
        `Arbalétrier des tunnels : ${BARBE} posté derrière un empilement de tonneaux, arbalète posée dessus, un seul œil visible, guetteur.`,
    ],
    [
        'na_brasseur_courageux',
        `Brasseur courageux : ${BARBE} jovial qui roule un énorme tonneau en courant, vu de dos, une chope accrochée à la ceinture.`,
    ],
    [
        'na_marteleur_enclume',
        `Marteleur de l’enclume : ${BARBE} torse protégé d’un tablier de cuir, marteau levé au-dessus de la tête, gerbe d’étincelles, plan rapproché.`,
    ],
    [
        'na_cartographe_profondeurs',
        `Cartographe des profondeurs : ${BARBE} suspendu à une corde au-dessus d’un gouffre, dessine une carte sur ses genoux, imperturbable.`,
    ],
    [
        'na_chevrier_montagnes',
        `Chevrier des montagnes : ${BARBE} perché sur un pic avec une chèvre de montagne, ils se regardent nez à nez, air buté tous les deux.`,
    ],
    [
        'na_dorgrim_rancunes',
        `Dorgrim, Gardien du Livre des Rancunes : vieux ${BARBE} à barbe blanche monumentale, en armure runique, ouvre un énorme livre enchaîné, regard implacable.`,
    ],
    [
        'na_s_registre_clan',
        'Registre du clan : gros plan sur un registre de pierre gravé de noms et de chiffres, une main de nain barbu y ajoute une ligne au burin.',
    ],
    [
        'na_s_filon_decouvert',
        'Filon découvert : paroi de mine qui s’effondre et révèle un filon d’or étincelant, pioche plantée dans la roche.',
    ],
    [
        'na_s_tournee_patron',
        'Tournée du patron : comptoir de taverne de nains barbus vu en plongée, dix chopes qui s’entrechoquent, mousse qui gicle.',
    ],
    [
        'na_s_rune_protection',
        'Rune de protection : rune géante bleue qui s’illumine sur un bouclier rond, des flèches s’y brisent.',
    ],
    [
        'na_s_salve_canons',
        'Salve de canons : rangée de canons nains sur un rempart de montagne qui tirent en même temps, fumée, plan large.',
    ],
];
