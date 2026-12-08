// Espace admin (dist/admin.html) : page HTML à part, réservée aux comptes de rôle « admin ».
// Utilise la session du jeu (même jeton dans le localStorage) et les routes /api/admin/* du serveur.
// Vues (adresse après #) : tableau de bord (vide), joueurs, joueur/<pseudo>, journal.

import { CHALLENGES, CHALLENGE_BY_ID, MIN_HEART } from '../challenges.ts';
import { CHALLENGE_DECKS } from '../challenge-decks.ts';
import { allStories, storyChapter } from '../game/faction-stories.ts';
import { CARD_BY_ID } from '../cards/index.ts';
import { RARITY_NAME, rarityOf } from '../cards/rarity.ts';
import { FACTION } from '../factions.ts';
import { BOSS, BOSS2, HERO_BY_ID, HEROES_OF } from '../heroes.ts';
import { FACTION_IDS } from '../factions.ts';
import { ORIGINAL_FACTIONS } from '../types.ts';
import type { Faction, Rarity } from '../types.ts';

const TOKEN = 'crepuscule.token';

// ---------- outils ----------

type Json = Record<string, any>;
async function api(path: string, body?: Json): Promise<Json> {
    const token = localStorage.getItem(TOKEN);
    const r = await fetch(`api/admin/${path}`, {
        method: body ? 'POST' : 'GET',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: body ? JSON.stringify(body) : undefined,
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(data.error ?? `Erreur ${r.status}`), { status: r.status });
    return data;
}

const esc = (s: unknown) =>
    String(s ?? '').replace(
        /[&<>"']/g,
        (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
    );
const $ = <T extends HTMLElement = HTMLElement>(sel: string, root: ParentNode = document) =>
    root.querySelector(sel) as T;
const app = () => $('#vue');

const dateFmt = new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
});
const fullDate = (iso?: string | null) => (iso ? dateFmt.format(new Date(iso)) : '—');
function ago(iso?: string | null) {
    if (!iso) return '—';
    const s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (s < 60) return 'à l’instant';
    if (s < 3600) return `il y a ${Math.floor(s / 60)} min`;
    if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`;
    if (s < 86400 * 30) return `il y a ${Math.floor(s / 86400)} j`;
    return new Date(iso).toLocaleDateString('fr-FR');
}
const when = (iso?: string | null) => `<span title="${esc(fullDate(iso))}">${esc(ago(iso))}</span>`;
const faction = (f?: string) => esc(FACTION[f as Faction]?.name ?? f ?? '—');
const hero = (h?: string) => esc(HERO_BY_ID[h ?? '']?.name ?? h ?? '—');
const cardName = (id: string) => esc(CARD_BY_ID[id]?.name ?? id);
const rarity = (r?: string) => `<span class="rar ${esc(r)}">${esc(RARITY_NAME[r as Rarity] ?? r ?? '')}</span>`;
const packName = (k: string) => (k === 'mystere' ? 'Mystère' : (FACTION[k as Faction]?.name ?? k));
const user = (p: string) => `<a href="#joueur/${encodeURIComponent(p)}">${esc(p)}</a>`;

const TYPES: Record<string, string> = {
    register: 'Inscription',
    guest: 'Partie en invité',
    upgrade: 'Invité devenu compte',
    delete_self: 'Compte supprimé par le joueur',
    login: 'Connexion',
    session: 'Reprise de session',
    login_fail: 'Échec de connexion',
    logout: 'Déconnexion',
    email: 'Adresse e-mail changée',
    email_ok: 'E-mail confirmé',
    mail: 'E-mail envoyé',
    mail_fail: 'E-mail en échec',
    forgot: 'Mot de passe oublié',
    recover: 'Mot de passe retrouvé',
    game: 'Partie',
    badge: 'Haut fait',
    quest: 'Quête accomplie',
    pack: 'Pack acheté',
    sell: 'Carte revendue',
    gift: 'Carte offerte',
    invite: 'Invitation en duel',
    admin: 'Action admin',
};
const GROUPS: Record<string, string[]> = {
    connexions: ['register', 'guest', 'upgrade', 'delete_self', 'login', 'session', 'login_fail', 'logout', 'forgot', 'recover'],
    'e-mails': ['email', 'email_ok', 'mail', 'mail_fail'],
    parties: ['game', 'invite', 'badge', 'quest'],
    boutique: ['pack', 'sell', 'gift'],
    admin: ['admin'],
};

function resultTag(r?: string) {
    const c = r === 'victoire' ? 'ok' : r === 'défaite' ? 'ko' : 'neutre';
    return `<span class="tag ${c}">${esc(r ? r[0].toUpperCase() + r.slice(1) : '—')}</span>`;
}

/** Une ligne de journal en clair (sans la date ni le joueur). */
function describe(e: Json): string {
    switch (e.type) {
        case 'register':
        case 'guest':
        case 'delete_self':
        case 'login':
        case 'session':
        case 'logout':
            return [e.device, e.ip].filter(Boolean).map(esc).join(' · ');
        case 'mail':
        case 'mail_fail':
            return `${e.kind === 'reset' ? 'code mot de passe oublié' : 'code de confirmation'}${e.error ? ` · <b class="ko">${esc(e.error)}</b>` : ''}`;
        case 'email':
        case 'upgrade':
        case 'email_ok':
        case 'forgot':
            return esc(e.ip ?? '');
        case 'recover':
            return `${e.by === 'email' ? 'par e-mail' : 'question secrète'} · ${[e.device, e.ip].filter(Boolean).map(esc).join(' · ')}`;
        case 'login_fail':
            return `${e.banned ? 'compte suspendu' : 'mauvais mot de passe'} · ${esc(e.device ?? '')} · ${esc(e.ip ?? '')}`;
        case 'game':
            return `${resultTag(e.result)} ${faction(e.faction)} (${hero(e.hero)}) contre ${e.opp ? `${user(e.opp)} · ` : 'l’ordinateur · '}${faction(e.oppFaction)} (${hero(e.oppHero)}) · ${esc(e.turns ?? '?')} tours${e.reason ? ` · ${esc(e.reason)}` : ''}${e.gems != null ? ` · +${esc(e.gems)} gemmes` : ''}${e.challenge ? ` · <b>défi ${esc(CHALLENGE_BY_ID[e.challenge]?.title ?? e.challenge)}</b>` : e.story ? ` · <b>histoire ${esc(storyChapter(e.story)?.title ?? e.story)}</b>` : e.campaign ? ' · campagne' : ''}`;
        case 'pack':
            return `Pack ${esc(packName(e.kind))}${e.daily ? ' · <b>cadeau du jour</b>' : ` · −${esc(e.price)} gemmes`} · ${(e.cards ?? []).map((c: Json) => `${cardName(c.id)} ${rarity(c.rarity)}${c.isNew ? ' <b class="neuf">nouvelle</b>' : ''}`).join(', ')}${e.gemsAfter != null ? ` · solde ${esc(e.gemsAfter)}` : ''}`;
        case 'badge':
            return `🏅 ${esc(e.name ?? e.id)}${e.single ? '' : ` · palier ${esc(['', 'bronze', 'argent', 'or'][e.tier] ?? e.tier)}`}`;
        case 'quest':
            return `${esc(e.kind ?? '')} · +${esc(e.gems ?? 0)} gemmes${e.gemsAfter != null ? ` · solde ${esc(e.gemsAfter)}` : ''}`;
        case 'sell':
            return `${cardName(e.card)} · +${esc(e.price)} gemmes${e.gemsAfter != null ? ` · solde ${esc(e.gemsAfter)}` : ''}`;
        case 'invite':
            return `défie ${user(e.to)}`;
        case 'gift':
            return `${cardName(e.card)} offerte${e.reason === 'campaign' ? ' (campagne)' : ''}`;
        case 'admin':
            return `${esc(e.action)} par ${user(e.by)}${e.role ? ` → ${esc(e.role)}` : ''}${e.reason ? ` · « ${esc(e.reason)} »` : ''}${e.before !== undefined ? ` · ${esc(e.before)} → ${esc(e.after)} gemmes` : ''}`;
        default:
            return esc(JSON.stringify(e));
    }
}

function eventTable(events: Json[], withUser: boolean) {
    if (!events.length) return '<p class="vide">Rien pour l’instant.</p>';
    return `<table class="journal"><thead><tr><th>Date</th>${withUser ? '<th>Joueur</th>' : ''}<th>Type</th><th>Détails</th></tr></thead><tbody>${events
        .map(
            (e) =>
                `<tr class="t-${esc(e.type)}"><td class="date">${when(e.at)}</td>${withUser ? `<td>${e.pseudo ? user(e.pseudo) : '—'}</td>` : ''}<td><span class="type">${esc(TYPES[e.type] ?? e.type)}</span></td><td>${describe(e)}</td></tr>`,
        )
        .join('')}</tbody></table>`;
}

function badges(u: Json) {
    return `${u.role === 'admin' ? '<span class="badge admin">admin</span>' : ''}${u.banned ? '<span class="badge banni">suspendu</span>' : ''}`;
}

function setNav(name: string) {
    document.querySelectorAll('nav a').forEach((a) => a.classList.toggle('actif', a.getAttribute('data-vue') === name));
}

// ---------- pagination ----------
// Toutes les listes vont par pages de PER lignes. Le journal est paginé par le serveur (offset + total) ;
// les listes déjà chargées (joueurs, collection, historique de la sauvegarde) sont découpées ici.

const PER = 10;
interface Page {
    html: string;
    total: number;
}

/** Remplit `host` page par page ; `load(offset)` donne le HTML d'une page et le nombre total de lignes ; `after` relie les clics. */
function pager(host: HTMLElement, load: (offset: number) => Page | Promise<Page>, after?: (host: HTMLElement) => void) {
    let off = 0,
        seq = 0;
    const draw = async () => {
        const my = ++seq;
        host.classList.add('charge');
        let p: Page;
        try {
            p = await load(off);
        } catch (e) {
            host.classList.remove('charge');
            host.innerHTML = `<p class="alerte">${esc((e as Error).message)}</p>`;
            return;
        }
        if (my !== seq) return; // une page plus récente a été demandée entre-temps
        const pages = Math.max(1, Math.ceil(p.total / PER));
        if (off > 0 && off >= p.total) {
            off = (pages - 1) * PER;
            return draw();
        } // la liste a rétréci
        const cur = Math.floor(off / PER) + 1;
        host.classList.remove('charge');
        host.innerHTML =
            p.html +
            (p.total > PER
                ? `<div class="pager">
      <button data-p="first" title="Première page" ${cur === 1 ? 'disabled' : ''}>«</button><button data-p="prev" ${cur === 1 ? 'disabled' : ''}>‹ Précédent</button>
      <span>Page ${cur} / ${pages} <small>· ${p.total} lignes</small></span>
      <button data-p="next" ${cur === pages ? 'disabled' : ''}>Suivant ›</button><button data-p="last" title="Dernière page" ${cur === pages ? 'disabled' : ''}>»</button></div>`
                : '');
        host.querySelectorAll<HTMLButtonElement>('.pager button').forEach((b) =>
            b.addEventListener('click', () => {
                const k = b.dataset.p;
                off = k === 'first' ? 0 : k === 'prev' ? off - PER : k === 'next' ? off + PER : (pages - 1) * PER;
                void draw();
            }),
        );
        after?.(host);
    };
    void draw();
    return {
        reset: () => {
            off = 0;
            void draw();
        },
        redraw: () => void draw(),
    };
}
/** Page d'une liste déjà chargée. */
const slice = <T>(rows: T[], off: number) => rows.slice(off, off + PER);

/** Liste d'événements du journal, paginée par le serveur. */
function eventPager(host: HTMLElement, query: () => { types?: string[]; pseudo?: string }, withUser: boolean) {
    return pager(host, async (off) => {
        const q = query();
        const r = await api(
            `events?limit=${PER}&offset=${off}${q.types?.length ? `&type=${q.types.join(',')}` : ''}${q.pseudo ? `&pseudo=${encodeURIComponent(q.pseudo)}` : ''}`,
        );
        return { html: eventTable(r.events, withUser), total: r.total };
    });
}

// ---------- vues ----------

async function dashboard() {
    setNav('accueil');
    const s = await api('stats');
    const t = s.totals ?? {};
    const days: string[] = [];
    for (let i = 13; i >= 0; i--) days.push(new Date(Date.now() - i * 86400_000).toISOString().slice(0, 10));
    const series = days.map((d) => ({
        d,
        c: (s.perDay?.[d]?.login ?? 0) + (s.perDay?.[d]?.session ?? 0),
        g: s.perDay?.[d]?.game ?? 0,
        p: s.perDay?.[d]?.pack ?? 0,
    }));
    const max = Math.max(1, ...series.map((x) => Math.max(x.c, x.g, x.p)));
    const tile = (n: unknown, label: string) =>
        `<div class="tuile"><b>${esc(n ?? 0)}</b><span>${esc(label)}</span></div>`;
    app().innerHTML = `
    <h1>Tableau de bord</h1>
    <div class="tuiles">
      ${tile(s.accounts, 'comptes')}${tile(s.active, 'joueurs actifs (14 j)')}${tile((t.login ?? 0) + (t.session ?? 0), 'connexions (14 j)')}
      ${tile(t.game, 'parties (14 j)')}${tile(t.pack, 'packs achetés (14 j)')}${tile(t.register, 'inscriptions (14 j)')}
    </div>
    <section class="carte">
      <h2>Activité des 14 derniers jours</h2>
      <div class="legende"><i class="c"></i>connexions <i class="g"></i>parties <i class="p"></i>packs</div>
      <div class="histo">${series
          .map(
              (
                  x,
              ) => `<div class="jour" title="${esc(new Date(x.d).toLocaleDateString('fr-FR'))} : ${x.c} connexions, ${x.g} parties, ${x.p} packs">
        <div class="barres"><i class="c" style="height:${(x.c / max) * 100}%"></i><i class="g" style="height:${(x.g / max) * 100}%"></i><i class="p" style="height:${(x.p / max) * 100}%"></i></div>
        <span>${esc(x.d.slice(8, 10))}/${esc(x.d.slice(5, 7))}</span></div>`,
          )
          .join('')}</div>
    </section>
    <section class="carte"><h2>Derniers événements</h2><div id="recent"></div></section>`;
    eventPager($('#recent'), () => ({}), true);
}

let usersCache: Json[] = [];
let sort = { key: 'lastSeen', dir: -1 };

async function players() {
    setNav('joueurs');
    app().innerHTML = '<h1>Joueurs</h1><p class="vide">Chargement…</p>';
    usersCache = (await api('users')).users;
    app().innerHTML = `
    <h1>Joueurs <small>${usersCache.length} comptes</small></h1>
    <div class="outils"><input id="cherche" type="search" placeholder="Chercher un pseudo…" autocomplete="off">
      <label><input type="checkbox" id="f-admin"> admins</label><label><input type="checkbox" id="f-banni"> suspendus</label></div>
    <div id="liste"></div>`;
    const rows = () => {
        const q = $<HTMLInputElement>('#cherche').value.trim().toLowerCase();
        const onlyAdmin = $<HTMLInputElement>('#f-admin').checked,
            onlyBan = $<HTMLInputElement>('#f-banni').checked;
        return usersCache
            .filter(
                (u) =>
                    (!q || u.pseudo.toLowerCase().includes(q)) &&
                    (!onlyAdmin || u.role === 'admin') &&
                    (!onlyBan || u.banned),
            )
            .sort((a, b) => {
                const x = a[sort.key] ?? '',
                    y = b[sort.key] ?? '';
                return (x < y ? -1 : x > y ? 1 : 0) * sort.dir;
            });
    };
    const th = (k: string, label: string) =>
        `<th data-k="${k}" class="${sort.key === k ? (sort.dir > 0 ? 'asc' : 'desc') : ''}">${label}</th>`;
    const list = pager(
        $('#liste'),
        (off) => {
            const all = rows();
            return {
                total: all.length,
                html: all.length
                    ? `<table class="joueurs"><thead><tr>${th('pseudo', 'Pseudo')}${th('lastSeen', 'Dernière visite')}${th('created', 'Inscrit')}${th('gems', 'Gemmes')}${th('distinct', 'Cartes')}${th('games', 'Parties')}${th('sessions', 'Sessions')}</tr></thead><tbody>${slice(
                          all,
                          off,
                      )
                          .map(
                              (u) =>
                                  `<tr data-p="${esc(u.pseudo)}"><td><b>${esc(u.pseudo)}</b> ${badges(u)}</td><td>${when(u.lastSeen)}</td><td>${when(u.created)}</td><td>${esc(u.gems ?? '—')}</td><td>${esc(u.distinct)}</td><td>${esc(u.games)} <small>(${esc(u.wins)} V)</small></td><td>${esc(u.sessions)}</td></tr>`,
                          )
                          .join('')}</tbody></table>`
                    : '<p class="vide">Aucun compte ne correspond.</p>',
            };
        },
        (host) => {
            host.querySelectorAll<HTMLElement>('th').forEach((h) =>
                h.addEventListener('click', () => {
                    const k = h.dataset.k!;
                    sort = { key: k, dir: sort.key === k ? -sort.dir : k === 'pseudo' ? 1 : -1 };
                    list.reset();
                }),
            );
            host.querySelectorAll<HTMLElement>('tbody tr').forEach((tr) =>
                tr.addEventListener('click', () => {
                    location.hash = `joueur/${encodeURIComponent(tr.dataset.p!)}`;
                }),
            );
        },
    );
    for (const id of ['#cherche', '#f-admin', '#f-banni']) $(id).addEventListener('input', () => list.reset());
    $('#cherche').focus();
}

let tab = 'connexions';

async function player(pseudo: string) {
    setNav('joueurs');
    const { user: u, totals } = await api(`user?pseudo=${encodeURIComponent(pseudo)}`);
    if (!totals)
        throw new Error(
            'Le serveur en ligne tourne sur une ancienne version : redémarre le site depuis l’admin alwaysdata.',
        );
    const n = (types: string[]) => types.reduce((a, k) => a + (totals.byType[k] ?? 0), 0);
    const g = totals.games;
    const events = (types: string[]) => (host: HTMLElement) => {
        eventPager(host, () => ({ types, pseudo: u.pseudo }), false);
    };
    const tabs: [string, string, (host: HTMLElement) => void][] = [
        ['connexions', `Connexions (${n(GROUPS.connexions)})`, events(GROUPS.connexions)],
        [
            'parties',
            `Parties (${n(GROUPS.parties)})`,
            (host) => {
                host.innerHTML = `<p class="resume">${n(GROUPS.parties)} parties notées · ${g.victoire} victoires · ${g['défaite']} défaites · ${g.online} en ligne</p><div class="pg"></div>${
                    u.history?.length
                        ? `<h3>Historique de la sauvegarde <small>(tenu par le jeu, ${u.history.length} parties)</small></h3><div class="pg-save"></div>`
                        : ''
                }`;
                eventPager($('.pg', host), () => ({ types: GROUPS.parties, pseudo: u.pseudo }), false);
                // historique gardé dans la sauvegarde du joueur (antérieur au journal, ou parties pas encore déclarées)
                if (u.history?.length)
                    pager($('.pg-save', host), (off) => ({
                        total: u.history.length,
                        html: `<table class="journal"><thead><tr><th>Date</th><th>Résultat</th><th>Partie</th></tr></thead><tbody>${slice(
                            u.history as Json[],
                            off,
                        )
                            .map(
                                (h) =>
                                    `<tr><td class="date">${when(h.date)}</td><td>${resultTag(h.result)}</td><td>${faction(h.faction)} (${hero(h.hero)}) contre ${h.opp ? user(h.opp) : 'l’ordinateur'} · ${faction(h.oppFaction)} · ${esc(h.turns)} tours</td></tr>`,
                            )
                            .join('')}</tbody></table>`,
                    }));
            },
        ],
        [
            'boutique',
            `Boutique (${n(GROUPS.boutique)})`,
            (host) => {
                host.innerHTML = `<p class="resume">${totals.byType.pack ?? 0} packs achetés · ${totals.spent} gemmes dépensées · ${totals.byType.sell ?? 0} cartes revendues</p><div class="pg"></div>`;
                eventPager($('.pg', host), () => ({ types: GROUPS.boutique, pseudo: u.pseudo }), false);
            },
        ],
        ['collection', `Collection (${u.distinct})`, (host) => collectionTab(host, u)],
        ['admin', `Actions admin (${n(GROUPS.admin)})`, events(GROUPS.admin)],
    ];
    if (!tabs.some((t) => t[0] === tab)) tab = 'connexions';
    app().innerHTML = `
    <p class="fil"><a href="#joueurs">← Joueurs</a></p>
    <h1>${esc(u.pseudo)} ${badges(u)}</h1>
    ${u.banned ? `<p class="alerte">Suspendu ${when(u.banned.at)} par ${user(u.banned.by)}${u.banned.reason ? ` : « ${esc(u.banned.reason)} »` : ''}</p>` : ''}
    <div class="fiche">
      <dl>
        <dt>Inscrit</dt><dd>${esc(fullDate(u.created))}</dd>
        <dt>E-mail</dt><dd>${u.email ? `${esc(u.email)} ${u.emailOk ? '<span class="tag ok">confirmé</span>' : '<span class="tag ko">pas confirmé</span>'}` : '—'}</dd>
        <dt>Dernière visite</dt><dd>${when(u.lastSeen)}${u.lastIp ? ` · ${esc(u.lastIp)}` : ''}</dd>
        <dt>Dernière sauvegarde</dt><dd>${when(u.savedAt)}</dd>
        <dt>Sessions ouvertes</dt><dd>${esc(u.sessions)}</dd>
        <dt>Gemmes</dt><dd>${esc(u.gems ?? '—')}</dd>
        <dt>Cartes</dt><dd>${esc(u.distinct)} différentes · ${esc(u.cards)} exemplaires</dd>
        <dt>Parties</dt><dd>${esc(u.games)} · ${esc(u.wins)} victoires</dd>
      </dl>
      <div class="actions">
        <button data-a="role">${u.role === 'admin' ? 'Retirer le rôle admin' : 'Nommer admin'}</button>
        <button data-a="ban" class="${u.banned ? '' : 'danger'}">${u.banned ? 'Réactiver le compte' : 'Suspendre le compte'}</button>
        <button data-a="kick">Fermer ses sessions</button>
        <button data-a="password">Nouveau mot de passe</button>
        <button data-a="gems">Changer les gemmes</button>
        <button data-a="delete" class="danger">Supprimer le compte</button>
        <p class="msg" id="msg"></p>
      </div>
    </div>
    <div class="onglets">${tabs.map(([k, label]) => `<button data-t="${k}" class="${k === tab ? 'actif' : ''}">${esc(label)}</button>`).join('')}</div>
    <section class="carte" id="onglet"></section>`;
    const show = () => {
        const host = $('#onglet');
        host.innerHTML = '';
        tabs.find((t) => t[0] === tab)![2](host);
    };
    document.querySelectorAll<HTMLElement>('.onglets button').forEach((b) =>
        b.addEventListener('click', () => {
            tab = b.dataset.t!;
            document.querySelectorAll('.onglets button').forEach((x) => x.classList.toggle('actif', x === b));
            show();
        }),
    );
    show();
    document
        .querySelectorAll<HTMLElement>('.actions button')
        .forEach((b) => b.addEventListener('click', () => void action(b.dataset.a!, u)));
}

/** Collection : cartes possédées (faction, nom), 10 par page ; les decks en dessous (un par faction). */
function collectionTab(host: HTMLElement, u: Json) {
    const rank: Record<string, number> = { legendaire: 0, rare: 1, commune: 2 };
    const cards = Object.entries(u.owned as Record<string, number>)
        .filter(([id, k]) => CARD_BY_ID[id] && k > 0)
        .sort(
            (a, b) =>
                CARD_BY_ID[a[0]].faction.localeCompare(CARD_BY_ID[b[0]].faction) ||
                rank[rarityOf(a[0])] - rank[rarityOf(b[0])] ||
                cardName(a[0]).localeCompare(cardName(b[0])),
        );
    if (!cards.length) {
        host.innerHTML = '<p class="vide">Pas encore de sauvegarde.</p>';
        return;
    }
    const decks = Object.entries(u.decks as Record<string, string[]>).filter(([, d]) => d.length);
    host.innerHTML = `<div class="pg"></div>${decks.length ? `<h3>Decks</h3>${decks.map(([f, d]) => `<p><b>${faction(f)}</b> : ${d.map(cardName).join(', ')}</p>`).join('')}` : ''}`;
    pager($('.pg', host), (off) => ({
        total: cards.length,
        html: `<table class="journal"><thead><tr><th>Carte</th><th>Faction</th><th>Rareté</th><th>Exemplaires</th></tr></thead><tbody>${slice(
            cards,
            off,
        )
            .map(
                ([id, k]) =>
                    `<tr><td>${cardName(id)}</td><td>${faction(CARD_BY_ID[id].faction)}</td><td>${rarity(rarityOf(id))}</td><td>${esc(k)}</td></tr>`,
            )
            .join('')}</tbody></table>`,
    }));
}

async function action(a: string, u: Json) {
    const msg = $('#msg');
    const p = u.pseudo;
    let body: Json | null = null,
        route = a;
    if (a === 'role') body = { pseudo: p, role: u.role === 'admin' ? 'joueur' : 'admin' };
    if (a === 'ban') {
        if (u.banned) body = { pseudo: p, banned: false };
        else {
            const reason = prompt(`Suspendre ${p} ? Raison (facultative) :`);
            if (reason === null) return;
            body = { pseudo: p, banned: true, reason };
        }
    }
    if (a === 'kick') {
        if (!confirm(`Fermer toutes les sessions de ${p} ? Il devra se reconnecter.`)) return;
        body = { pseudo: p };
    }
    if (a === 'password') {
        const mdp = prompt(`Nouveau mot de passe pour ${p} (6 caractères min.) :`);
        if (!mdp) return;
        body = { pseudo: p, mdp };
    }
    if (a === 'gems') {
        const v = prompt(
            `Gemmes de ${p} (actuellement ${u.gems ?? '—'}).\nSes sessions seront fermées pour qu'il recharge sa sauvegarde.`,
            String(u.gems ?? 0),
        );
        if (v === null) return;
        body = { pseudo: p, gems: Number(v.replace(/[\s.,']/g, '')) };
    }
    if (a === 'delete') {
        const ok = prompt(`Supprimer définitivement le compte ${p} ? Tape son pseudo pour confirmer :`);
        if (ok !== p) return;
        body = { pseudo: p };
    }
    if (!body) return;
    msg.textContent = '…';
    try {
        await api(route, body);
        if (a === 'delete') {
            location.hash = 'joueurs';
            return;
        }
        await player(p);
        $('#msg').textContent = 'C’est fait.';
    } catch (e) {
        msg.textContent = (e as Error).message;
    }
}

async function journal() {
    setNav('journal');
    app().innerHTML = `<h1>Journal</h1>
    <div class="outils"><select id="type"><option value="">Tout</option>${Object.entries(GROUPS)
        .map(([k]) => `<option value="${k}">${k[0].toUpperCase() + k.slice(1)}</option>`)
        .join('')}
      ${Object.entries(TYPES)
          .map(([k, v]) => `<option value="=${k}">· ${esc(v)}</option>`)
          .join('')}</select>
      <input id="qui" type="search" placeholder="Pseudo exact…" autocomplete="off"><button id="go">Filtrer</button></div>
    <section class="carte"><div id="ev"></div></section>`;
    const list = eventPager(
        $('#ev'),
        () => {
            const t = $<HTMLSelectElement>('#type').value,
                q = $<HTMLInputElement>('#qui').value.trim();
            return { types: t.startsWith('=') ? [t.slice(1)] : t ? GROUPS[t] : undefined, pseudo: q || undefined };
        },
        true,
    );
    $('#go').addEventListener('click', () => list.reset());
    $('#type').addEventListener('change', () => list.reset());
    $('#qui').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') list.reset();
    });
}

// ---------- campagne : bilan par héros ----------
// Chaque héros des deux campagnes, dans l'ordre (royaume, rang), même jamais affronté. Victoires / défaites : du point
// de vue du joueur (« victoire » = le héros a été battu). Taux bas = héros difficile.

async function campaign() {
    setNav('campagne');
    const { heroes } = await api('campaign');
    const by: Record<string, Json> = Object.fromEntries((heroes as Json[]).map((h) => [h.hero, h]));
    const RANK = ['★ Normal', '★★ Coriace', '★★★ Redoutable', 'Boss final'];
    const block = (title: string, foes: { hero: string; faction: string; level: number }[]) => {
        const rows = foes
            .map((f) => {
                const h = by[f.hero] ?? { played: 0, wins: 0, losses: 0, draws: 0, players: 0 };
                const rate = h.played ? Math.round((100 * h.wins) / h.played) : null;
                const col = rate === null ? '' : rate < 25 ? 'ko' : rate > 60 ? 'ok' : '';
                return `<tr><td>${hero(f.hero)}</td><td>${faction(f.faction)}</td><td>${esc(RANK[f.level])}</td><td>${esc(h.played)}</td>
        <td class="ok">${esc(h.wins)}</td><td class="ko">${esc(h.losses)}</td><td><b class="${col}">${rate === null ? '—' : `${rate} %`}</b></td><td>${esc(h.players)}</td><td class="date">${h.last ? when(h.last) : '—'}</td></tr>`;
            })
            .join('');
        const tot = foes.reduce(
            (t, f) => {
                const h = by[f.hero];
                if (h) {
                    t.p += h.played;
                    t.w += h.wins;
                    t.l += h.losses;
                }
                return t;
            },
            { p: 0, w: 0, l: 0 },
        );
        return `<section class="carte"><h2>${esc(title)} · ${tot.p} parties · ${tot.w} victoires · ${tot.l} défaites</h2>
      <table><thead><tr><th>Héros</th><th>Faction</th><th>Rang</th><th>Parties</th><th>Victoires</th><th>Défaites</th><th>% victoires</th><th>Joueurs</th><th>Dernière</th></tr></thead><tbody>${rows}</tbody></table></section>`;
    };
    // héros de chaque campagne, dans l'ordre des royaumes (comme dans le jeu : 3 par faction), puis le boss
    const foesOf = (fs: readonly Faction[], boss: { id: string; faction: string }) => [
        ...fs.flatMap((f) => HEROES_OF(f).map((h, i) => ({ hero: h.id, faction: f as string, level: i }))),
        { hero: boss.id, faction: boss.faction, level: 3 },
    ];
    const camp2 = FACTION_IDS.filter((f) => !(ORIGINAL_FACTIONS as readonly string[]).includes(f));
    app().innerHTML = `<h1>Campagne</h1><p class="doux">Parties contre chaque héros, sur tout le journal. Victoires et défaites du point de vue du joueur.</p>
    ${block('Campagne 1 · Crépuscule', foesOf(ORIGINAL_FACTIONS, BOSS))}${block('Campagne 2 · Les Éclats', foesOf(camp2, BOSS2))}`;
}

// ---------- histoires de faction : bilan par chapitre ----------
// Chaque chapitre de chaque histoire, dans l'ordre, même jamais joué. Victoires / défaites du point de vue du joueur ;
// « réussi par » = joueurs différents qui l'ont gagné au moins une fois (le chapitre suivant s'ouvre pour eux).

async function stories() {
    setNav('histoires');
    const { chapters } = await api('stories');
    const by: Record<string, Json> = Object.fromEntries((chapters as Json[]).map((c) => [c.id, c]));
    const empty = { played: 0, wins: 0, losses: 0, draws: 0, players: 0, winners: 0 };

    const blocks = allStories().map((story) => {
        const tot = { p: 0, w: 0, l: 0 };
        const rows = story.chapters
            .map((chapter, i) => {
                const h = by[chapter.id] ?? empty;
                tot.p += h.played;
                tot.w += h.wins;
                tot.l += h.losses;
                const rate = h.played ? Math.round((100 * h.wins) / h.played) : null;
                const col = rate === null ? '' : rate < 25 ? 'ko' : rate > 75 ? 'ok' : '';
                return `<tr><td>${i + 1}</td><td><b>${esc(chapter.title)}</b></td><td>${hero(chapter.foe)}</td><td>${esc(h.played)}</td>
        <td class="ok">${esc(h.wins)}</td><td class="ko">${esc(h.losses)}</td><td><b class="${col}">${rate === null ? '—' : `${rate} %`}</b></td><td>${esc(h.players)}</td><td>${esc(h.winners)}</td><td class="date">${h.last ? when(h.last) : '—'}</td></tr>`;
            })
            .join('');
        return `<section class="carte"><h2>${faction(story.faction)} · ${esc(story.title)} · ${tot.p} parties · ${tot.w} victoires · ${tot.l} défaites</h2>
      <table><thead><tr><th>Ch.</th><th>Chapitre</th><th>Adversaire</th><th>Parties</th><th>Victoires</th><th>Défaites</th><th>% victoires</th><th>Joueurs</th><th>Réussi par</th><th>Dernière</th></tr></thead><tbody>${rows}</tbody></table></section>`;
    });

    app().innerHTML = `<h1>Histoires de faction</h1><p class="doux">Parties de chaque chapitre, relevées depuis le 7 décembre 2026 (avant, elles étaient comptées dans « Campagne » sans chapitre). Victoires et défaites du point de vue du joueur. Réussi par = joueurs différents qui l’ont gagné.</p>
    ${blocks.join('')}`;
}

// ---------- défis : bilan par défi ----------
// Les 30 défis, par peuple (normal, moyen, dur), même jamais joués. Victoires / défaites du point de vue du joueur ;
// « réussi par » = joueurs différents qui l'ont gagné au moins une fois. Cible du réglage : 65 / 45 / 30 % (IA contre IA).

async function challenges() {
    setNav('defis');
    const { challenges: list } = await api('challenges');
    const by: Record<string, Json> = Object.fromEntries((list as Json[]).map((c) => [c.id, c]));
    const DIFF = ['★ Normal', '★★ Moyen', '★★★ Dur'],
        TARGET = [65, 45, 30];
    const tot = { p: 0, w: 0, l: 0 };
    const rows = CHALLENGES.map((c) => {
        const h = by[c.id] ?? { played: 0, wins: 0, losses: 0, draws: 0, players: 0, winners: 0 };
        tot.p += h.played;
        tot.w += h.wins;
        tot.l += h.losses;
        const rate = h.played ? Math.round((100 * h.wins) / h.played) : null,
            cs = CHALLENGE_DECKS[c.id];
        const col = rate === null ? '' : rate < TARGET[c.diff] - 20 ? 'ko' : rate > TARGET[c.diff] + 20 ? 'ok' : '';
        return `<tr${c.diff === 0 ? ' class="sep"' : ''}><td>${c.diff === 0 ? faction(c.faction) : ''}</td><td><b>${esc(c.title)}</b></td><td>${esc(DIFF[c.diff])}</td><td>${hero(cs?.hero ?? '')}</td><td>${hero(c.foe)}</td>
      <td>${esc(cs ? Math.max(cs.heart, MIN_HEART[c.diff]) : '?')}${cs?.mana ? ' · +1 Lueur' : ''}</td><td>${esc(h.played)}</td><td class="ok">${esc(h.wins)}</td><td class="ko">${esc(h.losses)}</td>
      <td title="cible du réglage : ${TARGET[c.diff]} %"><b class="${col}">${rate === null ? '—' : `${rate} %`}</b></td><td>${esc(h.players)}</td><td>${esc(h.winners)}</td><td class="date">${h.last ? when(h.last) : '—'}</td></tr>`;
    }).join('');
    app().innerHTML = `<h1>Défis</h1><p class="doux">Parties de chaque défi, sur tout le journal. Victoires (V) et défaites (D) du point de vue du joueur. Cible du réglage : 65 % en normal, 45 % en moyen, 30 % en dur (survoler le %). Réussi = joueurs différents qui l’ont gagné.</p>
    <section class="carte"><h2>${tot.p} parties · ${tot.w} victoires · ${tot.l} défaites</h2>
    <table><thead><tr><th>Peuple</th><th>Défi</th><th>Difficulté</th><th>Joueur</th><th>Adversaire</th><th>Cœur adv.</th><th>Parties</th><th>V</th><th>D</th><th>%</th><th>Joueurs</th><th>Réussi</th><th>Dernière</th></tr></thead><tbody>${rows}</tbody></table></section>`;
}

// ---------- routeur ----------

async function route() {
    const h = decodeURIComponent(location.hash.slice(1));
    try {
        if (h === 'joueurs') await players();
        else if (h.startsWith('joueur/')) await player(h.slice(7));
        else if (h === 'journal') await journal();
        else if (h === 'campagne') await campaign();
        else if (h === 'histoires') await stories();
        else if (h === 'defis') await challenges();
        else await dashboard();
    } catch (e) {
        const err = e as Error & { status?: number };
        if (err.status === 401 || err.status === 403) {
            document.body.innerHTML = `<div class="refus"><h1>Espace admin</h1><p>${err.status === 401 ? 'Connecte-toi d’abord dans le jeu avec un compte admin.' : 'Ce compte n’est pas admin.'}</p><a class="bouton" href="./">Aller au jeu</a></div>`;
            return;
        }
        app().innerHTML = `<p class="alerte">${esc(err.message)}</p>`;
    }
    window.scrollTo(0, 0);
}
window.addEventListener('hashchange', () => void route());
void route();
