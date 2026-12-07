// Cartes de pioche : extension collectible, illustrations et noms anglais associés.
import { builder } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';
const { creature: c, spell: s } = builder('fees');
Object.assign(NAMES_EN, {
    fe_troc_miette: 'Crumb Trader',
    fe_inventoriste_lune: 'Moonlight Stocktaker',
    fe_s_grand_troc: 'Midnight Barter',
    fe_s_the_rose: 'Petal Tea',
});
export const PIOCHE_FEES = [
    c('troc_miette', 'Troqueuse de miettes', 2, 2, 1, {
        tags: ['fee'],
        onDeath: [
            { t: 'draw', n: 1 },
            { t: 'hurtHeart', n: 1 },
        ],
    }),
    c('inventoriste_lune', 'Inventoriste de lune', 5, 4, 3, { tags: ['fee'], onPlay: [{ t: 'draw', n: 2 }] }),
    s('grand_troc', 'Grand troc de minuit', 5, 'none', [
        { t: 'draw', n: 3 },
        { t: 'hurtHeart', n: 1 },
        { t: 'healHeart', n: 1 },
    ]),
    s('the_rose', 'Thé de pétale', 2, 'none', [
        { t: 'draw', n: 1 },
        { t: 'hurtHeart', n: 1 },
    ]),
];
export const RARITY_PIOCHE_FEES: Record<string, 'rare'> = {
    fe_s_grand_troc: 'rare',
};
export const ART_PIOCHE_FEES: [string, string][] = [
    ['fe_troc_miette', 'Troqueuse de miettes : petite fée échange une miette contre un bouton.'],
    ['fe_inventoriste_lune', 'Inventoriste de lune : fée ailée compte deux paniers sur un champignon.'],
    ['fe_s_grand_troc', 'Grand troc de minuit : lutins échangent des trésors sous la lune.'],
    ['fe_s_the_rose', 'Thé de pétale : fée verse du thé dans des tasses de fleur.'],
];
