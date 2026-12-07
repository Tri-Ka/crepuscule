// Quêtes du jour : 7 objectifs et 3 hardcore, renouvelés chaque jour (minuit, heure locale), récompensés en gemmes.
// Quêtes de la semaine : 7 objectifs et 3 hardcore, renouvelés chaque lundi.
// Les hardcore ne progressent pas contre les héros faciles de la campagne (niveaux 0 et 1), ni en défi.
// Sauvegardées avec la collection (donc synchronisées avec le compte). Une quête peut être changée une fois par jour.
// Mêmes quêtes pour tous les joueurs : le tirage dépend seulement de la date (jour, lundi de la semaine), pas du hasard.

import { FACTIONS } from '../factions.ts';
import { L } from '../i18n.ts';
import type { Faction } from '../types.ts';
import { addGems, claimReward, collection, saveCollection } from './collection.ts';
import { bumpStat } from './stats.ts';

export type QuestKind = 'win' | 'play' | 'winFaction' | 'creatures' | 'spells' | 'heart' | 'kills' | 'power' | 'online'
  | 'winStreak' | 'winFlawless' | 'winFast' | 'winClutch' | 'winOnline';
/** hard : quête « hardcore » (objectif difficile, grosse récompense). */
export interface Quest { k: QuestKind; f?: Faction; goal: number; gems: number; prog: number; claimed?: boolean; hard?: boolean }
export interface QuestDay { day: string; list: Quest[]; rerolled?: boolean; /** tirage commun (selon la date) */ v?: number }
/** Quêtes de la semaine (lundi → dimanche) : week = date du lundi. */
export interface QuestWeek { week: string; list: Quest[]; v?: number }

type Tpl = { goal: number; gems: number };
/** Modèles du jour (7 par jour) : objectif et récompense. */
const POOL: Partial<Record<QuestKind, Tpl>> = {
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
const HARD_DAY: Partial<Record<QuestKind, Tpl>> = {
  winStreak: { goal: 5, gems: 150 },     // 5 victoires d'affilée (une défaite remet à zéro)
  winFlawless: { goal: 2, gems: 150 },   // gagner sans perdre un seul PV de Cœur
  winFast: { goal: 2, gems: 150 },       // détruire le Cœur adverse en 6 tours ou moins
  winClutch: { goal: 2, gems: 120 },     // gagner avec 2 PV de Cœur ou moins
  win: { goal: 10, gems: 150 },
  kills: { goal: 80, gems: 140 },
  heart: { goal: 80, gems: 140 },
  winFaction: { goal: 6, gems: 150 },
  winOnline: { goal: 2, gems: 150 },     // gagner des parties en ligne contre un ami
};
/** Quêtes normales de la semaine (7 par semaine). */
const WEEK: Partial<Record<QuestKind, Tpl>> = {
  win: { goal: 10, gems: 200 },
  play: { goal: 15, gems: 160 },
  winFaction: { goal: 3, gems: 200 },
  creatures: { goal: 60, gems: 160 },
  spells: { goal: 30, gems: 160 },
  heart: { goal: 80, gems: 160 },
  kills: { goal: 70, gems: 180 },
  power: { goal: 25, gems: 160 },
  online: { goal: 3, gems: 220 },
};
/** Quêtes hardcore de la semaine (3 par semaine). */
const HARD_WEEK: Partial<Record<QuestKind, Tpl>> = {
  winStreak: { goal: 10, gems: 500 },
  winFlawless: { goal: 6, gems: 500 },
  winFast: { goal: 6, gems: 500 },
  winClutch: { goal: 5, gems: 400 },
  win: { goal: 40, gems: 500 },
  kills: { goal: 350, gems: 450 },
  winFaction: { goal: 15, gems: 450 },
  winOnline: { goal: 5, gems: 500 },
};

/** Les quêtes hardcore ne comptent que contre un adversaire de vrai niveau (pas les héros faciles de la campagne). */
let hardOk = true;
export function setHardOk(ok: boolean) { hardOk = ok; }

const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const monday = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
const weekKey = () => dayKey(monday());
/** Temps jusqu'au prochain lundi minuit (nouvelles quêtes de la semaine). */
export function msToNextWeek() { const m = monday(); return new Date(m.getFullYear(), m.getMonth(), m.getDate() + 7).getTime() - Date.now(); }
/** Version du tirage commun : une sauvegarde d'une autre version est retirée (progression gardée si la quête est la même). */
const DRAW_V = 2;   // 2 : 10 quêtes du jour (7 + 3 hardcore)
/** Hasard reproductible : la même graine (la date) donne la même suite chez tous les joueurs. */
function seeded(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  let a = h >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function make(k: QuestKind, t: Tpl, rnd: () => number, hard = false): Quest {
  const q: Quest = { k, goal: t.goal, gems: t.gems, prog: 0 };
  if (hard) q.hard = true;
  if (k === 'winFaction') q.f = FACTIONS[Math.floor(rnd() * FACTIONS.length)].id as Faction;
  return q;
}

/** Tirage de n quêtes de genres différents (la partie en ligne, rarement : il faut un ami disponible). */
function draw(pool: Partial<Record<QuestKind, Tpl>>, n: number, rnd: () => number, avoid: QuestKind[] = [], hard = false): Quest[] {
  const kinds = (Object.keys(pool) as QuestKind[]).filter((k) => !avoid.includes(k) && ((k !== 'online' && k !== 'winOnline') || rnd() < 0.25));
  const out: Quest[] = [];
  while (out.length < n && kinds.length) { const k = kinds.splice(Math.floor(rnd() * kinds.length), 1)[0]; out.push(make(k, pool[k]!, rnd, hard)); }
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
    q.prog = Math.min(q.goal, o.prog); if (o.claimed) { q.claimed = true; q.prog = q.goal; }   // déjà encaissée : barre pleine
  }
}

// ---------- tirages communs (purs : aussi utilisés par le serveur pour vérifier une quête encaissée) ----------

/** Les 10 quêtes tirées pour un jour (« AAAA-MM-JJ ») : 7 normales puis 3 hardcore. */
export function dayQuests(day: string): Quest[] {
  const rnd = seeded(`jour:${day}`);
  const list = draw(POOL, 7, rnd);
  list.push(...draw(HARD_DAY, 3, rnd, list.map((q) => q.k), true));
  return list;
}

/** Quête de remplacement de la case i d'un jour (« changer une quête », une fois par jour). */
export function rerolledQuest(day: string, i: number): Quest | null {
  const list = dayQuests(day), q = list[i];
  if (!q) return null;
  // remplaçante commune elle aussi : même jour, même case → même nouvelle quête pour tous ; évite les genres déjà là
  const [nq] = draw(q.hard ? HARD_DAY : POOL, 1, seeded(`jour:${day}:change:${i}`), list.filter((x) => !!x.hard === !!q.hard).map((x) => x.k), q.hard);
  return nq ?? null;
}

/** Les 10 quêtes tirées pour une semaine (date du lundi) : 7 normales puis 3 hardcore. */
export function weekQuests(week: string): Quest[] {
  const rnd = seeded(`semaine:${week}`);
  const list = draw(WEEK, 7, rnd);
  list.push(...draw(HARD_WEEK, 3, rnd, [], true));
  return list;
}

/** Quêtes du jour (tirées au premier appel de la journée) : 7 normales et 3 hardcore. */
export function quests(): QuestDay {
  const today = dayKey();
  if (collection.quests?.day !== today || collection.quests.v !== DRAW_V) {
    const list = dayQuests(today);
    const prev = collection.quests?.day === today ? collection.quests : null;
    if (prev) carry(list, prev.list);
    collection.quests = { day: today, list, v: DRAW_V, ...(prev?.rerolled ? { rerolled: true } : {}) }; saveCollection();
  }
  upgrade(collection.quests.list, HARD_DAY);
  return collection.quests;
}

/** Quêtes hardcore tirées avant le relèvement des objectifs : on les remet au barème actuel (si pas encore encaissées). */
function upgrade(list: Quest[], pool: Partial<Record<QuestKind, Tpl>>) {
  let changed = false;
  for (const q of list) {
    const t = pool[q.k];
    if (!q.hard || q.claimed || !t) continue;
    if (q.gems > t.gems) { q.gems = t.gems; changed = true; }   // récompense relevée un temps puis remise comme avant
    if (q.prog >= q.goal || q.goal >= t.goal) continue;
    q.goal = t.goal; changed = true;
  }
  if (changed) saveCollection();
}

/** Quêtes de la semaine (tirées au premier appel de la semaine) : 7 normales et 3 hardcore. */
export function weekly(): QuestWeek {
  const wk = weekKey();
  if (collection.weekly?.week !== wk || collection.weekly.v !== DRAW_V) {
    const list = weekQuests(wk);
    if (collection.weekly?.week === wk) carry(list, collection.weekly.list);
    collection.weekly = { week: wk, list, v: DRAW_V }; saveCollection();
  }
  upgrade(collection.weekly.list, HARD_WEEK);
  return collection.weekly;
}

const allQuests = () => [...quests().list, ...weekly().list];

export function questText(q: Quest): string {
  const n = q.goal;
  switch (q.k) {
    case 'win': return L(`Gagne ${n} parties`, `Win ${n} games`);
    case 'play': return L(`Joue ${n} parties`, `Play ${n} games`);
    case 'winFaction': { const f = FACTIONS.find((x) => x.id === q.f); return n > 1 ? L(`Gagne ${n} parties avec les ${f?.name ?? ''}`, `Win ${n} games with the ${f?.name ?? ''}`) : L(`Gagne une partie avec les ${f?.name ?? ''}`, `Win a game with the ${f?.name ?? ''}`); }
    case 'creatures': return L(`Pose ${n} créatures`, `Play ${n} creatures`);
    case 'spells': return L(`Lance ${n} sorts`, `Cast ${n} spells`);
    case 'heart': return L(`Inflige ${n} dégâts au Cœur adverse`, `Deal ${n} damage to the enemy Heart`);
    case 'kills': return L(`Détruis ${n} créatures ennemies`, `Destroy ${n} enemy creatures`);
    case 'power': return L(`Utilise ${n} fois le pouvoir de ton héros`, `Use your hero power ${n} times`);
    case 'online': return n > 1 ? L(`Joue ${n} parties en ligne contre un ami`, `Play ${n} online games against a friend`) : L('Joue une partie en ligne contre un ami', 'Play an online game against a friend');
    case 'winOnline': return n > 1 ? L(`Gagne ${n} parties en ligne contre un ami`, `Win ${n} online games against a friend`) : L('Gagne une partie en ligne contre un ami', 'Win an online game against a friend');
    case 'winStreak': return L(`Gagne ${n} parties d'affilée (une défaite remet à zéro)`, `Win ${n} games in a row (a loss resets it)`);
    case 'winFlawless': return n > 1 ? L(`Gagne ${n} parties sans perdre un PV de Cœur`, `Win ${n} games without losing any Heart HP`) : L('Gagne une partie sans perdre un seul PV de Cœur', 'Win a game without losing a single Heart HP');
    case 'winFast': return n > 1 ? L(`Détruis le Cœur adverse en 6 tours ou moins, ${n} fois`, `Destroy the enemy Heart within 6 turns, ${n} times`) : L('Détruis le Cœur adverse en 6 tours ou moins', 'Destroy the enemy Heart within 6 turns');
    case 'winClutch': return n > 1 ? L(`Gagne ${n} parties avec 2 PV de Cœur ou moins`, `Win ${n} games with 2 Heart HP or less`) : L('Gagne une partie avec 2 PV de Cœur ou moins', 'Win a game with 2 Heart HP or less');
  }
}

/** Progression ; renvoie les quêtes qui viennent d'être accomplies (pour le petit bandeau). */
export function bump(k: QuestKind, n = 1, f?: Faction): Quest[] {
  if (n <= 0) return [];
  if (k === 'creatures' || k === 'spells' || k === 'power' || k === 'kills') bumpStat(k, n);   // compteurs des hauts faits
  const done: Quest[] = [];
  for (const q of allQuests()) {
    if (q.claimed || q.k !== k || q.prog >= q.goal || (q.f && q.f !== f) || (q.hard && !hardOk)) continue;
    q.prog = Math.min(q.goal, q.prog + n);
    if (q.prog >= q.goal) done.push(q);
  }
  saveCollection();
  return done;
}

/** Fin de partie (hors tutoriel et abandon) : quêtes de série et de victoires exigeantes. */
export function bumpEnd(r: { won: boolean; heart: number; heartMax: number; turns: number; byHeart: boolean }): Quest[] {
  const done: Quest[] = [];
  for (const q of allQuests()) {
    if (q.claimed || q.prog >= q.goal || (q.hard && !hardOk)) continue;
    let ok = false;
    if (q.k === 'winStreak') { if (r.won) ok = true; else q.prog = 0; }
    else if (r.won && q.k === 'winFlawless') ok = r.heart >= r.heartMax;
    else if (r.won && q.k === 'winFast') ok = r.byHeart && r.turns <= 6;
    else if (r.won && q.k === 'winClutch') ok = r.heart <= 2;
    if (ok) { q.prog++; if (q.prog >= q.goal) done.push(q); }
  }
  saveCollection();
  return done;
}

/** Quêtes accomplies dont la récompense attend (pastille sur le bouton). */
export const questsReady = () => allQuests().filter((q) => q.prog >= q.goal && !q.claimed).length;

/** Encaisse la récompense d'une quête accomplie (week : quêtes de la semaine). Rend les gemmes gagnées (0 si refusé).
 *  En ligne, le serveur retrouve la quête à partir du jour et de la case, et paie selon son propre barème. */
export async function claimQuest(i: number, week = false): Promise<number> {
  const period = week ? weekly() : quests(), q = period.list[i];
  if (!q || q.prog < q.goal || q.claimed) return 0;
  q.claimed = true;   // tout de suite : un double clic ne paie pas deux fois
  saveCollection();
  const before = collection.gems;
  await claimReward(
    { kind: 'quest', week, period: 'week' in period ? period.week : period.day, index: i, k: q.k, f: q.f, hard: !!q.hard },
    () => addGems(q.gems),
  );
  bumpStat('quests');
  return Math.max(0, collection.gems - before);
}

/** Change une quête pas encore commencée (une fois par jour). */
export function rerollQuest(i: number): boolean {
  const d = quests(), q = d.list[i];
  if (!q || d.rerolled || q.prog > 0) return false;
  const nq = rerolledQuest(d.day, i);
  if (!nq) return false;
  d.list[i] = nq; d.rerolled = true;
  saveCollection();
  return true;
}
