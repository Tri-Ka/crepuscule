// Refuse les cartes jumelles : deux cartes jouables d'un même peuple aux règles identiques (coût, ATQ, PV, mots-clés,
// effets, cible). Seuls les groupes de src/cards/jumelles.ts sont admis (nom et illustration très différents).
//   node server/test/card-twins.mjs   → code de sortie 1 si une jumelle non admise existe

import { ALL_CARDS } from '../../src/cards/index.ts';
import { JUMELLES_ADMISES } from '../../src/cards/jumelles.ts';

/**
 * Empreinte des règles d'une carte : tout ce qui compte en partie, sans le nom, les tags ni la rareté.
 *
 * @param {import('../../src/types.ts').Card} card
 * @returns {string}
 */
function rulesKey(card) {
    return JSON.stringify([
        card.faction,
        card.kind,
        card.cost,
        card.atk,
        card.hp,
        card.keywords,
        card.scaling,
        card.onPlay,
        card.onDeath,
        card.grow,
        card.sleeps ?? null,
        card.target,
    ]);
}

/**
 * Regroupe les cartes jouables par empreinte et garde les groupes d'au moins deux cartes.
 *
 * @returns {string[][]} identifiants de chaque groupe, triés
 */
function findTwins() {
    const groups = new Map();

    for (const card of ALL_CARDS) {
        if (!card.collectible) continue;
        const key = rulesKey(card);
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(card.id);
    }

    return [...groups.values()].filter((ids) => ids.length > 1).map((ids) => ids.sort());
}

/** Groupes admis, chacun sous forme de texte trié pour la comparaison. */
const allowed = new Set(JUMELLES_ADMISES.map((ids) => [...ids].sort().join(',')));

const refused = findTwins().filter((ids) => !allowed.has(ids.join(',')));

if (refused.length > 0) {
    console.error('Cartes jumelles non admises (mêmes règles dans un même peuple) :');
    for (const ids of refused) console.error(`  ${ids.join(' = ')}`);
    console.error('\nDonner à chacune une capacité ou des stats propres, ou, si nom ET illustration');
    console.error('sont franchement différents, ajouter le groupe exact dans src/cards/jumelles.ts.');
    process.exit(1);
}

console.log(`Aucune jumelle non admise (${JUMELLES_ADMISES.length} groupes admis).`);
