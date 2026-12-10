// Économie : gemmes en circulation, gemmes gagnées et dépensées jour par jour, sources de gains, packs ouverts,
// répartition des soldes et des collections, plus gros dépensiers.

import { api, type Json } from '../core/api.ts';
import { barChart, hBars, lineChart } from '../core/charts.ts';
import { $, esc, factionName, longDay, num, pct, playerLink, shortDay, view } from '../core/dom.ts';
import { bindPeriod, kpis, pageHeader, panel, period, periodPicker, setActive } from '../core/layout.ts';

/** Affiche la page Économie. */
export async function economy(): Promise<void> {
    setActive('economie', [['Économie']]);

    const days = period();
    const data = await api(`economy?days=${days}`);
    const earned = (data.flows as Json[]).reduce((sum, d) => sum + d.earned, 0);
    const spent = (data.flows as Json[]).reduce((sum, d) => sum + d.spent, 0);

    view().innerHTML = `
        ${pageHeader('Économie', `Gemmes et packs sur ${days} jours`, periodPicker())}
        ${kpis([
            { label: 'Gemmes en circulation', value: data.circulation, hint: `${num(data.wallets)} porte-monnaie` },
            { label: 'Solde moyen', value: data.wallets ? Math.round(data.circulation / data.wallets) : 0 },
            { label: 'Gemmes gagnées', value: earned },
            {
                label: 'Gemmes dépensées',
                value: spent,
                hint: earned ? `${pct(spent, earned)} de ce qui est gagné` : '',
            },
        ])}
        ${panel('Gemmes gagnées et dépensées', '<div id="e-flux"></div>', { help: 'Par jour : gains (parties, quêtes, reventes) et achats de packs.' })}
        <div class="grille-3">
            ${panel('Sources de gemmes', '<div id="e-sources"></div>')}
            ${panel('Packs ouverts', '<div id="e-packs"></div>')}
            ${panel('Plus gros dépensiers', spenders(data.spenders))}
        </div>
        <div class="grille-2">
            ${panel('Soldes des joueurs', '<div id="e-soldes"></div>', { help: 'Nombre de joueurs par tranche de gemmes.' })}
            ${panel('Taille des collections', '<div id="e-collections"></div>', { help: 'Cartes différentes possédées, par tranche de 50.' })}
        </div>`;

    bindPeriod(() => void economy());
    drawFlows(data.flows);
    drawSources(data.sources);
    drawPacks(data.packs);
    drawDistribution(data.distribution);
    drawCollections(data.collections);
}

/** Courbes des gemmes gagnées et dépensées. */
function drawFlows(flows: Json[]): void {
    lineChart($('#e-flux'), {
        labels: flows.map((d) => shortDay(d.day)),
        tipLabels: flows.map((d) => longDay(d.day)),
        series: [
            { name: 'Gagnées', values: flows.map((d) => d.earned), color: 'var(--s1)' },
            { name: 'Dépensées', values: flows.map((d) => d.spent), color: 'var(--s2)' },
        ],
    });
}

function drawSources(sources: Record<string, number>): void {
    const total = Object.values(sources).reduce((a, b) => a + b, 0);

    hBars(
        $('#e-sources'),
        Object.entries(sources)
            .sort((a, b) => b[1] - a[1])
            .map(([source, gems]) => ({
                label: esc(source[0].toUpperCase() + source.slice(1)),
                value: gems,
                note: `${num(gems)} · ${pct(gems, total)}`,
            })),
    );
}

function drawPacks(packs: Record<string, number>): void {
    const name = (kind: string) =>
        kind === 'mystere' ? 'Mystère' : kind === 'cadeau du jour' ? 'Cadeau du jour' : factionName(kind);

    hBars(
        $('#e-packs'),
        Object.entries(packs)
            .sort((a, b) => b[1] - a[1])
            .map(([kind, count]) => ({ label: esc(name(kind)), value: count })),
        { color: 'var(--s4)' },
    );
}

/** Histogramme des soldes de gemmes. */
function drawDistribution(buckets: Json[]): void {
    const label = (b: Json) => (b.max === null ? `${num(b.min)}+` : `${compactNumber(b.min)}–${compactNumber(b.max)}`);

    barChart($('#e-soldes'), {
        labels: buckets.map(label),
        tipLabels: buckets.map((b) => `${label(b)} gemmes`),
        height: 200,
        series: [{ name: 'Joueurs', values: buckets.map((b) => b.players), color: 'var(--s1)' }],
    });
}

/** Histogramme des tailles de collection. */
function drawCollections(sizes: Record<string, number>): void {
    const keys = Object.keys(sizes)
        .map(Number)
        .sort((a, b) => a - b);
    if (!keys.length) {
        $('#e-collections').innerHTML = '<p class="vide">Pas encore de collections.</p>';
        return;
    }

    const range = Array.from({ length: keys[keys.length - 1] / 50 + 1 }, (_, i) => i * 50);

    barChart($('#e-collections'), {
        labels: range.map((n) => `${n}`),
        tipLabels: range.map((n) => `${n} à ${n + 49} cartes`),
        height: 200,
        series: [{ name: 'Joueurs', values: range.map((n) => sizes[n] ?? 0), color: 'var(--s3)' }],
    });
}

/** Liste des plus gros dépensiers de la période. */
function spenders(list: { pseudo: string; value: number }[]): string {
    if (!list.length) {
        return '<p class="vide">Aucun achat sur la période.</p>';
    }

    return `<ol class="classement">${list
        .map((s) => `<li>${playerLink(s.pseudo)}<b>${num(s.value)}</b></li>`)
        .join('')}</ol>`;
}

/** 1000 → « 1k », pour les tranches. */
function compactNumber(n: number): string {
    return n >= 1000 ? `${n / 1000}k` : String(n);
}
