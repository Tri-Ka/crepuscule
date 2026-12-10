// Joueurs : liste filtrable et triable de tous les comptes, avec quelques chiffres d'ensemble.

import { api, type Json } from '../core/api.ts';
import { $, esc, num, view, when } from '../core/dom.ts';
import { kpis, pageHeader, panel, setActive } from '../core/layout.ts';
import { dataTable } from '../core/table.ts';

const DAY_MS = 86_400_000;

/** Étiquettes de statut d'un compte (admin, suspendu, invité). */
export function statusBadges(user: Json): string {
    const badges: string[] = [];

    if (user.role === 'admin') {
        badges.push('<span class="badge admin">admin</span>');
    }
    if (user.banned) {
        badges.push('<span class="badge banni">suspendu</span>');
    }

    return badges.join(' ');
}

/** Affiche la liste des joueurs. */
export async function players(): Promise<void> {
    setActive('joueurs', [['Joueurs']]);
    view().innerHTML = `${pageHeader('Joueurs')}<p class="vide">Chargement…</p>`;

    const users = (await api('users')).users as Json[];
    const now = Date.now();
    const seenWithin = (days: number) =>
        users.filter((u) => u.lastSeen && now - Date.parse(u.lastSeen) < days * DAY_MS).length;

    view().innerHTML = `
        ${pageHeader('Joueurs', `${num(users.length)} comptes`)}
        ${kpis([
            { label: 'Comptes', value: users.length },
            { label: 'Vus aujourd’hui', value: seenWithin(1) },
            { label: 'Vus cette semaine', value: seenWithin(7) },
            { label: 'E-mail confirmé', value: users.filter((u) => u.emailOk).length },
            { label: 'Suspendus', value: users.filter((u) => u.banned).length },
        ])}
        ${panel(
            'Tous les comptes',
            `<div class="filtres">
                <input id="cherche" type="search" placeholder="Pseudo ou e-mail…" autocomplete="off">
                <select id="statut">
                    <option value="">Tous les statuts</option>
                    <option value="admin">Admins</option>
                    <option value="banni">Suspendus</option>
                    <option value="actif7">Actifs (7 j)</option>
                    <option value="inactif30">Inactifs depuis 30 j</option>
                    <option value="sans-email">Sans e-mail</option>
                </select>
            </div>
            <div id="liste"></div>`,
        )}`;

    const table = dataTable($('#liste'), {
        rows: () => filtered(users),
        perPage: 25,
        sort: { key: 'lastSeen', dir: -1 },
        onClick: (user) => {
            location.hash = `joueur/${encodeURIComponent(user.pseudo)}`;
        },
        empty: 'Aucun compte ne correspond.',
        columns: [
            {
                key: 'pseudo',
                label: 'Pseudo',
                cell: (u) => `<b>${esc(u.pseudo)}</b> ${statusBadges(u)}`,
                sort: (u) => u.pseudo.toLowerCase(),
            },
            { key: 'lastSeen', label: 'Dernière visite', cell: (u) => when(u.lastSeen), sort: (u) => u.lastSeen ?? '' },
            { key: 'created', label: 'Inscrit', cell: (u) => when(u.created), sort: (u) => u.created ?? '' },
            {
                key: 'trophies',
                label: 'Trophées',
                cell: (u) => num(u.trophies),
                sort: (u) => u.trophies ?? 0,
                align: 'droite',
            },
            { key: 'gems', label: 'Gemmes', cell: (u) => num(u.gems), sort: (u) => u.gems ?? -1, align: 'droite' },
            {
                key: 'distinct',
                label: 'Cartes',
                cell: (u) => num(u.distinct),
                sort: (u) => u.distinct,
                align: 'droite',
            },
            {
                key: 'games',
                label: 'Parties',
                cell: (u) => `${num(u.games)} <small class="doux">(${num(u.wins)} V)</small>`,
                sort: (u) => u.games,
                align: 'droite',
            },
        ],
    });

    $('#cherche').addEventListener('input', () => table.refresh());
    $('#statut').addEventListener('change', () => table.refresh());
    $('#cherche').focus();
}

/** Comptes qui correspondent à la recherche et au statut choisis. */
function filtered(users: Json[]): Json[] {
    const query = $<HTMLInputElement>('#cherche').value.trim().toLowerCase();
    const status = $<HTMLSelectElement>('#statut').value;
    const now = Date.now();
    const daysSince = (iso?: string | null) => (iso ? (now - Date.parse(iso)) / DAY_MS : Infinity);

    const matchesStatus: Record<string, (u: Json) => boolean> = {
        '': () => true,
        admin: (u) => u.role === 'admin',
        banni: (u) => Boolean(u.banned),
        actif7: (u) => daysSince(u.lastSeen) < 7,
        inactif30: (u) => daysSince(u.lastSeen) >= 30,
        'sans-email': (u) => !u.email,
    };

    return users.filter(
        (u) =>
            (!query ||
                u.pseudo.toLowerCase().includes(query) ||
                String(u.email ?? '')
                    .toLowerCase()
                    .includes(query)) &&
            matchesStatus[status](u),
    );
}
