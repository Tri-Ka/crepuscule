// Test de non-régression de l'API : lance le serveur sur un dossier de données vide (temporaire), joue un parcours
// complet (comptes, sauvegarde, amis, profil, classement, partie en ligne, admin) et compare chaque réponse
// (code HTTP + forme + valeurs stables) à l'instantané server/test/api-smoke.snap.json.
//   node server/test/api-smoke.mjs            → compare à l'instantané (code de sortie 1 si différence)
//   node server/test/api-smoke.mjs --update   → réécrit l'instantané
// Les valeurs aléatoires (jetons, codes, dates, places) sont masquées : seul le comportement compte.

import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HEROES } from '../../src/heroes.ts';
import { starterDeck } from './starter-deck.mjs';
import { dayQuests } from '../../src/game/quest-book.ts';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const SNAP = path.join(HERE, 'api-smoke.snap.json');
const UPDATE = process.argv.includes('--update');
const DATA = mkdtempSync(path.join(tmpdir(), 'crepuscule-test-'));
const PORT = 20000 + Math.floor(Math.random() * 20000);
const BASE = `http://127.0.0.1:${PORT}`;

const env = { ...process.env, DATA_DIR: DATA, PORT: String(PORT), IP: '127.0.0.1', SMTP_USER: '', SMTP_PASSWORD: '' };
const srv = spawn(process.execPath, [path.join(ROOT, 'server/index.mjs')], { env, stdio: ['ignore', 'pipe', 'pipe'] });
let srvOut = '';
srv.stdout.on('data', (d) => {
    srvOut += d;
});
srv.stderr.on('data', (d) => {
    srvOut += d;
});

const MASK = new Set([
    'updatedAt',
    'token',
    'code',
    'at',
    'created',
    'lastSeen',
    'lastIp',
    'savedAt',
    'turnLeft',
    'seat',
    'seats',
    'hand',
    'start',
    'actions',
    'winner',
    'from',
    'since',
    'perDay',
    'mullDone',
    'last',
    'version',
    // cartes tirées dans les packs : aléatoires (le contenu du porte-monnaie est vérifié par les étapes « économie »)
    'crepuscule.collection',
    'crepuscule.maj',
    'owned',
    'cards',
    'distinct',
]);
/** Forme stable d'une valeur : clés triées, valeurs aléatoires masquées. */
function shape(v, k = '') {
    if (MASK.has(k)) return v === null || v === undefined ? v : '<…>';
    // vue d'une partie (tirage aléatoire) : seule sa présence compte
    if (k === 'state' && v && typeof v === 'object') return '<partie>';
    if (Array.isArray(v)) return v.map((x) => shape(x));
    if (v && typeof v === 'object')
        return Object.fromEntries(
            Object.keys(v)
                .sort()
                .map((kk) => [kk, shape(v[kk], kk)]),
        );
    return v;
}

const steps = [];
let ipN = 0; // une adresse différente par appel : la limite de 10 essais par minute et par adresse ne gêne pas le parcours
async function call(name, method, route, body, token, lang = 'fr') {
    const r = await fetch(`${BASE}/api/${route}`, {
        method,
        headers: {
            'Content-Type': 'application/json',
            'X-Lang': lang,
            'X-Forwarded-For': `10.0.${(ipN >> 8) & 255}.${++ipN & 255}`,
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
    });
    let data = null;
    try {
        data = await r.json();
    } catch {
        /* vide */
    }
    steps.push({ name, status: r.status, body: shape(data) });
    return { status: r.status, data };
}

/** Route dont le contenu change chaque jour : on ne garde que le statut et les clés de premier niveau. */
async function keysOnly(name, route, token) {
    const r = await fetch(`${BASE}/api/${route}`, { headers: { Authorization: `Bearer ${token}` } });
    const data = await r.json().catch(() => ({}));
    steps.push({ name, status: r.status, keys: Object.keys(data).sort() });
}

/**
 * Opération d'économie : les cartes tirées sont aléatoires, on ne garde que ce qui est stable
 * (statut, gemmes, nombre de packs en attente et de cartes tirées, carte offerte, erreur).
 */
async function economy(name, route, body, token) {
    const r = await fetch(`${BASE}/api/${route}`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-Forwarded-For': `10.2.${(ipN >> 8) & 255}.${++ipN & 255}`,
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
    });
    const data = await r.json().catch(() => ({}));
    steps.push({
        name,
        status: r.status,
        gems: data.wallet?.gems,
        pending: data.wallet?.pending?.length,
        cards: data.cards?.length,
        card: data.card ?? undefined,
        error: data.error,
    });
    return data;
}

async function waitUp() {
    for (let i = 0; i < 100; i++) {
        try {
            if ((await fetch(`${BASE}/api/ping`)).ok) return;
        } catch {
            /* pas encore */
        }
        await new Promise((r) => setTimeout(r, 100));
    }
    throw new Error(`serveur muet :\n${srvOut}`);
}

const deckOf = starterDeck;
const heroOf = (faction) => HEROES.find((h) => h.faction === faction).id;

async function run() {
    await waitUp();
    await call('ping', 'GET', 'ping');
    // ----- inscription / connexion -----
    await call('available libre', 'POST', 'available', { pseudo: 'Alice', email: 'alice@test.fr' });
    await call('register pseudo invalide', 'POST', 'register', { pseudo: 'a', email: 'x@test.fr', mdp: 'secret1' });
    await call('register email invalide', 'POST', 'register', { pseudo: 'Alice', email: 'nope', mdp: 'secret1' });
    await call(
        'register mdp court',
        'POST',
        'register',
        { pseudo: 'Alice', email: 'alice@test.fr', mdp: '123' },
        null,
        'en',
    );
    const a = (
        await call('register Alice', 'POST', 'register', { pseudo: 'Alice', email: 'alice@test.fr', mdp: 'secret1' })
    ).data;
    await call('register pseudo pris', 'POST', 'register', { pseudo: 'alice', email: 'autre@test.fr', mdp: 'secret1' });
    await call('register email pris', 'POST', 'register', { pseudo: 'Alice2', email: 'alice@test.fr', mdp: 'secret1' });
    await call('available pris', 'POST', 'available', { pseudo: 'ALICE', email: 'alice@test.fr' });
    const b = (await call('register Bob', 'POST', 'register', { pseudo: 'Bob', email: 'bob@test.fr', mdp: 'secret2' }))
        .data;
    await call('login faux mdp', 'POST', 'login', { pseudo: 'Alice', mdp: 'faux' });
    await call('login par email', 'POST', 'login', { pseudo: 'alice@test.fr', mdp: 'secret1' });
    let ta = (await call('login Alice', 'POST', 'login', { pseudo: 'Alice', mdp: 'secret1' })).data.token;
    const tb = b.token;
    // ----- invité : un pseudo seul, puis adresse et mot de passe pour devenir un compte complet -----
    await call('guest pseudo invalide', 'POST', 'guest', { pseudo: 'g' });
    await call('guest pseudo pris', 'POST', 'guest', { pseudo: 'alice' });
    const tg = (await call('guest Gus', 'POST', 'guest', { pseudo: 'Gus' })).data.token;
    await call('guest save GET', 'GET', 'save', undefined, tg);
    await call('guest login impossible', 'POST', 'login', { pseudo: 'Gus', mdp: '' });
    await call('upgrade email pris', 'POST', 'upgrade', { email: 'alice@test.fr', mdp: 'secret3' }, tg);
    await call('upgrade mdp court', 'POST', 'upgrade', { email: 'gus@test.fr', mdp: '12' }, tg);
    await call('upgrade Gus', 'POST', 'upgrade', { email: 'gus@test.fr', mdp: 'secret3' }, tg);
    await call('upgrade déjà complet', 'POST', 'upgrade', { email: 'gus2@test.fr', mdp: 'secret3' }, tg);
    await call('login Gus après upgrade', 'POST', 'login', { pseudo: 'gus@test.fr', mdp: 'secret3' });
    await call('upgrade compte normal', 'POST', 'upgrade', { email: 'b2@test.fr', mdp: 'secret3' }, tb);
    // ----- suppression de son propre compte -----
    await call('suppression mauvais mdp', 'POST', 'unregister', { mdp: 'faux' }, tg);
    await call('suppression Gus', 'POST', 'unregister', { mdp: 'secret3' }, tg);
    await call('Gus supprimé : session fermée', 'GET', 'save', undefined, tg);
    await call('Gus supprimé : connexion impossible', 'POST', 'login', { pseudo: 'Gus', mdp: 'secret3' });
    const tz = (await call('guest Zed', 'POST', 'guest', { pseudo: 'Zed' })).data.token;
    await call('suppression invité mauvais pseudo', 'POST', 'unregister', { pseudo: 'Zod' }, tz);
    await call('suppression invité', 'POST', 'unregister', { pseudo: 'zed' }, tz);
    await call('pseudo invité libéré', 'POST', 'available', { pseudo: 'Zed' });
    await call('sans jeton', 'GET', 'save');
    // limite d'essais : 11 connexions de la même adresse en moins d'une minute
    for (let i = 0; i < 11; i++) {
        const r = await fetch(`${BASE}/api/login`, {
            method: 'POST',
            headers: { 'X-Forwarded-For': '10.9.9.9' },
            body: JSON.stringify({ pseudo: 'Alice', mdp: 'faux' }),
        });
        if (i >= 9) steps.push({ name: `limite essai ${i + 1}`, status: r.status });
    }
    await call('jeton faux', 'GET', 'save', undefined, `Alice.${'0'.repeat(64)}`);
    // ----- sauvegarde versionnée -----
    await call('save GET', 'GET', 'save', undefined, ta);
    await call('save PUT invalide', 'PUT', 'save', { save: 'x', ver: 0 }, ta);
    const coll = JSON.stringify({ gems: 300, owned: { x: 1 }, seen: {} });
    const hist = JSON.stringify([{ result: 'victoire' }, { result: 'défaite' }]);
    await call(
        'save PUT v0',
        'PUT',
        'save',
        {
            save: { 'crepuscule.collection': coll, 'crepuscule.historique': hist, 'crepuscule.titre': 'Le Brave' },
            ver: 0,
        },
        ta,
    );
    await call('save PUT périmé', 'PUT', 'save', { save: { 'crepuscule.collection': coll }, ver: 0 }, ta);
    await call(
        'save PUT v1',
        'PUT',
        'save',
        {
            save: { 'crepuscule.collection': coll, 'crepuscule.historique': hist, 'crepuscule.titre': 'Le Brave' },
            ver: 1,
        },
        ta,
    );
    await call('ver', 'GET', 'ver', undefined, ta);
    await call('save GET après', 'GET', 'save', undefined, ta);
    // ----- économie : c'est le serveur qui décide (porte-monnaie de départ : 100 gemmes) -----
    const today = new Date().toISOString().slice(0, 10);
    const quest = dayQuests(today)[0];
    await economy('pack acheté', 'shop/pack', { kind: 'humains' }, ta);
    await economy('pack sans gemmes', 'shop/pack', { kind: 'humains' }, ta);
    await economy('pack inconnu', 'shop/pack', { kind: 'zut' }, ta);
    await economy('cadeau du jour', 'shop/daily', { day: today }, ta);
    await economy('cadeau du jour 2e fois', 'shop/daily', { day: today }, ta);
    await economy('cadeau date fausse', 'shop/daily', { day: '1999-01-01' }, ta);
    await economy('revente dernière copie', 'shop/sell', { id: 'h_milicien' }, ta);
    await economy('revente carte inconnue', 'shop/sell', { id: 'zzz' }, ta);
    // les victoires sont payées par le serveur à la fin des parties qu'il arbitre (test : bot-game.mjs) : jamais sur demande
    await economy('victoire réclamée', 'reward', { kind: 'win' }, ta);
    await economy('campagne réclamée', 'reward', { kind: 'campaign', hero: 'o_grok' }, ta);
    await economy('défi réclamé', 'reward', { kind: 'challenge', id: 'orcs_2' }, ta);
    await economy('pack gagné absent', 'shop/pending', { index: 5 }, ta);
    // quête pas jouée : le serveur tient la progression, il refuse (quête finie payée : test bot-game.mjs)
    await economy(
        'quête',
        'reward',
        { kind: 'quest', week: false, period: today, index: 0, k: quest.k, f: quest.f, hard: false },
        ta,
    );
    await economy(
        'quête 2e fois',
        'reward',
        { kind: 'quest', week: false, period: today, index: 0, k: quest.k, f: quest.f, hard: false },
        ta,
    );
    await economy('quête inventée', 'reward', { kind: 'quest', week: false, period: today, index: 1, k: 'zut' }, ta);
    // une sauvegarde qui se donne des gemmes : le serveur garde les siennes
    const greedy = JSON.stringify({ gems: 999999, owned: { o_gorbag: 9 }, seen: {} });
    await call('save tricheuse', 'PUT', 'save', { save: { 'crepuscule.collection': greedy }, ver: 2 }, ta);
    const kept = JSON.parse(
        (await call('save après triche', 'GET', 'save', undefined, ta)).data.save['crepuscule.collection'],
    );
    steps.push({ name: 'porte-monnaie gardé', gems: kept.gems, gorbag: kept.owned.o_gorbag });
    // modèle de sauvegarde : une section abîmée garde la bonne version du serveur, les clés étrangères sont jetées
    const campaign = JSON.stringify({ beaten: { h_soldat: 'x' }, rewarded: {} });
    await call('save campagne', 'PUT', 'save', { save: { 'crepuscule.campagne': campaign }, ver: 3 }, ta);
    const broken = { 'crepuscule.campagne': '{pas du json', 'duel-deck-orcs': '{}', intrus: 'x', 'crepuscule.n': 5 };
    await call('save abîmée', 'PUT', 'save', { save: broken, ver: 4 }, ta);
    const repaired = (await call('save après réparation', 'GET', 'save', undefined, ta)).data.save;
    steps.push({
        name: 'sections réparées',
        keys: Object.keys(repaired).sort(),
        campaign: repaired['crepuscule.campagne'],
    });
    // ----- événements -----
    await call('event inconnu', 'POST', 'event', { type: 'nimporte' }, ta);
    // une partie déclarée par le jeu ne compte pas (ni trophées ni historique) : c'est le serveur qui les arbitre
    await call(
        'event game refusé',
        'POST',
        'event',
        { type: 'game', result: 'victoire', faction: 'humains', hero: 'x', turns: 5 },
        ta,
    );
    await call('event sell carte inconnue', 'POST', 'event', { type: 'sell', card: 'zzz' }, ta);
    await call('event quest', 'POST', 'event', { type: 'quest', kind: 'jour', gems: 20, gemsAfter: 320 }, ta);
    // ----- compte -----
    await call('account', 'GET', 'account', undefined, ta);
    await call('secret mauvais mdp', 'POST', 'secret', { mdp: 'faux', question: 'Ville natale ?', answer: 'Lyon' }, ta);
    await call('secret', 'POST', 'secret', { mdp: 'secret1', question: 'Ville natale ?', answer: 'Lyon' }, ta);
    await call('question', 'POST', 'question', { pseudo: 'Alice' });
    await call('question absente', 'POST', 'question', { pseudo: 'Bob' });
    await call('recover mauvaise réponse', 'POST', 'recover', { pseudo: 'Alice', answer: 'Paris', mdp: 'nouveau1' });
    ta = (await call('recover', 'POST', 'recover', { pseudo: 'Alice', answer: '  LYÔN ', mdp: 'nouveau1' })).data.token;
    await call('ancien jeton fermé', 'GET', 'ver', undefined, a.token);
    await call('password faux', 'POST', 'password', { old: 'faux', mdp: 'encore1' }, ta);
    await call('password', 'POST', 'password', { old: 'nouveau1', mdp: 'encore1' }, ta);
    await call('forgot', 'POST', 'forgot', { login: 'Alice' });
    await call('reset code faux', 'POST', 'reset', { login: 'Alice', code: '000000', mdp: 'encore2' });
    await call('verify faux', 'POST', 'verify', { code: '000000' }, ta);
    await call('resend trop tôt', 'POST', 'resend', {}, ta);
    await call('email changer', 'POST', 'email', { email: 'alice2@test.fr' }, ta);
    await call('email pris', 'POST', 'email', { email: 'bob@test.fr' }, ta);
    // ----- amis -----
    const fa = (await call('friends Alice', 'POST', 'friends', { where: 'menu' }, ta)).data;
    await call('friends Bob', 'POST', 'friends', { where: 'menu' }, tb);
    await call('friend code inconnu', 'POST', 'friend', { action: 'add', code: '22222' }, tb);
    await call('friend propre code', 'POST', 'friend', { action: 'add', code: fa.code }, ta);
    await call('friend add', 'POST', 'friend', { action: 'add', code: fa.code }, tb);
    await call('friends Alice demande', 'POST', 'friends', {}, ta);
    await call('friend accept', 'POST', 'friend', { action: 'accept', pseudo: 'Bob' }, ta);
    await call('friend accept de nouveau', 'POST', 'friend', { action: 'accept', pseudo: 'Bob' }, ta);
    await call('friend action inconnue', 'POST', 'friend', { action: 'zut', pseudo: 'Bob' }, ta);
    await call('friends Bob amis', 'POST', 'friends', {}, tb);
    // ----- profil, classement -----
    await call('profile', 'GET', 'profile?pseudo=Alice', undefined, tb);
    await call('profile absent', 'GET', 'profile?pseudo=Personne', undefined, tb);
    await call('ranking', 'GET', 'ranking', undefined, tb);
    // ----- partie en ligne : invitation puis salon -----
    const dA = deckOf('humains', 1),
        dB = deckOf('orcs', 2);
    await call('invite deck invalide', 'POST', 'invite', { pseudo: 'Bob', deck: ['zzz'], hero: 'x' }, ta);
    await call('invite pas ami', 'POST', 'invite', { pseudo: 'Personne', deck: dA, hero: heroOf('humains') }, ta);
    const inv = (await call('invite', 'POST', 'invite', { pseudo: 'Bob', deck: dA, hero: heroOf('humains') }, ta)).data;
    await call('friends Bob invitation', 'POST', 'friends', {}, tb);
    await call('room prepare', 'POST', 'room/prepare', { code: inv.code }, tb);
    await call('room join', 'POST', 'room/join', { code: inv.code, deck: dB, hero: heroOf('orcs') }, tb);
    await call('room join déjà dedans', 'POST', 'room/join', { code: inv.code, deck: dB, hero: heroOf('orcs') }, tb);
    await call('room mulligan A', 'POST', `room/mulligan?code=${inv.code}`, { idx: [] }, ta);
    await call('room mulligan B', 'POST', `room/mulligan?code=${inv.code}`, { idx: [0] }, tb);
    const st = (await call('room state', 'GET', `room/state?code=${inv.code}&v=0&e=-1`, undefined, ta)).data;
    const sA = (
        await fetch(`${BASE}/api/room/state?code=${inv.code}&v=0&e=-1`, {
            headers: { Authorization: `Bearer ${ta}` },
        }).then((r) => r.json())
    ).seat;
    const [tActive, tOther] = sA === 0 ? [ta, tb] : [tb, ta];
    await call(
        'room act pas son tour',
        'POST',
        `room/act?code=${inv.code}`,
        { action: { type: 'endTurn' }, v: st.version },
        tOther,
    );
    await call('room act désync', 'POST', `room/act?code=${inv.code}`, { action: { type: 'endTurn' }, v: 99 }, tActive);
    await call(
        'room act endTurn',
        'POST',
        `room/act?code=${inv.code}`,
        { action: { type: 'endTurn' }, v: st.version },
        tActive,
    );
    await call('room emote refusée', 'POST', `room/emote?code=${inv.code}`, { id: 'zzz' }, ta);
    await call('room emote', 'POST', `room/emote?code=${inv.code}`, { id: 'salut' }, ta);
    await call('room emote trop vite', 'POST', `room/emote?code=${inv.code}`, { id: 'salut' }, ta);
    await call('room concede', 'POST', `room/act?code=${inv.code}`, { action: { type: 'concede' }, v: 0 }, ta); // Alice abandonne : trophées toujours pour Bob
    await call('room state fin', 'GET', `room/state?code=${inv.code}&v=0&e=99`, undefined, tb);
    await call('ranking après', 'GET', 'ranking', undefined, ta);
    await call('room create puis cancel', 'POST', 'room/create', { deck: dA, hero: heroOf('humains') }, ta);
    const c2 =
        steps.at(-1).body &&
        (await call('room create 2', 'POST', 'room/create', { deck: dA, hero: heroOf('humains') }, ta)).data.code;
    await call('room cancel par autre', 'POST', `room/cancel?code=${c2}`, {}, tb);
    await call('room cancel', 'POST', `room/cancel?code=${c2}`, {}, ta);
    await call('room join inconnu', 'POST', 'room/join', { code: 'ZZZZZ', deck: dB, hero: heroOf('orcs') }, tb);
    await call('room sans compte', 'POST', 'room/create', {});
    // ----- admin -----
    await call('admin refusé', 'GET', 'admin/users', undefined, ta);
    execFileSync(process.execPath, [path.join(ROOT, 'server/role.mjs'), 'Alice', 'admin'], { env, stdio: 'ignore' });
    await call('admin users', 'GET', 'admin/users', undefined, ta);
    await call('admin user', 'GET', 'admin/user?pseudo=Bob', undefined, ta);
    await call('admin events', 'GET', 'admin/events?type=game&limit=5', undefined, ta);
    await call('admin stats', 'GET', 'admin/stats', undefined, ta);
    await call('admin campaign', 'GET', 'admin/campaign', undefined, ta);
    await call('admin challenges', 'GET', 'admin/challenges', undefined, ta);
    await call('admin gems sans save', 'POST', 'admin/gems', { pseudo: 'Bob', gems: 10 }, ta);
    await call('admin gems', 'POST', 'admin/gems', { pseudo: 'Alice', gems: 999 }, ta);
    // statistiques : les jours changent d'une exécution à l'autre, seules les rubriques de la réponse comptent
    await keysOnly('admin overview', 'admin/overview?days=7', ta);
    await keysOnly('admin balance', 'admin/balance?days=30', ta);
    await keysOnly('admin economy', 'admin/economy?days=30', ta);
    await keysOnly('admin card-stats', 'admin/card-stats', ta);
    // cartes modifiées depuis l'admin
    await call('admin carte effet inconnu', 'POST', 'admin/card', { id: 'h_chevalier', override: { onPlay: [{ t: 'zut' }] } }, ta);
    await call('admin carte inconnue', 'POST', 'admin/card', { id: 'zut', override: {} }, ta);
    await call('admin carte', 'POST', 'admin/card', { id: 'h_chevalier', override: { atk: 5, keywords: ['raid'] } }, ta);
    await call('cartes publiques', 'GET', 'cards');
    await call('admin carte origine', 'POST', 'admin/card', { id: 'h_chevalier', override: {} }, ta);
    await call('admin étiquettes carte inconnue', 'POST', 'admin/card-labels', { id: 'zut', labels: ['x'] }, ta);
    await call('admin étiquettes', 'POST', 'admin/card-labels', { id: 'h_chevalier', labels: [' À revoir ', 'à revoir', '', 'Combo'] }, ta);
    await call('admin liste étiquettes', 'GET', 'admin/card-labels', undefined, ta);
    await call('admin étiquettes retirées', 'POST', 'admin/card-labels', { id: 'h_chevalier', labels: [] }, ta);
    await call('admin illustration invalide', 'POST', 'admin/card-art', { id: 'h_chevalier', large: 'abc', small: 'abc' }, ta);
    await call('admin donner cartes', 'POST', 'admin/give', { pseudo: 'Alice', card: 'h_chevalier', count: 2 }, ta);
    await call('admin donner zéro', 'POST', 'admin/give', { pseudo: 'Alice', card: 'h_chevalier', count: 0 }, ta);
    await call('admin role soi', 'POST', 'admin/role', { pseudo: 'Alice', role: 'joueur' }, ta);
    await call('admin ban', 'POST', 'admin/ban', { pseudo: 'Bob', banned: true, reason: 'test' }, ta);
    await call('Bob banni', 'GET', 'ver', undefined, tb);
    await call('login banni', 'POST', 'login', { pseudo: 'Bob', mdp: 'secret2' });
    await call('admin unban', 'POST', 'admin/ban', { pseudo: 'Bob', banned: false }, ta);
    await call('admin password', 'POST', 'admin/password', { pseudo: 'Bob', mdp: 'reset99' }, ta);
    const tb2 = (await call('login Bob nouveau mdp', 'POST', 'login', { pseudo: 'Bob', mdp: 'reset99' })).data.token;
    await call('admin kick', 'POST', 'admin/kick', { pseudo: 'Bob' }, ta);
    await call('Bob éjecté', 'GET', 'ver', undefined, tb2);
    await call('admin delete', 'POST', 'admin/delete', { pseudo: 'Bob' }, ta);
    await call('admin inconnu', 'POST', 'admin/zut', { pseudo: 'Alice' }, ta);
    // ----- fin -----
    await call('logout', 'POST', 'logout', {}, ta);
    await call('après logout', 'GET', 'ver', undefined, ta);
    await call('route inconnue', 'GET', 'zut', undefined, ta);
    const page = await fetch(`${BASE}/regles`);
    steps.push({ name: 'statique /regles', status: page.status });
    // ligne du journal : types notés dans l'ordre
    const log = readFileSync(path.join(DATA, 'logs', `${new Date().toISOString().slice(0, 7)}.jsonl`), 'utf8')
        .trim()
        .split('\n')
        .map((l) => JSON.parse(l).type);
    steps.push({ name: 'journal', types: log });
}

let code = 0;
try {
    await run();
    const out = JSON.stringify(steps, null, 1);
    if (UPDATE || !existsSync(SNAP)) {
        writeFileSync(SNAP, `${out}\n`);
        console.log(`instantané écrit : ${steps.length} étapes`);
    } else {
        const ref = JSON.parse(readFileSync(SNAP, 'utf8'));
        const diffs = [];
        for (let i = 0; i < Math.max(ref.length, steps.length); i++) {
            if (JSON.stringify(ref[i]) !== JSON.stringify(steps[i]))
                diffs.push(
                    `#${i} ${ref[i]?.name ?? steps[i]?.name}\n  attendu : ${JSON.stringify(ref[i])}\n  obtenu  : ${JSON.stringify(steps[i])}`,
                );
        }
        if (diffs.length) {
            console.error(`${diffs.length} différence(s) :\n${diffs.join('\n')}`);
            code = 1;
        } else console.log(`OK : ${steps.length} étapes identiques`);
    }
} catch (e) {
    console.error(e);
    console.error(srvOut);
    code = 1;
} finally {
    srv.kill();
    rmSync(DATA, { recursive: true, force: true });
}
process.exit(code);
