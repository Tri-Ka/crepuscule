// Cartes de pioche : extension collectible, illustrations et noms anglais associés.
import { builder } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';
const { creature: c, spell: s } = builder('dragons');
Object.assign(NAMES_EN, {
    dr_kobold_inventaire: 'Inventory Kobold',
    dr_conservatrice_magot: 'Hoard Curator',
    dr_s_triple_cachette: 'Triple Stash',
    dr_s_bouillon_ecaille: 'Scale Broth',
});
export const PIOCHE_DRAGONS = [
    c('kobold_inventaire', 'Kobold d’inventaire', 2, 2, 1, {
        tags: ['kobold'],
        onDeath: [
            { t: 'draw', n: 1 },
            { t: 'healHeart', n: 1 },
        ],
    }),
    c('conservatrice_magot', 'Conservatrice du magot', 4, 2, 2, {
        tags: ['kobold'],
        kw: ['raid'],
        onPlay: [{ t: 'draw', n: 2 }],
    }),
    s('triple_cachette', 'Triple cachette', 5, 'none', [
        { t: 'draw', n: 3 },
        { t: 'discardEnemy', n: 1 },
    ]),
    s('bouillon_ecaille', 'Bouillon d’écaille', 2, 'none', [
        { t: 'draw', n: 1 },
        { t: 'discardEnemy', n: 1 },
    ]),
];
export const RARITY_PIOCHE_DRAGONS: Record<string, 'rare'> = {
    dr_s_triple_cachette: 'rare',
};
export const ART_PIOCHE_DRAGONS: [string, string][] = [
    ['dr_kobold_inventaire', 'Kobold d’inventaire : petit kobold vérifie une pièce à la loupe.'],
    ['dr_conservatrice_magot', 'Conservatrice du magot : dragonne tient deux catalogues devant son trésor.'],
    ['dr_s_triple_cachette', 'Triple cachette : kobold découvre trois caches dans une grotte.'],
    ['dr_s_bouillon_ecaille', 'Bouillon d’écaille : dragon sert un bouillon chaud à des kobolds.'],
];
