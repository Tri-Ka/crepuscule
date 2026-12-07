// Collection du joueur : gemmes, exemplaires possédés, packs en attente, cadeau du jour.
// Départ : les cartes de base de chaque faction en 2 exemplaires et de quoi ouvrir un pack.
//
// QUI DÉCIDE ?
// - Sur un compte en ligne, le SERVEUR : chaque achat, revente ou récompense lui est demandé ; il applique les règles
//   (src/economy.ts) et renvoie le nouveau porte-monnaie, que le jeu recopie ici. Le jeu ne change jamais lui-même
//   ses gemmes ni ses cartes : la sauvegarde envoyée au serveur ne peut pas les modifier.
// - Hors ligne (artifact, fichier local), le jeu applique lui-même les mêmes règles.

import { CARD_BY_ID, CARDS_OF } from '../cards/index.ts';
import { maxCopies } from '../cards/rarity.ts';
import {
    isPackKind,
    MYSTERY,
    PACK_PRICE,
    pickLegendary,
    rollPack,
    sellableCount,
    sellPrice as priceOf,
    starterOwned,
    STARTER_GEMS,
    type PackCard,
    type PackKind,
} from '../economy.ts';
import type { Faction } from '../types.ts';
import { economyCall, onServer, scheduleSync } from './account.ts';
import type { QuestDay, QuestWeek } from './quest-book.ts';
import { bumpStat } from './stats.ts';

export {
    BOT_WIN_GEMS,
    LOSS_GEMS,
    MYSTERY,
    PACK_PRICE,
    PACK_SIZE,
    REFUND,
    WIN_GEMS,
    type PackCard,
    type PackKind,
} from '../economy.ts';

const KEY = 'crepuscule.collection';

/** daily : jour (local, « AAAA-MM-JJ ») du dernier cadeau journalier ouvert ; pending : packs gagnés pas encore ouverts. */
interface Save {
    gems: number;
    owned: Record<string, number>;
    seen: Record<string, boolean>;
    daily?: string;
    quests?: QuestDay;
    weekly?: QuestWeek;
    pending?: PackKind[];
}

/** Porte-monnaie renvoyé par le serveur après chaque opération. */
interface Wallet {
    gems: number;
    owned: Record<string, number>;
    pending?: PackKind[];
    daily?: string;
    quests?: QuestDay;
    weekly?: QuestWeek;
}

const starter = (): Save => ({ gems: STARTER_GEMS, owned: starterOwned(), seen: {} });

function load(): Save {
    try {
        const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Save | null;
        if (s && typeof s.gems === 'number' && s.owned) {
            for (const [id, n] of Object.entries(starterOwned())) s.owned[id] = Math.max(s.owned[id] ?? 0, n); // nouvelles cartes de base
            s.seen ??= {};
            return s;
        }
    } catch {
        /* ignoré */
    }
    return starter();
}

export const collection = load();
export const saveCollection = () => {
    try {
        localStorage.setItem(KEY, JSON.stringify(collection));
    } catch {
        /* ignoré */
    }
    scheduleSync();
};
/** Relit la collection (après chargement de la sauvegarde d'un compte). */
export function reloadCollection() {
    const s = load();
    collection.gems = s.gems;
    collection.owned = s.owned;
    collection.seen = s.seen;
    collection.daily = s.daily;
    collection.quests = s.quests;
    collection.weekly = s.weekly;
    collection.pending = s.pending;
}

/** Recopie le porte-monnaie décidé par le serveur. */
export function applyWallet(w: unknown) {
    const wallet = w as Wallet | undefined;
    if (!wallet || typeof wallet.gems !== 'number' || !wallet.owned) return;
    collection.gems = wallet.gems;
    collection.owned = wallet.owned;
    collection.pending = wallet.pending ?? [];
    collection.daily = wallet.daily;
    // quêtes tenues par le serveur (il compte les parties qu'il arbitre)
    if (wallet.quests) collection.quests = wallet.quests;
    if (wallet.weekly) collection.weekly = wallet.weekly;
    saveCollection();
}

export const owned = (id: string) => collection.owned[id] ?? 0;
/** Exemplaires utilisables dans un deck (possédés, dans la limite de la rareté). */
export const usable = (id: string) => Math.min(owned(id), maxCopies(id));
export const poolOf = (f: Faction) => Object.fromEntries(CARDS_OF[f].map((c) => [c.id, usable(c.id)]));
export const ownedCount = (f: Faction) => CARDS_OF[f].filter((c) => owned(c.id) > 0).length;

// ---------- changements locaux (hors ligne seulement : en ligne, c'est le serveur) ----------

export function addGems(n: number) {
    collection.gems += n;
    saveCollection();
}
export function addPendingPack(kind: PackKind) {
    (collection.pending ??= []).push(kind);
    saveCollection();
}
/** Carte offerte (au moins un exemplaire). */
export function grantCard(id: string) {
    if (CARD_BY_ID[id]) {
        collection.owned[id] = Math.max(1, owned(id));
        saveCollection();
    }
}
/** Légendaire offerte au hasard (de préférence pas encore possédée), ou null. */
export function grantLegendary(f: Faction, rng: () => number = Math.random): string | null {
    const id = pickLegendary(f, collection.owned, rng);
    if (id) {
        collection.owned[id] = owned(id) + 1;
        saveCollection();
    }
    return id;
}

// ---------- récompenses ----------

/** Ce qu'une victoire demande au serveur : il retrouve lui-même la récompense à partir de ces identifiants. */
export type RewardClaim =
    | { kind: 'win' }
    | { kind: 'campaign'; hero: string }
    | { kind: 'challenge'; id: string }
    | { kind: 'story'; chapter: string }
    | { kind: 'quest'; week: boolean; period: string; index: number; k: string; f?: string; hard?: boolean };

/**
 * Encaisse une récompense : en ligne, le serveur la vérifie et renvoie le porte-monnaie (et la légendaire offerte) ;
 * hors ligne, `applyLocally` fait le changement ici. Rend la légendaire offerte, s'il y en a une.
 */
export async function claimReward(
    claim: RewardClaim,
    applyLocally: () => string | null | void,
): Promise<string | null> {
    if (!onServer()) return applyLocally() ?? null;
    const data = await economyCall('reward', claim);
    applyWallet(data?.wallet);
    return typeof data?.card === 'string' ? data.card : null;
}

// ---------- packs ----------

/** Packs gagnés en attente d'ouverture (récompenses de campagne) : ils attendent dans la boutique. */
export const pendingPacks = (): PackKind[] => collection.pending ?? [];

/** Ouvre un pack hors ligne : paie `price`, tire les cartes. */
function openLocally(kind: PackKind, price: number): PackCard[] | null {
    if (collection.gems < price) return null;
    collection.gems -= price;
    const cards = rollPack(kind, collection.owned);
    saveCollection();
    return cards;
}

/** Réponse du serveur à une ouverture de pack : recopie le porte-monnaie, rend les cartes. */
function packFromServer(data: Record<string, unknown> | null): PackCard[] | null {
    if (!data) return null;
    applyWallet(data.wallet);
    return Array.isArray(data.cards) ? (data.cards as PackCard[]) : null;
}

/** Achète et ouvre un pack (PACK_PRICE gemmes) ; null si refusé. */
export async function buyPack(kind: PackKind): Promise<PackCard[] | null> {
    if (!isPackKind(kind)) return null;
    const cards = onServer() ? packFromServer(await economyCall('shop/pack', { kind })) : openLocally(kind, PACK_PRICE);
    if (cards) bumpStat('packs');
    return cards;
}

/** Ouvre le pack en attente n° i (gratuit) : ses cartes rejoignent la collection. */
export async function openPendingPack(i: number): Promise<{ kind: PackKind; cards: PackCard[] } | null> {
    const kind = pendingPacks()[i];
    if (kind === undefined) return null;
    if (onServer()) {
        const cards = packFromServer(await economyCall('shop/pending', { index: i }));
        return cards ? { kind, cards } : null;
    }
    collection.pending!.splice(i, 1);
    return { kind, cards: openLocally(kind, 0) ?? [] };
}

// ----- cadeau journalier : un pack mystère offert par jour (jour du calendrier local, renouvelé à minuit) -----
const dayKey = (d = new Date()) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** Le cadeau du jour attend d'être ouvert. */
export const dailyReady = () => collection.daily !== dayKey();
/** Temps avant le prochain cadeau (minuit, heure locale), en ms. */
export function msToNextDaily() {
    const n = new Date(),
        m = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1);
    return m.getTime() - n.getTime();
}
/** Ouvre le cadeau du jour (pack mystère gratuit), ou null s'il est déjà pris. */
export async function claimDaily(): Promise<PackCard[] | null> {
    if (!dailyReady()) return null;
    const day = dayKey();
    let cards: PackCard[] | null;
    if (onServer()) cards = packFromServer(await economyCall('shop/daily', { day }));
    else {
        collection.daily = day;
        cards = openLocally(MYSTERY, 0);
    }
    if (cards) {
        bumpStat('daily');
        bumpStat('packs');
    }
    return cards;
}

// ---------- cartes vues, revente ----------

/** Carte encore jamais regardée dans le deck (pastille « nouveau »). */
export const isUnseen = (id: string) => owned(id) > 0 && !CARD_BY_ID[id].basic && !collection.seen[id];
export const markSeen = (id: string) => {
    if (!collection.seen[id]) {
        collection.seen[id] = true;
        saveCollection();
    }
};

/** Exemplaires qu'on peut revendre : tous sauf le dernier (les 2 offerts pour une carte de base). */
export const sellable = (id: string) => sellableCount(id, collection.owned);
export const sellPrice = priceOf;
/** Revend un exemplaire contre des gemmes ; false si refusé. */
export async function sellOne(id: string): Promise<boolean> {
    if (sellable(id) <= 0) return false;
    if (onServer()) {
        const data = await economyCall('shop/sell', { id });
        if (!data) return false;
        applyWallet(data.wallet);
    } else {
        collection.owned[id] = owned(id) - 1;
        collection.gems += sellPrice(id);
        saveCollection();
    }
    bumpStat('sold');
    return true;
}
