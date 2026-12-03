// Journal des événements (connexions, parties, boutique, actions d'admin) : une ligne JSON par événement,
// un fichier par mois dans DATA_DIR/logs/AAAA-MM.jsonl. Lecture pour l'espace admin, du plus récent au plus ancien.
//   { at: ISO, type, pseudo, ...détails }
// Types : register, login, login_fail, session (reprise d'une session au lancement), logout,
//         email / email_ok (adresse changée / confirmée), mail / mail_fail (code envoyé ou non), forgot, recover,
//         game (partie finie), pack (pack acheté), sell (carte revendue), admin (action d'un admin sur un compte).

import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

let DIR = '';
export function initJournal(dataDir) {
  DIR = path.join(dataDir, 'logs');
  mkdirSync(DIR, { recursive: true });
}

export function logEvent(type, pseudo, details = {}) {
  const at = new Date().toISOString();
  const line = JSON.stringify({ at, type, pseudo, ...details });
  try { appendFileSync(path.join(DIR, `${at.slice(0, 7)}.jsonl`), `${line}\n`); } catch (e) { console.error('journal :', e?.message ?? e); }
}

/** Fichiers mensuels, le plus récent d'abord. */
const months = () => (existsSync(DIR) ? readdirSync(DIR).filter((f) => /^\d{4}-\d{2}\.jsonl$/.test(f)).sort().reverse() : []);

/** Parcourt les événements du plus récent au plus ancien ; `fn` renvoie false pour arrêter. */
function scan(fn) {
  for (const f of months()) {
    const lines = readFileSync(path.join(DIR, f), 'utf8').split('\n');
    for (let i = lines.length - 1; i >= 0; i--) {
      if (!lines[i]) continue;
      let e;
      try { e = JSON.parse(lines[i]); } catch { continue; }
      if (fn(e) === false) return;
    }
  }
}
const keyOf = (pseudo) => (pseudo ? pseudo.normalize('NFC').toLowerCase() : null);

/**
 * Une page d'événements filtrés, du plus récent au plus ancien, et le nombre total qui correspondent.
 * @param {{ pseudo?: string, types?: string[], offset?: number, limit?: number }} q  pseudo : comparé sans la casse.
 */
export function readEvents({ pseudo, types, offset = 0, limit = 10 } = {}) {
  const key = keyOf(pseudo);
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
export function playerTotals(pseudo) {
  const key = keyOf(pseudo);
  const byType = {}, games = { victoire: 0, défaite: 0, égalité: 0, online: 0 };
  let spent = 0;
  scan((e) => {
    if (String(e.pseudo ?? '').toLowerCase() !== key) return;
    byType[e.type] = (byType[e.type] ?? 0) + 1;
    if (e.type === 'pack') spent += Number(e.price) || 0;
    if (e.type === 'game') { if (e.result in games) games[e.result]++; if (e.mode === 'en ligne') games.online++; }
  });
  return { byType, spent, games };
}

/** Compteurs sur les `days` derniers jours : événements par type et par jour, joueurs actifs. */
export function stats(days = 14) {
  const since = new Date(Date.now() - days * 86400_000).toISOString();
  const perDay = {}, active = new Set(), totals = {};
  for (const f of months()) {
    if (f.slice(0, 7) < since.slice(0, 7)) break;
    for (const line of readFileSync(path.join(DIR, f), 'utf8').split('\n')) {
      if (!line) continue;
      let e;
      try { e = JSON.parse(line); } catch { continue; }
      if (e.at < since) continue;
      const d = e.at.slice(0, 10);
      perDay[d] ??= {};
      perDay[d][e.type] = (perDay[d][e.type] ?? 0) + 1;
      totals[e.type] = (totals[e.type] ?? 0) + 1;
      if (e.pseudo && ['login', 'session', 'game', 'pack', 'register'].includes(e.type)) active.add(String(e.pseudo).toLowerCase());
    }
  }
  return { since, perDay, totals, active: active.size };
}

/** Tous les événements d'un type, du plus ancien au plus récent (migrations). */
export function eventsAsc(type) {
  const out = [];
  for (const f of months().reverse()) {
    for (const l of readFileSync(path.join(DIR, f), 'utf8').split('\n')) {
      if (!l) continue;
      try { const e = JSON.parse(l); if (e.type === type) out.push(e); } catch { /* ligne abîmée */ }
    }
  }
  return out;
}
