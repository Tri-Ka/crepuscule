// Statistiques de l'espace admin, tirées du journal et des comptes : activité jour par jour, rétention,
// équilibrage des peuples (taux de victoire, affrontements), économie (gemmes gagnées / dépensées, packs).
// Les jours et les heures sont comptés à l'heure de Paris, comme le voit l'équipe du jeu.

import { pseudoKey } from '../domain/pseudo.mjs';
import { readWallet } from '../domain/wallet.mjs';

/** Événements qui montrent qu'un joueur est actif ce jour-là. */
const ACTIVITY_TYPES = new Set(['login', 'session', 'game', 'pack', 'register', 'guest', 'quest', 'sell']);

/** Durées de période acceptées (jours). */
const PERIODS = [7, 14, 30, 90, 365];
const DAY_MS = 86_400_000;

/** Tranches de solde de gemmes pour la répartition des joueurs. */
const GEM_BUCKETS = [0, 100, 250, 500, 1000, 2500, 5000, 10000];

/** Jour (AAAA-MM-JJ), jour de la semaine (0 = lundi) et heure, à l'heure de Paris. */
const PARIS = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Paris',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    weekday: 'short',
    hourCycle: 'h23',
});
const WEEKDAYS = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };

export class AnalyticsService {
    /**
     * @param {{ repos: import('../repositories/index.mjs').Repos }} deps
     */
    constructor({ repos }) {
        this.events = repos.events;
        this.users = repos.users;
    }

    /**
     * Vue d'ensemble d'une période : séries jour par jour, totaux comparés à la période précédente,
     * carte des heures d'activité, modes de jeu, peuples joués, rétention des nouveaux joueurs.
     *
     * @param {unknown} days
     */
    async overview(days) {
        const period = periodOf(days);
        const now = Date.now();
        const since = new Date(now - 2 * period * DAY_MS).toISOString();
        const half = new Date(now - period * DAY_MS).toISOString();

        const current = newTally();
        const previous = newTally();
        const firstSeen = new Map();
        const activeDays = new Map();

        await this.events.scan(
            (event) => {
                const tally = event.at >= half ? current : previous;
                countOverview(tally, event, event.at >= half);
                noteActivity(event, firstSeen, activeDays);
            },
            { since },
        );

        const users = await this.users.list();

        return {
            days: period,
            series: dailySeries(current, period, now),
            totals: summarize(current),
            previous: summarize(previous),
            heatmap: current.heatmap,
            modes: current.modes,
            factions: current.factions,
            retention: retentionOf(firstSeen, activeDays, now),
            accounts: users.length,
            admins: users.filter((user) => user.role === 'admin').length,
            banned: users.filter((user) => user.banned).length,
        };
    }

    /**
     * Équilibrage : pour chaque peuple, parties et victoires (côté joueur), contre l'ordinateur et en ligne ;
     * matrice des affrontements peuple × peuple adverse ; durée des parties et façons de finir.
     *
     * @param {unknown} days
     */
    async balance(days) {
        const period = periodOf(days);
        const since = new Date(Date.now() - period * DAY_MS).toISOString();
        const factions = {};
        const matchups = {};
        const turns = {};
        const reasons = {};
        const heroes = {};

        await this.events.scan(
            (event) => {
                if (event.type !== 'game' || !event.faction) {
                    return;
                }

                const win = event.result === 'victoire';
                const mode = modeOf(event);

                addResult((factions[event.faction] ??= {}), mode, win);
                const matchup = ((matchups[event.faction] ??= {})[event.oppFaction ?? '?'] ??= { games: 0, wins: 0 });
                matchup.games++;
                matchup.wins += win ? 1 : 0;
                if (event.hero) {
                    addResult((heroes[event.hero] ??= { faction: event.faction }), 'all', win);
                }

                const length = Math.min(30, Number(event.turns) || 0);
                turns[length] = (turns[length] ?? 0) + 1;
                reasons[event.reason || '—'] = (reasons[event.reason || '—'] ?? 0) + 1;
            },
            { since },
        );

        return { days: period, factions, matchups, turns, reasons, heroes };
    }

    /**
     * Économie : gemmes en circulation et leur répartition, flux jour par jour (gagnées / dépensées),
     * packs par type, plus gros dépensiers de la période.
     *
     * @param {unknown} days
     */
    async economy(days) {
        const period = periodOf(days);
        const now = Date.now();
        const since = new Date(now - period * DAY_MS).toISOString();
        const flows = {};
        const packs = {};
        const spenders = {};
        const sources = { parties: 0, quêtes: 0, reventes: 0 };

        await this.events.scan(
            (event) => countEconomy(event, { flows, packs, spenders, sources }),
            { since },
        );

        const wallets = (await this.users.list()).map((user) => readWallet(user.save)).filter(Boolean);

        return {
            days: period,
            flows: dayKeys(period, now).map((day) => ({ day, earned: 0, spent: 0, ...flows[day] })),
            packs,
            sources,
            spenders: topOf(spenders, 10),
            circulation: wallets.reduce((sum, wallet) => sum + (wallet.gems || 0), 0),
            wallets: wallets.length,
            distribution: gemDistribution(wallets),
            collections: collectionSizes(wallets),
        };
    }
}

// ---------- vue d'ensemble ----------

/** Compteurs d'une période. */
function newTally() {
    return {
        perDay: {},
        types: {},
        active: new Set(),
        heatmap: Array.from({ length: 7 }, () => Array(24).fill(0)),
        modes: {},
        factions: {},
        gemsSpent: 0,
        gemsEarned: 0,
    };
}

/**
 * Ajoute un événement aux compteurs d'une période.
 *
 * @param {ReturnType<typeof newTally>} tally
 * @param {object} event
 * @param {boolean} detailed  période affichée : on garde aussi le détail par jour et par heure
 */
function countOverview(tally, event, detailed) {
    const when = parisTime(event.at);
    const day = (tally.perDay[when.day] ??= { active: new Set(), games: 0, signups: 0, packs: 0, gems: 0, online: 0 });

    tally.types[event.type] = (tally.types[event.type] ?? 0) + 1;

    if (event.pseudo && ACTIVITY_TYPES.has(event.type)) {
        tally.active.add(pseudoKey(event.pseudo));
        day.active.add(pseudoKey(event.pseudo));
        if (detailed) {
            tally.heatmap[when.weekday][when.hour]++;
        }
    }

    if (event.type === 'register' || event.type === 'guest') {
        day.signups++;
    } else if (event.type === 'game') {
        day.games++;
        if (event.mode === 'en ligne') {
            day.online++;
        }
        tally.modes[modeOf(event)] = (tally.modes[modeOf(event)] ?? 0) + 1;
        if (event.faction) {
            tally.factions[event.faction] = (tally.factions[event.faction] ?? 0) + 1;
        }
    } else if (event.type === 'pack') {
        day.packs++;
    }

    const spent = gemsSpent(event);
    day.gems += spent;
    tally.gemsSpent += spent;
    tally.gemsEarned += gemsEarned(event).amount;
}

/** Totaux d'une période (pour les tuiles et leur comparaison). */
function summarize(tally) {
    const types = tally.types;

    return {
        active: tally.active.size,
        signups: (types.register ?? 0) + (types.guest ?? 0),
        logins: (types.login ?? 0) + (types.session ?? 0),
        games: types.game ?? 0,
        packs: types.pack ?? 0,
        gemsSpent: tally.gemsSpent,
        gemsEarned: tally.gemsEarned,
        failedLogins: types.login_fail ?? 0,
    };
}

/** Série jour par jour de la période (jours sans événement compris). */
function dailySeries(tally, period, now) {
    return dayKeys(period, now).map((day) => {
        const entry = tally.perDay[day];

        return {
            day,
            active: entry?.active.size ?? 0,
            games: entry?.games ?? 0,
            online: entry?.online ?? 0,
            signups: entry?.signups ?? 0,
            packs: entry?.packs ?? 0,
            gems: entry?.gems ?? 0,
        };
    });
}

/**
 * Note le premier jour vu et les jours d'activité de chaque joueur (pour la rétention).
 *
 * @param {object} event
 * @param {Map<string, string>} firstSeen   pseudo → jour d'inscription
 * @param {Map<string, Set<string>>} activeDays
 */
function noteActivity(event, firstSeen, activeDays) {
    if (!event.pseudo || !ACTIVITY_TYPES.has(event.type)) {
        return;
    }

    const key = pseudoKey(event.pseudo);
    const day = parisTime(event.at).day;

    if (event.type === 'register' || event.type === 'guest') {
        firstSeen.set(key, day);
    }
    if (!activeDays.has(key)) {
        activeDays.set(key, new Set());
    }
    activeDays.get(key).add(day);
}

/**
 * Rétention des nouveaux joueurs : part revenue le lendemain (J+1) et dans la semaine (J+1 à J+7).
 * Seuls comptent les joueurs inscrits assez tôt pour que la fenêtre soit écoulée.
 */
function retentionOf(firstSeen, activeDays, now) {
    const today = parisTime(new Date(now).toISOString()).day;
    const result = { d1: { cohort: 0, back: 0 }, d7: { cohort: 0, back: 0 } };

    for (const [key, first] of firstSeen) {
        const days = activeDays.get(key) ?? new Set();
        const after = (n) => shiftDay(first, n);

        if (after(1) < today) {
            result.d1.cohort++;
            result.d1.back += days.has(after(1)) ? 1 : 0;
        }
        if (after(7) < today) {
            result.d7.cohort++;
            result.d7.back += [1, 2, 3, 4, 5, 6, 7].some((n) => days.has(after(n))) ? 1 : 0;
        }
    }

    return result;
}

// ---------- équilibrage ----------

/**
 * Mode de jeu d'une partie : en ligne, campagne, histoire, défi ou partie libre contre l'ordinateur.
 *
 * @param {object} event
 */
function modeOf(event) {
    if (event.mode === 'en ligne') {
        return 'en ligne';
    }
    if (event.challenge) {
        return 'défi';
    }
    if (event.story) {
        return 'histoire';
    }

    return event.campaign ? 'campagne' : 'libre';
}

/**
 * Ajoute un résultat à un bilan { [mode]: { games, wins } } (et au total « all »).
 *
 * @param {object} entry
 * @param {string} mode
 * @param {boolean} win
 */
function addResult(entry, mode, win) {
    for (const key of new Set(['all', mode])) {
        const slot = (entry[key] ??= { games: 0, wins: 0 });
        slot.games++;
        slot.wins += win ? 1 : 0;
    }
}

// ---------- économie ----------

/** Gemmes dépensées par un événement (packs achetés, hors cadeau du jour). */
function gemsSpent(event) {
    return event.type === 'pack' && !event.daily ? Number(event.price) || 0 : 0;
}

/** Gemmes gagnées par un événement, et leur source. */
function gemsEarned(event) {
    if (event.type === 'game') {
        return { amount: Number(event.gems) || 0, source: 'parties' };
    }
    if (event.type === 'quest') {
        return { amount: Number(event.gems) || 0, source: 'quêtes' };
    }
    if (event.type === 'sell') {
        return { amount: Number(event.price) || 0, source: 'reventes' };
    }

    return { amount: 0, source: null };
}

/** Ajoute un événement aux compteurs de l'économie. */
function countEconomy(event, { flows, packs, spenders, sources }) {
    const day = parisTime(event.at).day;
    const spent = gemsSpent(event);
    const earned = gemsEarned(event);

    if (spent || earned.amount) {
        const flow = (flows[day] ??= { earned: 0, spent: 0 });
        flow.spent += spent;
        flow.earned += earned.amount;
    }
    if (earned.source) {
        sources[earned.source] += earned.amount;
    }
    if (spent && event.pseudo) {
        spenders[event.pseudo] = (spenders[event.pseudo] ?? 0) + spent;
    }
    if (event.type === 'pack') {
        const kind = event.daily ? 'cadeau du jour' : event.kind || '?';
        packs[kind] = (packs[kind] ?? 0) + 1;
    }
}

/** Les `n` plus grandes valeurs d'un objet { nom: nombre }. */
function topOf(values, n) {
    return Object.entries(values)
        .sort((a, b) => b[1] - a[1])
        .slice(0, n)
        .map(([pseudo, value]) => ({ pseudo, value }));
}

/** Nombre de joueurs par tranche de solde de gemmes. */
function gemDistribution(wallets) {
    const buckets = GEM_BUCKETS.map((min, i) => ({ min, max: GEM_BUCKETS[i + 1] ?? null, players: 0 }));

    for (const wallet of wallets) {
        const index = GEM_BUCKETS.findLastIndex((min) => (wallet.gems || 0) >= min);
        buckets[Math.max(0, index)].players++;
    }

    return buckets;
}

/** Nombre de cartes différentes possédées par joueur, en tranches de 50. */
function collectionSizes(wallets) {
    const sizes = {};

    for (const wallet of wallets) {
        const distinct = Object.values(wallet.owned ?? {}).filter((count) => count > 0).length;
        const bucket = Math.floor(distinct / 50) * 50;
        sizes[bucket] = (sizes[bucket] ?? 0) + 1;
    }

    return sizes;
}

// ---------- dates ----------

/** Durée de période demandée, ramenée à une valeur permise (30 jours par défaut). */
function periodOf(days) {
    const value = Number(days);

    return PERIODS.includes(value) ? value : 30;
}

/** Jour, jour de la semaine et heure d'une date ISO, à l'heure de Paris. */
function parisTime(iso) {
    const parts = Object.fromEntries(PARIS.formatToParts(new Date(iso)).map((part) => [part.type, part.value]));

    return {
        day: `${parts.year}-${parts.month}-${parts.day}`,
        weekday: WEEKDAYS[parts.weekday] ?? 0,
        hour: Number(parts.hour) % 24,
    };
}

/** Les `period` derniers jours (heure de Paris), du plus ancien à aujourd'hui. */
function dayKeys(period, now) {
    return Array.from({ length: period }, (_, i) => parisTime(new Date(now - (period - 1 - i) * DAY_MS).toISOString()).day);
}

/** Jour décalé de `n` jours (AAAA-MM-JJ). */
function shiftDay(day, n) {
    return new Date(Date.parse(`${day}T12:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
}
