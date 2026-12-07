// Règles de l'économie du jeu, PARTAGÉES par le jeu et par le serveur : prix, tirage d'un pack, revente,
// collection de départ. Aucun état ici (pas de localStorage, pas de compte) : chaque fonction reçoit ce dont elle
// a besoin et rend un résultat.
//
// En ligne, c'est le serveur qui applique ces règles (le jeu ne fait qu'afficher) ; hors ligne (artifact, fichier
// local), le jeu les applique lui-même dans src/game/collection.ts.

import { EXCLUSIVE } from './cards/defis.ts';
import { CARD_BY_ID, CARDS_OF } from './cards/index.ts';
import { editionOf, maxCopies, rarityOf, rarityRank, type Edition } from './cards/rarity.ts';
import { FACTION_IDS } from './factions.ts';
import type { Faction, Rarity } from './types.ts';

export const PACK_PRICE = 100;
export const PACK_SIZE = 5;

/** Gemmes d'une victoire en ligne (et 1re victoire contre un héros de campagne) ; perdre (ou capituler) ne rapporte rien. */
export const WIN_GEMS = 50;
/** Gemmes d'une victoire contre l'ordinateur en bataille classique (et d'un défi rejoué). */
export const BOT_WIN_GEMS = 25;
export const LOSS_GEMS = 0;

/** Prix de revente d'un exemplaire, par rareté. */
export const REFUND: Record<Rarity, number> = { commune: 5, rare: 15, legendaire: 60 };

/** Revente des légendaires selon l'édition. */
const REFUND_BY_EDITION: Record<Edition, number> = { standard: 60, illustree: 150, or: 400, prisme: 1000 };

/** Chances d'une carte de pack par rareté (%). La 5e carte est au moins rare. */
const RARITY_ODDS: [Rarity, number][] = [
    ['commune', 70],
    ['rare', 27],
    ['legendaire', 3],
];

/** Parmi les légendaires tirées, chances de chaque édition (%). */
const EDITION_ODDS: [Edition, number][] = [
    ['standard', 83],
    ['illustree', 12],
    ['or', 4],
    ['prisme', 1],
];

/** Pack « mystère » : cartes de toutes les factions mélangées. */
export const MYSTERY = 'mystere';
export type PackKind = Faction | typeof MYSTERY;

/** Une carte sortie d'un pack. isNew : jamais possédée ; extra : au-delà du maximum utilisable dans un deck. */
export interface PackCard {
    id: string;
    rarity: Rarity;
    isNew: boolean;
    extra: boolean;
}

/** Exemplaires possédés, par id de carte. */
export type Owned = Record<string, number>;

/** Le type de pack existe-t-il ? (une faction ou le pack mystère) */
export const isPackKind = (kind: unknown): kind is PackKind =>
    kind === MYSTERY || (typeof kind === 'string' && (FACTION_IDS as readonly string[]).includes(kind));

// ---------- collection de départ ----------

/** Départ : les cartes de base de chaque faction en 2 exemplaires. */
export function starterOwned(): Owned {
    const owned: Owned = {};

    for (const faction of FACTION_IDS) {
        for (const card of CARDS_OF[faction]) {
            if (card.basic) owned[card.id] = 2;
        }
    }

    return owned;
}

/** Gemmes de départ : de quoi ouvrir un pack. */
export const STARTER_GEMS = PACK_PRICE;

// ---------- packs ----------

/** Choisit une valeur selon des chances en pourcentage. */
function pickByOdds<T>(odds: [T, number][], rng: () => number): T {
    let roll = rng() * 100;

    for (const [value, chance] of odds) {
        if (roll < chance) return value;
        roll -= chance;
    }

    return odds[0][0];
}

/** Cartes qu'un pack peut donner (hors cartes de base et cartes exclusives des défis). */
function packPool(kind: PackKind) {
    const cards = kind === MYSTERY ? FACTION_IDS.flatMap((f) => CARDS_OF[f]) : CARDS_OF[kind];

    return cards.filter((card) => !card.basic && !EXCLUSIVE.has(card.id));
}

/** Tire une carte d'une rareté donnée (légendaire : l'édition est tirée aussi). */
function drawCard(pool: ReturnType<typeof packPool>, rarity: Rarity, rng: () => number) {
    let candidates = pool.filter((card) => rarityOf(card.id) === rarity);

    if (rarity === 'legendaire') {
        const edition = pickByOdds(EDITION_ODDS, rng);
        const ofEdition = candidates.filter((card) => editionOf(card.id) === edition);
        if (ofEdition.length) candidates = ofEdition;
    }

    if (!candidates.length) candidates = pool;

    return candidates[Math.floor(rng() * candidates.length)];
}

/**
 * Tire les 5 cartes d'un pack (la dernière au moins rare) et les ajoute à `owned`.
 * Les légendaires sont rangées en dernier : la meilleure carte se révèle à la fin.
 */
export function rollPack(kind: PackKind, owned: Owned, rng: () => number = Math.random): PackCard[] {
    const pool = packPool(kind);
    const cards: PackCard[] = [];

    for (let i = 0; i < PACK_SIZE; i++) {
        let rarity = pickByOdds(RARITY_ODDS, rng);
        if (i === PACK_SIZE - 1 && rarity === 'commune') rarity = 'rare';

        const card = drawCard(pool, rarity, rng);
        const before = owned[card.id] ?? 0;

        owned[card.id] = before + 1; // exemplaires sans limite : les doubles se revendent depuis la fiche de la carte
        cards.push({
            id: card.id,
            rarity: rarityOf(card.id),
            isNew: before === 0,
            extra: before >= maxCopies(card.id),
        });
    }

    return cards.sort((a, b) => rarityRank(a.id) - rarityRank(b.id));
}

// ---------- revente ----------

/** Prix de revente d'un exemplaire. */
export const sellPrice = (id: string) =>
    rarityOf(id) === 'legendaire' ? REFUND_BY_EDITION[editionOf(id)] : REFUND[rarityOf(id)];

/** Exemplaires qu'on peut revendre : tous sauf le dernier (les 2 offerts pour une carte de base). */
export const sellableCount = (id: string, owned: Owned) =>
    CARD_BY_ID[id] ? Math.max(0, (owned[id] ?? 0) - (CARD_BY_ID[id].basic ? 2 : 1)) : 0;

// ---------- cartes offertes ----------

/** Légendaires qu'une récompense peut offrir pour un peuple (hors cartes de base et exclusives des défis). */
export const giftableLegendaries = (faction: Faction) =>
    CARDS_OF[faction].filter((card) => !card.basic && !EXCLUSIVE.has(card.id) && rarityOf(card.id) === 'legendaire');

/** Légendaire offerte : de préférence une pas encore possédée. */
export function pickLegendary(faction: Faction, owned: Owned, rng: () => number = Math.random): string | null {
    const all = giftableLegendaries(faction);
    const fresh = all.filter((card) => !(owned[card.id] > 0));
    const pool = fresh.length ? fresh : all;

    return pool.length ? pool[Math.floor(rng() * pool.length)].id : null;
}
