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
// Journal des connexions, parties et achats : DATA_DIR/logs/AAAA-MM.jsonl (server/journal.mjs).
// Donner le rôle admin : node server/role.mjs <pseudo> admin   (sur le serveur, dans ~/crepuscule)
// Mot de passe : haché avec scrypt (sel aléatoire), jamais stocké ni journalisé en clair.
// Lancement : node server/index.mjs   (PORT et IP lus dans l'environnement ; alwaysdata les fournit)

import http from 'node:http';
import zlib from 'node:zlib';
import { createReadStream, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { randomBytes, randomInt, scryptSync, timingSafeEqual } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// moteur du jeu (TypeScript lu directement par Node ≥ 22.18 / 24)
import { applyAction, cloneState, mulberry32, mulligan, newGame } from '../src/engine.ts';
import { isValidDeck } from '../src/sim.ts';
import { CARD_BY_ID } from '../src/cards/index.ts';
import { HERO_BY_ID } from '../src/heroes.ts';
import { campaignStats, challengeStats, eventsAsc, playerGameStats, initJournal, logEvent, playerTotals, readEvents, stats } from './journal.mjs';
import { codeMail, initMail, mailEnabled, sendMail } from './mail.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const DATA = process.env.DATA_DIR || path.join(ROOT, 'data');
const USERS = path.join(DATA, 'users');
const ROOMS = path.join(DATA, 'rooms');
const SAVES = path.join(DATA, 'saves');   // historique des sauvegardes : DATA_DIR/saves/<pseudo>/<date>.json
mkdirSync(USERS, { recursive: true });
mkdirSync(SAVES, { recursive: true });
mkdirSync(ROOMS, { recursive: true });
initJournal(DATA);
initMail(DATA);

const PORT = Number(process.env.PORT || 8100);
/** Préfixe d'URL quand le site est servi sous un chemin (ex. alwaysdata : « domaine/crepuscule ») ; détecté aussi tout seul. */
const BASE = (process.env.BASE_PATH || '').replace(/\/$/, '');
const HOST = process.env.IP || '0.0.0.0';
const MAX_SAVE = 256 * 1024;          // taille max d'une sauvegarde (octets)
const MAX_TOKENS = 8;                 // sessions ouvertes par compte (appareils)

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.woff2': 'font/woff2',
};

// ---------- comptes ----------

const PSEUDO_RE = /^[\p{L}\p{N}_-]{3,20}$/u;
const keyOf = (pseudo) => pseudo.normalize('NFC').toLowerCase();
const fileOf = (pseudo) => path.join(USERS, `${encodeURIComponent(keyOf(pseudo))}.json`);

function readUser(pseudo) {
  try { return JSON.parse(readFileSync(fileOf(pseudo), 'utf8')); } catch { return null; }
}
/** Garde une copie de la sauvegarde d'un compte avant de la remplacer (au plus une toutes les 10 min, les 60 dernières) :
 *  une sauvegarde écrasée par erreur se retrouve dans DATA_DIR/saves/<pseudo>/. */
function keepSaveHistory(u) {
  if (!u.save || !Object.keys(u.save).length) return;
  const dir = path.join(SAVES, String(u.pseudo).toLowerCase().replace(/[^a-z0-9_-]/g, '_'));
  try {
    mkdirSync(dir, { recursive: true });
    const files = readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
    const last = files[files.length - 1];
    if (last && Date.now() - statSync(path.join(dir, last)).mtimeMs < 10 * 60_000) return;
    writeFileSync(path.join(dir, `${new Date().toISOString().replace(/[:.]/g, '-')}.json`), JSON.stringify({ ver: u.saveVer ?? 0, savedAt: u.savedAt ?? null, save: u.save }));
    for (const f of files.slice(0, Math.max(0, files.length + 1 - 60))) rmSync(path.join(dir, f), { force: true });
  } catch { /* l'historique ne doit jamais bloquer une sauvegarde */ }
}
function writeUser(u) {
  const f = fileOf(u.pseudo), tmp = `${f}.tmp`;
  writeFileSync(tmp, JSON.stringify(u));
  renameSync(tmp, f);   // écriture atomique
}

// ----- codes d'ami : 5 caractères (« K7QM2 »), sans caractères ambigus (0/O, 1/I/L), donné à chaque compte à la première demande -----
const CODE_ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
let codeIndex = null;   // code → pseudo, construit à la première utilisation
const codes = () => {
  if (!codeIndex) { codeIndex = new Map(); for (const x of allUsers()) if (x.friendCode) codeIndex.set(x.friendCode, x.pseudo); }
  return codeIndex;
};
const normCode = (s) => { const c = String(s).toUpperCase().replace(/[^A-Z0-9]/g, ''); return c.length === 5 ? c : ''; };
function ensureCode(u) {
  if (u.friendCode && codes().get(u.friendCode) === u.pseudo) return u.friendCode;
  let c;
  do c = normCode(Array.from({ length: 5 }, () => CODE_ABC[randomInt(CODE_ABC.length)]).join('')); while (codes().has(c));
  u.friendCode = c; codes().set(c, u.pseudo); writeUser(u);
  return c;
}
const codeTries = new Map();   // pseudo → essais de codes faux récents (anti devinette)
/** Réponse secrète comparée sans majuscules, accents ni espaces superflus. */
const normAnswer = (a) => String(a).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 100);
const hashOf = (mdp, salt) => scryptSync(mdp, Buffer.from(salt, 'hex'), 64).toString('hex');
function checkPassword(u, mdp) {
  const a = Buffer.from(hashOf(mdp, u.salt), 'hex'), b = Buffer.from(u.hash, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}
function newToken(u) {
  const t = randomBytes(32).toString('hex');
  u.tokens = [{ t, at: Date.now() }, ...(u.tokens ?? [])].slice(0, MAX_TOKENS);
  return t;
}
/** Jeton « pseudo.secret » : le pseudo dit quel fichier lire, le secret est comparé aux sessions du compte. */
function userFromAuth(req) {
  const m = /^Bearer (.+)\.([0-9a-f]{64})$/.exec(req.headers.authorization ?? '');
  if (!m) return null;
  const u = readUser(decodeURIComponent(m[1]));
  if (!u || u.banned) return null;
  const ok = (u.tokens ?? []).some((x) => x.t.length === m[2].length && timingSafeEqual(Buffer.from(x.t), Buffer.from(m[2])));
  return ok ? { u, secret: m[2] } : null;
}
const tokenFor = (u, secret) => `${encodeURIComponent(u.pseudo)}.${secret}`;

// ----- adresse e-mail : obligatoire à l'inscription, confirmée par un code à 6 chiffres, sert à se connecter et à
// retrouver son mot de passe. Codes : empreinte seule (u.codes[kind] = {salt, h, exp, tries, sent}), 30 min, 5 essais,
// renvoi limité à 1 par minute. Jamais montrée aux autres joueurs.
const EMAIL_RE = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[a-z]{2,}$/i;
const normEmail = (e) => { const x = String(e ?? '').trim().toLowerCase(); return x.length <= 120 && EMAIL_RE.test(x) ? x : ''; };
let emailIndex = null;   // adresse → pseudo, construit à la première utilisation
const emails = () => {
  if (!emailIndex) { emailIndex = new Map(); for (const x of allUsers()) if (x.email) emailIndex.set(x.email, x.pseudo); }
  return emailIndex;
};
/** Compte qui porte cette adresse (l'index est revérifié : un compte supprimé ou une adresse changée ne compte plus). */
function userByEmail(email) {
  const p = emails().get(email);
  const u = p ? readUser(p) : null;
  return u && u.email === email ? u : null;
}
/** Compte à partir de ce qu'on tape pour se connecter : son pseudo, ou son adresse e-mail. */
function userByLogin(login) {
  const l = String(login ?? '').trim();
  if (l.includes('@')) { const e = normEmail(l); return e ? userByEmail(e) : null; }
  return PSEUDO_RE.test(l) ? readUser(l) : null;
}
const CODE_MS = 30 * 60_000, CODE_TRIES = 5, RESEND_MS = 60_000;
function newMailCode(u, kind) {
  const code = String(randomInt(1_000_000)).padStart(6, '0'), salt = randomBytes(16).toString('hex');
  u.codes = { ...(u.codes ?? {}), [kind]: { salt, h: hashOf(code, salt), exp: Date.now() + CODE_MS, tries: 0, sent: Date.now() } };
  return code;
}
/** 'ok' | 'bad' (faux, essai compté) | 'expired' (périmé ou trop d'essais : redemander un code). Écrit u si besoin. */
function useCode(u, kind, code) {
  const c = u.codes?.[kind];
  if (!c || Date.now() > c.exp || c.tries >= CODE_TRIES) return 'expired';
  const a = Buffer.from(hashOf(String(code ?? '').replace(/\D/g, '').slice(0, 6), c.salt), 'hex'), b = Buffer.from(c.h, 'hex');
  if (a.length === b.length && timingSafeEqual(a, b)) { delete u.codes[kind]; return 'ok'; }
  c.tries++; writeUser(u);
  return c.tries >= CODE_TRIES ? 'expired' : 'bad';
}
const recentlySent = (u, kind) => Date.now() - (u.codes?.[kind]?.sent ?? 0) < RESEND_MS;
/** Adresse publique du site (liens et image des e-mails). */
const siteOf = (req) => process.env.SITE_URL || `${req.headers['x-forwarded-proto'] ?? 'https'}://${req.headers.host}${BASE}`;
/** Envoie le code par e-mail (sans bloquer la réponse si le serveur de mail traîne : échec noté dans le journal). */
function mailCode(req, u, kind, to, code) {
  if (!mailEnabled()) { console.log(`[mail] désactivé : code ${kind} pour ${u.pseudo} non envoyé`); return; }
  const en = String(req.headers['x-lang'] ?? '').toLowerCase() === 'en';
  sendMail(codeMail({ to, pseudo: u.pseudo, code, kind, en, site: siteOf(req) }))
    .then(() => logEvent('mail', u.pseudo, { kind }))
    .catch((e) => { console.error('[mail]', e.message); logEvent('mail_fail', u.pseudo, { kind, error: String(e.message).slice(0, 200) }); });
}
/** Ce que le jeu sait du compte connecté. */
const me = (u) => ({ pseudo: u.pseudo, role: u.role ?? 'joueur', secret: !!u.secretQ, email: u.email ?? null, emailOk: !!u.emailOk, mail: mailEnabled() });

// limite des essais de connexion : 10 par minute et par adresse
const tries = new Map();
function tooMany(ip) {
  const now = Date.now(), list = (tries.get(ip) ?? []).filter((t) => now - t < 60_000);
  list.push(now);
  tries.set(ip, list);
  return list.length > 10;
}

// ---------- HTTP ----------

/** Message pour le joueur dans la langue de l'en-tête X-Lang envoyé par le jeu (français par défaut). */
const tr = (req, fr, en) => (String(req.headers['x-lang'] ?? '').toLowerCase() === 'en' ? en : fr);

const send = (res, code, body) => {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
};

function readBody(req) {
  return new Promise((resolve, reject) => {
    let n = 0;
    const chunks = [];
    req.on('data', (c) => { n += c.length; if (n > MAX_SAVE + 4096) { reject(new Error('trop gros')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); } catch { reject(new Error('JSON invalide')); } });
    req.on('error', reject);
  });
}

const ipOf = (req) => (req.headers['x-forwarded-for'] ?? req.socket.remoteAddress ?? '').toString().split(',')[0].trim();
/** Appareil, en clair et court (pour l'historique de connexion). */
function deviceOf(req) {
  const ua = String(req.headers['user-agent'] ?? '');
  const os = /iPhone|iPad/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : '?';
  const nav = /Edg\//.test(ua) ? 'Edge' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : '?';
  return `${nav} · ${os}`;
}
/** Note la dernière visite du compte (écrite par l'appelant). */
const touch = (u, req) => { u.lastSeen = new Date().toISOString(); u.lastIp = ipOf(req); };
const isAdmin = (u) => u.role === 'admin';

// présence (dernier signe de vie, à l'accueil ou en partie) et invitations en duel : en mémoire seulement
const presence = new Map(), invites = new Map();
const ONLINE_MS = 40_000, INVITE_MS = 120_000;

async function api(req, res, route) {
  const ip = ipOf(req);
  if (route === 'ping') return send(res, 200, { ok: true });

  if ((route === 'register' || route === 'login') && req.method === 'POST') {
    if (tooMany(ip)) return send(res, 429, { error: tr(req, 'Trop d’essais, réessaie dans une minute.', 'Too many tries, try again in a minute.') });
    const { pseudo = '', mdp = '', email = '' } = await readBody(req);
    const p = String(pseudo).trim(), m = String(mdp);
    let u, code = null;
    if (route === 'register') {
      if (!PSEUDO_RE.test(p)) return send(res, 400, { field: 'pseudo', error: tr(req, 'Pseudo : 3 à 20 lettres, chiffres, - ou _.', 'Username: 3 to 20 letters, digits, - or _.') });
      const e = normEmail(email);
      if (!e) return send(res, 400, { field: 'email', error: tr(req, 'Cette adresse e-mail n’est pas valide.', 'That email address isn’t valid.') });
      if (m.length < 6 || m.length > 200) return send(res, 400, { field: 'mdp', error: tr(req, 'Mot de passe : au moins 6 caractères.', 'Password: at least 6 characters.') });
      if (readUser(p)) return send(res, 409, { field: 'pseudo', error: tr(req, 'Ce pseudo est déjà pris.', 'That username is already taken.') });
      if (userByEmail(e)) return send(res, 409, { field: 'email', error: tr(req, 'Cette adresse a déjà un compte : connecte-toi, ou « Mot de passe oublié ».', 'That address already has an account: log in, or use “Forgot your password”.') });
      const salt = randomBytes(16).toString('hex');
      u = { pseudo: p, email: e, emailOk: false, salt, hash: hashOf(m, salt), created: new Date().toISOString(), tokens: [], save: null };
      code = newMailCode(u, 'verify');
      emails().set(e, p);
    } else if (!(u = userByLogin(pseudo)) || !checkPassword(u, m)) {
      if (u) logEvent('login_fail', u.pseudo, { ip, device: deviceOf(req) });   // compte existant seulement
      return send(res, 401, { error: tr(req, 'Pseudo ou mot de passe incorrect.', 'Wrong username or password.') });
    }
    if (u.banned) {
      logEvent('login_fail', u.pseudo, { ip, device: deviceOf(req), banned: true });
      return send(res, 403, { error: tr(req, 'Ce compte est suspendu.', 'This account is suspended.') });
    }
    const secret = newToken(u);
    touch(u, req);
    writeUser(u);
    logEvent(route, u.pseudo, { ip, device: deviceOf(req) });
    if (code) mailCode(req, u, 'verify', u.email, code);
    return send(res, 200, { token: tokenFor(u, secret), ...me(u), save: u.save, ver: u.saveVer ?? 0 });
  }

  // ----- inscription : pseudo / adresse libres ? (vérifié pendant la saisie) -----
  if (route === 'available' && req.method === 'POST') {
    const { pseudo, email } = await readBody(req);
    const out = {};
    if (pseudo !== undefined) { const p = String(pseudo).trim(); out.pseudo = !PSEUDO_RE.test(p) ? 'invalid' : readUser(p) ? 'taken' : 'free'; }
    if (email !== undefined) { const e = normEmail(email); out.email = !e ? 'invalid' : userByEmail(e) ? 'taken' : 'free'; }
    return send(res, 200, out);
  }

  // ----- mot de passe oublié : code envoyé à l'adresse confirmée (même réponse que le compte existe ou non) -----
  if (route === 'forgot' && req.method === 'POST') {
    if (tooMany(ip)) return send(res, 429, { error: tr(req, 'Trop d’essais, réessaie dans une minute.', 'Too many tries, try again in a minute.') });
    const { login = '' } = await readBody(req);
    const u = userByLogin(login);
    if (u && u.email && u.emailOk && !u.banned && !recentlySent(u, 'reset')) {
      const code = newMailCode(u, 'reset'); writeUser(u);
      mailCode(req, u, 'reset', u.email, code);
      logEvent('forgot', u.pseudo, { ip });
    }
    return send(res, 200, { ok: true, mail: mailEnabled() });
  }
  if (route === 'reset' && req.method === 'POST') {
    if (tooMany(ip)) return send(res, 429, { error: tr(req, 'Trop d’essais, réessaie dans une minute.', 'Too many tries, try again in a minute.') });
    const { login = '', code = '', mdp = '' } = await readBody(req);
    if (String(mdp).length < 6 || String(mdp).length > 200) return send(res, 400, { field: 'mdp', error: tr(req, 'Mot de passe : au moins 6 caractères.', 'Password: at least 6 characters.') });
    const u = userByLogin(login);
    const r = u ? useCode(u, 'reset', code) : 'bad';
    if (r === 'bad') return send(res, 401, { field: 'code', error: tr(req, 'Code incorrect.', 'Wrong code.') });
    if (r === 'expired') return send(res, 410, { field: 'code', error: tr(req, 'Code périmé : demandes-en un nouveau.', 'Code expired: ask for a new one.') });
    if (u.banned) return send(res, 403, { error: tr(req, 'Ce compte est suspendu.', 'This account is suspended.') });
    u.salt = randomBytes(16).toString('hex'); u.hash = hashOf(String(mdp), u.salt);
    u.tokens = [];   // toutes les anciennes sessions sont fermées
    const secret = newToken(u);
    touch(u, req); writeUser(u);
    logEvent('recover', u.pseudo, { ip, device: deviceOf(req), by: 'email' });
    return send(res, 200, { token: tokenFor(u, secret), ...me(u), save: u.save, ver: u.saveVer ?? 0 });
  }

  // ----- mot de passe oublié : question secrète -----
  if (route === 'question' && req.method === 'POST') {
    if (tooMany(ip)) return send(res, 429, { error: tr(req, 'Trop d’essais, réessaie dans une minute.', 'Too many tries, try again in a minute.') });
    const { pseudo = '' } = await readBody(req);
    const u = PSEUDO_RE.test(String(pseudo).trim()) ? readUser(String(pseudo).trim()) : null;
    if (!u || !u.secretQ) return send(res, 404, { error: tr(req, 'Pas de question secrète pour ce compte : contacte un admin.', 'No security question for this account: contact an admin.') });
    return send(res, 200, { question: u.secretQ });
  }
  if (route === 'recover' && req.method === 'POST') {
    if (tooMany(ip)) return send(res, 429, { error: tr(req, 'Trop d’essais, réessaie dans une minute.', 'Too many tries, try again in a minute.') });
    const { pseudo = '', answer = '', mdp = '' } = await readBody(req);
    const u = PSEUDO_RE.test(String(pseudo).trim()) ? readUser(String(pseudo).trim()) : null;
    if (!u || !u.secretQ || !u.secretA) return send(res, 404, { error: tr(req, 'Pas de question secrète pour ce compte : contacte un admin.', 'No security question for this account: contact an admin.') });
    if (String(mdp).length < 6 || String(mdp).length > 200) return send(res, 400, { error: tr(req, 'Mot de passe : au moins 6 caractères.', 'Password: at least 6 characters.') });
    const a = Buffer.from(hashOf(normAnswer(answer), u.secretSalt), 'hex'), b = Buffer.from(u.secretA, 'hex');
    if (a.length !== b.length || !timingSafeEqual(a, b)) { logEvent('recover_fail', u.pseudo, { ip }); return send(res, 401, { error: tr(req, 'Mauvaise réponse.', 'Wrong answer.') }); }
    if (u.banned) return send(res, 403, { error: tr(req, 'Ce compte est suspendu.', 'This account is suspended.') });
    u.salt = randomBytes(16).toString('hex'); u.hash = hashOf(String(mdp), u.salt);
    u.tokens = [];   // toutes les anciennes sessions sont fermées
    const secret = newToken(u);
    touch(u, req); writeUser(u);
    logEvent('recover', u.pseudo, { ip, device: deviceOf(req) });
    return send(res, 200, { token: tokenFor(u, secret), ...me(u), save: u.save, ver: u.saveVer ?? 0 });
  }

  const auth = userFromAuth(req);
  if (!auth) return send(res, 401, { error: tr(req, 'Session expirée : reconnecte-toi.', 'Session expired: please log in again.') });
  const { u, secret } = auth;
  if (route === 'save' && req.method === 'GET') {
    // appelé au lancement du jeu avec une session déjà ouverte : c'est une « connexion » pour l'historique
    touch(u, req);
    writeUser(u);
    logEvent('session', u.pseudo, { ip, device: deviceOf(req) });
    return send(res, 200, { ...me(u), trophies: u.trophies ?? 0, save: u.save, ver: u.saveVer ?? 0 });
  }
  // pouls du jeu (toutes les 20 s) : version actuelle de la sauvegarde ; plus récente que la sienne, le jeu la recharge
  if (route === 'ver') return send(res, 200, { ver: u.saveVer ?? 0 });
  if (route === 'event' && req.method === 'POST') return clientEvent(req, res, u);
  if (route === 'save' && req.method === 'PUT') {
    // la sauvegarde du serveur est la seule qui compte : on n'accepte une nouvelle version que si elle part de la
    // version actuelle (`ver`). Un onglet ou un appareil resté sur une version plus ancienne (ou un ancien client sans
    // `ver`) est refusé (409) et doit recharger : il ne peut plus écraser une progression plus récente.
    const { save, ver } = await readBody(req);
    if (!save || typeof save !== 'object' || JSON.stringify(save).length > MAX_SAVE) return send(res, 400, { error: tr(req, 'Sauvegarde invalide.', 'Invalid save.') });
    const cur = u.saveVer ?? 0;
    if (ver !== cur) return send(res, 409, { error: tr(req, 'Ta progression a changé ailleurs (autre onglet ou appareil).', 'Your progress changed elsewhere (another tab or device).'), ver: cur });
    keepSaveHistory(u);
    u.save = save;
    u.saveVer = cur + 1;
    u.savedAt = new Date().toISOString();
    writeUser(u);
    return send(res, 200, { ok: true, ver: u.saveVer });
  }
  // ----- amis : liste, demandes, présence, invitations en duel -----
  if (route === 'friends' && req.method === 'POST') {
    const { where = 'menu' } = await readBody(req);
    presence.set(u.pseudo, { at: Date.now(), where: where === 'game' ? 'game' : 'menu' });
    const st = (p) => { const x = presence.get(p); const on = !!x && Date.now() - x.at < ONLINE_MS; return { pseudo: p, online: on, inGame: on && x.where === 'game' }; };
    const inv = (invites.get(u.pseudo) ?? []).filter((i) => Date.now() - i.at < INVITE_MS && loadRoom(i.code)?.status === 'waiting');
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
      const c = normCode(code), owner = c ? codes().get(c) : undefined;
      if (!owner) { codeTries.set(u.pseudo, [...tries, now]); return send(res, 404, { error: tr(req, 'Aucun joueur avec ce code.', 'No player with that code.') }); }
      if (owner === u.pseudo) return send(res, 400, { error: tr(req, 'C’est ton propre code.', 'That’s your own code.') });
      p = owner;
    }
    const t = PSEUDO_RE.test(p) ? readUser(p) : null;
    const add = (list, x) => [...new Set([...(list ?? []), x])], del = (list, x) => (list ?? []).filter((y) => y !== x);
    if (!t && (action === 'remove' || action === 'refuse')) {   // compte supprimé entre-temps : on nettoie seulement chez soi
      u.friends = del(u.friends, p); u.friendIn = del(u.friendIn, p); u.friendOut = del(u.friendOut, p); writeUser(u);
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
        writeUser(u); writeUser(t);
        return send(res, 200, { ok: true, state: 'ami', pseudo: t.pseudo });
      }
      if ((t.friendIn ?? []).length >= 50) return send(res, 400, { error: tr(req, 'Ce joueur a trop de demandes en attente.', 'This player has too many pending requests.') });
      t.friendIn = add(t.friendIn, u.pseudo); u.friendOut = add(u.friendOut, t.pseudo);
      writeUser(u); writeUser(t);
      return send(res, 200, { ok: true, state: 'demande', pseudo: t.pseudo });
    }
    if (action === 'refuse' || action === 'remove') {
      u.friends = del(u.friends, t.pseudo); t.friends = del(t.friends, u.pseudo);
      u.friendIn = del(u.friendIn, t.pseudo); t.friendOut = del(t.friendOut, u.pseudo);
      u.friendOut = del(u.friendOut, t.pseudo); t.friendIn = del(t.friendIn, u.pseudo);
      writeUser(u); writeUser(t);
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
    logEvent('invite', u.pseudo, { to: p });
    return send(res, 200, pub(room, u.pseudo));
  }
  if (route === 'decline' && req.method === 'POST') {
    const { code = '' } = await readBody(req);
    const c = String(code).toUpperCase();
    const mine = (invites.get(u.pseudo) ?? []).find((i) => i.code === c);
    invites.set(u.pseudo, (invites.get(u.pseudo) ?? []).filter((i) => i.code !== c));
    const room = mine ? loadRoom(c) : null;
    if (room && room.status === 'waiting') { room.status = 'declined'; room.declinedBy = u.pseudo; saveRoom(room); }
    return send(res, 200, { ok: true });
  }

  // ----- compte : changer de mot de passe, question secrète -----
  if (route === 'account' && req.method === 'GET') return send(res, 200, { ...me(u), question: u.secretQ ?? null, trophies: u.trophies ?? 0 });

  // ----- adresse e-mail du compte : confirmer (code), renvoyer le code, ajouter ou changer d'adresse -----
  if (route === 'verify' && req.method === 'POST') {
    if (tooMany(ip)) return send(res, 429, { error: tr(req, 'Trop d’essais, réessaie dans une minute.', 'Too many tries, try again in a minute.') });
    if (u.emailOk) return send(res, 200, me(u));
    const { code = '' } = await readBody(req);
    const r = useCode(u, 'verify', code);
    if (r === 'bad') return send(res, 401, { error: tr(req, 'Code incorrect.', 'Wrong code.') });
    if (r === 'expired') return send(res, 410, { error: tr(req, 'Code périmé : demandes-en un nouveau.', 'Code expired: ask for a new one.') });
    u.emailOk = true; writeUser(u);
    logEvent('email_ok', u.pseudo, { ip });
    return send(res, 200, me(u));
  }
  if (route === 'resend' && req.method === 'POST') {
    if (!u.email || u.emailOk) return send(res, 200, me(u));
    if (recentlySent(u, 'verify')) return send(res, 429, { error: tr(req, 'Code déjà envoyé : attends une minute avant d’en redemander un.', 'Code already sent: wait a minute before asking again.') });
    const code = newMailCode(u, 'verify'); writeUser(u);
    mailCode(req, u, 'verify', u.email, code);
    return send(res, 200, me(u));
  }
  if (route === 'email' && req.method === 'POST') {
    if (tooMany(ip)) return send(res, 429, { error: tr(req, 'Trop d’essais, réessaie dans une minute.', 'Too many tries, try again in a minute.') });
    const { email = '', mdp } = await readBody(req);
    // changer une adresse déjà confirmée demande le mot de passe ; corriger une adresse pas encore confirmée, non
    if (u.emailOk && !checkPassword(u, String(mdp ?? ''))) return send(res, 401, { field: 'mdp', error: tr(req, 'Mot de passe incorrect.', 'Wrong password.') });
    const e = normEmail(email);
    if (!e) return send(res, 400, { field: 'email', error: tr(req, 'Cette adresse e-mail n’est pas valide.', 'That email address isn’t valid.') });
    if (e === u.email && u.emailOk) return send(res, 200, me(u));
    const other = userByEmail(e);
    if (other && other.pseudo !== u.pseudo) return send(res, 409, { field: 'email', error: tr(req, 'Cette adresse est déjà utilisée par un autre compte.', 'That address is already used by another account.') });
    if (e === u.email && recentlySent(u, 'verify')) return send(res, 200, me(u));
    u.email = e; u.emailOk = false;
    const code = newMailCode(u, 'verify'); writeUser(u);
    emails().set(e, u.pseudo);
    logEvent('email', u.pseudo, { ip });
    mailCode(req, u, 'verify', e, code);
    return send(res, 200, me(u));
  }
  // profil public d'un joueur (hauts faits, trophées de campagne) : compteurs, héros battus, cartes possédées
  if (route === 'profile' && req.method === 'GET') {
    const who = readUser(String(new URL(req.url, 'http://x').searchParams.get('pseudo') ?? ''));
    if (!who || who.banned) return send(res, 404, { error: tr(req, 'Joueur introuvable.', 'Player not found.') });
    const sv = who.save ?? {}, st = parse(sv['crepuscule.stats'], null);
    if (st) delete st.seen;
    const beaten = { ...(parse(sv['crepuscule.campagne'], {})?.beaten ?? {}), ...(parse(sv['crepuscule.campagne2'], {})?.beaten ?? {}) };
    return send(res, 200, { pseudo: who.pseudo, trophies: who.trophies ?? 0, created: who.created ?? null, friends: (who.friends ?? []).length,
      stats: st, journal: playerGameStats(who.pseudo), history: parse(sv[HIST], []), beaten, owned: parse(sv[COLL], null)?.owned ?? {},
      showcase: typeof sv['crepuscule.vitrine'] === 'string' ? sv['crepuscule.vitrine'].slice(0, 80) : null,
      title: typeof sv['crepuscule.titre'] === 'string' ? sv['crepuscule.titre'].slice(0, 40) : null,
      challenges: parse(sv['crepuscule.defis'], {})?.won ?? {}, stories: parse(sv['crepuscule.histoires'], {}) ?? {} });
  }
  if (route === 'ranking' && req.method === 'GET') {
    const all = getRanking(), pos = all.findIndex((x) => x.pseudo === u.pseudo);
    return send(res, 200, { top: all.slice(0, 100), total: all.length, me: { pseudo: u.pseudo, trophies: u.trophies ?? 0, best: u.bestTrophies ?? 0, rank: pos >= 0 ? pos + 1 : null } });
  }
  if (route === 'password' && req.method === 'POST') {
    if (tooMany(ip)) return send(res, 429, { error: tr(req, 'Trop d’essais, réessaie dans une minute.', 'Too many tries, try again in a minute.') });
    const { old = '', mdp = '' } = await readBody(req);
    if (!checkPassword(u, String(old))) return send(res, 401, { error: tr(req, 'Mot de passe actuel incorrect.', 'Current password is wrong.') });
    if (String(mdp).length < 6 || String(mdp).length > 200) return send(res, 400, { error: tr(req, 'Nouveau mot de passe : au moins 6 caractères.', 'New password: at least 6 characters.') });
    u.salt = randomBytes(16).toString('hex'); u.hash = hashOf(String(mdp), u.salt);
    u.tokens = (u.tokens ?? []).filter((x) => x.t === secret);   // les autres appareils sont déconnectés
    writeUser(u);
    logEvent('password', u.pseudo, { ip, device: deviceOf(req) });
    return send(res, 200, { ok: true });
  }
  if (route === 'secret' && req.method === 'POST') {
    if (tooMany(ip)) return send(res, 429, { error: tr(req, 'Trop d’essais, réessaie dans une minute.', 'Too many tries, try again in a minute.') });
    const { mdp = '', question = '', answer = '' } = await readBody(req);
    if (!checkPassword(u, String(mdp))) return send(res, 401, { error: tr(req, 'Mot de passe incorrect.', 'Wrong password.') });
    const q = String(question).trim().slice(0, 120), a = normAnswer(answer);
    if (q.length < 5) return send(res, 400, { error: tr(req, 'Choisis une question.', 'Pick a question.') });
    if (a.length < 2) return send(res, 400, { error: tr(req, 'Réponse trop courte.', 'Answer too short.') });
    u.secretQ = q; u.secretSalt = randomBytes(16).toString('hex'); u.secretA = hashOf(a, u.secretSalt);
    writeUser(u);
    logEvent('secret', u.pseudo, { ip });
    return send(res, 200, { ok: true });
  }
  if (route === 'logout' && req.method === 'POST') {
    u.tokens = (u.tokens ?? []).filter((x) => x.t !== secret);
    writeUser(u);
    logEvent('logout', u.pseudo, { ip });
    return send(res, 200, { ok: true });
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
  logEvent(b.type, u.pseudo, ev);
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
  writeUser(u);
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
  const us = r.players.map((p) => readUser(p.pseudo));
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
  us.forEach(writeUser);
  r.trophies = out;
  rankingAt = 0;   // classement à recalculer
}
let ranking = [], rankingAt = 0;

// Migration (une fois) : trophées recalculés pour les comptes existants en rejouant le journal des parties,
// du plus ancien au plus récent, avec les règles de base (en ligne +30 / −8, ordinateur +5 / −1, 50 par jour
// au plus contre l'ordinateur, pas de perte sous 100, jamais sous 0).
function migrateTrophies() {
  const mark = path.join(DATA, 'migration-trophees-v1');
  if (existsSync(mark)) return;
  const st = new Map(), day = new Map();
  for (const e of eventsAsc('game')) {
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
  for (const u of allUsers()) {
    const s = st.get(keyOf(u.pseudo));
    if (!s) continue;
    u.trophies = s.t; u.bestTrophies = s.best; u.rankedGames = Math.max(u.rankedGames ?? 0, s.n);
    writeUser(u); n++;
  }
  writeFileSync(mark, new Date().toISOString());
  console.log(`migration trophées : ${n} comptes`);
}
function getRanking() {
  if (Date.now() - rankingAt > 30_000) {
    ranking = allUsers().filter((x) => ((x.rankedGames ?? 0) > 0 || (x.bestTrophies ?? 0) > 0 || (x.botRanked ?? []).length > 0) && !x.banned)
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
    logEvent('game', p.pseudo, { mode: 'en ligne', code: r.code, result: w === 'draw' ? 'égalité' : w === seat ? 'victoire' : 'défaite',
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

const COLL = 'crepuscule.collection', HIST = 'crepuscule.historique', STAMP = 'crepuscule.maj';
const parse = (s, d) => { try { return JSON.parse(s) ?? d; } catch { return d; } };

function allUsers() {
  const out = [];
  for (const f of readdirSync(USERS)) {
    if (!f.endsWith('.json')) continue;
    try { out.push(JSON.parse(readFileSync(path.join(USERS, f), 'utf8'))); } catch { /* fichier abîmé : ignoré */ }
  }
  return out;
}
function summary(u) {
  const coll = parse(u.save?.[COLL], null), hist = parse(u.save?.[HIST], []);
  const owned = coll?.owned ?? {};
  return {
    pseudo: u.pseudo, role: u.role ?? 'joueur', banned: u.banned ?? null, created: u.created, lastSeen: u.lastSeen ?? null,
    lastIp: u.lastIp ?? null, savedAt: u.savedAt ?? null, sessions: (u.tokens ?? []).length, secret: !!u.secretQ, email: u.email ?? null, emailOk: !!u.emailOk, trophies: u.trophies ?? 0,
    gems: coll?.gems ?? null, cards: Object.values(owned).reduce((a, n) => a + (Number(n) || 0), 0), distinct: Object.values(owned).filter((n) => n > 0).length,
    games: Array.isArray(hist) ? hist.length : 0, wins: Array.isArray(hist) ? hist.filter((h) => h.result === 'victoire').length : 0,
  };
}
function detail(u) {
  const decks = {};
  for (const [k, v] of Object.entries(u.save ?? {})) if (k.startsWith('duel-deck-')) decks[k.slice(10)] = parse(v, []);
  return { ...summary(u), owned: parse(u.save?.[COLL], null)?.owned ?? {}, decks,
    tokens: (u.tokens ?? []).map((t) => ({ at: t.at })), history: parse(u.save?.[HIST], []) };
}

async function adminApi(req, res, route, admin, url) {
  if (req.method === 'GET') {
    if (route === 'users') return send(res, 200, { users: allUsers().map(summary).sort((a, b) => String(b.lastSeen ?? '').localeCompare(String(a.lastSeen ?? ''))) });
    if (route === 'user') {
      const u = readUser(String(url.searchParams.get('pseudo') ?? ''));
      if (!u) return send(res, 404, { error: 'Compte introuvable.' });
      return send(res, 200, { user: detail(u), totals: playerTotals(u.pseudo) });
    }
    if (route === 'events') {
      const type = url.searchParams.get('type');
      return send(res, 200, readEvents({
        pseudo: url.searchParams.get('pseudo') || undefined,
        types: type ? type.split(',') : undefined,
        offset: Math.max(0, Number(url.searchParams.get('offset')) || 0),
        limit: Math.min(100, Math.max(1, Number(url.searchParams.get('limit')) || 10)),
      }));
    }
    if (route === 'campaign') return send(res, 200, { heroes: campaignStats() });
    if (route === 'challenges') return send(res, 200, { challenges: challengeStats() });
    if (route === 'stats') {
      const users = allUsers();
      return send(res, 200, { ...stats(14), accounts: users.length, admins: users.filter(isAdmin).length, banned: users.filter((u) => u.banned).length });
    }
    return send(res, 404, { error: 'Inconnu.' });
  }
  if (req.method !== 'POST') return send(res, 405, { error: 'Méthode.' });
  const b = await readBody(req);
  const u = readUser(String(b.pseudo ?? ''));
  if (!u) return send(res, 404, { error: 'Compte introuvable.' });
  const self = keyOf(u.pseudo) === keyOf(admin.pseudo);
  const note = (action, extra = {}) => logEvent('admin', u.pseudo, { by: admin.pseudo, action, ...extra });

  if (route === 'role') {
    const role = b.role === 'admin' ? 'admin' : 'joueur';
    if (self && role !== 'admin') return send(res, 409, { error: 'Tu ne peux pas te retirer le rôle admin.' });
    if (role === 'admin') u.role = 'admin'; else delete u.role;
    writeUser(u); note('rôle', { role });
  } else if (route === 'ban') {
    if (self) return send(res, 409, { error: 'Tu ne peux pas te suspendre toi-même.' });
    if (b.banned) { u.banned = { at: new Date().toISOString(), by: admin.pseudo, reason: str(b.reason, 200) }; u.tokens = []; }
    else delete u.banned;
    writeUser(u); note(b.banned ? 'suspension' : 'réactivation', b.banned ? { reason: str(b.reason, 200) } : {});
  } else if (route === 'kick') {
    u.tokens = self ? (u.tokens ?? []).filter((t) => req.headers.authorization?.endsWith(t.t)) : [];
    writeUser(u); note('déconnexion forcée');
  } else if (route === 'password') {
    const m = String(b.mdp ?? '');
    if (m.length < 6 || m.length > 200) return send(res, 400, { error: 'Mot de passe : au moins 6 caractères.' });
    u.salt = randomBytes(16).toString('hex'); u.hash = hashOf(m, u.salt);
    if (!self) u.tokens = [];
    writeUser(u); note('mot de passe');
  } else if (route === 'gems') {
    const n = int(b.gems);
    if (n === null || n < 0 || n > 99_999_999) return send(res, 400, { error: 'Nombre de gemmes invalide (de 0 à 99 999 999, chiffres seulement).' });
    const coll = parse(u.save?.[COLL], null);
    if (!coll) return send(res, 409, { error: 'Ce compte n’a pas encore de sauvegarde.' });
    const before = coll.gems;
    coll.gems = n;
    keepSaveHistory(u);
    u.save[COLL] = JSON.stringify(coll);
    u.save[STAMP] = String(Date.now());
    u.saveVer = (u.saveVer ?? 0) + 1;      // nouvelle version : un jeu ouvert sur l'ancienne est refusé et recharge celle-ci
    if (!self) u.tokens = [];              // le joueur se reconnecte et recharge cette sauvegarde
    writeUser(u); note('gemmes', { before, after: n });
  } else if (route === 'delete') {
    if (self) return send(res, 409, { error: 'Tu ne peux pas supprimer ton propre compte ici.' });
    rmSync(fileOf(u.pseudo));
    note('suppression');
    return send(res, 200, { ok: true });
  } else return send(res, 404, { error: 'Inconnu.' });
  return send(res, 200, { ok: true, user: summary(u) });
}

// ---------- parties en ligne (salons à code) ----------
// Un salon : { code, status: 'waiting' | 'playing' | 'done', players: [{pseudo, faction, hero, deck}], seats: [i0, i1],
//   g (état de la partie), actions: [{seat, action}], version, created }. Le serveur applique chaque coup avec le moteur ;
// les clients rejouent les coups reçus (moteur déterministe). Sauvegardé dans DATA_DIR/rooms/<code>.json.
const rooms = new Map();
const waiters = new Map();   // code → [resolve] (requêtes en attente d'un changement)
const roomFile = (code) => path.join(ROOMS, `${code}.json`);
function loadRoom(code) {
  if (rooms.has(code)) return rooms.get(code);
  try { const r = JSON.parse(readFileSync(roomFile(code), 'utf8')); rooms.set(code, r); return r; } catch { return null; }
}
function saveRoom(r) {
  r.updated = Date.now();
  writeFileSync(`${roomFile(r.code)}.tmp`, JSON.stringify(r));
  renameSync(`${roomFile(r.code)}.tmp`, roomFile(r.code));
  for (const w of waiters.get(r.code) ?? []) w();
  waiters.delete(r.code);
}
const newCode = () => { const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let c; do { c = Array.from({ length: 5 }, () => L[Math.floor(Math.random() * L.length)]).join(''); } while (loadRoom(c)); return c; };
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
  turnTimers.set(r.code, setTimeout(() => checkTurnClock(loadRoom(r.code)), TURN_MS + TURN_GRACE + 50));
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
  rooms.set(r.code, r); saveRoom(r);
  return r;
}

const EMOTES = ['salut', 'bravo', 'merci', 'oups', 'wow', 'grr', 'attends', 'hein'];

async function roomApi(req, res, route, u, url) {
  if (route === 'prepare' && req.method === 'POST') {
    // l'invité a accepté et prépare son armée : l'invitation reste valable, l'hôte est prévenu
    const { code = '' } = await readBody(req);
    const c = String(code).toUpperCase(), r = loadRoom(c);
    if (!r || r.status !== 'waiting') return send(res, 404, { error: tr(req, 'Cette partie n’est plus disponible.', 'This game is no longer available.') });
    const inv = (invites.get(u.pseudo) ?? []).find((i) => i.code === c);
    if (!inv) return send(res, 403, { error: tr(req, 'Invitation introuvable.', 'Invitation not found.') });
    inv.at = Date.now();
    const first = !r.preparing || r.preparing.pseudo !== u.pseudo || Date.now() - r.preparing.at >= 45_000;
    r.preparing = { pseudo: u.pseudo, at: Date.now() };
    if (first) saveRoom(r); else rooms.set(c, r);   // prévient l'hôte la première fois, ensuite simple signe de vie
    return send(res, 200, { ok: true });
  }
  if (route === 'create' && req.method === 'POST') {
    const { deck, hero } = await readBody(req);
    const err = checkDeck(req, deck, hero); if (err) return send(res, 400, { error: err });
    return send(res, 200, pub(makeRoom(u, deck, hero), u.pseudo));
  }
  if (route === 'join' && req.method === 'POST') {
    const { code = '', deck, hero } = await readBody(req);
    const r = loadRoom(String(code).toUpperCase().trim());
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
  const r = loadRoom(code);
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
    r.status = 'cancelled'; saveRoom(r); rooms.delete(code);
    try { rmSync(roomFile(code)); } catch { /* ignoré */ }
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

function serveStatic(req, res, urlPath) {
  let rel = decodeURIComponent(urlPath.split('?')[0]);
  if (rel === '/' || rel === '') rel = '/index.html';
  if (/^\/[a-z-]+$/.test(rel) && existsSync(path.join(DIST, `${rel}.html`))) rel = `${rel}.html`;   // adresses courtes : /regles, /admin
  const file = path.normalize(path.join(DIST, rel));
  if (!file.startsWith(DIST) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404); return res.end('Introuvable'); }
  const ext = path.extname(file).toLowerCase(), st = statSync(file);
  // ETag : une page déjà en cache n'est pas retéléchargée (le jeu fait 2,4 Mo) tant qu'elle n'a pas changé
  const etag = `"${st.size.toString(36)}-${Math.floor(st.mtimeMs).toString(36)}"`;
  const head = { 'Content-Type': MIME[ext] ?? 'application/octet-stream', 'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=604800', ETag: etag, Vary: 'Accept-Encoding' };
  if (req.headers['if-none-match'] === etag) { res.writeHead(304, head); return res.end(); }
  // texte (page, scripts, données) compressé en brotli ou gzip, gardé en mémoire tant que le fichier ne change pas
  const enc = String(req.headers['accept-encoding'] ?? ''), algo = /\bbr\b/.test(enc) ? 'br' : /\bgzip\b/.test(enc) ? 'gzip' : '';
  if (algo && COMPRESSIBLE.has(ext) && st.size > 1024) {
    const key = `${file}|${algo}`;
    let hit = ZCACHE.get(key);
    if (!hit || hit.etag !== etag) {
      const raw = readFileSync(file);
      const body = algo === 'br' ? zlib.brotliCompressSync(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: raw.length } }) : zlib.gzipSync(raw, { level: 9 });
      ZCACHE.set(key, hit = { etag, body });
    }
    res.writeHead(200, { ...head, 'Content-Encoding': algo, 'Content-Length': hit.body.length });
    return res.end(hit.body);
  }
  res.writeHead(200, { ...head, 'Content-Length': st.size });
  createReadStream(file).pipe(res);
}
const COMPRESSIBLE = new Set(['.html', '.js', '.css', '.json', '.svg', '.txt', '.webmanifest']);
const ZCACHE = new Map();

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
      const auth = userFromAuth(req);
      if (!auth) send(res, 401, { error: 'Session expirée : reconnecte-toi.' });
      else if (!isAdmin(auth.u)) send(res, 403, { error: 'Réservé aux admins.' });
      else await adminApi(req, res, am[1], auth.u, new URL(url, 'http://x'));
    } else if (rm) {
      const auth = userFromAuth(req);
      if (!auth) send(res, 401, { error: tr(req, 'Connecte-toi pour jouer en ligne.', 'Log in to play online.') });
      else await roomApi(req, res, rm[1], auth.u, new URL(url, 'http://x'));
    } else if (m) await api(req, res, m[1]);
    else if (req.method === 'GET' || req.method === 'HEAD') serveStatic(req, res, url);
    else { res.writeHead(405); res.end(); }
  } catch (e) {
    if (!res.headersSent) send(res, 400, { error: e?.message === 'trop gros' ? tr(req, 'Requête trop grosse.', 'Request too large.') : e?.message === 'JSON invalide' ? tr(req, 'Requête invalide.', 'Invalid request.') : String(e?.message ?? e) });
  }
}).listen(PORT, HOST, () => console.log(`Crépuscule : http://${HOST}:${PORT}  (données : ${DATA})`));
