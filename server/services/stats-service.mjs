// Bilans tirés du journal des événements : profil d'un joueur, tableau de bord de l'admin,
// statistiques de la campagne et des défis.
// Ces calculs relisent le journal : avec une base de données, ils deviendraient des requêtes agrégées.

import { pseudoKey } from '../domain/pseudo.mjs';

/** Événements qui montrent qu'un joueur est actif. */
const ACTIVITY_TYPES = ['login', 'session', 'game', 'pack', 'register', 'guest'];

/** Victoire « éclair » : au plus 6 tours, par destruction du Cœur adverse. */
const FAST_WIN_TURNS = 6;

export class StatsService {
    /**
     * @param {{ repos: import('../repositories/index.mjs').Repos }} deps
     */
    constructor({ repos }) {
        this.events = repos.events;
    }

    /**
     * Bilan d'un joueur sur tout le journal : événements par type, gemmes dépensées, résultats des parties.
     *
     * @param {string} pseudo
     */
    async playerTotals(pseudo) {
        const byType = {};
        const games = { victoire: 0, défaite: 0, égalité: 0, online: 0 };
        /** carte → parties où elle était dans le deck, et fois où elle a été posée (parties notées avec leur deck) */
        const cards = {};
        let spent = 0;

        await this.events.scan((event) => {
            if (!isEventOf(event, pseudo)) {
                return;
            }

            byType[event.type] = (byType[event.type] ?? 0) + 1;

            if (event.type === 'pack') {
                spent += Number(event.price) || 0;
            }
            if (event.type === 'game') {
                countGameResult(games, event);
                countCards(cards, event);
            }
        });

        return { byType, spent, games, cards };
    }

    /**
     * Compteurs de parties d'un joueur, pour son profil public : parties, victoires, défaites, en ligne,
     * série record, victoires par faction et par héros, victoires éclair.
     *
     * @param {string} pseudo
     */
    async playerGames(pseudo) {
        const newestFirst = [];

        await this.events.scan((event) => {
            if (event.type === 'game' && isEventOf(event, pseudo)) {
                newestFirst.push(event);
            }
        });

        return summarizeGames(newestFirst.reverse());
    }

    /**
     * Compteurs des `days` derniers jours : événements par type et par jour, joueurs actifs.
     *
     * @param {number} days
     */
    async recentActivity(days) {
        const since = new Date(Date.now() - days * 86400_000).toISOString();
        const perDay = {};
        const totals = {};
        const active = new Set();

        await this.events.scan(
            (event) => {
                const day = event.at.slice(0, 10);

                perDay[day] ??= {};
                perDay[day][event.type] = (perDay[day][event.type] ?? 0) + 1;
                totals[event.type] = (totals[event.type] ?? 0) + 1;

                if (event.pseudo && ACTIVITY_TYPES.includes(event.type)) {
                    active.add(String(event.pseudo).toLowerCase());
                }
            },
            { since },
        );

        return { since, perDay, totals, active: active.size };
    }

    /**
     * Campagne : parties contre chaque héros adverse (jouées, gagnées / perdues par le joueur, joueurs distincts).
     */
    async campaign() {
        const byHero = {};

        await this.events.scan((event) => {
            if (event.type !== 'game' || !event.campaign || !event.oppHero) {
                return;
            }

            byHero[event.oppHero] ??= { hero: event.oppHero, faction: event.oppFaction, ...emptyTally(event) };
            tally(byHero[event.oppHero], event);
        });

        return Object.values(byHero).map((entry) => ({ ...entry, players: entry.players.size }));
    }

    /**
     * Histoires de faction : bilan par chapitre (identifiants de src/game/faction-stories.ts), avec le nombre de
     * vainqueurs distincts. Les parties d'avant ce relevé étaient notées « campagne » sans chapitre.
     */
    async stories() {
        const byChapter = {};

        await this.events.scan((event) => {
            if (event.type !== 'game' || !event.story) {
                return;
            }

            byChapter[event.story] ??= { id: event.story, ...emptyTally(event), winners: new Set() };
            tally(byChapter[event.story], event);

            if (event.result === 'victoire' && event.pseudo) {
                byChapter[event.story].winners.add(String(event.pseudo).toLowerCase());
            }
        });

        return Object.values(byChapter).map((entry) => ({
            ...entry,
            players: entry.players.size,
            winners: entry.winners.size,
        }));
    }

    /**
     * Mode Défi : bilan par défi (identifiants de src/challenges.ts), avec le nombre de vainqueurs distincts.
     */
    async challenges() {
        const byChallenge = {};

        await this.events.scan((event) => {
            if (event.type !== 'game' || !event.challenge) {
                return;
            }

            byChallenge[event.challenge] ??= { id: event.challenge, ...emptyTally(event), winners: new Set() };
            tally(byChallenge[event.challenge], event);

            if (event.result === 'victoire' && event.pseudo) {
                byChallenge[event.challenge].winners.add(String(event.pseudo).toLowerCase());
            }
        });

        return Object.values(byChallenge).map((entry) => ({
            ...entry,
            players: entry.players.size,
            winners: entry.winners.size,
        }));
    }
}

/**
 * L'événement concerne-t-il ce joueur ? (sans tenir compte de la casse)
 *
 * @param {object} event
 * @param {string} pseudo
 */
function isEventOf(event, pseudo) {
    return String(event.pseudo ?? '').toLowerCase() === pseudoKey(pseudo);
}

/**
 * Compte le résultat d'une partie dans un bilan { victoire, défaite, égalité, online }.
 *
 * @param {object} games
 * @param {object} event
 */
function countGameResult(games, event) {
    if (event.result in games) {
        games[event.result]++;
    }
    if (event.mode === 'en ligne') {
        games.online++;
    }
}

/**
 * Compteurs de parties, du plus ancien au plus récent (pour mesurer les séries de victoires).
 *
 * @param {object[]} games  Événements 'game' d'un joueur, du plus ancien au plus récent.
 */
function summarizeGames(games) {
    const summary = {
        games: 0,
        wins: 0,
        losses: 0,
        onlineWins: 0,
        bestStreak: 0,
        fastWins: 0,
        factionWins: {},
        heroWins: {},
    };
    let streak = 0;

    for (const game of games) {
        summary.games++;

        if (game.result === 'victoire') {
            streak++;
            summary.bestStreak = Math.max(summary.bestStreak, streak);
            countWin(summary, game);
        } else {
            streak = 0;
            if (game.result === 'défaite') {
                summary.losses++;
            }
        }
    }

    return summary;
}

/**
 * Ajoute une victoire au bilan (en ligne, par faction, par héros, éclair).
 *
 * @param {object} summary
 * @param {object} game
 */
function countWin(summary, game) {
    summary.wins++;

    if (game.mode === 'en ligne') {
        summary.onlineWins++;
    }
    if (game.faction) {
        summary.factionWins[game.faction] = (summary.factionWins[game.faction] ?? 0) + 1;
    }
    if (game.hero) {
        summary.heroWins[game.hero] = (summary.heroWins[game.hero] ?? 0) + 1;
    }
    if (Number(game.turns) <= FAST_WIN_TURNS && game.reason === 'cœur') {
        summary.fastWins++;
    }
}

/**
 * Compteurs vides d'un bilan de parties. `last` : date de la partie la plus récente (la première lue).
 *
 * @param {object} newestEvent
 */
function emptyTally(newestEvent) {
    return { played: 0, wins: 0, losses: 0, draws: 0, players: new Set(), last: newestEvent.at };
}

/**
 * Ajoute une partie à un bilan.
 *
 * @param {object} entry
 * @param {object} event
 */
function tally(entry, event) {
    entry.played++;

    if (event.result === 'victoire') {
        entry.wins++;
    } else if (event.result === 'défaite') {
        entry.losses++;
    } else {
        entry.draws++;
    }

    if (event.pseudo) {
        entry.players.add(String(event.pseudo).toLowerCase());
    }
}

/**
 * Ajoute une partie aux compteurs par carte d'un joueur.
 *
 * @param {Record<string, { games: number, played: number }>} cards
 * @param {{ deck?: unknown, played?: unknown }} event
 */
function countCards(cards, event) {
    const entry = (id) => (cards[id] ??= { games: 0, played: 0 });

    if (Array.isArray(event.deck)) {
        for (const id of new Set(event.deck)) {
            entry(id).games++;
        }
    }
    if (Array.isArray(event.played)) {
        for (const id of event.played) {
            entry(id).played++;
        }
    }
}
