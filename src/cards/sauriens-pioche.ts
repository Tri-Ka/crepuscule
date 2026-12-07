// Cartes de pioche : extension collectible, illustrations et noms anglais associés.
import { builder } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';
const { creature: c, spell: s } = builder('sauriens');
Object.assign(NAMES_EN, {
    sa_tetard_facteur: 'Tadpole Postman',
    sa_compteuse_oeufs: 'Egg Counter',
    sa_s_peche_miraculeuse: 'Miraculous Marsh Catch',
    sa_s_bouillon_roseaux: 'Reed Broth',
    sa_cameleon_papier: 'Paper-bearing Chameleon',
    sa_sage_nenuphars: 'Water Lily Sage',
    sa_s_averse_souvenirs: 'Rain of Memories',
    sa_s_nid_surprise: 'Surprise Nest',
});
export const PIOCHE_SAURIENS = [
    c('tetard_facteur', 'Têtard facteur', 2, 1, 2, {
        tags: ['saurien'],
        onDeath: [
            { t: 'draw', n: 1 },
            { t: 'hurtHeart', n: 1 },
        ],
    }),
    c('compteuse_oeufs', 'Compteuse d’œufs', 4, 1, 3, {
        tags: ['saurien'],
        kw: ['rempart'],
        onPlay: [{ t: 'draw', n: 2 }],
    }),
    s('peche_miraculeuse', 'Pêche miraculeuse du marais', 5, 'none', [
        { t: 'draw', n: 3 },
        { t: 'buffAllies', atk: 0, hp: 1 },
    ]),
    s('bouillon_roseaux', 'Bouillon de roseaux', 2, 'none', [
        { t: 'draw', n: 1 },
        { t: 'buffAllies', atk: 0, hp: 1 },
    ]),
    c('cameleon_papier', 'Caméléon porte-papier', 2, 1, 1, {
        tags: ['saurien'],
        onPlay: [{ t: 'draw', n: 1 }],
        onDeath: [{ t: 'healHeart', n: 1 }],
    }),
    c('sage_nenuphars', 'Sage aux nénuphars', 5, 3, 3, {
        tags: ['saurien'],
        kw: ['armure'],
        onPlay: [{ t: 'draw', n: 2 }],
    }),
    s('averse_souvenirs', 'Averse de souvenirs', 5, 'none', [
        { t: 'draw', n: 3 },
        { t: 'hitEnemy', n: 1 },
    ]),
    s('nid_surprise', 'Nid à surprises', 2, 'none', [
        { t: 'draw', n: 1 },
        { t: 'hitEnemy', n: 1 },
    ]),
];
export const RARITY_PIOCHE_SAURIENS: Record<string, 'rare'> = {
    sa_s_peche_miraculeuse: 'rare',
    sa_s_averse_souvenirs: 'rare',
};
export const ART_PIOCHE_SAURIENS: [string, string][] = [
    ['sa_tetard_facteur', 'Têtard facteur : têtard transporte une lettre sur un nénuphar.'],
    ['sa_compteuse_oeufs', 'Compteuse d’œufs : lézarde compte deux paniers d’œufs au bord du marais.'],
    [
        'sa_s_peche_miraculeuse',
        'Pêche miraculeuse du marais : lézard pêche trois paniers de poissons depuis une pirogue.',
    ],
    ['sa_s_bouillon_roseaux', 'Bouillon de roseaux : grenouille sert du bouillon à des crocodileaux.'],
    ['sa_cameleon_papier', 'Caméléon porte-papier : caméléon caché dans une pile de feuilles.'],
    ['sa_sage_nenuphars', 'Sage aux nénuphars : vieille tortue lit des feuilles de nénuphar.'],
    ['sa_s_averse_souvenirs', 'Averse de souvenirs : chamane lézard reçoit des feuilles du ciel pluvieux.'],
    ['sa_s_nid_surprise', 'Nid à surprises : crocodileau découvre des objets dans un nid.'],
];
