// Journal des événements : un fichier JSONL par mois dans DATA_DIR/logs.
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { keyOf } from '../../domain/pseudo.mjs';

/**
 * Écrit un événement dans le journal mensuel.
 * @param {string} directory Répertoire du journal.
 * @param {string} type Type de l'événement.
 * @param {string} pseudo Pseudo associé.
 * @param {object} details Détails supplémentaires.
 * @returns {void} Aucun résultat.
 */
function logEvent(directory, type, pseudo, details = {}) {
    const at = new Date().toISOString();
    const line = JSON.stringify({ at, type, pseudo, ...details });

    try {
        appendFileSync(path.join(directory, `${at.slice(0, 7)}.jsonl`), `${line}\n`);
    } catch (error) {
        console.error('journal :', error?.message ?? error);
    }
}

/**
 * Indique si un nom désigne un journal mensuel.
 * @param {string} filename Nom du fichier.
 * @returns {boolean} Vrai pour un fichier mensuel.
 */
function isMonth(filename) {
    return /^\d{4}-\d{2}\.jsonl$/.test(filename);
}

/**
 * Liste les journaux mensuels du plus récent au plus ancien.
 * @param {string} directory Répertoire du journal.
 * @returns {string[]} Noms des fichiers.
 */
function months(directory) {
    return existsSync(directory) ? readdirSync(directory).filter(isMonth).sort().reverse() : [];
}

/**
 * Parcourt les événements du plus récent au plus ancien.
 * @param {string} directory Répertoire du journal.
 * @param {Function} visit Fonction renvoyant false pour arrêter.
 * @returns {void} Aucun résultat.
 */
function scan(directory, visit) {
    for (const filename of months(directory)) {
        const lines = readFileSync(path.join(directory, filename), 'utf8').split('\n');

        for (let index = lines.length - 1; index >= 0; index--) {
            if (!lines[index]) continue;
            let event;
            try {
                event = JSON.parse(lines[index]);
            } catch {
                continue;
            }
            if (visit(event) === false) return;
        }
    }
}

/**
 * Ajoute un événement correspondant à une page et à son total.
 * @param {object} state État et filtres de la recherche.
 * @param {object} event Événement examiné.
 * @returns {void} Aucun résultat.
 */
function collectEvent(state, event) {
    if (state.key && String(event.pseudo ?? '').toLowerCase() !== state.key) return;
    if (state.types && !state.types.includes(event.type)) return;

    if (state.total >= state.offset && state.events.length < state.limit) state.events.push(event);
    state.total++;
}

/**
 * Lit une page d'événements et son nombre total.
 * @param {string} directory Répertoire du journal.
 * @param {object} options Filtres et pagination.
 * @returns {object} Événements et nombre total.
 */
function readEvents(directory, { pseudo, types, offset = 0, limit = 10 } = {}) {
    const state = { key: pseudo ? keyOf(pseudo) : null, types, offset, limit, events: [], total: 0 };
    scan(directory, collectEvent.bind(null, state));

    return { events: state.events, total: state.total };
}

/**
 * Cumule les données d'un événement pour un joueur.
 * @param {object} state État du bilan.
 * @param {object} event Événement examiné.
 * @returns {void} Aucun résultat.
 */
function collectPlayerTotal(state, event) {
    if (String(event.pseudo ?? '').toLowerCase() !== state.key) return;

    state.byType[event.type] = (state.byType[event.type] ?? 0) + 1;
    if (event.type === 'pack') state.spent += Number(event.price) || 0;
    if (event.type === 'game') {
        if (event.result in state.games) state.games[event.result]++;
        if (event.mode === 'en ligne') state.games.online++;
    }
}

/**
 * Calcule le bilan d'un joueur sur tout le journal.
 * @param {string} directory Répertoire du journal.
 * @param {string} pseudo Pseudo du joueur.
 * @returns {object} Compteurs, dépenses et résultats.
 */
function playerTotals(directory, pseudo) {
    const state = {
        key: pseudo ? keyOf(pseudo) : null,
        byType: {},
        games: { victoire: 0, défaite: 0, égalité: 0, online: 0 },
        spent: 0,
    };
    scan(directory, collectPlayerTotal.bind(null, state));

    return { byType: state.byType, spent: state.spent, games: state.games };
}

/**
 * Cumule un événement dans les statistiques récentes.
 * @param {object} state État des statistiques.
 * @param {object} event Événement examiné.
 * @returns {void} Aucun résultat.
 */
function collectStats(state, event) {
    if (event.at < state.since) return;

    const day = event.at.slice(0, 10);
    state.perDay[day] ??= {};
    state.perDay[day][event.type] = (state.perDay[day][event.type] ?? 0) + 1;
    state.totals[event.type] = (state.totals[event.type] ?? 0) + 1;
    if (event.pseudo && ['login', 'session', 'game', 'pack', 'register'].includes(event.type)) {
        state.active.add(String(event.pseudo).toLowerCase());
    }
}

/**
 * Lit les événements récents d'un fichier dans leur ordre d'écriture.
 * @param {string} filename Chemin du fichier.
 * @param {object} state État des statistiques.
 * @returns {void} Aucun résultat.
 */
function collectStatsFile(filename, state) {
    for (const line of readFileSync(filename, 'utf8').split('\n')) {
        if (!line) continue;
        let event;
        try {
            event = JSON.parse(line);
        } catch {
            continue;
        }
        collectStats(state, event);
    }
}

/**
 * Calcule les compteurs des derniers jours.
 * @param {string} directory Répertoire du journal.
 * @param {number} days Nombre de jours.
 * @returns {object} Compteurs par jour et joueurs actifs.
 */
function stats(directory, days = 14) {
    const since = new Date(Date.now() - days * 86400_000).toISOString();
    const state = { since, perDay: {}, active: new Set(), totals: {} };

    for (const filename of months(directory)) {
        if (filename.slice(0, 7) < since.slice(0, 7)) break;
        collectStatsFile(path.join(directory, filename), state);
    }
    return { since, perDay: state.perDay, totals: state.totals, active: state.active.size };
}

/**
 * Retient les parties d'un joueur.
 * @param {object} state Pseudo normalisé et liste de parties.
 * @param {object} event Événement examiné.
 * @returns {void} Aucun résultat.
 */
function collectPlayerGame(state, event) {
    if (event.type === 'game' && String(event.pseudo ?? '').toLowerCase() === state.key) {
        state.list.push(event);
    }
}

/**
 * Ajoute une victoire aux compteurs du profil.
 * @param {object} result Compteurs du profil.
 * @param {object} event Partie gagnée.
 * @param {number} streak Série en cours.
 * @returns {number} Nouvelle série.
 */
function collectWin(result, event, streak) {
    result.wins++;
    streak++;
    result.bestStreak = Math.max(result.bestStreak, streak);
    if (event.mode === 'en ligne') result.onlineWins++;
    if (event.faction) result.factionWins[event.faction] = (result.factionWins[event.faction] ?? 0) + 1;
    if (event.hero) result.heroWins[event.hero] = (result.heroWins[event.hero] ?? 0) + 1;
    if (Number(event.turns) <= 6 && event.reason === 'cœur') result.fastWins++;
    return streak;
}

/**
 * Calcule les statistiques de parties d'un joueur.
 * @param {string} directory Répertoire du journal.
 * @param {string} pseudo Pseudo du joueur.
 * @returns {object} Compteurs du profil.
 */
function playerGameStats(directory, pseudo) {
    const state = { key: pseudo ? keyOf(pseudo) : null, list: [] };
    scan(directory, collectPlayerGame.bind(null, state));
    const result = {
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

    for (const event of state.list.reverse()) {
        result.games++;
        if (event.result === 'victoire') {
            streak = collectWin(result, event, streak);
        } else {
            if (event.result === 'défaite') result.losses++;
            streak = 0;
        }
    }
    return result;
}

/**
 * Cumule une partie de campagne par héros adverse.
 * @param {object} byHero Bilans par héros.
 * @param {object} event Événement examiné.
 * @returns {void} Aucun résultat.
 */
function collectCampaign(byHero, event) {
    if (event.type !== 'game' || !event.campaign || !event.oppHero) return;

    const hero = (byHero[event.oppHero] ??= {
        hero: event.oppHero,
        faction: event.oppFaction,
        played: 0,
        wins: 0,
        losses: 0,
        draws: 0,
        players: new Set(),
        last: event.at,
    });
    hero.played++;
    if (event.result === 'victoire') hero.wins++;
    else if (event.result === 'défaite') hero.losses++;
    else hero.draws++;
    if (event.pseudo) hero.players.add(String(event.pseudo).toLowerCase());
}

/**
 * Remplace l'ensemble des joueurs par son effectif.
 * @param {object} entry Bilan avec ensemble de joueurs.
 * @returns {object} Bilan avec nombre de joueurs.
 */
function countPlayers(entry) {
    return { ...entry, players: entry.players.size };
}

/**
 * Calcule les bilans de campagne par héros adverse.
 * @param {string} directory Répertoire du journal.
 * @returns {object[]} Bilans de campagne.
 */
function campaignStats(directory) {
    const byHero = {};
    scan(directory, collectCampaign.bind(null, byHero));

    return Object.values(byHero).map(countPlayers);
}

/**
 * Cumule une partie de défi par identifiant.
 * @param {object} byChallenge Bilans par défi.
 * @param {object} event Événement examiné.
 * @returns {void} Aucun résultat.
 */
function collectChallenge(byChallenge, event) {
    if (event.type !== 'game' || !event.challenge) return;

    const challenge = (byChallenge[event.challenge] ??= {
        id: event.challenge,
        played: 0,
        wins: 0,
        losses: 0,
        draws: 0,
        players: new Set(),
        winners: new Set(),
        last: event.at,
    });
    challenge.played++;
    if (event.result === 'victoire') {
        challenge.wins++;
        if (event.pseudo) challenge.winners.add(String(event.pseudo).toLowerCase());
    } else if (event.result === 'défaite') challenge.losses++;
    else challenge.draws++;
    if (event.pseudo) challenge.players.add(String(event.pseudo).toLowerCase());
}

/**
 * Remplace les ensembles de joueurs et gagnants par leurs effectifs.
 * @param {object} entry Bilan du défi.
 * @returns {object} Bilan avec effectifs.
 */
function countChallengePlayers(entry) {
    return { ...entry, players: entry.players.size, winners: entry.winners.size };
}

/**
 * Calcule les bilans de chaque défi.
 * @param {string} directory Répertoire du journal.
 * @returns {object[]} Bilans des défis.
 */
function challengeStats(directory) {
    const byChallenge = {};
    scan(directory, collectChallenge.bind(null, byChallenge));

    return Object.values(byChallenge).map(countChallengePlayers);
}

/**
 * Lit les événements d'un type dans l'ordre d'écriture d'un fichier.
 * @param {string} filename Chemin du fichier.
 * @param {string} type Type recherché.
 * @param {object[]} events Liste à compléter.
 * @returns {void} Aucun résultat.
 */
function collectEventsFile(filename, type, events) {
    for (const line of readFileSync(filename, 'utf8').split('\n')) {
        if (!line) continue;
        try {
            const event = JSON.parse(line);
            if (event.type === type) events.push(event);
        } catch {
            /* ligne abîmée */
        }
    }
}

/**
 * Lit les événements d'un type du plus ancien au plus récent.
 * @param {string} directory Répertoire du journal.
 * @param {string} type Type recherché.
 * @returns {object[]} Événements correspondants.
 */
function eventsAsc(directory, type) {
    const events = [];
    for (const filename of months(directory).reverse()) {
        collectEventsFile(path.join(directory, filename), type, events);
    }
    return events;
}

/**
 * Crée le dépôt du journal et prépare son répertoire.
 * @param {string} dataDir Répertoire des données.
 * @returns {object} Méthodes du dépôt.
 */
export function createEventRepo(dataDir) {
    const directory = path.join(dataDir, 'logs');
    mkdirSync(directory, { recursive: true });

    return {
        log: logEvent.bind(null, directory),
        query: readEvents.bind(null, directory),
        playerTotals: playerTotals.bind(null, directory),
        playerGameStats: playerGameStats.bind(null, directory),
        stats: stats.bind(null, directory),
        campaignStats: campaignStats.bind(null, directory),
        challengeStats: challengeStats.bind(null, directory),
        eventsAsc: eventsAsc.bind(null, directory),
    };
}
