import { heroUnlocked } from './faction-stories.ts';
// État partagé entre les scènes : faction choisie, deck en cours (sauvegardé dans le navigateur).
import { CARD_BY_ID, CARDS_OF } from '../cards/index.ts';
import { CONFIG } from '../config.ts';
import { mulberry32, shuffle } from '../engine.ts';
import { isValidDeck, randomDeck } from '../sim.ts';
import type { Faction } from '../types.ts';
import { FACTIONS } from '../factions.ts';
import { HERO_BY_ID, HEROES_OF } from '../heroes.ts';
import { poolOf, usable } from './collection.ts';
import { scheduleSync } from './account.ts';

/** Nom de chaque peuple, lu en direct (un peuple renommé dans l'admin suit). */
export const FR = new Proxy({} as Record<Faction, string>, {
    get: (_, id) => FACTIONS.find((f) => f.id === id)?.name,
});

const key = (f: Faction) => `duel-deck-${f}`;
/** Identifiants de cartes renommés : les decks déjà sauvegardés restent valides. */
const RENAMED: Record<string, string> = { h_s_rempart: 'h_s_cotte' };

export const state = {
    faction: 'humains' as Faction,
    deck: [] as string[],
    hero: 'h_aube',
    /** Deck ouvert depuis « Collection » (retour vers le choix de faction, pas vers les héros). */
    browse: false,
    /** Duel entre amis en préparation : défi à envoyer (`to`) ou invitation à accepter (`code`, `from`). */
    duel: null as null | { to?: string; code?: string; from?: string },
    /** Mode choisi dans « Jouer » : solo (contre l'ordinateur), campagne, multijoueur. */
    mode: 'solo' as 'solo' | 'campagne' | 'multi' | 'defi',
    /** Éditeur de deck ouvert depuis le choix de deck d'un chapitre d'histoire : on y revient (← ou « Affronter »). */
    storyReturn: null as null | { faction: Faction; story: string; chapter: number },
    /** Campagne : héros adverse choisi sur la feuille de campagne. */
    campaign: '' as string,
    rng: mulberry32((Date.now() ^ 0x5bd1e995) >>> 0),
};

export function loadDeck(f: Faction): string[] {
    try {
        const d = (JSON.parse(localStorage.getItem(key(f)) ?? '[]') as string[]).map((id) => RENAMED[id] ?? id);
        return d.filter((id) => CARD_BY_ID[id]?.faction === f && CARD_BY_ID[id].collectible);
    } catch {
        return [];
    }
}

export function saveDeck() {
    if (state.deck.length > CONFIG.DECK_SIZE) return; // plus de 30 cartes : le deck n'est pas enregistré (on garde la dernière version valable)
    const b = loadBook(state.faction);
    b.list[b.cur].cards = [...state.deck];
    writeBook(state.faction, b);
    try {
        localStorage.setItem(key(state.faction), JSON.stringify(state.deck));
    } catch {
        /* ignoré */
    } // ancien format (versions précédentes du jeu)
}

// ----- plusieurs decks nommés par faction -----
// `duel-decks-<faction>` = { cur, list: [{ name, cards }] } (préfixe « duel- » : synchronisé avec le compte).
// Le deck courant est celui qu'on modifie et qu'on joue ; l'ancien deck unique (`duel-deck-<faction>`) devient le 1er.

export interface DeckSlot {
    name: string;
    cards: string[];
}
export interface DeckBook {
    cur: number;
    list: DeckSlot[];
}
export const MAX_DECKS = 8;
export const DECK_NAME_MAX = 24;
const bookKey = (f: Faction) => `duel-decks-${f}`;
const cleanCards = (f: Faction, ids: unknown) =>
    (Array.isArray(ids) ? ids : [])
        .map((id) => RENAMED[String(id)] ?? String(id))
        .filter((id) => CARD_BY_ID[id]?.faction === f && CARD_BY_ID[id].collectible);
export const cleanName = (n: string) => n.replace(/\s+/g, ' ').trim().slice(0, DECK_NAME_MAX);

export function loadBook(f: Faction): DeckBook {
    try {
        const b = JSON.parse(localStorage.getItem(bookKey(f)) ?? 'null') as DeckBook | null;
        if (b && Array.isArray(b.list) && b.list.length) {
            const list = b.list.slice(0, MAX_DECKS).map((d, i) => ({
                name: cleanName(String(d?.name ?? '')) || `Deck ${i + 1}`,
                cards: cleanCards(f, d?.cards),
            }));
            return { cur: Math.min(Math.max(0, Number(b.cur) | 0), list.length - 1), list };
        }
    } catch {
        /* format invalide : on repart de l'ancien deck */
    }
    return { cur: 0, list: [{ name: 'Deck 1', cards: loadDeck(f) }] };
}

function writeBook(f: Faction, b: DeckBook) {
    try {
        localStorage.setItem(bookKey(f), JSON.stringify(b));
    } catch {
        /* ignoré */
    }
    scheduleSync();
}

/** Nom du deck courant de la faction choisie. */
export const deckName = () => {
    const b = loadBook(state.faction);
    return b.list[b.cur].name;
};

/** Premier nom libre « Deck N ». */
function freeName(b: DeckBook) {
    for (let i = 1; ; i++) if (!b.list.some((d) => d.name === `Deck ${i}`)) return `Deck ${i}`;
}

/** Choisit le deck courant (il devient celui qu'on modifie et qu'on joue). */
export function selectDeck(i: number) {
    const b = loadBook(state.faction);
    if (i < 0 || i >= b.list.length) return;
    b.cur = i;
    writeBook(state.faction, b);
    state.deck = [...b.list[i].cards];
}

/** Nouveau deck vide (ou copie du courant), qui devient le deck courant. Faux si la limite est atteinte. */
export function addDeck(copy: boolean): boolean {
    const b = loadBook(state.faction);
    if (b.list.length >= MAX_DECKS) return false;
    const src = b.list[b.cur];
    const name = copy ? cleanName(`${src.name} (2)`) : freeName(b);
    b.list.push({ name, cards: copy ? [...src.cards] : [] });
    b.cur = b.list.length - 1;
    writeBook(state.faction, b);
    state.deck = [...b.list[b.cur].cards];
    return true;
}

export function renameDeck(i: number, name: string) {
    const b = loadBook(state.faction),
        n = cleanName(name);
    if (!n || !b.list[i]) return;
    b.list[i].name = n;
    writeBook(state.faction, b);
}

/** Supprime un deck (il en reste toujours au moins un). */
export function deleteDeck(i: number) {
    const b = loadBook(state.faction);
    if (b.list.length <= 1 || !b.list[i]) return;
    b.list.splice(i, 1);
    if (b.cur >= i && b.cur > 0) b.cur--;
    writeBook(state.faction, b);
    state.deck = [...b.list[b.cur].cards];
}

/** Héros choisi pour une faction (sauvegardé). */
export function pickHero(id: string) {
    const hero = HERO_BY_ID[id];
    if (
        !hero ||
        hero.faction !== state.faction ||
        !heroUnlocked(hero) ||
        (!hero.hidden && !HEROES_OF(state.faction).includes(hero))
    )
        return;
    state.hero = id;
    try {
        localStorage.setItem(`duel-heros-${state.faction}`, id);
    } catch {
        /* ignoré */
    }
    scheduleSync();
}

/** Choisit la faction et charge son deck et son héros sauvegardés (ou un deck aléatoire s'il est invalide). */
export function pickFaction(f: Faction) {
    state.faction = f;
    try {
        localStorage.setItem('crepuscule.faction', f);
    } catch {
        /* ignoré */
    }
    let h = '';
    try {
        h = localStorage.getItem(`duel-heros-${f}`) ?? '';
    } catch {
        /* ignoré */
    }
    state.hero =
        HERO_BY_ID[h]?.faction === f &&
        heroUnlocked(HERO_BY_ID[h]) &&
        (HEROES_OF(f).some((x) => x.id === h) || HERO_BY_ID[h].hidden)
            ? h
            : HEROES_OF(f)[0].id;
    const b = upgradeBook(f);
    state.deck = [...b.list[b.cur].cards];
    // premier passage (aucun deck encore) : un deck aléatoire jouable, enregistré ; un deck en cours de construction reste tel quel
    if (!state.deck.length && b.list.length === 1) {
        state.deck = randomDeck(f, state.rng, poolOf(f)).cards;
        saveDeck();
    }
}

/** Passage des decks de 20 à 30 cartes (une seule fois par faction) : un deck de 20 cartes (ancienne taille) est
 *  complété au hasard avec les cartes possédées, pour rester jouable sans rien faire. */
function upgradeBook(f: Faction): DeckBook {
    const b = loadBook(f),
        flag = `crepuscule.deck30-${f}`;
    try {
        if (localStorage.getItem(flag)) return b;
    } catch {
        return b;
    }
    let changed = false;
    for (const d of b.list) {
        if (d.cards.length !== 20 || CONFIG.DECK_SIZE <= 20) continue;
        const n: Record<string, number> = {};
        for (const id of d.cards) n[id] = (n[id] ?? 0) + 1;
        const spare: string[] = [];
        for (const c of CARDS_OF[f]) for (let k = n[c.id] ?? 0; k < usable(c.id); k++) spare.push(c.id);
        d.cards.push(...shuffle(spare, state.rng).slice(0, CONFIG.DECK_SIZE - d.cards.length));
        changed = true;
    }
    if (changed) writeBook(f, b);
    try {
        localStorage.setItem(flag, '1');
    } catch {
        /* ignoré */
    }
    return b;
}

/** Deck valide ET jouable avec la collection (assez d'exemplaires possédés). */
export function deckPlayable(f: Faction, deck: string[]) {
    const n: Record<string, number> = {};
    for (const id of deck) n[id] = (n[id] ?? 0) + 1;
    return isValidDeck({ faction: f, cards: deck }) && Object.entries(n).every(([id, k]) => k <= usable(id));
}

/** Pseudo-hasard stable : même désordre d'un affichage à l'autre (tas de cartes). */
export const jitter = (n: number) => {
    let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b) >>> 0;
    x ^= x >>> 13;
    x = Math.imul(x, 0xc2b2ae35) >>> 0;
    x ^= x >>> 16;
    return x / 4294967296 - 0.5;
};

/** Deck et héros pour un duel lancé hors de l'écran de deck (invitation d'un ami) : ceux de la dernière faction jouée. */
export function duelDeck(): { deck: string[]; hero: string } {
    let f: Faction = state.faction;
    try {
        const s = localStorage.getItem('crepuscule.faction') as Faction | null;
        if (s && FACTIONS.some((x) => x.id === s)) f = s;
    } catch {
        /* ignoré */
    }
    pickFaction(f);
    if (!deckPlayable(f, state.deck)) state.deck = randomDeck(f, state.rng, poolOf(f)).cards; // deck courant inachevé : un deck jouable quand même
    return { deck: state.deck, hero: state.hero };
}
