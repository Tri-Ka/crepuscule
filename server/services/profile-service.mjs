import { COLL, HIST, STATS, CAMPAGNE, CAMPAGNE2, VITRINE, TITRE, DEFIS, HISTOIRES } from '../domain/save-keys.mjs';

export function createProfileService({ repos, save }) {
  async function summary(u) {
    const coll = await save.parse(u.save?.[COLL], null), hist = await save.parse(u.save?.[HIST], []);
    const owned = coll?.owned ?? {};
    return {
      pseudo: u.pseudo, role: u.role ?? 'joueur', banned: u.banned ?? null, created: u.created, lastSeen: u.lastSeen ?? null,
      lastIp: u.lastIp ?? null, savedAt: u.savedAt ?? null, sessions: (u.tokens ?? []).length, secret: !!u.secretQ, email: u.email ?? null, emailOk: !!u.emailOk, trophies: u.trophies ?? 0,
      gems: coll?.gems ?? null, cards: Object.values(owned).reduce((a, n) => a + (Number(n) || 0), 0), distinct: Object.values(owned).filter((n) => n > 0).length,
      games: Array.isArray(hist) ? hist.length : 0, wins: Array.isArray(hist) ? hist.filter((h) => h.result === 'victoire').length : 0,
    };
  }
  async function detail(u) {
    const decks = {};
    for (const [k, v] of Object.entries(u.save ?? {})) if (k.startsWith('duel-deck-')) decks[k.slice(10)] = await save.parse(v, []);
    return { ...await summary(u), owned: (await save.parse(u.save?.[COLL], null))?.owned ?? {}, decks,
      tokens: (u.tokens ?? []).map((t) => ({ at: t.at })), history: await save.parse(u.save?.[HIST], []) };
  }
  async function publicProfile(pseudo) {
    const who = await repos.users.get(String(pseudo ?? ''));
    if (!who || who.banned) return null;
    const sv = who.save ?? {}, st = await save.parse(sv[STATS], null);
    if (st) delete st.seen;
    const beaten = { ...((await save.parse(sv[CAMPAGNE], {}))?.beaten ?? {}), ...((await save.parse(sv[CAMPAGNE2], {}))?.beaten ?? {}) };
    return { pseudo: who.pseudo, trophies: who.trophies ?? 0, created: who.created ?? null, friends: (who.friends ?? []).length,
      stats: st, journal: await repos.events.playerGameStats(who.pseudo), history: await save.parse(sv[HIST], []), beaten, owned: (await save.parse(sv[COLL], null))?.owned ?? {},
      showcase: typeof sv[VITRINE] === 'string' ? sv[VITRINE].slice(0, 80) : null,
      title: typeof sv[TITRE] === 'string' ? sv[TITRE].slice(0, 40) : null,
      challenges: (await save.parse(sv[DEFIS], {}))?.won ?? {}, stories: (await save.parse(sv[HISTOIRES], {})) ?? {} };
  }
  return { summary, detail, publicProfile };
}
