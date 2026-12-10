// Fiche d'un joueur : identité, chiffres clés, activité récente, actions (rôle, suspension, sessions,
// mot de passe, gemmes, cartes, suppression) et onglets (connexions, parties, boutique, collection, admin).

import { ALL_CARDS, CARD_BY_ID } from '../../cards/index.ts';
import { rarityOf } from '../../cards/rarity.ts';
import { api, type Json } from '../core/api.ts';
import type { Suggestion } from '../core/autocomplete.ts';
import { artUrl } from '../core/card-data.ts';
import { cardSuggestions } from '../core/suggestions.ts';
import { barChart } from '../core/charts.ts';
import {
    $,
    $$,
    cardLink,
    cardThumb,
    esc,
    factionName,
    factionTag,
    fullDate,
    modal,
    num,
    pct,
    playerLink,
    rarityTag,
    shortDay,
    longDay,
    toast,
    view,
    when,
} from '../core/dom.ts';
import { eventTable, GROUPS } from '../core/events.ts';
import { kpis, panel, setActive } from '../core/layout.ts';
import { dataTable, pager } from '../core/table.ts';
import { statusBadges } from './players.ts';

const ACTIVITY_DAYS = 30;
const DAY_MS = 86_400_000;

/** Onglet ouvert, gardé d'une fiche à l'autre. */
let openTab = 'parties';

/** Affiche la fiche du joueur `pseudo`. */
export async function player(pseudo: string): Promise<void> {
    setActive('joueurs', [['Joueurs', '#joueurs'], [pseudo]]);

    const { user, totals } = await api(`user?pseudo=${encodeURIComponent(pseudo)}`);
    const games = await api(`events?type=game&pseudo=${encodeURIComponent(user.pseudo)}&limit=100`);

    view().innerHTML = `
        ${identity(user)}
        ${kpis([
            {
                label: 'Parties',
                value: totals.byType.game ?? 0,
                hint: `${num(totals.games.victoire)} victoires · ${pct(totals.games.victoire, totals.byType.game ?? 0)}`,
            },
            { label: 'Trophées', value: user.trophies },
            { label: 'Gemmes', value: user.gems ?? '—' },
            { label: 'Cartes', value: user.distinct, hint: `${num(user.cards)} exemplaires` },
            { label: 'Dépensé', value: totals.spent, hint: `${num(totals.byType.pack ?? 0)} packs` },
        ])}
        <div class="grille-fiche">
            ${panel('Parties des 30 derniers jours', '<div id="j-activite"></div>')}
            ${panel('Compte', accountDetails(user))}
        </div>
        <div class="onglets" id="onglets">${tabs(user, totals)
            .map(
                ([key, label]) =>
                    `<button data-t="${key}" class="${key === openTab ? 'actif' : ''}">${esc(label)}</button>`,
            )
            .join('')}</div>
        <section class="panneau" id="onglet"></section>`;

    drawActivity(games.events);
    bindActions(user);
    bindTabs(user, totals);
}

/** En-tête : pseudo, statut, actions. */
function identity(user: Json): string {
    const banned = user.banned
        ? `<p class="alerte">Suspendu ${when(user.banned.at)} par ${playerLink(user.banned.by)}${user.banned.reason ? ` : « ${esc(user.banned.reason)} »` : ''}</p>`
        : '';

    return `<div class="entete fiche-entete">
        <div class="avatar">${esc(user.pseudo.slice(0, 2).toUpperCase())}</div>
        <div>
            <h1>${esc(user.pseudo)} ${statusBadges(user)}</h1>
            <p class="sous-titre">Inscrit le ${esc(fullDate(user.created))} · vu ${when(user.lastSeen)}</p>
        </div>
        <div class="entete-actions">
            <button class="btn" data-a="gems">Gemmes</button>
            <button class="btn" data-a="give">Donner des cartes</button>
            <button class="btn" data-a="take">Retirer des cartes</button>
            <details class="menu-actions">
                <summary class="btn">Plus ▾</summary>
                <div>
                    <button data-a="role">${user.role === 'admin' ? 'Retirer le rôle admin' : 'Nommer admin'}</button>
                    <button data-a="kick">Fermer ses sessions</button>
                    <button data-a="password">Nouveau mot de passe</button>
                    <button data-a="ban" class="${user.banned ? '' : 'rouge'}">${user.banned ? 'Réactiver le compte' : 'Suspendre le compte'}</button>
                    <button data-a="delete" class="rouge">Supprimer le compte</button>
                </div>
            </details>
        </div>
    </div>${banned}`;
}

/** Détails du compte (e-mail, sessions, sauvegarde). */
function accountDetails(user: Json): string {
    const email = user.email
        ? `${esc(user.email)} ${user.emailOk ? '<span class="tag ok">confirmé</span>' : '<span class="tag ko">pas confirmé</span>'}`
        : '—';

    return `<dl class="details">
        <dt>E-mail</dt><dd>${email}</dd>
        <dt>Question secrète</dt><dd>${user.secret ? 'oui' : 'non'}</dd>
        <dt>Dernière adresse</dt><dd>${esc(user.lastIp ?? '—')}</dd>
        <dt>Sessions ouvertes</dt><dd>${num(user.sessions)}</dd>
        <dt>Dernière sauvegarde</dt><dd>${when(user.savedAt)}</dd>
    </dl>`;
}

/** Parties par jour (victoires / défaites) sur les 30 derniers jours. */
function drawActivity(events: Json[]): void {
    const days = Array.from({ length: ACTIVITY_DAYS }, (_, i) =>
        new Date(Date.now() - (ACTIVITY_DAYS - 1 - i) * DAY_MS).toISOString().slice(0, 10),
    );
    const count = (day: string, result: string) =>
        events.filter(
            (e) => e.at.slice(0, 10) === day && (result === 'victoire' ? e.result === result : e.result !== 'victoire'),
        ).length;

    barChart($('#j-activite'), {
        labels: days.map(shortDay),
        tipLabels: days.map(longDay),
        height: 190,
        series: [
            { name: 'Victoires', values: days.map((d) => count(d, 'victoire')), color: 'var(--s1)' },
            { name: 'Défaites et nuls', values: days.map((d) => count(d, 'autre')), color: 'var(--s2)' },
        ],
    });
}

// ---------- onglets ----------

/** Onglets : clé, libellé (avec le nombre d'événements). */
function tabs(user: Json, totals: Json): [string, string][] {
    const count = (types: string[]) => types.reduce((sum, type) => sum + (totals.byType[type] ?? 0), 0);

    return [
        ['parties', `Parties (${count(GROUPS.parties)})`],
        ['connexions', `Connexions (${count(GROUPS.connexions)})`],
        ['boutique', `Boutique (${count(GROUPS.boutique)})`],
        ['collection', `Collection (${user.distinct})`],
        ['decks', `Decks (${Object.values(user.decks ?? {}).filter((d) => (d as string[]).length).length})`],
        ['admin', `Actions admin (${count(GROUPS.admin)})`],
    ];
}

function bindTabs(user: Json, totals: Json): void {
    const show = () => {
        const host = $('#onglet');
        host.innerHTML = '';
        renderTab(openTab, host, user, totals);
    };

    $$<HTMLButtonElement>('#onglets button').forEach((button) =>
        button.addEventListener('click', () => {
            openTab = button.dataset.t!;
            $$('#onglets button').forEach((b) => b.classList.toggle('actif', b === button));
            show();
        }),
    );

    if (!tabs(user, totals).some(([key]) => key === openTab)) {
        openTab = 'parties';
    }
    show();
}

/** Contenu d'un onglet. */
function renderTab(tab: string, host: HTMLElement, user: Json, totals: Json): void {
    if (tab === 'collection') {
        return collectionTab(host, user, totals);
    }
    if (tab === 'decks') {
        return decksTab(host, user);
    }

    const intro: Record<string, string> = {
        parties: `${num(totals.games.victoire)} victoires · ${num(totals.games['défaite'])} défaites · ${num(totals.games.online)} en ligne`,
        boutique: `${num(totals.byType.pack ?? 0)} packs achetés · ${num(totals.spent)} gemmes dépensées · ${num(totals.byType.sell ?? 0)} cartes revendues`,
    };
    const types = GROUPS[tab];

    host.innerHTML = `${intro[tab] ? `<p class="resume">${intro[tab]}</p>` : ''}<div class="pg"></div>`;
    pager($('.pg', host), 15, async (offset) => {
        const page = await api(
            `events?limit=15&offset=${offset}&type=${types.join(',')}&pseudo=${encodeURIComponent(user.pseudo)}`,
        );
        return { html: eventTable(page.events, false), total: page.total };
    });
}

/**
 * Collection : cartes possédées, filtrables par peuple, avec pour chacune les parties où elle était dans son deck et
 * le nombre de fois où il l'a posée (créature sur le plateau ou sort lancé), d'après le journal.
 */
function collectionTab(host: HTMLElement, user: Json, totals: Json): void {
    const usageOf = (totals.cards ?? {}) as Record<string, { games: number; played: number }>;
    const usage = (id: string) => usageOf[id] ?? { games: 0, played: 0 };
    const owned = Object.entries(user.owned as Record<string, number>).filter(([id, n]) => CARD_BY_ID[id] && n > 0);
    if (!owned.length) {
        host.innerHTML = '<p class="vide">Pas encore de sauvegarde.</p>';
        return;
    }

    const factions = [...new Set(owned.map(([id]) => CARD_BY_ID[id].faction))];
    host.innerHTML = `<div class="filtres"><select id="c-peuple"><option value="">Tous les peuples</option>${factions
        .map((f) => `<option value="${f}">${esc(factionName(f))}</option>`)
        .join('')}</select></div><div id="c-liste"></div>
        <p class="doux petit">Parties : avec la carte dans son deck (relevé depuis la mise en ligne de la nouvelle admin). Posée : créature placée sur le plateau ou sort lancé (relevé depuis cette mise à jour).</p>`;

    const table = dataTable($('#c-liste', host), {
        rows: () =>
            owned.filter(
                ([id]) =>
                    !$<HTMLSelectElement>('#c-peuple').value ||
                    CARD_BY_ID[id].faction === $<HTMLSelectElement>('#c-peuple').value,
            ),
        perPage: 20,
        sort: { key: 'name', dir: 1 },
        onClick: ([id]) => {
            location.hash = `carte/${encodeURIComponent(id)}`;
        },
        columns: [
            { key: 'img', label: '', cell: ([id]) => cardThumb(id), width: '44px' },
            {
                key: 'name',
                label: 'Carte',
                cell: ([id]) => `<b>${esc(CARD_BY_ID[id].name)}</b>`,
                sort: ([id]) => CARD_BY_ID[id].name,
            },
            {
                key: 'faction',
                label: 'Peuple',
                cell: ([id]) => factionTag(CARD_BY_ID[id].faction),
                sort: ([id]) => CARD_BY_ID[id].faction,
            },
            { key: 'rarity', label: 'Rareté', cell: ([id]) => rarityTag(rarityOf(id)), sort: ([id]) => rarityOf(id) },
            { key: 'n', label: 'Exemplaires', cell: ([, n]) => num(n), sort: ([, n]) => n, align: 'droite' },
            {
                key: 'games',
                label: 'Parties',
                cell: ([id]) => num(usage(id).games),
                sort: ([id]) => usage(id).games,
                align: 'droite',
            },
            {
                key: 'played',
                label: 'Posée',
                cell: ([id]) => num(usage(id).played),
                sort: ([id]) => usage(id).played,
                align: 'droite',
            },
            {
                key: 'retirer',
                label: '',
                cell: ([id]) => `<button class="btn petit" data-retirer="${esc(id)}">Retirer</button>`,
                width: '90px',
            },
        ],
    });

    $('#c-peuple', host).addEventListener('change', () => table.refresh());
    // bouton « Retirer » d'une ligne : capturé avant le clic de la ligne (qui ouvre la fiche de la carte)
    $('#c-liste', host).addEventListener(
        'click',
        (event) => {
            const button = (event.target as HTMLElement).closest<HTMLElement>('[data-retirer]');
            if (button) {
                event.stopPropagation();
                takeCards(user.pseudo, user.owned, button.dataset.retirer);
            }
        },
        true,
    );
}

/** Decks enregistrés, un par peuple. */
function decksTab(host: HTMLElement, user: Json): void {
    const decks = Object.entries(user.decks as Record<string, string[]>).filter(([, cards]) => cards.length);

    host.innerHTML = decks.length
        ? decks
              .map(
                  ([
                      faction,
                      cards,
                  ]) => `<div class="deck"><h3>${factionTag(faction)} <small>${cards.length} cartes</small></h3>
                    <p>${cards.map(cardLink).join(', ')}</p></div>`,
              )
              .join('')
        : '<p class="vide">Aucun deck enregistré.</p>';
}

// ---------- actions ----------

function bindActions(user: Json): void {
    $$<HTMLButtonElement>('[data-a]').forEach((button) =>
        button.addEventListener('click', () => {
            button.closest('details')?.removeAttribute('open');
            openAction(button.dataset.a!, user);
        }),
    );
}

/** Lance une action admin sur le compte, puis recharge la fiche. */
async function run(route: string, body: Json, done: string): Promise<void> {
    await api(route, body);
    toast(done);

    if (route === 'delete') {
        location.hash = 'joueurs';
    } else {
        await player(body.pseudo);
    }
}

/** Ouvre la fenêtre de l'action demandée. */
function openAction(action: string, user: Json): void {
    const pseudo = user.pseudo;
    const actions: Record<string, () => void> = {
        role: () =>
            modal({
                title: user.role === 'admin' ? 'Retirer le rôle admin' : 'Nommer admin',
                intro: `${esc(pseudo)} ${user.role === 'admin' ? 'redeviendra un joueur' : 'aura accès à cet espace'}.`,
                confirm: 'Confirmer',
                onSubmit: () =>
                    run('role', { pseudo, role: user.role === 'admin' ? 'joueur' : 'admin' }, 'Rôle changé.'),
            }),
        ban: () => (user.banned ? reactivate(pseudo) : suspend(pseudo)),
        kick: () =>
            modal({
                title: 'Fermer ses sessions',
                intro: `${esc(pseudo)} devra se reconnecter sur tous ses appareils.`,
                confirm: 'Fermer les sessions',
                onSubmit: () => run('kick', { pseudo }, 'Sessions fermées.'),
            }),
        password: () =>
            modal({
                title: 'Nouveau mot de passe',
                fields: [
                    {
                        name: 'mdp',
                        label: 'Mot de passe',
                        type: 'text',
                        help: '6 caractères au moins. Ses sessions seront fermées.',
                    },
                ],
                confirm: 'Changer',
                onSubmit: (v) => run('password', { pseudo, mdp: v.mdp }, 'Mot de passe changé.'),
            }),
        gems: () =>
            modal({
                title: 'Gemmes',
                intro: `Solde actuel : <b>${num(user.gems)}</b>. Ses sessions seront fermées pour qu’il recharge sa sauvegarde.`,
                fields: [{ name: 'gems', label: 'Nouveau solde', type: 'number', value: String(user.gems ?? 0) }],
                confirm: 'Enregistrer',
                onSubmit: (v) => run('gems', { pseudo, gems: Number(v.gems) }, 'Solde changé.'),
            }),
        give: () => giveCards(pseudo),
        take: () => takeCards(pseudo, user.owned),
        delete: () =>
            modal({
                title: 'Supprimer le compte',
                intro: `Suppression <b>définitive</b> de ${esc(pseudo)}. Tape son pseudo pour confirmer.`,
                fields: [{ name: 'confirm', label: 'Pseudo', placeholder: pseudo }],
                confirm: 'Supprimer',
                danger: true,
                onSubmit: (v) => {
                    if (v.confirm !== pseudo) {
                        throw new Error('Le pseudo ne correspond pas.');
                    }
                    return run('delete', { pseudo }, 'Compte supprimé.');
                },
            }),
    };

    actions[action]?.();
}

function suspend(pseudo: string): void {
    modal({
        title: 'Suspendre le compte',
        intro: `${esc(pseudo)} ne pourra plus se connecter ; ses sessions sont fermées.`,
        fields: [{ name: 'reason', label: 'Raison (facultative)', type: 'textarea' }],
        confirm: 'Suspendre',
        danger: true,
        onSubmit: (v) => run('ban', { pseudo, banned: true, reason: v.reason }, 'Compte suspendu.'),
    });
}

function reactivate(pseudo: string): void {
    modal({
        title: 'Réactiver le compte',
        intro: `${esc(pseudo)} pourra de nouveau se connecter.`,
        confirm: 'Réactiver',
        onSubmit: () => run('ban', { pseudo, banned: false }, 'Compte réactivé.'),
    });
}

/**
 * Donner des exemplaires d'une carte à un joueur.
 *
 * @param pseudo  joueur (vide : à choisir dans la fenêtre)
 * @param card    carte proposée d'office (depuis la fiche d'une carte)
 */
export function giveCards(pseudo: string, card = ''): void {
    modal({
        title: 'Donner des cartes',
        intro: 'Ses sessions seront fermées pour qu’il recharge sa sauvegarde.',
        fields: [
            ...(pseudo
                ? []
                : [{ name: 'pseudo', label: 'Joueur', placeholder: 'Pseudo…', suggest: playerSuggestions }]),
            { name: 'card', label: 'Carte', value: card, placeholder: 'Nom ou identifiant…', suggest: cardSuggestions },
            { name: 'count', label: 'Exemplaires', type: 'number', value: '1' },
        ],
        confirm: 'Donner',
        onSubmit: (v) => changeCards(pseudo || v.pseudo, v.card, Number(v.count), pseudo !== ''),
    });
}

/**
 * Retirer des exemplaires d'une carte à un joueur (jamais en dessous de zéro).
 *
 * @param pseudo
 * @param owned  collection du joueur (carte → exemplaires), pour proposer ses cartes et dire combien il en a
 * @param card   carte proposée d'office (ligne de sa collection)
 */
export function takeCards(pseudo: string, owned: Record<string, number> = {}, card = ''): void {
    const has = (id: string) => Number(owned[id]) || 0;
    const mine = async (): Promise<Suggestion[]> =>
        (await cardSuggestions())
            .filter((s) => has(s.value) > 0)
            .map((s) => ({ ...s, hint: `${has(s.value)} ex. · ${s.hint}` }));

    modal({
        title: 'Retirer des cartes',
        intro: card
            ? `${esc(pseudo)} possède <b>${num(has(card))}</b> × ${esc(CARD_BY_ID[card]?.name ?? card)}. Ses sessions seront fermées pour qu’il recharge sa sauvegarde.`
            : 'Ses sessions seront fermées pour qu’il recharge sa sauvegarde.',
        fields: [
            { name: 'card', label: 'Carte', value: card, placeholder: 'Une de ses cartes…', suggest: mine },
            { name: 'count', label: 'Exemplaires à retirer', type: 'number', value: card ? String(has(card)) : '1' },
        ],
        confirm: 'Retirer',
        danger: true,
        onSubmit: (v) => {
            const id = v.card.trim();
            if (!has(id)) {
                throw new Error('Il ne possède pas cette carte.');
            }
            return changeCards(pseudo, id, -Math.min(Number(v.count), has(id)), true);
        },
    });
}

/** Envoie le changement (positif : don, négatif : retrait), l'annonce et recharge la fiche si on y est. */
async function changeCards(pseudo: string, card: string, delta: number, reload: boolean): Promise<void> {
    const id = card.trim();
    if (!Number.isInteger(delta) || delta === 0) {
        throw new Error('Nombre d’exemplaires invalide.');
    }

    await api('give', { pseudo, card: id, count: delta });
    const name = CARD_BY_ID[id]?.name ?? id;
    toast(delta > 0 ? `${delta} × ${name} donné(s) à ${pseudo}` : `${-delta} × ${name} retiré(s) à ${pseudo}`);
    if (reload) {
        await player(pseudo);
    }
}

/** Pseudos des joueurs, proposés dans le champ « Joueur ». */
async function playerSuggestions(): Promise<Suggestion[]> {
    const users = (await api('users')).users as Json[];

    return users.map((u) => ({ value: String(u.pseudo), hint: u.role === 'admin' ? 'admin' : undefined }));
}

/** Cartes jouables, proposées dans le champ « Carte » (nom, identifiant, peuple, illustration). */
