// Journal des événements (connexions, parties, boutique, actions d'admin) : une ligne JSON par événement,
// un fichier par mois dans DATA_DIR/logs/AAAA-MM.jsonl. Lecture pour l'espace admin, du plus récent au plus ancien.
//   { at: ISO, type, pseudo, ...détails }
// Types : register, login, login_fail, session (reprise d'une session au lancement), logout,
//         email / email_ok (adresse changée / confirmée), mail / mail_fail (code envoyé ou non), forgot, recover,
//         game (partie finie), pack (pack acheté), sell (carte revendue), admin (action d'un admin sur un compte).

import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { keyOf } from '../../domain/pseudo.mjs';

export function createEventRepo(dataDir) {
    const DIR = path.join(dataDir, 'logs');
    mkdirSync(DIR, { recursive: true });

    function logEvent(type, pseudo, details = {}) {
        const at = new Date().toISOString();
        const line = JSON.stringify({ at, type, pseudo, ...details });
        try {
            appendFileSync(path.join(DIR, `${at.slice(0, 7)}.jsonl`), `${line}\n`);
        } catch (e) {
            console.error('journal :', e?.message ?? e);
        }
    }

    /** Fichiers mensuels, le plus récent d'abord. */
    const months = () =>
        existsSync(DIR)
            ? readdirSync(DIR)
                  .filter((f) => /^\d{4}-\d{2}\.jsonl$/.test(f))
                  .sort()
                  .reverse()
            : [];

    /** Parcourt les événements du plus récent au plus ancien ; `fn` renvoie false pour arrêter. */
    function scan(fn) {
        for (const f of months()) {
            const lines = readFileSync(path.join(DIR, f), 'utf8').split('\n');
            for (let i = lines.length - 1; i >= 0; i--) {
                if (!lines[i]) continue;
                let e;
                try {
                    e = JSON.parse(lines[i]);
                } catch {
                    continue;
                }
                if (fn(e) === false) return;
            }
        }
    }

    /**
     * Une page d'événements filtrés, du plus récent au plus ancien, et le nombre total qui correspondent.
     * @param {{ pseudo?: string, types?: string[], offset?: number, limit?: number }} q  pseudo : comparé sans la casse.
     */
    function readEvents({ pseudo, types, offset = 0, limit = 10 } = {}) {
        const key = pseudo ? keyOf(pseudo) : null;
        const events = [];
        let total = 0;
        scan((e) => {
            if (key && String(e.pseudo ?? '').toLowerCase() !== key) return;
            if (types && !types.includes(e.type)) return;
            if (total >= offset && events.length < limit) events.push(e);
            total++;
        });
        return { events, total };
    }

    /** Bilan d'un joueur sur tout le journal : nombre d'événements par type, gemmes dépensées, résultats des parties. */
    function playerTotals(pseudo) {
        const key = pseudo ? keyOf(pseudo) : null;
        const byType = {},
            games = { victoire: 0, défaite: 0, égalité: 0, online: 0 };
        let spent = 0;
        scan((e) => {
            if (String(e.pseudo ?? '').toLowerCase() !== key) return;
            byType[e.type] = (byType[e.type] ?? 0) + 1;
            if (e.type === 'pack') spent += Number(e.price) || 0;
            if (e.type === 'game') {
                if (e.result in games) games[e.result]++;
                if (e.mode === 'en ligne') games.online++;
            }
        });
        return { byType, spent, games };
    }

    /** Compteurs sur les `days` derniers jours : événements par type et par jour, joueurs actifs. */
    function stats(days = 14) {
        const since = new Date(Date.now() - days * 86400_000).toISOString();
        const perDay = {},
            active = new Set(),
            totals = {};
        for (const f of months()) {
            if (f.slice(0, 7) < since.slice(0, 7)) break;
            for (const line of readFileSync(path.join(DIR, f), 'utf8').split('\n')) {
                if (!line) continue;
                let e;
                try {
                    e = JSON.parse(line);
                } catch {
                    continue;
                }
                if (e.at < since) continue;
                const d = e.at.slice(0, 10);
                perDay[d] ??= {};
                perDay[d][e.type] = (perDay[d][e.type] ?? 0) + 1;
                totals[e.type] = (totals[e.type] ?? 0) + 1;
                if (e.pseudo && ['login', 'session', 'game', 'pack', 'register'].includes(e.type))
                    active.add(String(e.pseudo).toLowerCase());
            }
        }
        return { since, perDay, totals, active: active.size };
    }

    /** Compteurs de parties d'un joueur tirés du journal (toutes ses parties déclarées ou jouées en ligne), pour son
     *  profil : parties, victoires, défaites, en ligne, série record, victoires par faction et par héros, victoires éclair. */
    function playerGameStats(pseudo) {
        const key = pseudo ? keyOf(pseudo) : null,
            list = [];
        scan((e) => {
            if (e.type === 'game' && String(e.pseudo ?? '').toLowerCase() === key) list.push(e);
        });
        const s = {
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
        for (const e of list.reverse()) {
            // du plus ancien au plus récent (séries)
            s.games++;
            if (e.result === 'victoire') {
                s.wins++;
                streak++;
                s.bestStreak = Math.max(s.bestStreak, streak);
                if (e.mode === 'en ligne') s.onlineWins++;
                if (e.faction) s.factionWins[e.faction] = (s.factionWins[e.faction] ?? 0) + 1;
                if (e.hero) s.heroWins[e.hero] = (s.heroWins[e.hero] ?? 0) + 1;
                if (Number(e.turns) <= 6 && e.reason === 'cœur') s.fastWins++;
            } else {
                if (e.result === 'défaite') s.losses++;
                streak = 0;
            }
        }
        return s;
    }

    /** Campagne : parties contre chaque héros (adversaire) sur tout le journal — jouées, gagnées / perdues par le joueur,
     *  joueurs distincts, dernière partie. */
    function campaignStats() {
        const by = {};
        scan((e) => {
            if (e.type !== 'game' || !e.campaign || !e.oppHero) return;
            const h = (by[e.oppHero] ??= {
                hero: e.oppHero,
                faction: e.oppFaction,
                played: 0,
                wins: 0,
                losses: 0,
                draws: 0,
                players: new Set(),
                last: e.at,
            });
            h.played++;
            if (e.result === 'victoire') h.wins++;
            else if (e.result === 'défaite') h.losses++;
            else h.draws++;
            if (e.pseudo) h.players.add(String(e.pseudo).toLowerCase());
        });
        return Object.values(by).map((h) => ({ ...h, players: h.players.size }));
    }

    /** Mode Défi : bilan par défi (id de src/challenges.ts), sur tout le journal. */
    function challengeStats() {
        const by = {};
        scan((e) => {
            if (e.type !== 'game' || !e.challenge) return;
            const h = (by[e.challenge] ??= {
                id: e.challenge,
                played: 0,
                wins: 0,
                losses: 0,
                draws: 0,
                players: new Set(),
                winners: new Set(),
                last: e.at,
            });
            h.played++;
            if (e.result === 'victoire') {
                h.wins++;
                if (e.pseudo) h.winners.add(String(e.pseudo).toLowerCase());
            } else if (e.result === 'défaite') h.losses++;
            else h.draws++;
            if (e.pseudo) h.players.add(String(e.pseudo).toLowerCase());
        });
        return Object.values(by).map((h) => ({ ...h, players: h.players.size, winners: h.winners.size }));
    }

    /** Tous les événements d'un type, du plus ancien au plus récent (migrations). */
    function eventsAsc(type) {
        const out = [];
        for (const f of months().reverse()) {
            for (const l of readFileSync(path.join(DIR, f), 'utf8').split('\n')) {
                if (!l) continue;
                try {
                    const e = JSON.parse(l);
                    if (e.type === type) out.push(e);
                } catch {
                    /* ligne abîmée */
                }
            }
        }
        return out;
    }

    return {
        log: logEvent,
        query: readEvents,
        playerTotals,
        playerGameStats,
        stats,
        campaignStats,
        challengeStats,
        eventsAsc,
    };
}
