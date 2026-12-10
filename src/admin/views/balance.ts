// Équilibrage : taux de victoire de chaque peuple (zone visée 45–55 %), contre l'ordinateur et en ligne,
// matrice des affrontements peuple × peuple adverse, héros, durée des parties et façons de finir.

import { api, type Json } from '../core/api.ts';
import { barChart, diverging, heatmap, hBars, rateBars } from '../core/charts.ts';
import { $, esc, factionName, factionTag, heroName, num, pct, view } from '../core/dom.ts';
import { bindPeriod, pageHeader, panel, period, periodPicker, setActive } from '../core/layout.ts';
import { dataTable } from '../core/table.ts';
import { ALL_FACTION_IDS } from '../../factions.ts';

type Tally = { games: number; wins: number };

/** Affiche la page d'équilibrage. */
export async function balance(): Promise<void> {
    setActive('equilibrage', [['Équilibrage']]);

    const days = period();
    const data = await api(`balance?days=${days}`);

    view().innerHTML = `
        ${pageHeader('Équilibrage', `Résultats des joueurs sur ${days} jours · un peuple hors de 45–55 % de victoires est à revoir`, periodPicker())}
        <div class="grille-2">
            ${panel('Victoires par peuple · toutes parties', '<div id="t-tout"></div>', { help: 'Du point de vue du joueur. Zone grisée : 45–55 %.' })}
            ${panel('Victoires par peuple · en ligne', '<div id="t-ligne"></div>', { help: 'Joueur contre joueur seulement.' })}
        </div>
        ${panel('Affrontements', '<div id="t-matrice"></div>', {
            help: 'Ligne : peuple du joueur. Colonne : peuple adverse. Bleu : le joueur gagne plus souvent, rouge : il perd plus souvent.',
        })}
        <div class="grille-2">
            ${panel('Durée des parties', '<div id="t-tours"></div>', { help: 'Nombre de tours (30 et plus regroupés).' })}
            ${panel('Fins de partie', '<div id="t-fins"></div>')}
        </div>
        ${panel('Héros joués', '<div id="t-heros"></div>')}`;

    bindPeriod(() => void balance());
    drawRates(data.factions);
    drawMatrix(data.matchups);
    drawTurns(data.turns);
    drawReasons(data.reasons);
    drawHeroes(data.heroes);
}

/** Taux de victoire de chaque peuple, toutes parties puis en ligne. */
function drawRates(factions: Record<string, Record<string, Tally>>): void {
    const rows = (mode: string) =>
        ALL_FACTION_IDS.map((f) => ({
            label: factionTag(f),
            wins: factions[f]?.[mode]?.wins ?? 0,
            games: factions[f]?.[mode]?.games ?? 0,
        }))
            .filter((row) => row.games > 0)
            .sort((a, b) => b.wins / b.games - a.wins / a.games);

    rateBars($('#t-tout'), rows('all'));
    rateBars($('#t-ligne'), rows('en ligne'));
}

/** Matrice peuple × peuple adverse, colorée selon le taux de victoire. */
function drawMatrix(matchups: Record<string, Record<string, Tally>>): void {
    const factions = ALL_FACTION_IDS.filter((f) => matchups[f] || Object.values(matchups).some((m) => m[f]));
    if (!factions.length) {
        $('#t-matrice').innerHTML = '<p class="vide">Pas encore de parties sur cette période.</p>';
        return;
    }

    const cell = (r: number, c: number): Tally | undefined => matchups[factions[r]]?.[factions[c]];
    const values = factions.map((_, r) =>
        factions.map((_, c) => {
            const t = cell(r, c);
            return t?.games ? t.wins / t.games : null;
        }),
    );

    heatmap($('#t-matrice'), {
        rows: factions.map((f) => esc(factionName(f))),
        cols: factions.map((f) => esc(factionName(f).slice(0, 4))),
        values,
        className: 'matrice',
        color: diverging,
        cell: (v) => (v === null ? '' : `${Math.round(v * 100)}`),
        tip: (r, c) => {
            const t = cell(r, c);
            return `<div class="ib-titre">${esc(factionName(factions[r]))} contre ${esc(factionName(factions[c]))}</div>
                ${t?.games ? `<b>${pct(t.wins, t.games)}</b> de victoires sur ${num(t.games)} parties` : 'Aucune partie'}`;
        },
    });
}

/** Répartition des parties par nombre de tours. */
function drawTurns(turns: Record<string, number>): void {
    const keys = Object.keys(turns)
        .map(Number)
        .sort((a, b) => a - b);
    if (!keys.length) {
        $('#t-tours').innerHTML = '<p class="vide">Pas encore de parties.</p>';
        return;
    }

    const range = Array.from({ length: keys[keys.length - 1] - keys[0] + 1 }, (_, i) => keys[0] + i);

    barChart($('#t-tours'), {
        labels: range.map((n) => (n >= 30 ? '30+' : String(n))),
        tipLabels: range.map((n) => `${n >= 30 ? '30 tours et plus' : `${n} tours`}`),
        height: 200,
        series: [{ name: 'Parties', values: range.map((n) => turns[n] ?? 0), color: 'var(--s1)' }],
    });
}

/** Façons de finir une partie (Cœur détruit, abandon, temps…). */
function drawReasons(reasons: Record<string, number>): void {
    const total = Object.values(reasons).reduce((a, b) => a + b, 0);

    hBars(
        $('#t-fins'),
        Object.entries(reasons)
            .sort((a, b) => b[1] - a[1])
            .map(([reason, count]) => ({
                label: esc(reason),
                value: count,
                note: `${num(count)} · ${pct(count, total)}`,
            })),
    );
}

/** Tableau des héros : parties, victoires, taux. */
function drawHeroes(heroes: Record<string, Json>): void {
    const rows = Object.entries(heroes).map(([id, h]) => ({
        id,
        faction: h.faction,
        games: h.all.games,
        wins: h.all.wins,
    }));

    dataTable($('#t-heros'), {
        rows: () => rows,
        perPage: 15,
        sort: { key: 'games', dir: -1 },
        columns: [
            { key: 'hero', label: 'Héros', cell: (r) => `<b>${esc(heroName(r.id))}</b>`, sort: (r) => heroName(r.id) },
            {
                key: 'faction',
                label: 'Peuple',
                cell: (r) => factionTag(r.faction),
                sort: (r) => factionName(r.faction),
            },
            { key: 'games', label: 'Parties', cell: (r) => num(r.games), sort: (r) => r.games, align: 'droite' },
            { key: 'wins', label: 'Victoires', cell: (r) => num(r.wins), sort: (r) => r.wins, align: 'droite' },
            {
                key: 'rate',
                label: '% victoires',
                cell: (r) => rateCell(r.wins, r.games),
                sort: (r) => (r.games ? r.wins / r.games : -1),
                align: 'droite',
            },
        ],
    });
}

/** Pourcentage de victoires, signalé s'il sort de 45–55 % (avec assez de parties pour en juger). */
export function rateCell(wins: number, games: number): string {
    if (!games) {
        return '<span class="doux">—</span>';
    }

    const value = wins / games;
    const flagged = games >= 20 && (value < 0.45 || value > 0.55);

    return `<b class="${flagged ? (value > 0.55 ? 'haut' : 'bas') : ''}">${Math.round(value * 100)} %</b>${flagged ? ' <span title="Hors de 45–55 %">⚠</span>' : ''}`;
}
