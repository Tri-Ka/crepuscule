// Cartes de pioche : extension collectible, illustrations et noms anglais associés.
import { builder } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';
const { creature: c, spell: s } = builder('orcs');
Object.assign(NAMES_EN, {
    o_ramasseur_paris: 'Bet Collector',
    o_intendant_caravane: 'Caravan Quartermaster',
    o_s_grand_deballage: 'Great Unpacking',
    o_s_gamelle_horde: 'Horde Mess',
});
export const PIOCHE_ORCS = [
    c('ramasseur_paris', 'Ramasseur de paris', 2, 2, 1, {
        tags: ['grunt'],
        onDeath: [
            { t: 'draw', n: 1 },
            { t: 'hurtHeart', n: 1 },
        ],
    }),
    c('intendant_caravane', 'Intendant de caravane', 5, 4, 3, { tags: ['grunt'], onPlay: [{ t: 'draw', n: 2 }] }),
    s('grand_deballage', 'Grand déballage', 5, 'none', [
        { t: 'draw', n: 3 },
        { t: 'hurtHeart', n: 1 },
        { t: 'healHeart', n: 1 },
    ]),
    s('gamelle_horde', 'Gamelle de la horde', 2, 'none', [
        { t: 'draw', n: 1 },
        { t: 'hurtHeart', n: 1 },
    ]),
];
export const RARITY_PIOCHE_ORCS: Record<string, 'rare'> = {
    o_s_grand_deballage: 'rare',
};
export const ART_PIOCHE_ORCS: [string, string][] = [
    ['o_ramasseur_paris', 'Ramasseur de paris : gobelin avec un sac de jetons et un carnet.'],
    ['o_intendant_caravane', 'Intendant de caravane : orc examine deux sacs sur un cochon de bât.'],
    ['o_s_grand_deballage', 'Grand déballage : gobelins déballent une montagne de ferraille.'],
    ['o_s_gamelle_horde', 'Gamelle de la horde : orc sert une énorme gamelle à ses compagnons.'],
];
