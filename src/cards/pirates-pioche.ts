// Cartes de pioche : extension collectible, illustrations et noms anglais associés.
import { builder } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';
const { creature: c, spell: s } = builder('pirates');
Object.assign(NAMES_EN, {
    pi_mousse_boussole: 'Compass Cabin Boy',
    pi_cartographe_epaves: 'Wreck Cartographer',
    pi_s_cargaison_retournee: 'Ransacked Cargo',
    pi_s_soupe_cambuse: 'Galley Soup',
});
export const PIOCHE_PIRATES = [
    c('mousse_boussole', 'Mousse à la boussole', 2, 1, 1, {
        tags: ['pirate'],
        onPlay: [{ t: 'draw', n: 1 }],
        onDeath: [{ t: 'healHeart', n: 1 }],
    }),
    c('cartographe_epaves', 'Cartographe des épaves', 5, 3, 3, {
        tags: ['pirate'],
        kw: ['armure'],
        onPlay: [{ t: 'draw', n: 2 }],
    }),
    s('cargaison_retournee', 'Cargaison retournée', 5, 'none', [
        { t: 'draw', n: 3 },
        { t: 'hitEnemy', n: 1 },
    ]),
    s('soupe_cambuse', 'Soupe de cambuse', 2, 'none', [
        { t: 'draw', n: 1 },
        { t: 'hitEnemy', n: 1 },
    ]),
];
export const RARITY_PIOCHE_PIRATES: Record<string, 'rare'> = {
    pi_s_cargaison_retournee: 'rare',
};
export const ART_PIOCHE_PIRATES: [string, string][] = [
    ['pi_mousse_boussole', 'Mousse à la boussole : mousse pirate regarde une boussole à l’envers.'],
    ['pi_cartographe_epaves', 'Cartographe des épaves : pirate dessine deux cartes sur un tonneau.'],
    ['pi_s_cargaison_retournee', 'Cargaison retournée : pirates vident trois coffres sur le pont.'],
    ['pi_s_soupe_cambuse', 'Soupe de cambuse : cuisinier pirate sert une soupe à son équipage.'],
];
