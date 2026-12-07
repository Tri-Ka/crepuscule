// Lectures et actions de l'espace d'administration.
import { keyOf } from '../domain/pseudo.mjs';

/**
 * Crée le service d'administration.
 * @param {object} deps Dépôts et services nécessaires.
 * @returns {object} Méthodes de lecture et d'administration.
 */
export function createAdminService({ repos, profile, save, auth }) {
  async function users() {
    const accounts = await repos.users.list();
    const summaries = await Promise.all(accounts.map((account) => profile.summary(account)));
    summaries.sort((a, b) => String(b.lastSeen ?? '').localeCompare(String(a.lastSeen ?? '')));
    return { data: { users: summaries } };
  }

  async function user(pseudo) {
    const account = await repos.users.get(String(pseudo ?? ''));
    if (!account) {
      return { error: 'account_missing' };
    }
    const detail = await profile.detail(account);
    const totals = await repos.events.playerTotals(account.pseudo);
    return { data: { user: detail, totals } };
  }

  async function events(params) {
    const type = params.type;
    const data = await repos.events.query({
      pseudo: params.pseudo || undefined,
      types: type ? type.split(',') : undefined,
      offset: Math.max(0, Number(params.offset) || 0),
      limit: Math.min(100, Math.max(1, Number(params.limit) || 10)),
    });
    return { data };
  }

  async function stats() {
    const accounts = await repos.users.list();
    const eventStats = await repos.events.stats(14);
    return { data: {
      ...eventStats,
      accounts: accounts.length,
      admins: accounts.filter((account) => account.role === 'admin').length,
      banned: accounts.filter((account) => account.banned).length,
    } };
  }

  async function campaign() {
    return { data: { heroes: await repos.events.campaignStats() } };
  }

  async function challenges() {
    return { data: { challenges: await repos.events.challengeStats() } };
  }

  async function note(account, admin, action, extra = {}) {
    await repos.events.log('admin', account.pseudo, { by: admin.pseudo, action, ...extra });
  }

  async function role(account, admin, body, self) {
    const newRole = body.role === 'admin' ? 'admin' : 'joueur';
    if (self && newRole !== 'admin') {
      return { error: 'self_role' };
    }
    if (newRole === 'admin') {
      account.role = 'admin';
    } else {
      delete account.role;
    }
    await repos.users.save(account);
    await note(account, admin, 'rôle', { role: newRole });
  }

  async function ban(account, admin, body, self) {
    if (self) {
      return { error: 'self_ban' };
    }
    const reason = String(body.reason ?? '').slice(0, 200);
    if (body.banned) {
      account.banned = { at: new Date().toISOString(), by: admin.pseudo, reason };
      account.tokens = [];
    } else {
      delete account.banned;
    }
    await repos.users.save(account);
    await note(account, admin, body.banned ? 'suspension' : 'réactivation', body.banned ? { reason } : {});
  }

  async function kick(account, admin, authorization, self) {
    account.tokens = self ? (account.tokens ?? []).filter((token) => authorization?.endsWith(token.t)) : [];
    await repos.users.save(account);
    await note(account, admin, 'déconnexion forcée');
  }

  async function password(account, admin, body, self) {
    const passwordValue = String(body.mdp ?? '');
    if (!await auth.validPassword(passwordValue)) {
      return { error: 'password_invalid' };
    }
    await auth.setPassword(account, passwordValue);
    if (!self) {
      account.tokens = [];
    }
    await repos.users.save(account);
    await note(account, admin, 'mot de passe');
  }

  async function gems(account, admin, body, self) {
    const value = Number(body.gems);
    const amount = Number.isFinite(value) ? Math.round(value) : null;
    if (amount === null || amount < 0 || amount > 99_999_999) {
      return { error: 'gems_invalid' };
    }
    const result = await save.setGems(account, amount, self);
    if (result.error) {
      return { error: 'no_save' };
    }
    await note(account, admin, 'gemmes', { before: result.before, after: amount });
  }

  async function remove(account, admin, self) {
    if (self) {
      return { error: 'self_delete' };
    }
    await repos.users.delete(account.pseudo);
    await note(account, admin, 'suppression');
    return { data: { ok: true } };
  }

  async function action(route, admin, body, authorization) {
    const account = await repos.users.get(String(body.pseudo ?? ''));
    if (!account) {
      return { error: 'account_missing' };
    }
    const self = keyOf(account.pseudo) === keyOf(admin.pseudo);
    let result;
    if (route === 'role') {
      result = await role(account, admin, body, self);
    } else if (route === 'ban') {
      result = await ban(account, admin, body, self);
    } else if (route === 'kick') {
      result = await kick(account, admin, authorization, self);
    } else if (route === 'password') {
      result = await password(account, admin, body, self);
    } else if (route === 'gems') {
      result = await gems(account, admin, body, self);
    } else if (route === 'delete') {
      return remove(account, admin, self);
    } else {
      return { error: 'unknown' };
    }
    if (result?.error) {
      return result;
    }
    return { data: { ok: true, user: await profile.summary(account) } };
  }

  return { users, user, events, stats, campaign, challenges, action };
}
