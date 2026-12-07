// Quêtes du jour et de la semaine : tirages, progression, encaissement. Code pur, commun au jeu et au serveur.
//
// Mêmes quêtes pour tous les joueurs : le tirage dépend seulement de la date (jour, lundi de la semaine).
// Sur un compte en ligne, c'est le SERVEUR qui tient la progression : il rejoue chaque partie qu'il a arbitrée
// (game-tally.ts) et l'applique ici (applyGame). Le jeu fait le même calcul pour annoncer aussitôt une quête
// accomplie, puis reprend la version du serveur.

import { FACTIONS } from '../factions.ts';
import type { Faction } from '../types.ts';
import type { EndTally, GameTally, MoveCounts } from './game-tally.ts';

export type QuestKind =
    | 'win'
    | 'play'
    | 'winFaction'
    | 'creatures'
    | 'spells'
    | 'heart'
    | 'kills'
    | 'power'
    | 'online'
    | 'winStreak'
    | 'winFlawless'
    | 'winFast'
    | 'winClutch'
    | 'winOnline';

/** hard : quête « hardcore » (objectif difficile, grosse récompense). */
export interface Quest {
    k: QuestKind;
    f?: Faction;
    goal: number;
    gems: number;
    prog: number;
    claimed?: boolean;
    hard?: boolean;
}

export interface QuestDay {
    day: string;
    list: Quest[];
    rerolled?: boolean;
    /** Version du tirage commun. */
    v?: number;
}

/** Quêtes de la semaine (lundi → dimanche) : week = date du lundi. */
export interface QuestWeek {
    week: string;
    list: Quest[];
    v?: number;
}

/** Où vivent les quêtes : la collection du joueur (champs `quests` et `weekly`). */
export interface QuestBook {
    quests?: QuestDay;
    weekly?: QuestWeek;
}

type Template = { goal: number; gems: number };

/** Modèles du jour (7 par jour) : objectif et récompense. */
const POOL: Partial<Record<QuestKind, Template>> = {
    win: { goal: 3, gems: 50 },
    play: { goal: 5, gems: 40 },
    winFaction: { goal: 2, gems: 60 },
    creatures: { goal: 20, gems: 40 },
    spells: { goal: 10, gems: 40 },
    heart: { goal: 25, gems: 40 },
    kills: { goal: 25, gems: 50 },
    power: { goal: 8, gems: 40 },
    online: { goal: 1, gems: 60 },
};

/** Quêtes hardcore du jour (3 par jour). */
const HARD_DAY: Partial<Record<QuestKind, Template>> = {
    winStreak: { goal: 5, gems: 150 }, // 5 victoires d'affilée (une défaite remet à zéro)
    winFlawless: { goal: 2, gems: 150 }, // gagner sans perdre un seul PV de Cœur
    winFast: { goal: 2, gems: 150 }, // détruire le Cœur adverse en 6 tours ou moins
    winClutch: { goal: 2, gems: 120 }, // gagner avec 2 PV de Cœur ou moins
    win: { goal: 10, gems: 150 },
    kills: { goal: 80, gems: 140 },
    heart: { goal: 80, gems: 140 },
    winFaction: { goal: 6, gems: 150 },
    winOnline: { goal: 2, gems: 150 }, // gagner des parties en ligne contre un ami
};

/**
 * Quêtes normales de la semaine (7 par semaine) : ≈ 40 parties dans la semaine (une partie ≈ 5 créatures posées,
 * 5 abattues, 6 dégâts au Cœur). Les objectifs sont gardés dans le carnet : un changement vaut au tirage suivant.
 */
const WEEK: Partial<Record<QuestKind, Template>> = {
    win: { goal: 25, gems: 200 },
    play: { goal: 40, gems: 160 },
    winFaction: { goal: 8, gems: 200 },
    creatures: { goal: 150, gems: 160 },
    spells: { goal: 75, gems: 160 },
    heart: { goal: 200, gems: 160 },
    kills: { goal: 175, gems: 180 },
    power: { goal: 60, gems: 160 },
    online: { goal: 6, gems: 220 },
};

/** Quêtes hardcore de la semaine (3 par semaine). */
const HARD_WEEK: Partial<Record<QuestKind, Template>> = {
    winStreak: { goal: 10, gems: 500 },
    winFlawless: { goal: 6, gems: 500 },
    winFast: { goal: 6, gems: 500 },
    winClutch: { goal: 5, gems: 400 },
    win: { goal: 40, gems: 500 },
    kills: { goal: 350, gems: 450 },
    winFaction: { goal: 15, gems: 450 },
    winOnline: { goal: 5, gems: 500 },
};

/** Version du tirage commun : une sauvegarde d'une autre version est retirée (progression gardée si même quête). */
const DRAW_V = 2; // 2 : 10 quêtes du jour (7 + 3 hardcore)

// ---------- dates (heure du joueur) ----------

/**
 * Date vue par le joueur : ses champs UTC sont l'heure locale du joueur.
 *
 * @param ms        Instant.
 * @param tzOffset  Décalage horaire du joueur en minutes (Date.getTimezoneOffset : -60 à Paris en hiver).
 */
function playerDate(ms: number, tzOffset: number): Date {
    return new Date(ms - tzOffset * 60_000);
}

const isoDay = (d: Date) =>
    `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;

/** Jour du joueur, « AAAA-MM-JJ ». Sans décalage donné : celui de cet appareil. */
export function dayKeyAt(ms = Date.now(), tzOffset = new Date(ms).getTimezoneOffset()): string {
    return isoDay(playerDate(ms, tzOffset));
}

/** Lundi de la semaine du joueur, « AAAA-MM-JJ ». */
export function weekKeyAt(ms = Date.now(), tzOffset = new Date(ms).getTimezoneOffset()): string {
    const d = playerDate(ms, tzOffset);
    d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));

    return isoDay(d);
}

// ---------- tirages communs ----------

/** Hasard reproductible : la même graine (la date) donne la même suite chez tous les joueurs. */
function seeded(seed: string): () => number {
    let h = 1779033703 ^ seed.length;
    for (let i = 0; i < seed.length; i++) {
        h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
        h = (h << 13) | (h >>> 19);
    }
    let a = h >>> 0;

    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function make(k: QuestKind, t: Template, rnd: () => number, hard = false): Quest {
    const q: Quest = { k, goal: t.goal, gems: t.gems, prog: 0 };
    if (hard) q.hard = true;
    if (k === 'winFaction') q.f = FACTIONS[Math.floor(rnd() * FACTIONS.length)].id as Faction;
    return q;
}

/** Tirage de n quêtes de genres différents (la partie en ligne, rarement : il faut un ami disponible). */
function draw(
    pool: Partial<Record<QuestKind, Template>>,
    n: number,
    rnd: () => number,
    avoid: QuestKind[] = [],
    hard = false,
): Quest[] {
    const kinds = (Object.keys(pool) as QuestKind[]).filter(
        (k) => !avoid.includes(k) && ((k !== 'online' && k !== 'winOnline') || rnd() < 0.25),
    );
    const out: Quest[] = [];
    while (out.length < n && kinds.length) {
        const k = kinds.splice(Math.floor(rnd() * kinds.length), 1)[0];
        out.push(make(k, pool[k]!, rnd, hard));
    }
    return out;
}

const same = (a: Quest, b: Quest) => a.k === b.k && a.f === b.f && !!a.hard === !!b.hard;

/** Passage au tirage commun en cours de journée/semaine : la progression d'une quête identique est gardée. */
function carry(fresh: Quest[], old: Quest[] | undefined) {
    const left = [...(old ?? [])];
    for (const q of fresh) {
        const i = left.findIndex((o) => same(o, q));
        if (i < 0) continue;
        const o = left.splice(i, 1)[0];
        q.prog = Math.min(q.goal, o.prog);
        if (o.claimed) {
            q.claimed = true; // déjà encaissée : barre pleine
            q.prog = q.goal;
        }
    }
}

/** Les 10 quêtes tirées pour un jour (« AAAA-MM-JJ ») : 7 normales puis 3 hardcore. */
export function dayQuests(day: string): Quest[] {
    const rnd = seeded(`jour:${day}`);
    const list = draw(POOL, 7, rnd);
    list.push(
        ...draw(
            HARD_DAY,
            3,
            rnd,
            list.map((q) => q.k),
            true,
        ),
    );
    return list;
}

/** Quête de remplacement de la case i d'un jour (« changer une quête », une fois par jour). */
export function rerolledQuest(day: string, i: number): Quest | null {
    const list = dayQuests(day);
    const q = list[i];
    if (!q) return null;
    // remplaçante commune elle aussi : même jour, même case → même nouvelle quête pour tous ; évite les genres déjà là
    const [nq] = draw(
        q.hard ? HARD_DAY : POOL,
        1,
        seeded(`jour:${day}:change:${i}`),
        list.filter((x) => !!x.hard === !!q.hard).map((x) => x.k),
        q.hard,
    );
    return nq ?? null;
}

/** Les 10 quêtes tirées pour une semaine (date du lundi) : 7 normales puis 3 hardcore. */
export function weekQuests(week: string): Quest[] {
    const rnd = seeded(`semaine:${week}`);
    const list = draw(WEEK, 7, rnd);
    list.push(...draw(HARD_WEEK, 3, rnd, [], true));
    return list;
}

/** Quêtes hardcore tirées avant le relèvement des objectifs : remises au barème actuel (si pas encore encaissées). */
function upgrade(list: Quest[], pool: Partial<Record<QuestKind, Template>>): boolean {
    let changed = false;
    for (const q of list) {
        const t = pool[q.k];
        if (!q.hard || q.claimed || !t) continue;
        if (q.gems > t.gems) {
            q.gems = t.gems; // récompense relevée un temps puis remise comme avant
            changed = true;
        }
        if (q.prog >= q.goal || q.goal >= t.goal) continue;
        q.goal = t.goal;
        changed = true;
    }
    return changed;
}

// ---------- le carnet de quêtes d'un joueur ----------

/**
 * Met les quêtes du jour à la date `day` (nouveau tirage au premier appel de la journée).
 *
 * @returns true si le carnet a changé (à enregistrer).
 */
export function refreshDay(book: QuestBook, day: string): boolean {
    let changed = false;

    if (book.quests?.day !== day || book.quests.v !== DRAW_V) {
        const list = dayQuests(day);
        const prev = book.quests?.day === day ? book.quests : null;
        if (prev) carry(list, prev.list);
        book.quests = { day, list, v: DRAW_V, ...(prev?.rerolled ? { rerolled: true } : {}) };
        changed = true;
    }

    return upgrade(book.quests.list, HARD_DAY) || changed;
}

/**
 * Met les quêtes de la semaine au lundi `week`.
 *
 * @returns true si le carnet a changé.
 */
export function refreshWeek(book: QuestBook, week: string): boolean {
    let changed = false;

    if (book.weekly?.week !== week || book.weekly.v !== DRAW_V) {
        const list = weekQuests(week);
        if (book.weekly?.week === week) carry(list, book.weekly.list);
        book.weekly = { week, list, v: DRAW_V };
        changed = true;
    }

    return upgrade(book.weekly.list, HARD_WEEK) || changed;
}

/** Quêtes du jour puis de la semaine (déjà mises à date). */
export const questsOf = (book: QuestBook): Quest[] => [...(book.quests?.list ?? []), ...(book.weekly?.list ?? [])];

/**
 * Progression d'un genre de quête ; renvoie les quêtes qui viennent d'être accomplies.
 *
 * @param list
 * @param k
 * @param n       Combien.
 * @param f       Peuple joué (quêtes « gagne avec tel peuple »).
 * @param hardOk  La partie compte pour les quêtes hardcore.
 */
export function bumpQuests(list: Quest[], k: QuestKind, n: number, f: Faction | undefined, hardOk: boolean): Quest[] {
    if (n <= 0) return [];
    const done: Quest[] = [];
    for (const q of list) {
        if (q.claimed || q.k !== k || q.prog >= q.goal || (q.f && q.f !== f) || (q.hard && !hardOk)) continue;
        q.prog = Math.min(q.goal, q.prog + n);
        if (q.prog >= q.goal) done.push(q);
    }
    return done;
}

/** Fin de partie (hors tutoriel) : quêtes de série et de victoires exigeantes. */
export function bumpEndQuests(list: Quest[], end: EndTally, hardOk: boolean): Quest[] {
    // capituler compte comme une défaite sans rien d'autre
    const r = end.quit ? { won: false, heart: 0, heartMax: end.heartMax, turns: 0, byHeart: false } : end;
    const done: Quest[] = [];
    for (const q of list) {
        if (q.claimed || q.prog >= q.goal || (q.hard && !hardOk)) continue;
        let ok = false;
        if (q.k === 'winStreak') {
            if (r.won) ok = true;
            else q.prog = 0;
        } else if (r.won && q.k === 'winFlawless') ok = r.heart >= r.heartMax;
        else if (r.won && q.k === 'winFast') ok = r.byHeart && r.turns <= 6;
        else if (r.won && q.k === 'winClutch') ok = r.heart <= 2;
        if (ok) {
            q.prog++;
            if (q.prog >= q.goal) done.push(q);
        }
    }
    return done;
}

/** Progression des compteurs d'un coup (créatures, sorts, pouvoirs, dégâts, créatures détruites). */
export function bumpMoveQuests(list: Quest[], counts: MoveCounts, hardOk: boolean): Quest[] {
    return [
        ...bumpQuests(list, 'creatures', counts.creatures, undefined, hardOk),
        ...bumpQuests(list, 'spells', counts.spells, undefined, hardOk),
        ...bumpQuests(list, 'power', counts.power, undefined, hardOk),
        ...bumpQuests(list, 'heart', counts.heart, undefined, hardOk),
        ...bumpQuests(list, 'kills', counts.kills, undefined, hardOk),
    ];
}

/** Progression de fin de partie : parties jouées, gagnées, en ligne, puis séries et victoires exigeantes. */
export function bumpGameEndQuests(list: Quest[], end: EndTally, hardOk: boolean): Quest[] {
    const won = end.won;

    return [
        ...(end.quit ? [] : bumpQuests(list, 'play', 1, undefined, hardOk)),
        ...(won ? bumpQuests(list, 'win', 1, undefined, hardOk) : []),
        ...(won ? bumpQuests(list, 'winFaction', 1, end.faction, hardOk) : []),
        ...(end.online ? bumpQuests(list, 'online', 1, undefined, hardOk) : []),
        ...(end.online && won ? bumpQuests(list, 'winOnline', 1, undefined, hardOk) : []),
        ...bumpEndQuests(list, end, hardOk),
    ];
}

/**
 * Applique une partie entière au carnet (côté serveur), aux quêtes du jour et de la semaine du joueur.
 *
 * @param book
 * @param game  Partie rejouée (game-tally.ts).
 * @param day   Jour du joueur à la fin de la partie.
 * @param week  Lundi de sa semaine.
 */
export function applyGame(book: QuestBook, game: GameTally, day: string, week: string): void {
    refreshDay(book, day);
    refreshWeek(book, week);

    const list = questsOf(book);
    bumpMoveQuests(list, game.moves, game.hardOk);
    bumpGameEndQuests(list, game.end, game.hardOk);
}

/**
 * Change une quête du jour pas encore commencée (une fois par jour).
 *
 * @returns true si elle a été changée.
 */
export function rerollIn(book: QuestBook, day: string, i: number): boolean {
    refreshDay(book, day);
    const period = book.quests!;
    const q = period.list[i];
    if (!q || period.rerolled || q.prog > 0) return false;

    const nq = rerolledQuest(day, i);
    if (!nq) return false;

    period.list[i] = nq;
    period.rerolled = true;
    return true;
}

/**
 * Quête accomplie et pas encore encaissée, à la case `i` du jour `period` (ou de la semaine), ou null.
 */
export function readyQuest(book: QuestBook, week: boolean, period: string, i: number): Quest | null {
    const holder = week ? book.weekly : book.quests;
    const at = week ? book.weekly?.week : book.quests?.day;
    const q = at === period ? holder?.list[i] : undefined;

    return q && !q.claimed && q.prog >= q.goal ? q : null;
}
