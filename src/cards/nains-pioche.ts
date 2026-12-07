// Cartes de pioche : extension collectible, illustrations et noms anglais associés.
import { builder } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';
const { creature: c, spell: s } = builder('nains');
Object.assign(NAMES_EN, {
    na_apprenti_boulier: 'Abacus Apprentice',
    na_classeuse_rancunes: 'Grudge Sorter',
    na_s_audit_coffres: 'Vault Audit',
    na_s_ration_mineur: 'Miner’s Ration',
});
export const PIOCHE_NAINS = [
    c('apprenti_boulier', 'Apprenti boulier', 2, 2, 1, {
        tags: ['nain'],
        onDeath: [
            { t: 'draw', n: 1 },
            { t: 'healHeart', n: 1 },
        ],
    }),
    c('classeuse_rancunes', 'Classeur des rancunes', 4, 2, 2, {
        tags: ['nain'],
        kw: ['raid'],
        onPlay: [{ t: 'draw', n: 2 }],
    }),
    s('audit_coffres', 'Audit des coffres', 5, 'none', [
        { t: 'draw', n: 3 },
        { t: 'discardEnemy', n: 1 },
    ]),
    s('ration_mineur', 'Ration du mineur', 2, 'none', [
        { t: 'draw', n: 1 },
        { t: 'discardEnemy', n: 1 },
    ]),
];
export const RARITY_PIOCHE_NAINS: Record<string, 'rare'> = {
    na_s_audit_coffres: 'rare',
};
export const ART_PIOCHE_NAINS: [string, string][] = [
    ['na_apprenti_boulier', 'Apprenti boulier : jeune nain compte sur un boulier plus grand que lui.'],
    ['na_classeuse_rancunes', 'Classeur des rancunes : nain barbu range deux registres dans une mine.'],
    ['na_s_audit_coffres', 'Audit des coffres : nain ouvre trois coffres dans une banque souterraine.'],
    ['na_s_ration_mineur', 'Ration du mineur : mineur barbu partage une marmite fumante.'],
];
