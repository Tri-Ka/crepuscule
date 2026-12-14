import { heroUnlocked } from './faction-stories.ts';
// État partagé entre les scènes : faction choisie, deck en cours (sauvegardé dans le navigateur).
import { CARD_BY_ID, CARDS_OF } from '../cards/index.ts';
import { CONFIG } from '../config.ts';
import { L, P } from '../i18n.ts';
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
    /** Deck ouvert dans l'éditeur : null = le deck courant du peuple ; -1 = nouveau deck (pas encore créé) ; sinon son rang. */
    editIndex: null as number | null,
    /** Modifications de l'éditeur pas encore enregistrées. */
    dirty: false,
    /** Nouveau nom donné au deck dans l'éditeur, appliqué à l'enregistrement (null : nom inchangé). */
    editName: null as string | null,
    /** Bouton principal de l'éditeur : « Enregistrer » (gestion des decks) ou « Jouer » (lancement d'une partie). */
    editorAction: 'play' as 'play' | 'save',
    /** Écran où ramène ← de l'éditeur de deck : la page « Mes decks » ou le choix du peuple (Collection). */
    deckBack: 'factions' as 'factions' | 'decks',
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

/**
 * L'éditeur a modifié le deck en cours : rien n'est écrit tant que le joueur n'a pas enregistré (voir commitDeck).
 * Garde le nom historique : l'éditeur l'appelle à chaque carte ajoutée ou retirée.
 */
export function saveDeck() {
    state.dirty = true;
}

/**
 * Enregistre le deck de l'éditeur : le deck `state.editIndex` du peuple (le deck courant s'il est nul), ou un nouveau
 * deck s'il vaut -1 (il rejoint le carnet du peuple sans devenir le deck actif). Faux si le deck a plus de 30 cartes
 * ou si le peuple a déjà son maximum de decks.
 */
export function commitDeck(): boolean {
    if (state.deck.length > CONFIG.DECK_SIZE) return false;
    const f = state.faction,
        b = loadBook(f);
    let i = state.editIndex ?? b.cur;
    if (i < 0) {
        if (b.list.length >= MAX_DECKS) return false;
        b.list.push({ name: freeName(b), cards: [] });
        i = b.list.length - 1;
        state.editIndex = i; // enregistré une fois : les enregistrements suivants modifient ce deck
    }
    b.list[i].cards = [...state.deck];
    if (state.editName) b.list[i].name = state.editName;
    state.editName = null;
    writeBook(f, b);
    if (i === b.cur)
        try {
            localStorage.setItem(key(f), JSON.stringify(state.deck));
        } catch {
            /* ignoré */
        } // ancien format (versions précédentes du jeu)
    state.dirty = false;
    return true;
}

/**
 * Ouvre un deck dans l'éditeur sans en faire le deck actif : le deck `i` du peuple `f`, ou un nouveau deck vide si
 * `i` vaut -1 (créé seulement à l'enregistrement).
 */
export function beginEdit(f: Faction, i: number) {
    state.faction = f;
    state.hero = savedHero(f);
    const b = loadBook(f);
    state.deck = i >= 0 && b.list[i] ? [...b.list[i].cards] : [];
    state.editIndex = i;
    state.dirty = false;
    state.editName = null;
}

/** Abandonne les modifications non enregistrées : l'éditeur reprend la dernière version enregistrée. */
export function discardEdit() {
    const b = loadBook(state.faction),
        i = state.editIndex ?? b.cur;
    state.deck = i >= 0 && b.list[i] ? [...b.list[i].cards] : [];
    state.dirty = false;
    state.editName = null;
}

/**
 * Renomme le deck ouvert dans l'éditeur ; le nom ne s'écrit qu'à l'enregistrement (comme les cartes).
 *
 * @param name  nouveau nom (espaces superflus retirés, 24 caractères au plus ; ignoré s'il est vide)
 */
export function setEditName(name: string) {
    const n = cleanName(name);
    if (!n || n === deckName()) return;
    state.editName = n;
    state.dirty = true;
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

/** Libellé court du nombre de decks du peuple choisi (« 2 decks », en tête de l'éditeur). */
export const decksCount = () => {
    const n = loadBook(state.faction).list.length;
    return `${n} ${P(n, 'deck', 'decks', 'deck', 'decks')}`;
};

/** Nom du deck ouvert dans l'éditeur (le deck courant du peuple, sauf deck précis ou nouveau deck). */
export const deckName = () => {
    if (state.editName) return state.editName;
    const b = loadBook(state.faction),
        i = state.editIndex ?? b.cur;
    return i < 0 || !b.list[i] ? L('Nouveau deck', 'New deck') : b.list[i].name;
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
    state.dirty = false;
    state.editName = null;
}

/**
 * Supprime le deck `i` du peuple `f` (depuis « Mes decks », sans changer de peuple). S'il était le seul deck de ce
 * peuple, il est vidé à la place (un carnet garde toujours un deck).
 */
export function removeDeck(f: Faction, i: number) {
    const b = loadBook(f);
    if (!b.list[i]) return;
    if (b.list.length > 1) {
        b.list.splice(i, 1);
        if (b.cur >= i && b.cur > 0) b.cur--;
    } else b.list[0] = { name: 'Deck 1', cards: [] };
    writeBook(f, b);
    if (f === state.faction) state.deck = [...b.list[b.cur].cards];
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

/** Héros joué avec un peuple (sauvegardé), ou son premier héros si le choix enregistré n'est plus valable. */
export function savedHero(f: Faction): string {
    let h = '';
    try {
        h = localStorage.getItem(`duel-heros-${f}`) ?? '';
    } catch {
        /* ignoré */
    }
    return HERO_BY_ID[h]?.faction === f &&
        heroUnlocked(HERO_BY_ID[h]) &&
        (HEROES_OF(f).some((x) => x.id === h) || HERO_BY_ID[h].hidden)
        ? h
        : HEROES_OF(f)[0].id;
}

/** Choisit la faction et charge son deck et son héros sauvegardés (ou un deck aléatoire s'il est invalide). */
export function pickFaction(f: Faction) {
    state.faction = f;
    state.editIndex = null;
    state.dirty = false;
    state.editName = null;
    try {
        localStorage.setItem('crepuscule.faction', f);
    } catch {
        /* ignoré */
    }
    state.hero = savedHero(f);
    const b = upgradeBook(f);
    state.deck = [...b.list[b.cur].cards];
    // premier passage (aucun deck encore) : un deck aléatoire jouable, enregistré ; un deck en cours de construction reste tel quel
    if (!state.deck.length && b.list.length === 1) {
        state.deck = randomDeck(f, state.rng, poolOf(f)).cards;
        commitDeck();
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

/** Peuple du deck actif : le dernier choisi (accueil, collection), comme le deck de combat de Clash Royale. */
export function activeFaction(): Faction {
    try {
        const f = localStorage.getItem('crepuscule.faction') as Faction | null;
        if (f && FACTIONS.some((x) => x.id === f)) return f;
    } catch {
        /* ignoré */
    }
    return state.faction;
}

/** Charge le deck actif dans l'état partagé (peuple, deck courant de ce peuple, héros) ; vrai s'il est jouable. */
export function loadActive(): boolean {
    pickFaction(activeFaction());
    return deckPlayable(state.faction, state.deck);
}
