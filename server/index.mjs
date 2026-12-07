// Serveur du jeu (Node 18+, aucune dépendance) : sert dist/ et gère les comptes joueurs.
//   POST /api/register {pseudo, mdp}  → {token, pseudo, save}
//   POST /api/login    {pseudo, mdp}  → {token, pseudo, save}
//   GET  /api/save     (Authorization: Bearer <token>) → {pseudo, save}
//   PUT  /api/save     {save}         → {ok}
//   POST /api/logout
//   POST /api/event    {type: game|pack|sell, ...} → {ok}   (le jeu déclare ce qui se passe dans le navigateur)
//   GET  /api/ping     → {ok}
//   /api/admin/…       espace admin (rôle « admin » requis) : voir adminApi()
// Chaque compte est un fichier JSON : DATA_DIR/users/<pseudo en minuscules>.json
//   { pseudo, salt, hash, created, role?: 'admin', banned?: {at, by, reason}, lastSeen, lastIp, tokens: [{ t, at }], save }
// Journal des connexions, parties et achats : DATA_DIR/logs/AAAA-MM.jsonl (server/repositories/json/event-repo.mjs).
// Donner le rôle admin : node server/role.mjs <pseudo> admin   (sur le serveur, dans ~/crepuscule)
// Mot de passe : haché avec scrypt (sel aléatoire), jamais stocké ni journalisé en clair.
// Lancement : node server/index.mjs   (PORT et IP lus dans l'environnement ; alwaysdata les fournit)

import http from 'node:http';
import { randomInt } from 'node:crypto';
// moteur du jeu (TypeScript lu directement par Node ≥ 22.18 / 24)
import { applyAction, cloneState, mulberry32, mulligan, newGame } from '../src/engine.ts';
import { isValidDeck } from '../src/sim.ts';
import { CARD_BY_ID } from '../src/cards/index.ts';
import { HERO_BY_ID } from '../src/heroes.ts';
import { createRepos } from './repositories/index.mjs';
import { createServices } from './services/index.mjs';
import { keyOf } from './domain/pseudo.mjs';
import { initMail } from './mail.mjs';
import { serveStatic } from './http/static.mjs';
import { DATA, PORT, BASE, HOST } from './config.mjs';
import { tr, send, readBody, ipOf, deviceOf } from './http/respond.mjs';
import { createRateLimit } from './http/rate-limit.mjs';

const repos = createRepos(undefined, DATA);
const { save: saveService, profile, auth: authService } = createServices(repos);
initMail(DATA);

// ---------- comptes ----------

const PSEUDO_RE = /^[\p{L}\p{N}_-]{3,20}$/u;
// ----- codes d'ami : 5 caractères (« K7QM2 »), sans caractères ambigus (0/O, 1/I/L), donné à chaque compte à la première demande -----
const CODE_ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const normCode = (s) => { const c = String(s).toUpperCase().replace(/[^A-Z0-9]/g, ''); return c.length === 5 ? c : ''; };
function ensureCode(u) {
  if (u.friendCode && repos.users.getByFriendCode(u.friendCode) === u.pseudo) return u.friendCode;
  let c;
  do c = normCode(Array.from({ length: 5 }, () => CODE_ABC[randomInt(CODE_ABC.length)]).join('')); while (repos.users.hasFriendCode(c));
  u.friendCode = c; repos.users.save(u);
  return c;
}
const codeTries = new Map();   // pseudo → essais de codes faux récents (anti devinette)
/** Adresse publique du site utilisée dans les e-mails. */
const siteOf = (req) => process.env.SITE_URL || `${req.headers['x-forwarded-proto'] ?? 'https'}://${req.headers.host}${BASE}`;

// limite des essais de connexion : 10 par minute et par adresse
const tooMany = createRateLimit();

// ---------- HTTP ----------

const isAdmin = (u) => u.role === 'admin';

// présence (dernier signe de vie, à l'accueil ou en partie) et invitations en duel : en mémoire seulement
const presence = new Map(), invites = new Map();
const ONLINE_MS = 40_000, INVITE_MS = 120_000;

/** Traduit le résultat du service de comptes en réponse HTTP. */
function sendAuthResult(req, res, result) {
  const errors = {
    pseudo_invalid: [400, "pseudo",
      "Pseudo : 3 à 20 lettres, chiffres, - ou _.", "Username: 3 to 20 letters, digits, - or _."],
    email_invalid: [400, "email",
      "Cette adresse e-mail n’est pas valide.", "That email address isn’t valid."],
    password_invalid_field: [400, "mdp",
      "Mot de passe : au moins 6 caractères.", "Password: at least 6 characters."],
    pseudo_taken: [409, "pseudo",
      "Ce pseudo est déjà pris.", "That username is already taken."],
    email_taken: [409, "email",
      "Cette adresse a déjà un compte : connecte-toi, ou « Mot de passe oublié ».", "That address already has an account: log in, or use “Forgot your password”."],
    login: [401, null,
      "Pseudo ou mot de passe incorrect.", "Wrong username or password."],
    banned: [403, null,
      "Ce compte est suspendu.", "This account is suspended."],
    code_bad_field: [401, "code",
      "Code incorrect.", "Wrong code."],
    code_expired_field: [410, "code",
      "Code périmé : demandes-en un nouveau.", "Code expired: ask for a new one."],
    code_bad: [401, null,
      "Code incorrect.", "Wrong code."],
    code_expired: [410, null,
      "Code périmé : demandes-en un nouveau.", "Code expired: ask for a new one."],
    no_question: [404, null,
      "Pas de question secrète pour ce compte : contacte un admin.", "No security question for this account: contact an admin."],
    password_invalid: [400, null,
      "Mot de passe : au moins 6 caractères.", "Password: at least 6 characters."],
    answer_wrong: [401, null,
      "Mauvaise réponse.", "Wrong answer."],
    recent: [429, null,
      "Code déjà envoyé : attends une minute avant d’en redemander un.", "Code already sent: wait a minute before asking again."],
    password_wrong_field: [401, "mdp",
      "Mot de passe incorrect.", "Wrong password."],
    email_used: [409, "email",
      "Cette adresse est déjà utilisée par un autre compte.", "That address is already used by another account."],
    old_wrong: [401, null,
      "Mot de passe actuel incorrect.", "Current password is wrong."],
    new_password_invalid: [400, null,
      "Nouveau mot de passe : au moins 6 caractères.", "New password: at least 6 characters."],
    password_wrong: [401, null,
      "Mot de passe incorrect.", "Wrong password."],
    question_short: [400, null,
      "Choisis une question.", "Pick a question."],
    answer_short: [400, null,
      "Réponse trop courte.", "Answer too short."],
  };
  if (!result.error) {
    return send(res, 200, result.data);
  }
  const [status, field, fr, en] = errors[result.error];
  const body = { error: tr(req, fr, en) };
  if (field) {
    body.field = field;
  }
  return send(res, status, body);
}

async function api(req, res, route) {
  const ip = ipOf(req);
  if (route === 'ping') return send(res, 200, { ok: true });

  const context = {
    ip,
    device: deviceOf(req),
    mail: { en: String(req.headers['x-lang'] ?? '').toLowerCase() === 'en', site: siteOf(req) },
  };
  if ((route === 'register' || route === 'login') && req.method === 'POST') {
    if (tooMany(ip)) {
      return send(res, 429, {
        error: tr(req, 'Trop d’essais, réessaie dans une minute.', 'Too many tries, try again in a minute.'),
      });
    }
    return sendAuthResult(req, res, await authService[route](await readBody(req), context));
  }

  // ----- inscription : pseudo / adresse libres ? (vérifié pendant la saisie) -----
  if (route === 'available' && req.method === 'POST') {
    const { pseudo, email } = await readBody(req);
    const out = {};
    if (pseudo !== undefined) { const p = String(pseudo).trim(); out.pseudo = !PSEUDO_RE.test(p) ? 'invalid' : repos.users.get(p) ? 'taken' : 'free'; }
    if (email !== undefined) { const e = await authService.normEmail(email); out.email = !e ? 'invalid' : repos.users.getByEmail(e) ? 'taken' : 'free'; }
    return send(res, 200, out);
  }

  if (['forgot', 'reset', 'question', 'recover'].includes(route) && req.method === 'POST') {
    if (tooMany(ip)) {
      return send(res, 429, {
        error: tr(req, 'Trop d’essais, réessaie dans une minute.', 'Too many tries, try again in a minute.'),
      });
    }
    return sendAuthResult(req, res, await authService[route](await readBody(req), context));
  }

  const auth = await authService.userFromAuth(req.headers.authorization);
  if (!auth) return send(res, 401, { error: tr(req, 'Session expirée : reconnecte-toi.', 'Session expired: please log in again.') });
  const { u, secret } = auth;
  if (route === 'save' && req.method === 'GET') {
    // appelé au lancement du jeu avec une session déjà ouverte : c'est une « connexion » pour l'historique
    await authService.touch(u, ip);
    repos.users.save(u);
    repos.events.log('session', u.pseudo, { ip, device: deviceOf(req) });
    return send(res, 200, { ...await authService.me(u), trophies: u.trophies ?? 0, save: u.save, ver: u.saveVer ?? 0 });
  }
  // pouls du jeu (toutes les 20 s) : version actuelle de la sauvegarde ; plus récente que la sienne, le jeu la recharge
  if (route === 'ver') return send(res, 200, { ver: u.saveVer ?? 0 });
  if (route === 'event' && req.method === 'POST') return clientEvent(req, res, u);
  if (route === 'save' && req.method === 'PUT') {
    const { save, ver } = await readBody(req);
    const result = await saveService.put(u, save, ver);
    if (result.error === 'invalid') return send(res, 400, { error: tr(req, 'Sauvegarde invalide.', 'Invalid save.') });
    if (result.error === 'conflict') return send(res, 409, { error: tr(req, 'Ta progression a changé ailleurs (autre onglet ou appareil).', 'Your progress changed elsewhere (another tab or device).'), ver: result.ver });
    return send(res, 200, result);
  }
  // ----- amis : liste, demandes, présence, invitations en duel -----
  if (route === 'friends' && req.method === 'POST') {
    const { where = 'menu' } = await readBody(req);
    presence.set(u.pseudo, { at: Date.now(), where: where === 'game' ? 'game' : 'menu' });
    const st = (p) => { const x = presence.get(p); const on = !!x && Date.now() - x.at < ONLINE_MS; return { pseudo: p, online: on, inGame: on && x.where === 'game' }; };
    const inv = (invites.get(u.pseudo) ?? []).filter((i) => Date.now() - i.at < INVITE_MS && repos.rooms.get(i.code)?.status === 'waiting');
    invites.set(u.pseudo, inv);
    return send(res, 200, {
      code: ensureCode(u),
      friends: (u.friends ?? []).map(st).sort((a, b) => Number(b.online) - Number(a.online) || a.pseudo.localeCompare(b.pseudo)),
      incoming: u.friendIn ?? [], outgoing: u.friendOut ?? [], invites: inv.map((i) => ({ from: i.from, code: i.code })),
    });
  }
  if (route === 'friend' && req.method === 'POST') {
    const { action = '', pseudo = '', code = '' } = await readBody(req);
    // ajouter : uniquement par code d'ami (le pseudo sert ensuite à accepter, refuser, retirer)
    let p = String(pseudo).trim();
    if (action === 'add') {
      const now = Date.now(), tries = (codeTries.get(u.pseudo) ?? []).filter((t) => now - t < 10 * 60_000);
      if (tries.length >= 20) return send(res, 429, { error: tr(req, 'Trop d’essais, réessaie dans quelques minutes.', 'Too many tries, try again in a few minutes.') });
      const c = normCode(code), owner = c ? repos.users.getByFriendCode(c) : undefined;
      if (!owner) { codeTries.set(u.pseudo, [...tries, now]); return send(res, 404, { error: tr(req, 'Aucun joueur avec ce code.', 'No player with that code.') }); }
      if (owner === u.pseudo) return send(res, 400, { error: tr(req, 'C’est ton propre code.', 'That’s your own code.') });
      p = owner;
    }
    const t = PSEUDO_RE.test(p) ? repos.users.get(p) : null;
    const add = (list, x) => [...new Set([...(list ?? []), x])], del = (list, x) => (list ?? []).filter((y) => y !== x);
    if (!t && (action === 'remove' || action === 'refuse')) {   // compte supprimé entre-temps : on nettoie seulement chez soi
      u.friends = del(u.friends, p); u.friendIn = del(u.friendIn, p); u.friendOut = del(u.friendOut, p); repos.users.save(u);
      return send(res, 200, { ok: true });
    }
    if (!t || t.pseudo === u.pseudo) return send(res, 404, { error: tr(req, 'Aucun joueur avec ce pseudo.', 'No player with that username.') });
    if (action === 'add' || action === 'accept') {
      if ((u.friends ?? []).includes(t.pseudo)) return send(res, 200, { ok: true, state: 'ami', pseudo: t.pseudo });
      if (action === 'accept' || (u.friendIn ?? []).includes(t.pseudo)) {
        if (!(u.friendIn ?? []).includes(t.pseudo)) return send(res, 400, { error: tr(req, 'Pas de demande de ce joueur.', 'No request from this player.') });
        u.friends = add(u.friends, t.pseudo); t.friends = add(t.friends, u.pseudo);
        u.friendIn = del(u.friendIn, t.pseudo); t.friendOut = del(t.friendOut, u.pseudo);
        u.friendOut = del(u.friendOut, t.pseudo); t.friendIn = del(t.friendIn, u.pseudo);
        repos.users.save(u); repos.users.save(t);
        return send(res, 200, { ok: true, state: 'ami', pseudo: t.pseudo });
      }
      if ((t.friendIn ?? []).length >= 50) return send(res, 400, { error: tr(req, 'Ce joueur a trop de demandes en attente.', 'This player has too many pending requests.') });
      t.friendIn = add(t.friendIn, u.pseudo); u.friendOut = add(u.friendOut, t.pseudo);
      repos.users.save(u); repos.users.save(t);
      return send(res, 200, { ok: true, state: 'demande', pseudo: t.pseudo });
    }
    if (action === 'refuse' || action === 'remove') {
      u.friends = del(u.friends, t.pseudo); t.friends = del(t.friends, u.pseudo);
      u.friendIn = del(u.friendIn, t.pseudo); t.friendOut = del(t.friendOut, u.pseudo);
      u.friendOut = del(u.friendOut, t.pseudo); t.friendIn = del(t.friendIn, u.pseudo);
      repos.users.save(u); repos.users.save(t);
      return send(res, 200, { ok: true });
    }
    return send(res, 400, { error: tr(req, 'Action inconnue.', 'Unknown action.') });
  }
  if (route === 'invite' && req.method === 'POST') {
    const { pseudo = '', deck, hero } = await readBody(req);
    const p = String(pseudo).trim();
    if (!(u.friends ?? []).includes(p)) return send(res, 403, { error: tr(req, 'Ce joueur n’est pas dans tes amis.', 'This player isn’t one of your friends.') });
    const x = presence.get(p);
    if (!x || Date.now() - x.at >= ONLINE_MS) return send(res, 409, { error: tr(req, `${p} n’est pas en ligne.`, `${p} isn’t online.`) });
    if (x.where === 'game') return send(res, 409, { error: tr(req, `${p} est en pleine partie.`, `${p} is in the middle of a game.`) });
    const err = checkDeck(req, deck, hero); if (err) return send(res, 400, { error: err });
    const room = makeRoom(u, deck, hero);
    invites.set(p, [...(invites.get(p) ?? []).filter((i) => i.from !== u.pseudo), { from: u.pseudo, code: room.code, at: Date.now() }]);
    repos.events.log('invite', u.pseudo, { to: p });
    return send(res, 200, pub(room, u.pseudo));
  }
  if (route === 'decline' && req.method === 'POST') {
    const { code = '' } = await readBody(req);
    const c = String(code).toUpperCase();
    const mine = (invites.get(u.pseudo) ?? []).find((i) => i.code === c);
    invites.set(u.pseudo, (invites.get(u.pseudo) ?? []).filter((i) => i.code !== c));
    const room = mine ? repos.rooms.get(c) : null;
    if (room && room.status === 'waiting') { room.status = 'declined'; room.declinedBy = u.pseudo; saveRoom(room); }
    return send(res, 200, { ok: true });
  }

  // ----- compte : changer de mot de passe, question secrète -----
  if (route === 'account' && req.method === 'GET') return send(res, 200, { ...await authService.me(u), question: u.secretQ ?? null, trophies: u.trophies ?? 0 });

  // ----- adresse e-mail du compte : confirmer (code), renvoyer le code, ajouter ou changer d'adresse -----
  if (['verify', 'resend', 'email'].includes(route) && req.method === 'POST') {
    if (route !== 'resend' && tooMany(ip)) {
      return send(res, 429, {
        error: tr(req, 'Trop d’essais, réessaie dans une minute.', 'Too many tries, try again in a minute.'),
      });
    }
    if (route === 'resend') {
      return sendAuthResult(req, res, await authService.resend(u, context));
    }
    // Une adresse déjà confirmée ne nécessite pas de lire le corps pour la vérification.
    const body = route === 'verify' && u.emailOk ? {} : await readBody(req);
    return sendAuthResult(req, res, await authService[route](u, body, context));
  }
  // profil public d'un joueur (hauts faits, trophées de campagne) : compteurs, héros battus, cartes possédées
  if (route === 'profile' && req.method === 'GET') {
    const out = await profile.publicProfile(new URL(req.url, 'http://x').searchParams.get('pseudo'));
    if (!out) return send(res, 404, { error: tr(req, 'Joueur introuvable.', 'Player not found.') });
    return send(res, 200, out);
  }
  if (route === 'ranking' && req.method === 'GET') {
    const all = getRanking(), pos = all.findIndex((x) => x.pseudo === u.pseudo);
    return send(res, 200, { top: all.slice(0, 100), total: all.length, me: { pseudo: u.pseudo, trophies: u.trophies ?? 0, best: u.bestTrophies ?? 0, rank: pos >= 0 ? pos + 1 : null } });
  }
  if (['password', 'secret', 'logout'].includes(route) && req.method === 'POST') {
    if (route !== 'logout' && tooMany(ip)) {
      return send(res, 429, {
        error: tr(req, 'Trop d’essais, réessaie dans une minute.', 'Too many tries, try again in a minute.'),
      });
    }
    if (route === 'logout') {
      return sendAuthResult(req, res, await authService.logout(u, secret, context));
    }
    const body = await readBody(req);
    const result = route === 'password'
      ? await authService.password(u, secret, body, context)
      : await authService.secret(u, body, context);
    return sendAuthResult(req, res, result);
  }
  return send(res, 404, { error: tr(req, 'Inconnu.', 'Unknown.') });
}

// ---------- événements déclarés par le jeu ----------
// Boutique et parties contre l'ordinateur se passent dans le navigateur : le jeu les déclare ici pour l'historique.
// (Déclaratif : ça trace l'activité, ça ne la vérifie pas.) Les parties en ligne sont notées par le serveur lui-même.

const str = (v, n = 40) => String(v ?? '').slice(0, n);
const int = (v) => (Number.isFinite(Number(v)) ? Math.round(Number(v)) : null);

async function clientEvent(req, res, u) {
  const b = await readBody(req);
  let ev = null;
  if (b.type === 'game') {
    ev = { mode: 'bot', result: str(b.result, 12), faction: str(b.faction, 20), hero: str(b.hero, 30), oppFaction: str(b.oppFaction, 20),
      oppHero: str(b.oppHero, 30), turns: int(b.turns), reason: str(b.reason, 40), gems: int(b.gems) };
  } else if (b.type === 'pack') {
    const cards = (Array.isArray(b.cards) ? b.cards : []).slice(0, 10).filter((c) => CARD_BY_ID[c?.id])
      .map((c) => ({ id: c.id, rarity: str(c.rarity, 12), isNew: !!c.isNew }));
    ev = { kind: str(b.kind, 20), price: int(b.price), ...(b.daily ? { daily: true } : {}), cards, gemsAfter: int(b.gemsAfter) };
  } else if (b.type === 'quest') {
    ev = { kind: str(b.kind, 20), gems: int(b.gems), gemsAfter: int(b.gemsAfter) };
  } else if (b.type === 'sell') {
    if (!CARD_BY_ID[b.card]) return send(res, 400, { error: tr(req, 'Carte inconnue.', 'Unknown card.') });
    ev = { card: b.card, price: int(b.price), gemsAfter: int(b.gemsAfter) };
  } else if (b.type === 'badge') {
    ev = { id: str(b.id, 30), name: str(b.name, 60), tier: int(b.tier), ...(b.single ? { single: true } : {}) };
  } else if (b.type === 'gift') {
    if (!CARD_BY_ID[b.card]) return send(res, 400, { error: tr(req, 'Carte inconnue.', 'Unknown card.') });
    ev = { card: b.card, reason: str(b.reason, 20) };
  }
  if (!ev) return send(res, 400, { error: tr(req, 'Événement inconnu.', 'Unknown event.') });
  if (b.type === 'game' && b.campaign) ev.campaign = true;
  if (b.type === 'game' && typeof b.challenge === 'string') ev.challenge = b.challenge.slice(0, 40);
  const trophies = b.type === 'game' && !b.campaign && !b.challenge ? botTrophies(u, ev) : null;   // campagne et défis : pas de trophées
  if (trophies) ev.trophies = trophies.delta;
  repos.events.log(b.type, u.pseudo, ev);
  return send(res, 200, { ok: true, trophies });
}

// Contre l'ordinateur : beaucoup moins de trophées qu'en ligne (+5 / −1). Partie jouée chez le joueur, donc
// garde-fous : victoire comptée seulement à partir du 3e tour, une partie classée par minute au plus, gains
// plafonnés à 50 trophées par jour.
const BOT_WIN = 5, BOT_LOSS = 1, BOT_DAY_MAX = 50;
function botTrophies(u, ev) {
  if (ev.result !== 'victoire' && ev.result !== 'défaite') return null;
  const now = Date.now(), mine = u.trophies ?? 0;
  const log = (u.botRanked ?? []).filter((e) => now - e.at < DAY);
  const gained = log.reduce((n, e) => n + Math.max(0, e.delta), 0), last = log.at(-1)?.at ?? 0;
  let delta = ev.result === 'victoire' ? (ev.turns >= 3 ? Math.min(BOT_WIN, BOT_DAY_MAX - gained) : 0) : mine < SAFE ? 0 : -BOT_LOSS;
  const capped = ev.result === 'victoire' && delta <= 0;
  if (now - last < 60_000) delta = Math.min(0, delta);
  u.trophies = Math.max(0, mine + delta);
  u.bestTrophies = Math.max(u.bestTrophies ?? 0, u.trophies);
  u.botRanked = [...log, { at: now, delta: u.trophies - mine }];
  repos.users.save(u);
  rankingAt = 0;
  return { delta: u.trophies - mine, total: u.trophies, capped, bot: true };
}

// ----- trophées (classement) : parties en ligne seulement, calculés ici (le serveur a joué chaque coup) -----
// En ligne : gain 30 (15 à 45 selon l'écart de trophées), perte 8 (3 à 12), aucune perte sous 100 trophées ; jamais sous 0.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const DAY = 24 * 3600_000;
/** Sous ce seuil, une défaite ne coûte rien (débutants : on encourage, on ne punit pas). */
const SAFE = 100;
function applyTrophies(r) {
  const w = r.g.winner;
  if (w === 'draw' || w === null) return;
  const us = r.players.map((p) => repos.users.get(p.pseudo));
  if (us.some((x) => !x)) return;
  const now = Date.now(), out = {};
  const capped = false;   // pas de limite de parties classées entre deux joueurs
  us.forEach((x, i) => {
    const o = us[1 - i], won = r.seats[i] === w, mine = x.trophies ?? 0, d = (o.trophies ?? 0) - mine;
    const delta = capped ? 0 : won ? clamp(Math.round(30 + d / 20), 15, 45) : mine < SAFE ? 0 : -clamp(Math.round(8 - d / 60), 3, 12);
    x.trophies = Math.max(0, mine + delta);
    x.bestTrophies = Math.max(x.bestTrophies ?? 0, x.trophies);
    x.ranked = [...(x.ranked ?? []).filter((e) => now - e.at < DAY), { opp: o.pseudo, at: now, delta }];
    x.rankedGames = (x.rankedGames ?? 0) + 1;
    out[x.pseudo] = { delta: x.trophies - mine, total: x.trophies, capped };
  });
  us.forEach(repos.users.save);
  r.trophies = out;
  rankingAt = 0;   // classement à recalculer
}
let ranking = [], rankingAt = 0;

// Migration (une fois) : trophées recalculés pour les comptes existants en rejouant le journal des parties,
// du plus ancien au plus récent, avec les règles de base (en ligne +30 / −8, ordinateur +5 / −1, 50 par jour
// au plus contre l'ordinateur, pas de perte sous 100, jamais sous 0).
function migrateTrophies() {
  const mark = 'migration-trophees-v1';
  if (repos.flags.has(mark)) return;
  const st = new Map(), day = new Map();
  for (const e of repos.events.eventsAsc('game')) {
    if (e.result !== 'victoire' && e.result !== 'défaite') continue;
    const k = keyOf(e.pseudo), s = st.get(k) ?? { t: 0, best: 0, n: 0 };
    const online = e.mode === 'en ligne', win = e.result === 'victoire';
    let d;
    if (win) {
      if (online) d = 30;
      else {
        const dk = `${k}|${String(e.at).slice(0, 10)}`, got = day.get(dk) ?? 0;
        d = (e.turns ?? 0) >= 3 ? Math.min(BOT_WIN, BOT_DAY_MAX - got) : 0;
        day.set(dk, got + Math.max(0, d));
      }
    } else d = s.t < SAFE ? 0 : online ? -8 : -BOT_LOSS;
    s.t = Math.max(0, s.t + d); s.best = Math.max(s.best, s.t); if (online) s.n++;
    st.set(k, s);
  }
  let n = 0;
  for (const u of repos.users.list()) {
    const s = st.get(keyOf(u.pseudo));
    if (!s) continue;
    u.trophies = s.t; u.bestTrophies = s.best; u.rankedGames = Math.max(u.rankedGames ?? 0, s.n);
    repos.users.save(u); n++;
  }
  repos.flags.set(mark);
  console.log(`migration trophées : ${n} comptes`);
}
function getRanking() {
  if (Date.now() - rankingAt > 30_000) {
    ranking = repos.users.list().filter((x) => ((x.rankedGames ?? 0) > 0 || (x.bestTrophies ?? 0) > 0 || (x.botRanked ?? []).length > 0) && !x.banned)
      .map((x) => ({ pseudo: x.pseudo, trophies: x.trophies ?? 0, games: x.rankedGames ?? 0 }))
      .sort((a, b) => b.trophies - a.trophies || a.pseudo.localeCompare(b.pseudo));
    rankingAt = Date.now();
  }
  return ranking;
}

/** Partie en ligne finie : une ligne d'historique par joueur. */
function logRoomEnd(r) {
  if (!r.g || r.logged) return;
  r.logged = true;
  try { applyTrophies(r); } catch { /* un souci de trophées ne doit pas bloquer la fin de partie */ }
  const w = r.g.winner;
  r.players.forEach((p, i) => {
    const seat = r.seats[i], opp = r.players[1 - i];
    repos.events.log('game', p.pseudo, { mode: 'en ligne', code: r.code, result: w === 'draw' ? 'égalité' : w === seat ? 'victoire' : 'défaite',
      faction: p.faction, hero: p.hero, opp: opp.pseudo, oppFaction: opp.faction, oppHero: opp.hero,
      turns: Math.ceil(r.g.turn / 2), reason: r.g.endReason ?? '' });
  });
}

// ---------- espace admin ----------
//   GET  /api/admin/users                 → {users: [résumé de chaque compte]}
//   GET  /api/admin/user?pseudo=          → {user: fiche, totals: bilan tiré du journal}
//   GET  /api/admin/events?type=&pseudo=&offset=&limit= → {events: [une page], total}   (10 par page par défaut, 100 au plus)
//   GET  /api/admin/stats                 → compteurs des 14 derniers jours
//   GET  /api/admin/campaign              → {heroes: [par héros de campagne : parties, victoires, défaites, joueurs]}
//   GET  /api/admin/challenges            → {challenges: [par défi : parties, victoires, défaites, joueurs, vainqueurs]}
//   POST /api/admin/role     {pseudo, role: 'admin'|'joueur'}
//   POST /api/admin/ban      {pseudo, banned: bool, reason?}
//   POST /api/admin/kick     {pseudo}            ferme toutes ses sessions
//   POST /api/admin/password {pseudo, mdp}       nouveau mot de passe (ferme ses sessions)
//   POST /api/admin/gems     {pseudo, gems}      fixe le solde de gemmes (ferme ses sessions pour qu'il recharge la sauvegarde)
//   POST /api/admin/delete   {pseudo}
// Un admin ne peut ni se retirer le rôle, ni se suspendre, ni se supprimer (pour ne pas se fermer la porte).

async function adminApi(req, res, route, admin, url) {
  if (req.method === 'GET') {
    if (route === 'users') return send(res, 200, { users: (await Promise.all(repos.users.list().map((u) => profile.summary(u)))).sort((a, b) => String(b.lastSeen ?? '').localeCompare(String(a.lastSeen ?? ''))) });
    if (route === 'user') {
      const u = repos.users.get(String(url.searchParams.get('pseudo') ?? ''));
      if (!u) return send(res, 404, { error: 'Compte introuvable.' });
      return send(res, 200, { user: await profile.detail(u), totals: repos.events.playerTotals(u.pseudo) });
    }
    if (route === 'events') {
      const type = url.searchParams.get('type');
      return send(res, 200, repos.events.query({
        pseudo: url.searchParams.get('pseudo') || undefined,
        types: type ? type.split(',') : undefined,
        offset: Math.max(0, Number(url.searchParams.get('offset')) || 0),
        limit: Math.min(100, Math.max(1, Number(url.searchParams.get('limit')) || 10)),
      }));
    }
    if (route === 'campaign') return send(res, 200, { heroes: repos.events.campaignStats() });
    if (route === 'challenges') return send(res, 200, { challenges: repos.events.challengeStats() });
    if (route === 'stats') {
      const users = repos.users.list();
      return send(res, 200, { ...repos.events.stats(14), accounts: users.length, admins: users.filter(isAdmin).length, banned: users.filter((u) => u.banned).length });
    }
    return send(res, 404, { error: 'Inconnu.' });
  }
  if (req.method !== 'POST') return send(res, 405, { error: 'Méthode.' });
  const b = await readBody(req);
  const u = repos.users.get(String(b.pseudo ?? ''));
  if (!u) return send(res, 404, { error: 'Compte introuvable.' });
  const self = keyOf(u.pseudo) === keyOf(admin.pseudo);
  const note = (action, extra = {}) => repos.events.log('admin', u.pseudo, { by: admin.pseudo, action, ...extra });

  if (route === 'role') {
    const role = b.role === 'admin' ? 'admin' : 'joueur';
    if (self && role !== 'admin') return send(res, 409, { error: 'Tu ne peux pas te retirer le rôle admin.' });
    if (role === 'admin') u.role = 'admin'; else delete u.role;
    repos.users.save(u); note('rôle', { role });
  } else if (route === 'ban') {
    if (self) return send(res, 409, { error: 'Tu ne peux pas te suspendre toi-même.' });
    if (b.banned) { u.banned = { at: new Date().toISOString(), by: admin.pseudo, reason: str(b.reason, 200) }; u.tokens = []; }
    else delete u.banned;
    repos.users.save(u); note(b.banned ? 'suspension' : 'réactivation', b.banned ? { reason: str(b.reason, 200) } : {});
  } else if (route === 'kick') {
    u.tokens = self ? (u.tokens ?? []).filter((t) => req.headers.authorization?.endsWith(t.t)) : [];
    repos.users.save(u); note('déconnexion forcée');
  } else if (route === 'password') {
    const m = String(b.mdp ?? '');
    if (!await authService.validPassword(m)) return send(res, 400, { error: 'Mot de passe : au moins 6 caractères.' });
    await authService.setPassword(u, m);
    if (!self) u.tokens = [];
    repos.users.save(u); note('mot de passe');
  } else if (route === 'gems') {
    const n = int(b.gems);
    if (n === null || n < 0 || n > 99_999_999) return send(res, 400, { error: 'Nombre de gemmes invalide (de 0 à 99 999 999, chiffres seulement).' });
    const result = await saveService.setGems(u, n, self);
    if (result.error) return send(res, 409, { error: 'Ce compte n’a pas encore de sauvegarde.' });
    const { before } = result; note('gemmes', { before, after: n });
  } else if (route === 'delete') {
    if (self) return send(res, 409, { error: 'Tu ne peux pas supprimer ton propre compte ici.' });
    repos.users.delete(u.pseudo);
    note('suppression');
    return send(res, 200, { ok: true });
  } else return send(res, 404, { error: 'Inconnu.' });
  return send(res, 200, { ok: true, user: await profile.summary(u) });
}

// ---------- parties en ligne (salons à code) ----------
// Un salon : { code, status: 'waiting' | 'playing' | 'done', players: [{pseudo, faction, hero, deck}], seats: [i0, i1],
//   g (état de la partie), actions: [{seat, action}], version, created }. Le serveur applique chaque coup avec le moteur ;
// les clients rejouent les coups reçus (moteur déterministe). Sauvegardé dans DATA_DIR/rooms/<code>.json.
const waiters = new Map();   // code → [resolve] (requêtes en attente d'un changement)
function saveRoom(r) {
  r.updated = Date.now();
  repos.rooms.save(r);
  for (const w of waiters.get(r.code) ?? []) w();
  waiters.delete(r.code);
}
const newCode = () => { const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let c; do { c = Array.from({ length: 5 }, () => L[Math.floor(Math.random() * L.length)]).join(''); } while (repos.rooms.get(c)); return c; };
const pub = (r, pseudo) => {
  const idx = r.players.findIndex((p) => p.pseudo === pseudo);
  return { code: r.code, status: r.status, version: r.version, seat: idx >= 0 && r.seats ? r.seats[idx] : null,
    players: r.players.map((p, i) => ({ pseudo: p.pseudo, faction: p.faction, hero: p.hero, seat: r.seats ? r.seats[i] : null })), winner: r.g?.winner ?? null,
    // invitation acceptée, l'invité choisit sa faction / son héros / son deck (signe de vie toutes les 15 s)
    preparing: r.status === 'waiting' && r.preparing && Date.now() - r.preparing.at < 45_000 ? r.preparing.pseudo : null,
    trophies: r.trophies?.[pseudo] ?? null,
    // temps restant du tour en cours (ms), pour l'affichage du sablier
    turnLeft: r.status === 'playing' && r.turnAt ? Math.max(0, TURN_MS - (Date.now() - r.turnAt)) : null };
};
function checkDeck(req, deck, hero) {
  if (!Array.isArray(deck) || !deck.length || !CARD_BY_ID[deck[0]]) return tr(req, 'Deck invalide.', 'Invalid deck.');
  const faction = CARD_BY_ID[deck[0]].faction;
  if (!isValidDeck({ faction, cards: deck })) return tr(req, 'Deck invalide.', 'Invalid deck.');
  if (!HERO_BY_ID[hero] || HERO_BY_ID[hero].faction !== faction) return tr(req, 'Héros invalide.', 'Invalid hero.');
  return null;
}

/** Les deux mains de départ sont choisies (ou le temps est écoulé) : la partie commence. */
function endMulligan(r, force = false) {
  if (r.status !== 'mulligan' || (!force && !(r.mull[0] && r.mull[1]))) return;
  r.start = cloneState(r.g);
  r.status = 'playing'; r.version = 1;
  startTurnClock(r);
}

// ----- temps par tour (parties en ligne) : 60 s ; au-delà (4 s de marge pour le réseau), le serveur finit le tour -----
const TURN_MS = 60_000, TURN_GRACE = 4_000;
const turnTimers = new Map();
function startTurnClock(r) {
  r.turnAt = Date.now();
  clearTimeout(turnTimers.get(r.code));
  turnTimers.set(r.code, setTimeout(() => checkTurnClock(repos.rooms.get(r.code)), TURN_MS + TURN_GRACE + 50));
}
/** Tour dépassé : « fin du tour » jouée d'office pour le joueur actif. */
function checkTurnClock(r) {
  if (!r || r.status !== 'playing' || !r.g || r.g.winner !== null) return false;
  if (Date.now() - (r.turnAt ?? Date.now()) < TURN_MS + TURN_GRACE) return false;
  const seat = r.g.active;
  // défausse imposée pas faite : la dernière carte de la main part d'office
  for (let p = r.g.players[seat]; p.discardDue && p.hand.length;) {
    const a = { type: 'discard', handIdx: p.hand.length - 1 };
    try { applyAction(r.g, a); } catch { break; }
    r.actions.push({ seat, action: a, timeout: true }); r.version++;
  }
  try { applyAction(r.g, { type: 'endTurn' }); } catch { return false; }
  r.actions.push({ seat, action: { type: 'endTurn' }, timeout: true }); r.version++;
  if (r.g.winner !== null) { r.status = 'done'; logRoomEnd(r); }
  else startTurnClock(r);
  saveRoom(r);
  return true;
}

/** Nouveau salon en attente d'un adversaire (deck déjà vérifié). */
function makeRoom(u, deck, hero) {
  const r = { code: newCode(), status: 'waiting', created: Date.now(), version: 0, actions: [], g: null, seats: null,
    players: [{ pseudo: u.pseudo, faction: CARD_BY_ID[deck[0]].faction, hero, deck }] };
  repos.rooms.cache(r); saveRoom(r);
  return r;
}

const EMOTES = ['salut', 'bravo', 'merci', 'oups', 'wow', 'grr', 'attends', 'hein'];

async function roomApi(req, res, route, u, url) {
  if (route === 'prepare' && req.method === 'POST') {
    // l'invité a accepté et prépare son armée : l'invitation reste valable, l'hôte est prévenu
    const { code = '' } = await readBody(req);
    const c = String(code).toUpperCase(), r = repos.rooms.get(c);
    if (!r || r.status !== 'waiting') return send(res, 404, { error: tr(req, 'Cette partie n’est plus disponible.', 'This game is no longer available.') });
    const inv = (invites.get(u.pseudo) ?? []).find((i) => i.code === c);
    if (!inv) return send(res, 403, { error: tr(req, 'Invitation introuvable.', 'Invitation not found.') });
    inv.at = Date.now();
    const first = !r.preparing || r.preparing.pseudo !== u.pseudo || Date.now() - r.preparing.at >= 45_000;
    r.preparing = { pseudo: u.pseudo, at: Date.now() };
    if (first) saveRoom(r); else repos.rooms.cache(r);   // prévient l'hôte la première fois, ensuite simple signe de vie
    return send(res, 200, { ok: true });
  }
  if (route === 'create' && req.method === 'POST') {
    const { deck, hero } = await readBody(req);
    const err = checkDeck(req, deck, hero); if (err) return send(res, 400, { error: err });
    return send(res, 200, pub(makeRoom(u, deck, hero), u.pseudo));
  }
  if (route === 'join' && req.method === 'POST') {
    const { code = '', deck, hero } = await readBody(req);
    const r = repos.rooms.get(String(code).toUpperCase().trim());
    if (!r) return send(res, 404, { error: tr(req, 'Aucune partie avec ce code.', 'No game with that code.') });
    if (r.players.some((p) => p.pseudo === u.pseudo)) return send(res, 200, pub(r, u.pseudo));   // déjà dedans : reprise
    if (r.status !== 'waiting') return send(res, 409, { error: tr(req, 'Cette partie a déjà commencé.', 'This game has already started.') });
    const err = checkDeck(req, deck, hero); if (err) return send(res, 400, { error: err });
    r.players.push({ pseudo: u.pseudo, faction: CARD_BY_ID[deck[0]].faction, hero, deck });
    // places tirées au sort ; la place 0 commence
    r.seats = Math.random() < 0.5 ? [0, 1] : [1, 0];
    const bySeat = [0, 1].map((s) => r.players[r.seats.indexOf(s)]);
    const rng = mulberry32((Math.random() * 2 ** 32) >>> 0);
    r.g = newGame(bySeat[0].deck, bySeat[1].deck, rng, [bySeat[0].hero, bySeat[1].hero]);
    // main de départ : chaque joueur choisit les cartes à remplacer (90 s au plus, sinon il garde sa main)
    r.status = 'mulligan'; r.mull = [false, false]; r.mullAt = Date.now(); r.mullSeed = (Math.random() * 2 ** 32) >>> 0; r.version = 0;
    saveRoom(r);
    return send(res, 200, pub(r, u.pseudo));
  }
  const code = String(url.searchParams.get('code') ?? '').toUpperCase();
  const r = repos.rooms.get(code);
  if (!r || !r.players.some((p) => p.pseudo === u.pseudo)) return send(res, 404, { error: tr(req, 'Partie introuvable.', 'Game not found.') });
  const seat = pub(r, u.pseudo).seat;
  if (route === 'mulligan' && req.method === 'POST') {
    const { idx } = await readBody(req);
    if (r.status !== 'mulligan') return send(res, 409, { error: tr(req, 'La partie a déjà commencé.', 'The game has already started.') });
    if (!r.mull[seat]) {
      const ids = (Array.isArray(idx) ? idx : []).map(Number).filter((i) => Number.isInteger(i));
      mulligan(r.g, seat, ids, mulberry32((r.mullSeed + 7919 * (seat + 1)) >>> 0));
      r.mull[seat] = true;
    }
    endMulligan(r);
    saveRoom(r);
    return send(res, 200, { ok: true });
  }
  if (route === 'state' && req.method === 'GET') {
    // attente longue : répond dès que la version dépasse `v` (ou après 20 s)
    const v = Number(url.searchParams.get('v') ?? -1);
    if (r.status === 'mulligan' && Date.now() - r.mullAt > 90_000) { endMulligan(r, true); saveRoom(r); }
    checkTurnClock(r);   // serveur redémarré entre-temps : le tour dépassé est fini ici
    const e = Number(url.searchParams.get('e') ?? -1);   // dernière émote vue : une nouvelle émote réveille aussi l'attente
    if (r.version <= v && (r.emoteN ?? 0) <= e) {
      await new Promise((resolve) => { const l = waiters.get(code) ?? []; l.push(resolve); waiters.set(code, l); setTimeout(resolve, 20000); });
    }
    const out = pub(r, u.pseudo);
    if (r.status === 'mulligan') { out.hand = r.g.players[seat].hand; out.mullDone = r.mull[seat]; }
    if (v < 1 && r.start) out.start = r.start;              // état initial (après mulligans)
    out.actions = r.actions.slice(Math.max(0, v - 1));       // coups joués depuis la version v
    out.from = Math.max(1, v);
    out.emotes = r.emotes ?? [];
    return send(res, 200, out);
  }
  if (route === 'emote' && req.method === 'POST') {
    // émote (bulle « Bien joué ! »…) : n'entre pas dans les coups ; 1 toutes les 2,5 s par joueur
    const { id } = await readBody(req);
    if (!EMOTES.includes(id) || r.status !== 'playing' || seat === null) return send(res, 400, { error: tr(req, 'Émote refusée.', 'Emote refused.') });
    const now = Date.now();
    r.emoteAt ??= [0, 0];
    if (now - r.emoteAt[seat] < 2500) return send(res, 429, { error: tr(req, 'Doucement !', 'Easy there!') });
    r.emoteAt[seat] = now;
    r.emoteN = (r.emoteN ?? 0) + 1;
    r.emotes = [...(r.emotes ?? []).slice(-5), { seat, id, n: r.emoteN }];
    saveRoom(r);
    return send(res, 200, { ok: true });
  }
  if (route === 'cancel' && req.method === 'POST') {
    if (r.status !== 'waiting' || r.players[0].pseudo !== u.pseudo) return send(res, 409, { error: tr(req, 'Impossible d’annuler.', 'Can’t cancel.') });
    r.status = 'cancelled'; saveRoom(r); repos.rooms.delete(code);
    return send(res, 200, { ok: true });
  }
  if (route === 'act' && req.method === 'POST') {
    const { action, v } = await readBody(req);
    if (r.status !== 'playing') return send(res, 409, { error: tr(req, 'Partie terminée.', 'Game over.') });
    if (action?.type === 'concede') {
      r.g.winner = 1 - seat; r.g.endReason = 'abandon';
      r.actions.push({ seat, action }); r.version++; r.status = 'done'; logRoomEnd(r); saveRoom(r);
      return send(res, 200, { ok: true, version: r.version });
    }
    if (r.g.active !== seat) return send(res, 409, { error: tr(req, 'Ce n’est pas ton tour.', 'It’s not your turn.'), version: r.version });
    if (checkTurnClock(r)) return send(res, 409, { error: tr(req, 'Temps écoulé : ton tour est fini.', 'Time’s up: your turn is over.'), version: r.version });
    if (Number(v) !== r.version) return send(res, 409, { error: tr(req, 'Désynchronisé.', 'Out of sync.'), version: r.version });
    const before = r.g.active;
    try { applyAction(r.g, action); } catch (e) { return send(res, 400, { error: tr(req, 'Coup refusé.', 'Move refused.') }); }
    r.actions.push({ seat, action }); r.version++;
    if (r.g.winner !== null) { r.status = 'done'; logRoomEnd(r); }
    else if (r.g.active !== before) startTurnClock(r);
    saveRoom(r);
    return send(res, 200, { ok: true, version: r.version });
  }
  return send(res, 404, { error: tr(req, 'Inconnu.', 'Unknown.') });
}


try { migrateTrophies(); } catch (e) { console.error('migration trophées :', e?.message ?? e); }

http.createServer(async (req, res) => {
  try {
    let url = req.url ?? '/';
    if (BASE && url === BASE) { res.writeHead(301, { Location: `${BASE}/` }); return res.end(); }
    if (BASE && url.startsWith(`${BASE}/`)) url = url.slice(BASE.length);
    const am = /\/api\/admin\/([a-z]+)\/?(\?.*)?$/.exec(url);
    const rm = /\/api\/room\/([a-z]+)\/?(\?.*)?$/.exec(url);
    const m = /\/api\/([a-z]+)\/?(\?.*)?$/.exec(url);
    if (am) {
      const auth = await authService.userFromAuth(req.headers.authorization);
      if (!auth) send(res, 401, { error: 'Session expirée : reconnecte-toi.' });
      else if (!isAdmin(auth.u)) send(res, 403, { error: 'Réservé aux admins.' });
      else await adminApi(req, res, am[1], auth.u, new URL(url, 'http://x'));
    } else if (rm) {
      const auth = await authService.userFromAuth(req.headers.authorization);
      if (!auth) send(res, 401, { error: tr(req, 'Connecte-toi pour jouer en ligne.', 'Log in to play online.') });
      else await roomApi(req, res, rm[1], auth.u, new URL(url, 'http://x'));
    } else if (m) await api(req, res, m[1]);
    else if (req.method === 'GET' || req.method === 'HEAD') serveStatic(req, res, url);
    else { res.writeHead(405); res.end(); }
  } catch (e) {
    if (!res.headersSent) send(res, 400, { error: e?.message === 'trop gros' ? tr(req, 'Requête trop grosse.', 'Request too large.') : e?.message === 'JSON invalide' ? tr(req, 'Requête invalide.', 'Invalid request.') : String(e?.message ?? e) });
  }
}).listen(PORT, HOST, () => console.log(`Crépuscule : http://${HOST}:${PORT}  (données : ${DATA})`));
