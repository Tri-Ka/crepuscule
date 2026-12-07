// Partie en cours (reprise après rechargement de la page) et historique des parties.
// Stocké dans le navigateur (et synchronisé avec le compte sur la version en ligne, voir account.ts).

import type { Faction, GameState } from '../types.ts';
import { scheduleSync } from './account.ts';

const CUR = 'crepuscule.partie';
const HIST = 'crepuscule.historique';

/** Partie en ligne : code du salon, place, dernière version reçue, pseudo de l'adversaire. */
/** Partie jouée sur le serveur : en ligne contre un joueur, ou contre l'ordinateur (`bot`). */
export interface OnlineInfo {
    code: string;
    seat: 0 | 1;
    version: number;
    opp: string;
    bot?: boolean;
}

export interface SavedGame {
    g: GameState;
    me: 0 | 1;
    oppFaction: Faction;
    log: string[];
    online?: OnlineInfo;
    /** Combat de campagne : héros adverse (difficulté, récompense). */
    campaign?: string;
    /** défi en cours (id de src/challenges.ts) */
    challenge?: string;
}

export function saveGame(s: SavedGame) {
    try {
        localStorage.setItem(CUR, JSON.stringify(s));
    } catch {
        /* ignoré */
    }
    // le serveur doit connaître la partie EN COURS : sinon, au rechargement (client périmé, autre appareil), il rendrait une
    // ancienne partie inachevée, qui serait reprise à la place de celle qu'on vient de lancer
    scheduleSync();
}
export function loadGame(): SavedGame | null {
    try {
        const s = JSON.parse(localStorage.getItem(CUR) ?? 'null') as SavedGame | null;
        return s && s.g && s.g.winner === null ? s : null;
    } catch {
        return null;
    }
}
export function clearGame() {
    try {
        localStorage.removeItem(CUR);
    } catch {
        /* ignoré */
    }
    scheduleSync();
}

export interface GameRecord {
    date: string;
    result: 'victoire' | 'défaite' | 'égalité';
    faction: Faction;
    hero: string;
    oppFaction: Faction;
    oppHero: string;
    /** Adversaire en ligne (pseudo) ; absent contre l'ordinateur. */
    opp?: string;
    turns: number;
    reason: string;
    /** Trophées gagnés (+) ou perdus (−) ; absent si la partie n'était pas classée. */
    trophies?: number;
}

export function history(): GameRecord[] {
    try {
        return JSON.parse(localStorage.getItem(HIST) ?? '[]') as GameRecord[];
    } catch {
        return [];
    }
}
/** Trophées d'une partie déjà notée (connus quand le serveur répond). */
export function setHistoryTrophies(date: string, delta: number) {
    const h = history(),
        g = h.find((x) => x.date === date);
    if (!g) return;
    g.trophies = delta;
    try {
        localStorage.setItem(HIST, JSON.stringify(h));
    } catch {
        /* ignoré */
    }
    scheduleSync();
}
export function addHistory(r: GameRecord) {
    const h = [r, ...history()].slice(0, 100);
    try {
        localStorage.setItem(HIST, JSON.stringify(h));
    } catch {
        /* ignoré */
    }
    scheduleSync();
}
