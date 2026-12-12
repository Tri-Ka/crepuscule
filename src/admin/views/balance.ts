// Équilibrage : taux de victoire de chaque peuple (zone visée 45–55 %), contre l'ordinateur et en ligne,
// matrice des affrontements peuple × peuple adverse, héros, durée des parties et façons de finir.

import { api, type Json } from '../core/api.ts';
import { barChart, diverging, heatmap, hBars, lineChart, rateBars } from '../core/charts.ts';
import { $, esc, factionName, factionTag, heroName, num, pct, view } from '../core/dom.ts';
import { bindPeriod, pageHeader, panel, period, periodPicker, setActive } from '../core/layout.ts';
import { dataTable } from '../core/table.ts';
import { ALL_FACTION_IDS, FACTION } from '../../factions.ts';
import { ALL_CARDS } from '../../cards/index.ts';
import { CONFIG } from '../../config.ts';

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
        ${panel(
            'Courbe des coûts par peuple',
            '<div id="t-couts-choix" class="couts-choix"></div><div id="t-couts"></div>',
            {
                help: 'Part des cartes de chaque peuple à chaque coût (cartes à collectionner, admin compris). Toucher un peuple pour l’afficher ou le masquer.',
            },
        )}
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
    drawCostCurve();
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

/** Peuples affichés sur la courbe des coûts (gardés d'un affichage à l'autre de la page). */
let curveShown: Set<string> | null = null;

/**
 * Courbe des coûts : pour chaque peuple, part de ses cartes à chaque coût (1 à la Lueur max), une courbe par peuple
 * dans sa couleur. Les pastilles au-dessus affichent ou masquent chaque peuple (à 11 courbes, mieux vaut comparer
 * quelques peuples à la fois).
 */
function drawCostCurve(): void {
    const maxCost = CONFIG.MAX_MANA;
    const costs = Array.from({ length: maxCost }, (_, i) => i + 1);
    const factions = ALL_FACTION_IDS.filter((f) => ALL_CARDS.some((c) => c.faction === f && c.collectible));
    curveShown ??= new Set(factions);
    /** Cartes du peuple par coût (le coût 0 compte avec 1, au-delà de la Lueur max avec le dernier). */
    const counts = (f: string) => {
        const n = costs.map(() => 0);
        for (const c of ALL_CARDS)
            if (c.faction === f && c.collectible) n[Math.min(maxCost, Math.max(1, c.cost)) - 1]++;
        return n;
    };
    const draw = () => {
        $('#t-couts-choix').innerHTML = factions
            .map(
                (f) =>
                    `<button type="button" data-f="${f}" class="${curveShown!.has(f) ? 'actif' : ''}" style="--c:${FACTION[f].color}">` +
                    `<i></i>${esc(factionName(f))}</button>`,
            )
            .join('');
        const series = factions
            .filter((f) => curveShown!.has(f))
            .map((f) => {
                const n = counts(f),
                    total = n.reduce((a, b) => a + b, 0) || 1;
                return { name: factionName(f), values: n.map((x) => (100 * x) / total), color: FACTION[f].color };
            });
        lineChart($('#t-couts'), {
            labels: costs.map(String),
            tipLabels: costs.map((c) => `Coût ${c}`),
            series,
            height: 260,
            format: (v) => `${v.toFixed(1)} %`,
        });
    };
    $('#t-couts-choix').addEventListener('click', (e) => {
        const f = (e.target as HTMLElement).closest<HTMLElement>('button')?.dataset.f;
        if (!f) return;
        if (curveShown!.has(f)) curveShown!.delete(f);
        else curveShown!.add(f);
        draw();
    });
    draw();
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
