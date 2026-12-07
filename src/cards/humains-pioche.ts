// Cartes de pioche : extension collectible, illustrations et noms anglais associés.
import { builder } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';
const { creature: c, spell: s } = builder('humains');
Object.assign(NAMES_EN, {
    h_crieur_brocante: 'Flea Market Crier',
    h_bibliothecaire_foire: 'Fairground Librarian',
    h_s_inventaire_royal: 'Royal Inventory',
    h_s_tisane_pelerin: 'Pilgrim’s Tea',
});
export const PIOCHE_HUMAINS = [
    c('crieur_brocante', 'Crieur de la brocante', 2, 1, 2, {
        tags: ['paysan'],
        onDeath: [
            { t: 'draw', n: 1 },
            { t: 'healHeart', n: 1 },
        ],
    }),
    c('bibliothecaire_foire', 'Bibliothécaire de la foire', 4, 1, 4, {
        tags: ['paysan'],
        onPlay: [{ t: 'draw', n: 2 }],
    }),
    s('inventaire_royal', 'Inventaire royal', 5, 'none', [
        { t: 'draw', n: 3 },
        { t: 'healHeart', n: 1 },
    ]),
    s('tisane_pelerin', 'Tisane du pèlerin', 2, 'none', [
        { t: 'draw', n: 1 },
        { t: 'healHeart', n: 2 },
    ]),
];
export const RARITY_PIOCHE_HUMAINS: Record<string, 'rare'> = {
    h_s_inventaire_royal: 'rare',
};
export const ART_PIOCHE_HUMAINS: [string, string][] = [
    ['h_crieur_brocante', 'Crieur de la brocante : crieur royal avec une cloche et une pile de trouvailles.'],
    ['h_bibliothecaire_foire', 'Bibliothécaire de la foire : bibliothécaire en bleu trébuchant sous deux livres.'],
    ['h_s_inventaire_royal', 'Inventaire royal : page du roi déroule un interminable inventaire.'],
    ['h_s_tisane_pelerin', 'Tisane du pèlerin : pèlerin sert une tisane fumante à ses camarades.'],
];
