// Tableau de bord : chiffres clés de la période (comparés à la période précédente), activité jour par jour,
// heures de jeu, modes et peuples joués, rétention des nouveaux joueurs, derniers événements.

import { api, type Json } from '../core/api.ts';
import { barChart, heatmap, hBars, lineChart, sequential } from '../core/charts.ts';
import { $, esc, factionTag, longDay, num, pct, shortDay, view } from '../core/dom.ts';
import { eventTable } from '../core/events.ts';
import { bindPeriod, kpis, pageHeader, panel, period, periodPicker, setActive } from '../core/layout.ts';
import { pager } from '../core/table.ts';

const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

/** Affiche le tableau de bord. */
export async function dashboard(): Promise<void> {
    setActive('', [['Tableau de bord']]);

    const days = period();
    const data = await api(`overview?days=${days}`);

    view().innerHTML = `
        ${pageHeader('Tableau de bord', `Vue d’ensemble des ${days} derniers jours · ${num(data.accounts)} comptes`, periodPicker())}
        ${overviewKpis(data)}
        <div class="grille-2">
            ${panel('Joueurs actifs', '<div id="g-actifs"></div>', { help: 'Joueurs différents vus chaque jour (connexion, partie, achat).' })}
            ${panel('Parties jouées', '<div id="g-parties"></div>', { help: 'Par jour, contre l’ordinateur et en ligne.' })}
        </div>
        <div class="grille-3">
            ${panel('Nouveaux joueurs', '<div id="g-inscrits"></div>', { help: 'Inscriptions et parties en invité.' })}
            ${panel('Modes de jeu', '<div id="g-modes"></div>', { help: 'Part des parties de la période.' })}
            ${panel('Rétention', retention(data.retention), { help: 'Nouveaux joueurs revenus ensuite (sur 2 × la période).' })}
        </div>
        <div class="grille-2">
            ${panel('Heures de jeu', '<div id="g-heures"></div>', { help: 'Activité par jour de la semaine et par heure (heure de Paris).' })}
            ${panel('Peuples joués', '<div id="g-peuples"></div>', { help: 'Parties par peuple du joueur.' })}
        </div>
        ${panel('Derniers événements', '<div id="recents"></div>', { actions: '<a class="btn petit" href="#journal">Tout le journal</a>' })}`;

    bindPeriod(() => void dashboard());
    drawCharts(data);
    pager($('#recents'), 8, async (offset) => {
        const page = await api(`events?limit=8&offset=${offset}`);
        return { html: eventTable(page.events, true), total: page.total };
    });
}

/** Tuiles : actifs, nouveaux, parties, packs, gemmes dépensées, échecs de connexion. */
function overviewKpis(data: Json): string {
    const t = data.totals;
    const p = data.previous;

    return kpis([
        { label: 'Joueurs actifs', value: t.active, previous: p.active },
        { label: 'Nouveaux joueurs', value: t.signups, previous: p.signups },
        {
            label: 'Parties',
            value: t.games,
            previous: p.games,
            hint: t.active ? `${(t.games / t.active).toFixed(1)} par joueur actif` : '',
        },
        { label: 'Packs ouverts', value: t.packs, previous: p.packs },
        { label: 'Gemmes dépensées', value: t.gemsSpent, previous: p.gemsSpent, hint: `${num(t.gemsEarned)} gagnées` },
        { label: 'Échecs de connexion', value: t.failedLogins, previous: p.failedLogins, lowerIsBetter: true },
    ]);
}

/** Les graphiques de la page. */
function drawCharts(data: Json): void {
    const series = data.series as Json[];
    const labels = series.map((d) => shortDay(d.day));
    const tipLabels = series.map((d) => longDay(d.day));

    lineChart($('#g-actifs'), {
        labels,
        tipLabels,
        series: [{ name: 'Joueurs actifs', values: series.map((d) => d.active), color: 'var(--s1)' }],
    });

    barChart($('#g-parties'), {
        labels,
        tipLabels,
        series: [
            { name: 'Contre l’ordinateur', values: series.map((d) => d.games - d.online), color: 'var(--s1)' },
            { name: 'En ligne', values: series.map((d) => d.online), color: 'var(--s2)' },
        ],
    });

    barChart($('#g-inscrits'), {
        labels,
        tipLabels,
        height: 180,
        series: [{ name: 'Nouveaux joueurs', values: series.map((d) => d.signups), color: 'var(--s3)' }],
    });

    drawModes(data.modes);
    drawHours(data.heatmap);
    drawFactions(data.factions);
}

/** Modes de jeu, du plus joué au moins joué. */
function drawModes(modes: Record<string, number>): void {
    const total = Object.values(modes).reduce((a, b) => a + b, 0);
    const rows = Object.entries(modes)
        .sort((a, b) => b[1] - a[1])
        .map(([mode, games]) => ({
            label: esc(mode[0].toUpperCase() + mode.slice(1)),
            value: games,
            note: `${num(games)} · ${pct(games, total)}`,
        }));

    hBars($('#g-modes'), rows);
}

/** Carte de chaleur jour de la semaine × heure. */
function drawHours(grid: number[][]): void {
    const max = Math.max(1, ...grid.flat());
    const hours = Array.from({ length: 24 }, (_, h) => (h % 3 === 0 ? `${h}h` : ''));

    heatmap($('#g-heures'), {
        rows: WEEKDAYS,
        cols: hours,
        values: grid,
        className: 'heures',
        color: (v) => sequential(v === null ? null : v / max),
        tip: (r, c) =>
            `<div class="ib-titre">${WEEKDAYS[r]} · ${c}h–${c + 1}h</div><b>${num(grid[r][c])}</b> événements d’activité`,
    });
}

/** Parties par peuple joué. */
function drawFactions(factions: Record<string, number>): void {
    const rows = Object.entries(factions)
        .sort((a, b) => b[1] - a[1])
        .map(([faction, games]) => ({ label: factionTag(faction), value: games }));

    hBars($('#g-peuples'), rows);
}

/** Rétention à J+1 et sur 7 jours. */
function retention(data: Json): string {
    const tile = (label: string, entry: Json) => `
        <div class="retention">
            <b>${pct(entry.back, entry.cohort)}</b>
            <span>${esc(label)}</span>
            <small>${num(entry.back)} sur ${num(entry.cohort)} nouveaux joueurs</small>
        </div>`;

    return `<div class="retentions">${tile('reviennent le lendemain', data.d1)}${tile('reviennent dans la semaine', data.d7)}</div>`;
}
