// Catalogue des cartes : recherche et filtres (peuple, rareté, type, coût, état), en liste ou en grille,
// avec les bilans de chaque carte (possession, decks, parties, victoires). Un clic ouvre l'éditeur.

import { ALL_CARDS } from '../../cards/index.ts';
import { RARITY_NAME, rarityOf } from '../../cards/rarity.ts';
import { isOutdated, versionLabel } from '../../cards/overrides.ts';
import { equilibre, fourchette, type Equilibre } from '../../cards/bareme.ts';
import { ALL_FACTION_IDS } from '../../factions.ts';
import type { Card } from '../../types.ts';
import {
    allOverrides,
    artUrl,
    cardStats,
    knownLabels,
    loadOverrides,
    labelsOf,
    NO_STATS,
    overrideOf,
    setBrowseOrder,
    type CardStats,
} from '../core/card-data.ts';
import { api } from '../core/api.ts';
import { $, $$, esc, factionName, factionTag, modal, num, rarityTag, toast, view } from '../core/dom.ts';
import { kpis, pageHeader, panel, setActive } from '../core/layout.ts';
import { dataTable } from '../core/table.ts';
import { rateCell } from './balance.ts';

/** Filtres et affichage, gardés pendant la visite (retour depuis l'éditeur). */
const state = {
    query: '',
    faction: '',
    rarity: '',
    kind: '',
    cost: '',
    status: 'jouables',
    label: '',
    /** Filtre « Équilibre » : '', hors (hors fourchette), forte, faible, ok. */
    balance: '',
    layout: 'liste' as 'liste' | 'grille',
};

/** Affiche le catalogue des cartes. */

/** Rang de tri d'une version « vX.Y » : X d'abord, puis Y. */
function versionRank(label: string): number {
    const [x, y] = label.slice(1).split('.').map(Number);
    return x * 1000 + y;
}

/**
 * Cellule « Équilibre » : ratio valeur / valeur d'une carte typique du même coût et du même type (× 1.00 = typique),
 * avec le verdict de la fourchette (src/cards/bareme.ts). Le survol détaille le calcul.
 */
function balanceCell(c: Card, e: Equilibre): string {
    const { bas, haut, ref } = fourchette(c);
    const detail =
        `Valeur ${e.valeur.toFixed(2)} ; une ${c.kind === 'spell' ? 'carte sort' : 'créature'} typique à ${c.cost} de coût ` +
        `vaut ${ref.toFixed(2)} pour ce peuple ; fourchette ${bas.toFixed(2)} à ${haut.toFixed(2)}`;
    const badge =
        e.verdict === 'ok'
            ? '<span class="badge ok">ok</span>'
            : `<span class="badge alerte">${e.verdict === 'forte' ? 'trop forte' : 'trop faible'}</span>`;
    return `<span style="white-space:nowrap" title="${esc(detail)}">× ${e.ratio.toFixed(2)} ${badge}</span>`;
}

/** Pastille d'une carte retouchée dans l'admin (« dépassée » si le code de la carte a changé depuis). */
function modifiedBadge(id: string): string {
    const override = overrideOf(id);
    if (!override) return '';
    return isOutdated(id, override)
        ? ' <span class="badge alerte" title="Le code de la carte a changé depuis la retouche : ce sont ses règles qui s\'appliquent">retouche dépassée</span>'
        : ' <span class="badge modif">modifiée</span>';
}

export async function cards(): Promise<void> {
    setActive('cartes', [['Cartes']]);
    view().innerHTML = `${pageHeader('Cartes')}<p class="vide">Chargement des bilans…</p>`;

    const { cards: stats } = await cardStats();
    const modified = Object.keys(allOverrides()).length;
    const customArt = Object.values(allOverrides()).filter((o) => o.art).length;
    const collectible = ALL_CARDS.filter((c) => c.collectible).length;

    view().innerHTML = `
        ${pageHeader(
            'Cartes',
            'Toutes les cartes du jeu. Une carte modifiée ici change pour tous les joueurs dès leur prochain chargement.',
            `<div class="segment" id="affichage">
                <button data-l="liste" class="${state.layout === 'liste' ? 'actif' : ''}">Liste</button>
                <button data-l="grille" class="${state.layout === 'grille' ? 'actif' : ''}">Grille</button>
            </div>
            <button class="btn primaire" id="nouvelle-carte">＋ Nouvelle carte</button>`,
        )}
        ${kpis([
            { label: 'Cartes', value: ALL_CARDS.length, hint: `${num(collectible)} jouables en deck` },
            { label: 'Modifiées', value: modified },
            { label: 'Illustrations remplacées', value: customArt },
            { label: 'Jamais possédées', value: ALL_CARDS.filter((c) => c.collectible && !stats[c.id]?.owners).length },
            {
                label: 'Hors fourchette',
                value: ALL_CARDS.filter((c) => c.collectible && isOffBalance(c)).length,
                hint: 'créatures trop fortes ou trop faibles pour leur coût',
            },
        ])}
        ${panel('Catalogue', `${filtersHtml()}<div id="catalogue"></div>`)}`;

    const draw = () => drawCatalogue(stats);
    bindFilters(draw);
    $('#nouvelle-carte').addEventListener('click', newCard);
    draw();
}

/**
 * Crée une carte (créature 1/1 à 1 de mana) dans le peuple choisi et ouvre son éditeur pour tout régler.
 * Le peuple proposé d'abord est celui du filtre en cours.
 */
function newCard(): void {
    modal({
        title: 'Nouvelle carte',
        intro: 'La carte naît en créature 1/1 à 1 de mana : son éditeur s’ouvre ensuite pour tout régler (type, valeurs, effets, illustration).',
        fields: [
            {
                name: 'peuple',
                label: 'Peuple',
                type: 'select',
                value: state.faction || ALL_FACTION_IDS[0],
                options: ALL_FACTION_IDS.map((f) => ({ value: f, label: factionName(f) })),
            },
            { name: 'name', label: 'Nom (français)', placeholder: 'Soldat de plomb' },
        ],
        confirm: 'Créer',
        onSubmit: async ({ peuple, name }) => {
            const result = await api('card-create', { faction: peuple, name });
            await loadOverrides();
            toast('Carte créée.');
            location.hash = `#carte/${result.id}`;
        },
    });
}

/** Barre de filtres. */
function filtersHtml(): string {
    const option = (value: string, label: string, current: string) =>
        `<option value="${esc(value)}" ${value === current ? 'selected' : ''}>${esc(label)}</option>`;

    return `<div class="filtres">
        <input id="f-q" type="search" placeholder="Nom, identifiant ou étiquette…" value="${esc(state.query)}" autocomplete="off">
        <select id="f-faction">${option('', 'Tous les peuples', state.faction)}${ALL_FACTION_IDS.map((f) => option(f, factionName(f), state.faction)).join('')}</select>
        <select id="f-rarity">${option('', 'Toutes les raretés', state.rarity)}${Object.entries(RARITY_NAME)
            .map(([k, v]) => option(k, v, state.rarity))
            .join('')}</select>
        <select id="f-kind">${option('', 'Créatures et sorts', state.kind)}${option('creature', 'Créatures', state.kind)}${option('spell', 'Sorts', state.kind)}</select>
        <select id="f-cost">${option('', 'Tous les coûts', state.cost)}${Array.from({ length: 11 }, (_, i) => option(String(i), `Coût ${i}`, state.cost)).join('')}</select>
        <select id="f-status">
            ${option('jouables', 'Jouables en deck', state.status)}
            ${option('toutes', 'Toutes (invoquées comprises)', state.status)}
            ${option('modifiees', 'Modifiées', state.status)}
            ${option('creees', 'Créées dans l’admin', state.status)}
            ${option('desactivees', 'Désactivées', state.status)}
            ${option('illustrations', 'Illustration remplacée', state.status)}
            ${option('jamais', 'Jamais possédées', state.status)}
        </select>
        <select id="f-balance">
            ${option('', 'Tout équilibre', state.balance)}
            ${option('hors', '⚠ Hors fourchette', state.balance)}
            ${option('forte', 'Trop fortes', state.balance)}
            ${option('faible', 'Trop faibles', state.balance)}
            ${option('ok', 'Dans la fourchette', state.balance)}
        </select>
        <select id="f-label">${option('', 'Toutes les étiquettes', state.label)}${option('*', 'Avec une étiquette', state.label)}${knownLabels()
            .map((l) => option(l, `🏷 ${l}`, state.label))
            .join('')}</select>
    </div>`;
}

/** Relie les filtres : chaque changement redessine le catalogue. */
function bindFilters(draw: () => void): void {
    const bind = (id: string, key: keyof typeof state, event = 'change') =>
        $(id).addEventListener(event, () => {
            (state as Record<string, string>)[key] = ($(id) as HTMLInputElement).value;
            draw();
        });

    bind('#f-q', 'query', 'input');
    bind('#f-faction', 'faction');
    bind('#f-rarity', 'rarity');
    bind('#f-kind', 'kind');
    bind('#f-cost', 'cost');
    bind('#f-status', 'status');
    bind('#f-label', 'label');
    bind('#f-balance', 'balance');

    $$<HTMLButtonElement>('#affichage button').forEach((button) =>
        button.addEventListener('click', () => {
            state.layout = button.dataset.l as 'liste' | 'grille';
            $$('#affichage button').forEach((b) => b.classList.toggle('actif', b === button));
            draw();
        }),
    );
}

/** Cartes qui passent les filtres. */
function filtered(stats: Record<string, CardStats>): Card[] {
    const query = state.query.trim().toLowerCase();
    const statusTest: Record<string, (c: Card) => boolean> = {
        jouables: (c) => c.collectible,
        toutes: () => true,
        modifiees: (c) => Boolean(overrideOf(c.id)),
        creees: (c) => Boolean(overrideOf(c.id)?.created),
        desactivees: (c) => Boolean(c.disabled),
        illustrations: (c) => Boolean(overrideOf(c.id)?.art),
        jamais: (c) => c.collectible && !stats[c.id]?.owners,
    };

    const labelTest = (c: Card) =>
        !state.label || (state.label === '*' ? labelsOf(c.id).length > 0 : labelsOf(c.id).includes(state.label));
    const matches = (c: Card) =>
        !query ||
        c.name.toLowerCase().includes(query) ||
        c.id.includes(query) ||
        labelsOf(c.id).some((l) => l.toLowerCase().includes(query));

    return ALL_CARDS.filter(
        (c) =>
            matches(c) &&
            labelTest(c) &&
            (!state.faction || c.faction === state.faction) &&
            (!state.rarity || rarityOf(c.id) === state.rarity) &&
            (!state.kind || c.kind === state.kind) &&
            (state.cost === '' || c.cost === Number(state.cost)) &&
            statusTest[state.status](c) &&
            balanceTest(c),
    );
}

/** La créature est-elle hors de la fourchette de son coût (trop forte ou trop faible) ? */
function isOffBalance(c: Card): boolean {
    const verdict = equilibre(c).verdict;
    return verdict === 'forte' || verdict === 'faible';
}

/** Filtre « Équilibre » de la barre de filtres. */
function balanceTest(c: Card): boolean {
    if (!state.balance) return true;
    if (state.balance === 'hors') return isOffBalance(c);
    return equilibre(c).verdict === state.balance;
}

/** Dessine la liste ou la grille. */
function drawCatalogue(stats: Record<string, CardStats>): void {
    const host = $('#catalogue');
    const open = (card: Card) => {
        location.hash = `carte/${encodeURIComponent(card.id)}`;
    };

    if (state.layout === 'grille') {
        const list = filtered(stats);
        setBrowseOrder(list.map((c) => c.id));
        drawGrid(host, list, open);
        return;
    }

    const s = (c: Card) => stats[c.id] ?? NO_STATS;
    // calcul d'équilibre une fois par carte et par affichage (le tri le redemande à chaque comparaison)
    const calculs = new Map<string, Equilibre>();
    const eq = (c: Card) => calculs.get(c.id) ?? calculs.set(c.id, equilibre(c)).get(c.id)!;

    dataTable(host, {
        rows: () => filtered(stats),
        perPage: 30,
        sort: { key: 'name', dir: 1 },
        onClick: open,
        onRows: (rows) => setBrowseOrder(rows.map((c) => c.id)),
        empty: 'Aucune carte ne correspond.',
        columns: [
            {
                key: 'img',
                label: '',
                cell: (c) =>
                    `<img class="vignette" loading="lazy" alt="" src="${esc(artUrl(c.id))}" onerror="this.style.visibility='hidden'">`,
                width: '44px',
            },
            {
                key: 'name',
                label: 'Carte',
                cell: (c) =>
                    `<b>${esc(c.name)}</b>${modifiedBadge(c.id)}${labelChips(c.id)}<br><small class="doux">${esc(c.id)}</small>`,
                sort: (c) => c.name,
            },
            {
                key: 'faction',
                label: 'Peuple',
                cell: (c) => factionTag(c.faction),
                sort: (c) => factionName(c.faction),
            },
            {
                key: 'rarity',
                label: 'Rareté',
                cell: (c) => rarityTag(rarityOf(c.id)),
                sort: (c) => ['commune', 'rare', 'legendaire'].indexOf(rarityOf(c.id)),
            },
            { key: 'cost', label: 'Coût', cell: (c) => num(c.cost), sort: (c) => c.cost, align: 'droite' },
            {
                key: 'stats',
                label: 'ATQ / PV',
                cell: (c) => (c.kind === 'creature' ? `${c.atk} / ${c.hp}` : '<span class="doux">sort</span>'),
                sort: (c) => c.atk + c.hp,
                align: 'droite',
            },
            {
                key: 'version',
                label: 'Version',
                cell: (c) => versionLabel(c.id, overrideOf(c.id)),
                sort: (c) => versionRank(versionLabel(c.id, overrideOf(c.id))),
                align: 'droite',
            },
            {
                key: 'valeur',
                label: 'Valeur',
                cell: (c) => `<span title="Valeur au barème, en Lueur">${eq(c).valeur.toFixed(1)}</span>`,
                sort: (c) => eq(c).valeur,
                align: 'droite',
            },
            {
                key: 'equilibre',
                label: 'Équilibre',
                cell: (c) => balanceCell(c, eq(c)),
                sort: (c) => eq(c).ratio,
                align: 'droite',
            },
            {
                key: 'owners',
                label: 'Joueurs',
                cell: (c) => num(s(c).owners),
                sort: (c) => s(c).owners,
                align: 'droite',
            },
            { key: 'decks', label: 'Decks', cell: (c) => num(s(c).decks), sort: (c) => s(c).decks, align: 'droite' },
            { key: 'games', label: 'Parties', cell: (c) => num(s(c).games), sort: (c) => s(c).games, align: 'droite' },
            {
                key: 'rate',
                label: '% vict.',
                cell: (c) => rateCell(s(c).wins, s(c).games),
                sort: (c) => (s(c).games ? s(c).wins / s(c).games : -1),
                align: 'droite',
            },
        ],
    });
}

const GRID_PAGE = 60;

/** Grille d'illustrations (60 par page). */
function drawGrid(host: HTMLElement, list: Card[], open: (card: Card) => void): void {
    let shown = GRID_PAGE;

    const draw = () => {
        host.innerHTML = list.length
            ? `<div class="grille-cartes">${list
                  .slice(0, shown)
                  .map(
                      (c, i) => `<button class="tuile-carte rar-${rarityOf(c.id)}" data-i="${i}">
                        <img loading="lazy" alt="" src="${esc(artUrl(c.id))}" onerror="this.style.visibility='hidden'">
                        <span class="tc-cout">${c.cost}</span>
                        ${overrideOf(c.id) ? '<span class="tc-modif" title="Modifiée">●</span>' : ''}
                        <span class="tc-nom">${esc(c.name)}</span>
                        ${c.kind === 'creature' ? `<span class="tc-stats">${c.atk} / ${c.hp}</span>` : ''}
                    </button>`,
                  )
                  .join('')}</div>
              ${shown < list.length ? `<div class="pages"><button class="btn" id="plus">Afficher plus (${num(list.length - shown)} restantes)</button></div>` : ''}`
            : '<p class="vide">Aucune carte ne correspond.</p>';

        $$<HTMLButtonElement>('.tuile-carte', host).forEach((tile) =>
            tile.addEventListener('click', () => open(list[Number(tile.dataset.i)])),
        );
        $('#plus', host)?.addEventListener('click', () => {
            shown += GRID_PAGE;
            draw();
        });
    };

    draw();
}

/** Étiquettes d'une carte, en petites pastilles à côté de son nom. */
function labelChips(id: string): string {
    return labelsOf(id)
        .map((label) => ` <span class="etiquette petite">${esc(label)}</span>`)
        .join('');
}
