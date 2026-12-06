// Compteurs du joueur pour les hauts faits (profil) : parties, victoires, séries, packs, quêtes, cadeaux du jour…
// Sauvegarde « crepuscule.stats » (synchronisée avec le compte comme toutes les clés « crepuscule.* »).
// À la première lecture, les parties sont reprises de l'historique (100 dernières : un minimum, pas un total exact).
// Module sans dépendance vers la collection ou la campagne (ils l'importent : pas de boucle).

import type { Faction } from '../types.ts';
import { scheduleSync } from './account.ts';
import { history, type GameRecord } from './session.ts';

const KEY = 'crepuscule.stats';

export interface Stats {
  games: number; wins: number; losses: number;
  onlineWins: number;
  /** série de victoires en cours, et la meilleure */
  streak: number; bestStreak: number;
  /** victoires par faction jouée */
  factionWins: Partial<Record<Faction, number>>;
  /** victoires en 6 tours ou moins ; victoires avec 2 PV de Cœur ou moins */
  fastWins: number; clutchWins: number;
  packs: number; quests: number; daily: number;
  /** actions en partie (les tiennes) : créatures posées, sorts lancés, pouvoirs utilisés, créatures ennemies tuées */
  creatures: number; spells: number; power: number; kills: number;
  /** cartes revendues ; victoires sans perdre un PV de Cœur ; héros avec lesquels tu as gagné */
  sold: number; flawless: number; heroWins: Record<string, number>;
  /** records gardés (ils ne redescendent pas) : gemmes possédées d'un coup, nombre d'amis */
  maxGems: number; maxFriends: number;
  /** palier déjà montré dans le profil, par haut fait (pour marquer les nouveaux) */
  seen: Record<string, number>;
}

export const emptyStats = (): Stats => ({ games: 0, wins: 0, losses: 0, onlineWins: 0, streak: 0, bestStreak: 0, factionWins: {}, fastWins: 0, clutchWins: 0, packs: 0, quests: 0, daily: 0, creatures: 0, spells: 0, power: 0, kills: 0, sold: 0, flawless: 0, heroWins: {}, maxGems: 0, maxFriends: 0, seen: {} });

/** Compteurs rejoués depuis un historique de parties (du plus récent au plus ancien, comme il est rangé). */
export function statsFromHistory(list: GameRecord[]): Stats {
  const s = emptyStats();
  for (const r of [...list].reverse()) {
    s.games++;
    if (r.result === 'victoire') {
      s.wins++; s.streak++; s.bestStreak = Math.max(s.bestStreak, s.streak);
      s.factionWins[r.faction] = (s.factionWins[r.faction] ?? 0) + 1;
      s.heroWins[r.hero] = (s.heroWins[r.hero] ?? 0) + 1;
      if (r.opp) s.onlineWins++;
      if (r.turns <= 6 && r.reason === 'cœur') s.fastWins++;
    } else { if (r.result === 'défaite') s.losses++; s.streak = 0; }
  }
  return s;
}

let cache: Stats | null = null;
export function stats(): Stats {
  if (cache) return cache;
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Stats | null;
    if (s && typeof s.games === 'number') { s.factionWins ??= {}; s.heroWins ??= {}; s.seen ??= {}; for (const k of ['creatures', 'spells', 'power', 'kills', 'sold', 'flawless', 'maxGems', 'maxFriends'] as const) s[k] ??= 0; return (cache = s); }
  } catch { /* ignoré */ }
  cache = statsFromHistory(history());
  save();
  return cache;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch { /* ignoré */ } scheduleSync(); }
/** Relit les compteurs (après chargement de la sauvegarde d'un compte). */
export function reloadStats() { cache = null; }

/** Fin de partie (hors tutoriel). */
export function recordGame(r: { result: 'victoire' | 'défaite' | 'égalité'; faction: Faction; hero: string; online: boolean; turns: number; heart: number; heartMax: number; byHeart: boolean }) {
  const s = stats();
  s.games++;
  if (r.result === 'victoire') {
    s.wins++; s.streak++; s.bestStreak = Math.max(s.bestStreak, s.streak);
    s.factionWins[r.faction] = (s.factionWins[r.faction] ?? 0) + 1;
    s.heroWins[r.hero] = (s.heroWins[r.hero] ?? 0) + 1;
    if (r.online) s.onlineWins++;
    if (r.heart >= r.heartMax) s.flawless++;
    if (r.byHeart && r.turns <= 6) s.fastWins++;
    if (r.heart <= 2) s.clutchWins++;
  } else { if (r.result === 'défaite') s.losses++; s.streak = 0; }
  save();
}

export type StatKey = 'packs' | 'quests' | 'daily' | 'creatures' | 'spells' | 'power' | 'kills' | 'sold';
export function bumpStat(k: StatKey, n = 1) { if (n > 0) { stats()[k] += n; save(); } }
export function markBadgeSeen(id: string, tier: number) { const s = stats(); if ((s.seen[id] ?? 0) !== tier) { s.seen[id] = tier; save(); } }
/** Fusion de plusieurs sources (compteurs, journal du serveur, historique) : le plus haut de chaque compteur. */
export function mergeStats(base: Stats, ...more: (Partial<Stats> | null | undefined)[]): Stats {
  const out: Stats = { ...emptyStats(), ...base, factionWins: { ...base.factionWins }, heroWins: { ...base.heroWins } };
  for (const m of more) {
    if (!m) continue;
    for (const [k, v] of Object.entries(m)) {
      if (typeof v === 'number' && typeof (out as unknown as Record<string, unknown>)[k] === 'number' && k !== 'streak') (out as unknown as Record<string, number>)[k] = Math.max((out as unknown as Record<string, number>)[k], v);
    }
    for (const [f, n] of Object.entries(m.factionWins ?? {})) out.factionWins[f as Faction] = Math.max(out.factionWins[f as Faction] ?? 0, n ?? 0);
    for (const [h, n] of Object.entries(m.heroWins ?? {})) out.heroWins[h] = Math.max(out.heroWins[h] ?? 0, n ?? 0);
  }
  return out;
}
/** Ton profil : reprend les compteurs du journal du serveur s'ils sont plus hauts (parties d'avant les hauts faits). */
export function absorbStats(j: Partial<Stats> | null | undefined) {
  if (!j) return;
  const s = stats(), m = mergeStats(s, j);
  m.seen = s.seen; m.streak = s.streak;
  cache = m; save();
}

/** Records : ne retiennent que le plus haut. */
export function recordMax(k: 'maxGems' | 'maxFriends', v: number) { const s = stats(); if (v > s[k]) { s[k] = v; save(); } }
