// NAINS — extension (40 cartes à débloquer dans les packs). Même barème que src/cards/nains.ts.

import { atk, builder, hp } from './helpers.ts';

const { creature: c, spell: s, sid } = builder('nains');

export const NAINS2 = [
    // ----- 1 -----
    c('lanterneuse', 'Lanternier', 1, 0, 2, { tags: ['mineur'], onPlay: [{ t: 'draw', n: 1 }] }),
    c('jeune_hache', 'Jeune hache', 1, 1, 2, { tags: ['nain'] }),
    c('sapeur', 'Sapeur', 1, 1, 1, { tags: ['artilleur'], onDeath: [{ t: 'hitEnemy', n: 1 }] }),
    c('barde', 'Barde nain', 1, 0, 2, { tags: ['nain'], onPlay: [{ t: 'healHeart', n: 1 }] }),
    s('trempe', 'Trempe de l’acier', 1, 'ally', [{ t: 'buffTarget', atk: 1, hp: 1 }]),

    // ----- 2 -----
    c('hallebardier', 'Hallebardier', 2, 2, 3, { tags: ['nain'] }),
    c('arbaletriere', 'Arbalétrier de garnison', 2, 2, 2, { tags: ['arbaletrier'], onPlay: [{ t: 'hitEnemy', n: 1 }] }),
    c('fondeur', 'Fondeur', 2, 1, 2, {
        tags: ['forgeron'],
        onPlay: [{ t: 'buffAdjacent', atk: 0, hp: 1 }],
        scaling: [hp(1, { c: 'front' })],
    }),
    c('pousse_wagon', 'Pousse-wagon', 2, 1, 2, { tags: ['mineur'], onPlay: [{ t: 'draw', n: 1 }] }),
    c('tunnelier', 'Tunnelier', 2, 1, 1, { tags: ['mineur'], kw: ['raid'], onDeath: [{ t: 'draw', n: 1 }] }),
    c('sanglier', 'Sanglier cuirassé', 2, 2, 1, { tags: ['bete'], kw: ['armure'] }),
    c('porte_etendard', 'Porte-étendard', 2, 1, 2, {
        tags: ['nain'],
        onPlay: [{ t: 'buffAdjacent', atk: 1, hp: 0 }],
        scaling: [hp(1, { c: 'adjAlly' })],
    }),
    s('poudre', 'Baril de poudre', 2, 'none', [{ t: 'hitAllEnemies', n: 1 }]),
    s('tournee', 'Tournée générale', 2, 'none', [
        { t: 'healHeart', n: 1 },
        { t: 'buffAllies', atk: 0, hp: 1 },
    ]),

    // ----- 3 -----
    c('veteran', 'Vétéran têtu', 3, 3, 4, { tags: ['nain'], scaling: [atk(1, { c: 'heartLE', n: 4 })] }),
    c('garde_fer', 'Garde de fer', 3, 2, 2, { tags: ['nain'], kw: ['armure', 'rempart'] }),
    c('arbaletrier_repetition', 'Arbalète à répétition', 3, 2, 2, {
        tags: ['arbaletrier'],
        onPlay: [{ t: 'hitEnemy', n: 1 }],
        scaling: [atk(1, { c: 'back' })],
    }),
    c('runiste_feu', 'Runiste du feu', 3, 2, 2, { tags: ['runiste'], onPlay: [{ t: 'hitAllEnemies', n: 1 }] }),
    c('mortier', 'Mortier', 3, 2, 2, {
        tags: ['artilleur'],
        scaling: [atk(1, { c: 'back' })],
        onDeath: [{ t: 'hitEnemy', n: 1 }],
    }),
    c('bijoutier', 'Bijoutier', 3, 1, 3, {
        tags: ['mineur'],
        onPlay: [
            { t: 'draw', n: 1 },
            { t: 'healHeart', n: 1 },
        ],
    }),
    c('ours', 'Ours cuirassé', 3, 3, 2, { tags: ['bete'], kw: ['armure'] }),
    c('tueur_trolls', 'Tueur de trolls', 3, 4, 3, { tags: ['nain'], kw: ['perforant'] }),
    s('mithril', 'Cotte de mithril', 3, 'ally', [{ t: 'armorTarget' }, { t: 'buffTarget', atk: 1, hp: 2 }]),
    s('grisou', 'Coup de grisou', 3, 'enemy', [{ t: 'hitTarget', n: 4 }]),

    // ----- 4 -----
    c('gardienne_runes', 'Gardien des runes', 4, 3, 4, {
        tags: ['runiste'],
        onPlay: [{ t: 'buffAdjacent', atk: 0, hp: 1 }],
    }),
    c('chef_forge', 'Chef de forge', 4, 3, 3, { tags: ['forgeron'], onPlay: [{ t: 'buffAllies', atk: 1, hp: 0 }] }),
    c('canon_lourd', 'Canon lourd', 4, 4, 3, { tags: ['artilleur'], kw: ['perforant'] }),
    c('garde_roi', 'Garde du roi', 4, 3, 5, { tags: ['nain'], kw: ['armure'] }),
    c('cavalerie', 'Cavalerie à bélier', 4, 4, 3, { tags: ['nain'], kw: ['raid'] }),
    c('mineur_chef', 'Contremaître', 4, 3, 3, { tags: ['mineur'], onPlay: [{ t: 'draw', n: 1 }] }),
    s('mur_boucliers', 'Mur de boucliers', 4, 'none', [{ t: 'buffAllies', atk: 1, hp: 1 }]),

    // ----- 5 -----
    c('golem_fer', 'Golem de fer', 5, 5, 6, { tags: ['golem'], kw: ['armure'] }),
    c('dirigeable', 'Dirigeable nain', 5, 3, 4, {
        tags: ['artilleur'],
        onPlay: [
            { t: 'hitAllEnemies', n: 1 },
            { t: 'hitEnemy', n: 2 },
        ],
    }),
    c('maitre_brasseur', 'Maître brasseur', 5, 3, 4, { tags: ['nain'], onPlay: [{ t: 'healHeart', n: 2 }] }),
    c('garde_ancien', 'Garde runique ancien', 5, 4, 5, { tags: ['runiste'], kw: ['rempart'] }),
    s('forge_ancestrale', 'Forge ancestrale', 5, 'none', [{ t: 'buffAllies', atk: 1, hp: 2 }]),

    // ----- 6 -----
    c('durgan', 'Durgan, le Haut-Roi', 6, 5, 6, { tags: ['nain'], kw: ['armure'] }),
    c('colosse', 'Colosse de granit', 6, 6, 8, { tags: ['golem'], kw: ['rempart'] }),
    c('reine_runes', 'Le Roi des runes', 6, 2, 3, { tags: ['runiste'], onPlay: [{ t: 'hitAllEnemies', n: 2 }] }),
    c('grand_canon', 'Le Grand Canon', 6, 3, 4, {
        tags: ['artilleur'],
        kw: ['perforant'],
        onPlay: [
            { t: 'hitEnemy', n: 2 },
            { t: 'summon', id: sid('tonnelet'), n: 1 },
        ],
    }),
];
