// Cartes de pioche : extension collectible, illustrations et noms anglais associés.
import { builder } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';
const { creature: c, spell: s } = builder('demons');
Object.assign(NAMES_EN, {
    de_coursier_tampon: 'Stamp Courier',
    de_trieuse_pactes: 'Pact Sorter',
    de_s_triple_formulaire: 'Triple Form',
    de_s_pause_braise: 'Ember Break',
});
export const PIOCHE_DEMONS = [
    c('coursier_tampon', 'Coursier au tampon', 2, 1, 2, {
        tags: ['diablotin'],
        onDeath: [
            { t: 'draw', n: 1 },
            { t: 'healHeart', n: 1 },
        ],
    }),
    c('trieuse_pactes', 'Trieuse de pactes', 4, 1, 4, { tags: ['diablotin'], onPlay: [{ t: 'draw', n: 2 }] }),
    s('triple_formulaire', 'Triple formulaire', 5, 'none', [
        { t: 'draw', n: 3 },
        { t: 'healHeart', n: 1 },
    ]),
    s('pause_braise', 'Pause braise', 2, 'none', [
        { t: 'draw', n: 1 },
        { t: 'healHeart', n: 2 },
    ]),
];
export const RARITY_PIOCHE_DEMONS: Record<string, 'rare'> = {
    de_s_triple_formulaire: 'rare',
};
export const ART_PIOCHE_DEMONS: [string, string][] = [
    ['de_coursier_tampon', 'Coursier au tampon : diablotin court avec un tampon géant et des papiers.'],
    ['de_trieuse_pactes', 'Trieuse de pactes : démone à lunettes trie deux contrats enflammés.'],
    ['de_s_triple_formulaire', 'Triple formulaire : diablotin débordé par trois formulaires infernaux.'],
    ['de_s_pause_braise', 'Pause braise : démon sert une soupe de braises dans un bureau.'],
];
