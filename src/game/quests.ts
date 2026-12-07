// Quêtes du jour : 7 objectifs et 3 hardcore, renouvelés chaque jour (minuit, heure locale), récompensés en gemmes.
// Quêtes de la semaine : 7 objectifs et 3 hardcore, renouvelés chaque lundi.
// Les hardcore ne progressent pas contre les héros faciles de la campagne (niveaux 0 et 1), ni en défi.
// Sauvegardées avec la collection (donc synchronisées avec le compte). Une quête peut être changée une fois par jour.
// Mêmes quêtes pour tous les joueurs : le tirage dépend seulement de la date (jour, lundi de la semaine), pas du hasard.

import { FACTIONS } from '../factions.ts';
import { L } from '../i18n.ts';
import type { Faction } from '../types.ts';
import { economyCall, onServer } from './account.ts';
import { addGems, applyWallet, claimReward, collection, saveCollection } from './collection.ts';
import type { EndTally, MoveCounts } from './game-tally.ts';
import {
    bumpGameEndQuests,
    bumpMoveQuests,
    bumpQuests,
    dayKeyAt,
    refreshDay,
    refreshWeek,
    rerollIn,
    weekKeyAt,
    type Quest,
    type QuestDay,
    type QuestKind,
    type QuestWeek,
} from './quest-book.ts';
import { bumpStat } from './stats.ts';

export type { Quest, QuestDay, QuestKind, QuestWeek } from './quest-book.ts';
export { dayQuests, rerolledQuest, weekQuests } from './quest-book.ts';

/** Les quêtes hardcore ne comptent que contre un adversaire de vrai niveau (pas les héros faciles de la campagne). */
let hardOk = true;
export function setHardOk(ok: boolean) {
    hardOk = ok;
}

/** Temps jusqu'au prochain lundi minuit (nouvelles quêtes de la semaine). */
export function msToNextWeek() {
    const d = new Date();
    const m = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
    return new Date(m.getFullYear(), m.getMonth(), m.getDate() + 7).getTime() - Date.now();
}

/** Quêtes du jour (tirées au premier appel de la journée) : 7 normales et 3 hardcore. */
export function quests(): QuestDay {
    if (refreshDay(collection, dayKeyAt())) saveCollection();
    return collection.quests!;
}

/** Quêtes de la semaine (tirées au premier appel de la semaine) : 7 normales et 3 hardcore. */
export function weekly(): QuestWeek {
    if (refreshWeek(collection, weekKeyAt())) saveCollection();
    return collection.weekly!;
}

const allQuests = () => [...quests().list, ...weekly().list];

export function questText(q: Quest): string {
    const n = q.goal;
    switch (q.k) {
        case 'win':
            return L(`Gagne ${n} parties`, `Win ${n} games`);
        case 'play':
            return L(`Joue ${n} parties`, `Play ${n} games`);
        case 'winFaction': {
            const f = FACTIONS.find((x) => x.id === q.f);
            return n > 1
                ? L(`Gagne ${n} parties avec les ${f?.name ?? ''}`, `Win ${n} games with the ${f?.name ?? ''}`)
                : L(`Gagne une partie avec les ${f?.name ?? ''}`, `Win a game with the ${f?.name ?? ''}`);
        }
        case 'creatures':
            return L(`Pose ${n} créatures`, `Play ${n} creatures`);
        case 'spells':
            return L(`Lance ${n} sorts`, `Cast ${n} spells`);
        case 'heart':
            return L(`Inflige ${n} dégâts au Cœur adverse`, `Deal ${n} damage to the enemy Heart`);
        case 'kills':
            return L(`Détruis ${n} créatures ennemies`, `Destroy ${n} enemy creatures`);
        case 'power':
            return L(`Utilise ${n} fois le pouvoir de ton héros`, `Use your hero power ${n} times`);
        case 'online':
            return n > 1
                ? L(`Joue ${n} parties en ligne contre un ami`, `Play ${n} online games against a friend`)
                : L('Joue une partie en ligne contre un ami', 'Play an online game against a friend');
        case 'winOnline':
            return n > 1
                ? L(`Gagne ${n} parties en ligne contre un ami`, `Win ${n} online games against a friend`)
                : L('Gagne une partie en ligne contre un ami', 'Win an online game against a friend');
        case 'winStreak':
            return L(
                `Gagne ${n} parties d'affilée (une défaite remet à zéro)`,
                `Win ${n} games in a row (a loss resets it)`,
            );
        case 'winFlawless':
            return n > 1
                ? L(`Gagne ${n} parties sans perdre un PV de Cœur`, `Win ${n} games without losing any Heart HP`)
                : L('Gagne une partie sans perdre un seul PV de Cœur', 'Win a game without losing a single Heart HP');
        case 'winFast':
            return n > 1
                ? L(
                      `Détruis le Cœur adverse en 6 tours ou moins, ${n} fois`,
                      `Destroy the enemy Heart within 6 turns, ${n} times`,
                  )
                : L('Détruis le Cœur adverse en 6 tours ou moins', 'Destroy the enemy Heart within 6 turns');
        case 'winClutch':
            return n > 1
                ? L(`Gagne ${n} parties avec 2 PV de Cœur ou moins`, `Win ${n} games with 2 Heart HP or less`)
                : L('Gagne une partie avec 2 PV de Cœur ou moins', 'Win a game with 2 Heart HP or less');
    }
}

/** Progression ; renvoie les quêtes qui viennent d'être accomplies (pour le petit bandeau). */
export function bump(k: QuestKind, n = 1, f?: Faction): Quest[] {
    if (n <= 0) return [];
    if (k === 'creatures' || k === 'spells' || k === 'power' || k === 'kills') bumpStat(k, n); // compteurs des hauts faits
    const done = bumpQuests(allQuests(), k, n, f, hardOk);
    saveCollection();
    return done;
}

/** Coup joué : compteurs des hauts faits et des quêtes (créatures, sorts, pouvoirs, dégâts, créatures détruites). */
export function bumpMove(counts: MoveCounts): Quest[] {
    for (const k of ['creatures', 'spells', 'power', 'kills'] as const) bumpStat(k, counts[k]);
    const done = bumpMoveQuests(allQuests(), counts, hardOk);
    saveCollection();
    return done;
}

/** Fin de partie (hors tutoriel) : parties jouées, gagnées, en ligne, séries et victoires exigeantes. */
export function bumpGameEnd(end: EndTally): Quest[] {
    const done = bumpGameEndQuests(allQuests(), end, hardOk);
    saveCollection();
    return done;
}

/** Quêtes accomplies dont la récompense attend (pastille sur le bouton). */
export const questsReady = () => allQuests().filter((q) => q.prog >= q.goal && !q.claimed).length;

/** Encaisse la récompense d'une quête accomplie (week : quêtes de la semaine). Rend les gemmes gagnées (0 si refusé).
 *  En ligne, le serveur retrouve la quête à partir du jour et de la case, et paie selon son propre barème. */
export async function claimQuest(i: number, week = false): Promise<number> {
    const period = week ? weekly() : quests(),
        q = period.list[i];
    if (!q || q.prog < q.goal || q.claimed) return 0;
    q.claimed = true; // tout de suite : un double clic ne paie pas deux fois
    saveCollection();
    const before = collection.gems;
    await claimReward(
        {
            kind: 'quest',
            week,
            period: 'week' in period ? period.week : period.day,
            index: i,
            k: q.k,
            f: q.f,
            hard: !!q.hard,
        },
        () => addGems(q.gems),
    );
    bumpStat('quests');
    return Math.max(0, collection.gems - before);
}

/** Reprend le carnet de quêtes tenu par le serveur (compte en ligne). */
export async function refreshQuestsFromServer(): Promise<void> {
    if (onServer()) applyWallet((await economyCall('quests'))?.wallet);
}

/** Change une quête pas encore commencée (une fois par jour). Sur un compte en ligne, le serveur la change aussi. */
export function rerollQuest(i: number): boolean {
    if (!rerollIn(collection, dayKeyAt(), i)) return false;
    saveCollection();
    if (onServer())
        void economyCall('quest/reroll', { day: collection.quests!.day, index: i }).then((data) =>
            applyWallet(data?.wallet),
        );
    return true;
}
