// Test des parties contre l'ordinateur jouées sur le serveur :
//   1. une partie entière contre la vraie IA : chaque coup de l'ordinateur est rejoué par le moteur local sans erreur ;
//   2. avec BOT_AI=pass (l'ordinateur passe son tour), le joueur gagne : le serveur paie lui-même la victoire ;
//   3. les récompenses ne se demandent plus : « j'ai gagné » envoyé au serveur est refusé ;
//   4. adversaires verrouillés refusés (boss final, 2e défi, 2e chapitre d'histoire).
//   node server/test/bot-game.mjs   → code de sortie 1 si une vérification échoue

import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { greedyAgent } from '../../src/agents.ts';
import { applyAction, HIDDEN_CARD, mulberry32 } from '../../src/engine.ts';
import { BOT_WIN_GEMS, STARTER_GEMS } from '../../src/economy.ts';
import { HEROES_OF } from '../../src/heroes.ts';
import { randomDeck } from '../../src/sim.ts';
import { starterDeck } from './starter-deck.mjs';
import { addCounts, afterMove, beforeMove, endTally, noCounts } from '../../src/game/game-tally.ts';
import { applyReveal } from '../../src/hidden.ts';
import { applyGame, dayKeyAt, refreshDay, weekKeyAt } from '../../src/game/quest-book.ts';
import { EconomyService } from '../services/economy-service.mjs';

/** Deck humain d'un compte neuf (tiré parmi les cartes de départ, comme le fait le jeu), et son héros. */
const DECK = { cards: starterDeck('humains', 3), hero: HEROES_OF('humains')[0].id };

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');

let failures = 0;
let ipCounter = 0;

/**
 * Affiche le résultat d'une vérification et compte les échecs.
 *
 * @param {string} label
 * @param {boolean} passed
 * @param {string} detail
 */
function check(label, passed, detail) {
    console.log(`${passed ? 'OK  ' : 'ÉCHEC'} ${label} — ${detail}`);

    if (!passed) {
        failures++;
    }
}

/**
 * Lance un serveur sur un dossier vide ; renvoie de quoi l'appeler et l'arrêter.
 *
 * @param {Record<string, string>} env
 */
async function startServer(env = {}) {
    const data = mkdtempSync(path.join(tmpdir(), 'crepuscule-ordinateur-'));
    const port = 20000 + Math.floor(Math.random() * 20000);
    const base = `http://127.0.0.1:${port}`;
    const server = spawn(process.execPath, [path.join(ROOT, 'server/index.mjs')], {
        env: {
            ...process.env,
            ...env,
            DATA_DIR: data,
            PORT: String(port),
            IP: '127.0.0.1',
            SMTP_USER: '',
            SMTP_PASSWORD: '',
        },
        stdio: process.env.TEST_VERBOSE ? 'inherit' : 'ignore',
    });

    /** Appelle l'API (une adresse IP différente par appel : la limite d'essais ne gêne pas le test). */
    const call = async (method, route, body, token) => {
        ipCounter++;
        const response = await fetch(`${base}/api/${route}`, {
            method,
            headers: {
                'Content-Type': 'application/json',
                'X-Forwarded-For': `10.2.${(ipCounter >> 8) & 255}.${ipCounter & 255}`,
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: body === undefined ? undefined : JSON.stringify(body),
        });

        return { status: response.status, data: await response.json().catch(() => null) };
    };

    for (let attempt = 0; ; attempt++) {
        if (
            await fetch(`${base}/api/ping`).then(
                (r) => r.ok,
                () => false,
            )
        ) {
            break;
        }
        if (attempt > 100) {
            throw new Error('le serveur ne répond pas');
        }
        await new Promise((resolve) => setTimeout(resolve, 100));
    }

    const stop = () => {
        server.kill();
        rmSync(data, { recursive: true, force: true });
    };

    return { call, stop };
}

/** Crée un compte et renvoie son jeton. */
async function register(call, pseudo) {
    const { data } = await call('POST', 'register', {
        pseudo,
        email: `${pseudo.toLowerCase()}@test.fr`,
        mdp: 'secret123',
    });

    return data.token;
}

/** Gemmes du compte (lues dans sa sauvegarde). */
async function gemsOf(call, token) {
    const { data } = await call('GET', 'save', undefined, token);

    const collection = data.save?.['crepuscule.collection'];

    return collection ? JSON.parse(collection).gems : STARTER_GEMS;
}

/** Fuites de cartes cachées relevées pendant les parties (main ou pioche adverse visibles). */
const leaks = [];

/** Ce que les deux joueurs voient de la partie : plateaux, Cœurs, défausses, tailles des mains et pioches. */
function publicPart(g) {
    return JSON.stringify(
        g.players.map((p) => [p.heart, p.board, p.grave ?? [], p.hand.length, p.deck.length, p.mana]),
    );
}

/**
 * Joue une partie entière contre l'ordinateur : le joueur joue l'IA gloutonne sur sa copie de la partie, envoie ses
 * coups, et rejoue ceux de l'ordinateur reçus par l'attente longue.
 *
 * @returns {Promise<{ view: object, botMoves: number, errors: string[] }>}
 */
async function playWholeGame(call, token, start) {
    const deck = DECK;
    const created = await call('POST', 'room/bot', { deck: deck.cards, hero: deck.hero, ...start }, token);
    if (created.status !== 200) {
        return { view: created.data, botMoves: 0, errors: [`création refusée (${created.status})`] };
    }

    const code = created.data.code;
    await call('POST', `room/mulligan?code=${code}`, { idx: [] }, token);

    // comme le jeu : la vue sans les cartes cachées, chaque coup rejoué avec ce qu'il dévoile, puis recalage
    let { data: view } = await call('GET', `room/state?code=${code}&v=0&e=-1`, undefined, token);
    const g = view.state;
    const me = view.seat;
    const rng = mulberry32(1);
    const errors = [];
    let seen = view.version;
    let botMoves = 0;
    let desyncs = 0;
    const allMoves = [];
    /** Compteurs des quêtes, coup par coup, comme le jeu les compte. */
    const counts = noCounts();

    /** Rejoue un coup sur la vue locale (cartes dévoilées posées d'abord) et compte sa progression. */
    const play = (action, reveal) => {
        applyReveal(g, me, reveal);
        const before = beforeMove(g, me, action);
        applyAction(g, action);
        addCounts(counts, afterMove(g, me, before));
    };

    /** Rejoue les coups reçus depuis la dernière fois. */
    const replay = (actions) => {
        for (const { seat, action, reveal } of actions) {
            try {
                play(action, reveal);
            } catch (error) {
                errors.push(`coup ${JSON.stringify(action)} : ${error.message}`);
            }
            seen++;
            botMoves += seat !== me ? 1 : 0;
        }
    };

    /** Vérifie que la vue ne montre rien de caché, compare la partie rejouée ici, puis s'y recale. */
    const syncWith = (state) => {
        const foe = state.players[1 - me];
        if (![...foe.hand, ...foe.deck].every((id) => id === HIDDEN_CARD) || foe.deadMarks) {
            leaks.push(`tour ${state.turn} : main ou pioche adverse visible`);
        }
        if (publicPart(g) !== publicPart(state)) {
            desyncs++;
        }
        Object.assign(g, structuredClone(state));
    };

    for (let guard = 0; view.status === 'playing' && guard < 5000; guard++) {
        if (g.active === me && g.winner === null) {
            const action = greedyAgent(g, rng);
            allMoves.push(action);
            const answer = await call('POST', `room/act?code=${code}`, { action, v: seen }, token);

            if (answer.status !== 200) {
                errors.push(`coup refusé : ${JSON.stringify(answer.data)}`);
                break;
            }
            play(action, answer.data.reveal);
            seen++;

            if (g.winner === null && g.active === me) {
                continue;
            }
        }

        ({ data: view } = await call('GET', `room/state?code=${code}&v=${seen}&e=0`, undefined, token));
        replay(view.actions.slice(seen - view.from));
        if (view.state && seen === view.version) {
            syncWith(view.state);
        }
    }

    if (view.winner !== g.winner) {
        errors.push(`vainqueur différent : serveur ${view.winner}, local ${g.winner}`);
    }

    if (view.status === 'playing') {
        const mine = allMoves
            .slice(-6)
            .map((a) => a.type)
            .join(',');
        errors.push(`pas finie : tour ${g.turn}, à ${g.active === me ? 'moi' : 'lui'}, mes derniers coups ${mine}`);
    }

    const tally = { moves: counts, end: endTally(g, me, false), hardOk: true };

    return { view, botMoves, errors, me, tally, desyncs };
}

// ---------- 1. contre la vraie IA ----------

async function againstRealBot() {
    const { call, stop } = await startServer();

    try {
        const token = await register(call, 'Joueur');
        const { view, botMoves, errors, tally, desyncs } = await playWholeGame(call, token, {});

        check(
            'partie entière contre l’IA',
            view.status === 'done' && botMoves > 0 && errors.length === 0,
            `${botMoves} coups de l'ordinateur, fin : ${view.status}${errors.length ? `, ${errors.slice(0, 2).join(' ; ')}` : ''}`,
        );
        check(
            'cartes cachées jamais envoyées',
            leaks.length === 0,
            leaks.length
                ? leaks.slice(0, 2).join(' ; ')
                : `rien de caché visible ; ${desyncs} recalage(s) de la partie rejouée`,
        );

        // quêtes : le serveur a compté la partie comme le jeu, qui ne voit pourtant pas les cartes cachées
        const expected = {};
        const now = Date.now();
        applyGame(expected, tally, dayKeyAt(now, 0), weekKeyAt(now, 0));
        const { data: book } = await call('POST', 'quests', {}, token);
        const progress = (period) => (period?.list ?? []).map((quest) => `${quest.k}:${quest.prog}`).join(' ');
        const same =
            progress(book.wallet?.quests) === progress(expected.quests) &&
            progress(book.wallet?.weekly) === progress(expected.weekly);
        check(
            'quêtes comptées par le serveur',
            same && /:[1-9]/.test(progress(expected.quests)),
            `serveur ${progress(book.wallet?.quests)} — attendu ${progress(expected.quests)}`,
        );

        // une quête pas finie ne se paie pas, même si le jeu prétend le contraire
        const unfinished = book.wallet.quests.list.findIndex((quest) => quest.prog < quest.goal);
        const fake = book.wallet.quests.list[unfinished];
        const cheat = await call(
            'POST',
            'reward',
            {
                kind: 'quest',
                week: false,
                period: book.wallet.quests.day,
                index: unfinished,
                k: fake.k,
                f: fake.f,
                hard: !!fake.hard,
            },
            token,
        );
        check('quête pas finie refusée', cheat.status === 400 || cheat.status === 403, `statut ${cheat.status}`);
    } finally {
        stop();
    }
}

// ---------- 2 à 4. récompenses et verrous ----------

async function rewardsAndLocks() {
    const { call, stop } = await startServer({ BOT_AI: 'pass' });

    try {
        const token = await register(call, 'Gagnant');

        const before = await gemsOf(call, token);
        const libre = await playWholeGame(call, token, {});
        const afterWin = await gemsOf(call, token);
        check(
            'victoire payée par le serveur',
            libre.view.winner === libre.me &&
                libre.view.reward?.gems === BOT_WIN_GEMS &&
                afterWin === before + BOT_WIN_GEMS,
            `${before} → ${afterWin} gemmes, récompense annoncée ${libre.view.reward?.gems}`,
        );

        const asked = await call('POST', 'reward', { kind: 'win' }, token);
        const askedCampaign = await call('POST', 'reward', { kind: 'campaign', hero: 'h_aube' }, token);
        check(
            'victoire demandée par le jeu refusée',
            asked.status === 400 && askedCampaign.status === 400 && (await gemsOf(call, token)) === afterWin,
            `statuts ${asked.status} / ${askedCampaign.status}`,
        );

        const campaign = await playWholeGame(call, token, { campaign: 'h_aube' });
        const again = await playWholeGame(call, token, { campaign: 'h_aube' });
        check(
            'héros de campagne : payé une seule fois',
            campaign.view.reward?.packs?.length > 0 && again.view.winner === again.me && again.view.reward === null,
            `1re : ${JSON.stringify(campaign.view.reward && { ...campaign.view.reward, wallet: undefined })}, 2e : ${JSON.stringify(again.view.reward)}`,
        );

        const deck = DECK;
        const stolen = [...deck.cards.slice(1), 'h_roi']; // légendaire jamais obtenue
        const army = [
            (
                await call(
                    'POST',
                    'room/bot',
                    { deck: randomDeck('humains', mulberry32(9)).cards, hero: deck.hero },
                    token,
                )
            ).status,
            (await call('POST', 'room/bot', { deck: stolen, hero: deck.hero }, token)).status,
            (await call('POST', 'room/bot', { deck: deck.cards, hero: 'h_varn_repenti' }, token)).status,
            (await call('POST', 'room/bot', { deck: deck.cards, hero: 'h_paladin' }, token)).status,
        ];
        check(
            'armée refusée : cartes non possédées, héros caché ou boss',
            army.every((status) => status === 403 || status === 400),
            `statuts ${army.join(', ')}`,
        );

        const locked = [{ campaign: 'x_eclipse' }, { challenge: 'humains_1' }, { campaign: 'nope' }];
        const statuses = [];
        for (const start of locked) {
            statuses.push(
                (await call('POST', 'room/bot', { deck: deck.cards, hero: deck.hero, ...start }, token)).status,
            );
        }
        check(
            'adversaires verrouillés refusés',
            statuses.every((s) => s >= 400),
            `statuts ${statuses.join(', ')}`,
        );
    } finally {
        stop();
    }
}

// ---------- 5. quête accomplie : payée une seule fois ----------

/** Le service d'économie seul, avec un compte en mémoire dont une quête du jour est accomplie. */
async function finishedQuestPaidOnce() {
    const repos = { users: { save: async () => {} }, events: { log: () => {} }, flags: {} };
    const economy = new EconomyService({ repos });
    const day = dayKeyAt(Date.now(), 0);
    const book = { gems: 0, owned: {} };
    refreshDay(book, day);

    const quest = book.quests.list[0];
    quest.prog = quest.goal;
    const user = { pseudo: 'Q', claims: {}, save: { 'crepuscule.collection': JSON.stringify(book) } };
    const claim = { kind: 'quest', week: false, period: day, index: 0, k: quest.k, f: quest.f, hard: !!quest.hard };

    const first = await economy.claim(user, claim);
    const second = await economy.claim(user, claim);

    check(
        'quête accomplie payée une seule fois',
        first.data?.gems === quest.gems && first.data.wallet.quests.list[0].claimed && second.error === 'reward_taken',
        `1re : ${first.data ? `${first.data.gems} gemmes` : first.error}, 2e : ${second.data ? 'payée' : second.error}`,
    );
}

try {
    await againstRealBot();
    await rewardsAndLocks();
    await finishedQuestPaidOnce();
} catch (error) {
    console.error(error);
    failures++;
}

process.exit(failures ? 1 : 0);
