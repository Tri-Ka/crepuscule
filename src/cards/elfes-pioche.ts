// Cartes de pioche : extension collectible, illustrations et noms anglais associés.
import { builder } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';
const { creature: c, spell: s } = builder('elfes');
Object.assign(NAMES_EN, {
    el_glaneuse_spores: 'Spore Gatherer',
    el_gardien_herbier: 'Herbarium Keeper',
    el_s_memoire_racines: 'Memory of the Roots',
    el_s_infusion_luciole: 'Firefly Infusion',
});
export const PIOCHE_ELFES = [
    c('glaneuse_spores', 'Glaneuse de spores', 2, 1, 1, {
        tags: ['druide'],
        onPlay: [{ t: 'draw', n: 1 }],
        onDeath: [{ t: 'healHeart', n: 1 }],
    }),
    c('gardien_herbier', 'Gardien de l’herbier', 5, 3, 3, {
        tags: ['druide'],
        kw: ['armure'],
        onPlay: [{ t: 'draw', n: 2 }],
    }),
    s('memoire_racines', 'Mémoire des racines', 5, 'none', [
        { t: 'draw', n: 3 },
        { t: 'hitEnemy', n: 1 },
    ]),
    s('infusion_luciole', 'Infusion de luciole', 2, 'none', [
        { t: 'draw', n: 1 },
        { t: 'hitEnemy', n: 1 },
    ]),
];
export const RARITY_PIOCHE_ELFES: Record<string, 'rare'> = {
    el_s_memoire_racines: 'rare',
};
export const ART_PIOCHE_ELFES: [string, string][] = [
    ['el_glaneuse_spores', 'Glaneuse de spores : jeune elfe recueille des spores dans un panier.'],
    ['el_gardien_herbier', 'Gardien de l’herbier : elfe protège deux gros herbiers sous une feuille.'],
    ['el_s_memoire_racines', 'Mémoire des racines : druidesse lit les souvenirs lumineux dans des racines.'],
    ['el_s_infusion_luciole', 'Infusion de luciole : elfe prépare une infusion lumineuse dans une clairière.'],
];
