// Graphiques de l'espace admin, dessinés en SVG / HTML sans bibliothèque.
//
// Règles suivies (voir la palette validée dans style.css, variables --s1… --s4, --seq-*, --div-*) :
//   - un seul axe vertical par graphique, grille discrète, traits fins (2 px), extrémités arrondies ;
//   - couleur = identité de la série, dans un ordre fixe ; une légende dès deux séries ;
//   - une info-bulle au survol de chaque point / barre / case (réticule vertical sur les courbes) ;
//   - largeur suivie : le graphique se redessine quand son cadre change de taille.

import { compact, esc, num } from './dom.ts';

export interface Series {
    name: string;
    values: number[];
    /** Variable CSS de couleur (ex. 'var(--s1)'). */
    color: string;
}

export interface XYChart {
    /** Libellés courts de l'axe horizontal. */
    labels: string[];
    /** Libellés longs, dans l'info-bulle (sinon les courts). */
    tipLabels?: string[];
    series: Series[];
    height?: number;
    format?: (value: number) => string;
}

const MARGIN = { top: 12, right: 12, bottom: 26, left: 44 };
const MIN_LABEL_GAP = 64;

// ---------- info-bulle commune ----------

let tooltip: HTMLElement | null = null;

/** Affiche l'info-bulle près du pointeur. */
function showTip(html: string, event: MouseEvent): void {
    if (!tooltip) {
        tooltip = document.createElement('div');
        tooltip.id = 'infobulle';
        document.body.append(tooltip);
    }

    tooltip.innerHTML = html;
    tooltip.hidden = false;

    const box = tooltip.getBoundingClientRect();
    const x = Math.min(event.clientX + 14, window.innerWidth - box.width - 8);
    const y = event.clientY - box.height - 12 < 8 ? event.clientY + 16 : event.clientY - box.height - 12;

    tooltip.style.transform = `translate(${x}px, ${y}px)`;
}

function hideTip(): void {
    if (tooltip) {
        tooltip.hidden = true;
    }
}

/** Tout élément portant data-tip montre son contenu au survol. */
document.addEventListener('mousemove', (event) => {
    const target = (event.target as HTMLElement).closest?.('[data-tip]') as HTMLElement | null;

    if (target) {
        showTip(target.dataset.tip ?? '', event);
    } else if (tooltip && !tooltip.hidden && !(event.target as HTMLElement).closest?.('.reticule-zone')) {
        hideTip();
    }
});

/** Ligne d'info-bulle : pastille de couleur, nom, valeur. */
function tipRow(color: string, name: string, value: string): string {
    return `<div class="ib-ligne"><i style="background:${color}"></i><span>${esc(name)}</span><b>${esc(value)}</b></div>`;
}

// ---------- dessin suivant la largeur ----------

/**
 * Dessine dans `host` maintenant, puis à chaque changement de largeur.
 *
 * @param host
 * @param draw  reçoit la largeur disponible et renvoie le HTML
 * @param after  appelé après chaque dessin (pour relier les événements)
 */
function responsive(host: HTMLElement, draw: (width: number) => string, after?: () => void): void {
    let lastWidth = -1;

    const render = () => {
        const width = Math.floor(host.clientWidth);
        if (width === lastWidth || width <= 0) {
            return;
        }

        lastWidth = width;
        host.innerHTML = draw(width);
        after?.();
    };

    render();

    const observer = new ResizeObserver(() => {
        if (!host.isConnected) {
            observer.disconnect();
            return;
        }
        render();
    });
    observer.observe(host);
}

// ---------- échelles ----------

/** Maximum « rond » au-dessus de la plus grande valeur, et ses graduations (4 intervalles). */
function niceScale(max: number): { top: number; ticks: number[] } {
    if (max <= 0) {
        return { top: 4, ticks: [0, 1, 2, 3, 4] };
    }

    const rough = max / 4;
    const power = 10 ** Math.floor(Math.log10(rough));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= rough) ?? 10 * power;
    const roundedStep = step < 1 ? 1 : step;
    const top = Math.ceil(max / roundedStep) * roundedStep;

    return { top, ticks: Array.from({ length: Math.round(top / roundedStep) + 1 }, (_, i) => i * roundedStep) };
}

/** Grille horizontale et graduations de l'axe vertical. */
function yAxis(ticks: number[], y: (v: number) => number, width: number): string {
    return ticks
        .map((tick) => {
            const ty = y(tick).toFixed(1);
            const line = tick === 0 ? 'axe' : 'grille';

            return `<line class="${line}" x1="${MARGIN.left}" x2="${width - MARGIN.right}" y1="${ty}" y2="${ty}"/>
                <text class="graduation" x="${MARGIN.left - 8}" y="${ty}" dy="0.32em" text-anchor="end">${esc(compact(tick))}</text>`;
        })
        .join('');
}

/** Libellés de l'axe horizontal, espacés pour ne jamais se chevaucher. */
function xLabels(labels: string[], x: (i: number) => number, plotWidth: number, height: number): string {
    const every = Math.max(1, Math.ceil(labels.length / Math.max(1, plotWidth / MIN_LABEL_GAP)));

    return labels
        .map((label, i) => {
            if (i % every !== 0 && i !== labels.length - 1) {
                return '';
            }
            if (i !== labels.length - 1 && labels.length - 1 - i < every) {
                return ''; // laisse la place au dernier libellé
            }

            return `<text class="graduation" x="${x(i).toFixed(1)}" y="${height - 6}" text-anchor="middle">${esc(label)}</text>`;
        })
        .join('');
}

/** Légende (dès deux séries). */
export function legend(series: { name: string; color: string }[]): string {
    if (series.length < 2) {
        return '';
    }

    return `<div class="legende">${series.map((s) => `<span><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join('')}</div>`;
}

// ---------- courbes ----------

/**
 * Courbes (une par série) sur un axe de jours, avec aire légère sous une série unique.
 * Survol : réticule vertical et valeurs de toutes les séries au même jour.
 */
export function lineChart(host: HTMLElement, chart: XYChart): void {
    const height = chart.height ?? 220;
    const format = chart.format ?? num;
    const max = Math.max(0, ...chart.series.flatMap((s) => s.values));
    const { top, ticks } = niceScale(max);

    host.classList.add('graphique');

    responsive(
        host,
        (width) => {
            const plotWidth = width - MARGIN.left - MARGIN.right;
            const count = chart.labels.length;
            const x = (i: number) => MARGIN.left + (count <= 1 ? plotWidth / 2 : (i / (count - 1)) * plotWidth);
            const y = (v: number) => MARGIN.top + (1 - v / top) * (height - MARGIN.top - MARGIN.bottom);

            const paths = chart.series.map((series) => linePath(series, x, y, chart.series.length === 1)).join('');
            const bands = chart.labels
                .map((_, i) => {
                    const left = i === 0 ? MARGIN.left : (x(i - 1) + x(i)) / 2;
                    const right = i === count - 1 ? width - MARGIN.right : (x(i) + x(i + 1)) / 2;
                    const tip = `<div class="ib-titre">${esc(chart.tipLabels?.[i] ?? chart.labels[i])}</div>${chart.series
                        .map((s) => tipRow(s.color, s.name, format(s.values[i] ?? 0)))
                        .join('')}`;

                    return `<rect class="bande" x="${left.toFixed(1)}" y="${MARGIN.top}" width="${Math.max(1, right - left).toFixed(1)}"
                        height="${height - MARGIN.top - MARGIN.bottom}" data-i="${i}" data-x="${x(i).toFixed(1)}" data-tip="${esc(tip)}"/>`;
                })
                .join('');

            return `${legend(chart.series)}
                <svg width="${width}" height="${height}" role="img">
                    ${yAxis(ticks, y, width)}
                    ${xLabels(chart.labels, x, plotWidth, height)}
                    <line class="reticule" y1="${MARGIN.top}" y2="${height - MARGIN.bottom}" x1="-10" x2="-10"/>
                    ${paths}
                    <g class="reticule-zone">${bands}</g>
                </svg>`;
        },
        () => bindCrosshair(host, chart, height),
    );
}

/** Tracé d'une série : ligne de 2 px, aire légère si elle est seule. */
function linePath(series: Series, x: (i: number) => number, y: (v: number) => number, withArea: boolean): string {
    const points = series.values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`);
    if (!points.length) {
        return '';
    }

    const line = `M${points.join('L')}`;
    const base = y(0).toFixed(1);
    const area = withArea
        ? `<path class="aire" d="${line}L${x(series.values.length - 1).toFixed(1)},${base}L${x(0).toFixed(1)},${base}Z" style="fill:${series.color}"/>`
        : '';

    return `${area}<path class="courbe" d="${line}" style="stroke:${series.color}"/>`;
}

/** Réticule : ligne verticale et points des séries au jour survolé. */
function bindCrosshair(host: HTMLElement, chart: XYChart, height: number): void {
    const svg = host.querySelector('svg');
    const guide = host.querySelector<SVGLineElement>('.reticule');
    if (!svg || !guide) {
        return;
    }

    const top = niceScale(Math.max(0, ...chart.series.flatMap((s) => s.values))).top;
    const y = (v: number) => MARGIN.top + (1 - v / top) * (height - MARGIN.top - MARGIN.bottom);

    svg.querySelectorAll<SVGRectElement>('.bande').forEach((band) => {
        band.addEventListener('mouseenter', () => {
            const x = band.dataset.x ?? '-10';
            const i = Number(band.dataset.i);

            guide.setAttribute('x1', x);
            guide.setAttribute('x2', x);
            guide.style.visibility = 'visible';
            svg.querySelectorAll('.point').forEach((dot) => dot.remove());

            for (const series of chart.series) {
                svg.insertAdjacentHTML(
                    'beforeend',
                    `<circle class="point" cx="${x}" cy="${y(series.values[i] ?? 0).toFixed(1)}" r="4.5" style="fill:${series.color}"/>`,
                );
            }
        });
    });

    svg.addEventListener('mouseleave', () => {
        guide.style.visibility = 'hidden';
        svg.querySelectorAll('.point').forEach((dot) => dot.remove());
        hideTip();
    });
}

// ---------- barres verticales ----------

/** Barres verticales (empilées s'il y a plusieurs séries), un trait de fond entre deux segments. */
export function barChart(host: HTMLElement, chart: XYChart): void {
    const height = chart.height ?? 220;
    const format = chart.format ?? num;
    const totals = chart.labels.map((_, i) => chart.series.reduce((sum, s) => sum + (s.values[i] ?? 0), 0));
    const { top, ticks } = niceScale(Math.max(0, ...totals));

    host.classList.add('graphique');

    responsive(host, (width) => {
        const plotWidth = width - MARGIN.left - MARGIN.right;
        const count = chart.labels.length;
        const slot = plotWidth / Math.max(1, count);
        const barWidth = Math.max(2, Math.min(36, slot * 0.68));
        const x = (i: number) => MARGIN.left + slot * (i + 0.5);
        const y = (v: number) => MARGIN.top + (1 - v / top) * (height - MARGIN.top - MARGIN.bottom);

        const bars = chart.labels.map((_, i) => stackedBar(chart, i, x(i), barWidth, y, format, totals[i])).join('');

        return `${legend(chart.series)}
            <svg width="${width}" height="${height}" role="img">
                ${yAxis(ticks, y, width)}
                ${xLabels(chart.labels, x, plotWidth, height)}
                ${bars}
            </svg>`;
    });
}

/** Une barre (segments empilés, extrémité haute arrondie) et sa zone de survol. */
function stackedBar(
    chart: XYChart,
    i: number,
    cx: number,
    barWidth: number,
    y: (v: number) => number,
    format: (v: number) => string,
    total: number,
): string {
    let base = 0;
    const segments: string[] = [];
    const visible = chart.series.filter((s) => (s.values[i] ?? 0) > 0);
    const last = visible[visible.length - 1];

    for (const series of chart.series) {
        const value = series.values[i] ?? 0;
        if (value <= 0) {
            continue;
        }

        const y0 = y(base);
        const y1 = y(base + value);
        const gap = base > 0 ? 2 : 0;
        const radius = series === last ? Math.min(4, barWidth / 2) : 0;

        segments.push(roundedTopBar(cx - barWidth / 2, y1, barWidth, Math.max(1, y0 - y1 - gap), radius, series.color));
        base += value;
    }

    const tip = `<div class="ib-titre">${esc(chart.tipLabels?.[i] ?? chart.labels[i])}</div>${chart.series
        .map((s) => tipRow(s.color, s.name, format(s.values[i] ?? 0)))
        .join('')}${chart.series.length > 1 ? `<div class="ib-total">Total <b>${esc(format(total))}</b></div>` : ''}`;
    const hitTop = MARGIN.top;
    const hitHeight = y(0) - hitTop;

    return `${segments.join('')}<rect class="survol" x="${(cx - barWidth / 2 - 3).toFixed(1)}" y="${hitTop}" width="${(barWidth + 6).toFixed(1)}"
        height="${hitHeight.toFixed(1)}" data-tip="${esc(tip)}"/>`;
}

/** Rectangle dont seuls les coins du haut sont arrondis (la barre reste posée sur l'axe). */
function roundedTopBar(x: number, y: number, w: number, h: number, r: number, color: string): string {
    const radius = Math.min(r, h);
    const d = `M${x},${y + h}V${y + radius}Q${x},${y} ${x + radius},${y}H${x + w - radius}Q${x + w},${y} ${x + w},${y + radius}V${y + h}Z`;

    return `<path class="barre" d="${d}" style="fill:${color}"/>`;
}

// ---------- barres horizontales (classements) ----------

export interface Row {
    /** Libellé (HTML déjà échappé). */
    label: string;
    value: number;
    /** Texte à droite de la barre (sinon la valeur formatée). */
    note?: string;
    tip?: string;
}

/** Classement en barres horizontales, toutes de la même couleur (l'identité est dans le libellé). */
export function hBars(
    host: HTMLElement,
    rows: Row[],
    options: { color?: string; format?: (v: number) => string } = {},
): void {
    const max = Math.max(1, ...rows.map((row) => row.value));
    const format = options.format ?? num;
    const color = options.color ?? 'var(--s1)';

    host.innerHTML = rows.length
        ? `<div class="hbarres">${rows
              .map(
                  (row) => `<div class="hb" data-tip="${esc(row.tip ?? `<b>${esc(format(row.value))}</b>`)}">
                    <span class="hb-nom">${row.label}</span>
                    <span class="hb-piste"><i style="width:${((100 * row.value) / max).toFixed(1)}%;background:${color}"></i></span>
                    <span class="hb-val">${esc(row.note ?? format(row.value))}</span>
                </div>`,
              )
              .join('')}</div>`
        : '<p class="vide">Pas encore de données.</p>';
}

// ---------- taux de victoire autour de 50 % ----------

export interface RateRow {
    label: string;
    wins: number;
    games: number;
}

/**
 * Taux de victoire en barres divergentes autour de 50 % : bleu au-dessus, rouge en dessous.
 * La zone d'équilibre (45–55 %) est grisée ; un taux hors de la zone est signalé.
 */
export function rateBars(host: HTMLElement, rows: RateRow[], band: [number, number] = [0.45, 0.55]): void {
    const span = 0.3; // de 20 % à 80 %
    const toX = (r: number) => 50 + ((Math.max(0.5 - span, Math.min(0.5 + span, r)) - 0.5) / span) * 50;

    host.innerHTML = rows.length
        ? `<div class="taux">
            <div class="taux-echelle"><span></span><span class="taux-graduations">${[0.2, 0.35, 0.5, 0.65, 0.8]
                .map((r) => `<b style="left:${toX(r)}%">${Math.round(r * 100)} %</b>`)
                .join('')}</span><span></span></div>
            ${rows.map((row) => rateRow(row, band, toX)).join('')}
          </div>`
        : '<p class="vide">Pas encore de parties sur cette période.</p>';
}

/** Une ligne de taux de victoire. */
function rateRow(row: RateRow, band: [number, number], toX: (r: number) => number): string {
    const value = row.games ? row.wins / row.games : 0.5;
    const left = Math.min(50, toX(value));
    const width = Math.abs(toX(value) - 50);
    const outside = row.games >= 20 && (value < band[0] || value > band[1]);
    const color = value >= 0.5 ? 'var(--div-haut)' : 'var(--div-bas)';
    const tip = `<div class="ib-titre">${row.label}</div>${tipRow(color, 'Victoires', `${Math.round(value * 100)} %`)}${tipRow(
        'transparent',
        'Parties',
        num(row.games),
    )}`;

    return `<div class="taux-ligne" data-tip="${esc(tip)}">
        <span class="hb-nom">${row.label}</span>
        <span class="taux-piste">
            <span class="taux-zone" style="left:${toX(band[0])}%;width:${toX(band[1]) - toX(band[0])}%"></span>
            <span class="taux-milieu"></span>
            <i style="left:${left}%;width:${width}%;background:${color}"></i>
        </span>
        <span class="hb-val">${row.games ? `${Math.round(value * 100)} %` : '—'}${outside ? ' <b class="alerte-mini" title="Hors de la zone 45–55 %">⚠ à revoir</b>' : ''}
            <small>${num(row.games)} p.</small></span>
    </div>`;
}

// ---------- cartes de chaleur ----------

export interface HeatmapOptions {
    rows: string[];
    cols: string[];
    values: (number | null)[][];
    /** Couleur d'une case selon sa valeur. */
    color: (value: number | null) => string;
    tip: (row: number, col: number) => string;
    /** Texte écrit dans la case (rien par défaut). */
    cell?: (value: number | null) => string;
    className?: string;
}

/** Grille de cases colorées (lignes × colonnes) avec info-bulle. */
export function heatmap(host: HTMLElement, options: HeatmapOptions): void {
    const head = `<span></span>${options.cols.map((c) => `<span class="hm-col">${c}</span>`).join('')}`;
    const body = options.rows
        .map(
            (row, r) =>
                `<span class="hm-ligne">${row}</span>${options.cols
                    .map((_, c) => {
                        const value = options.values[r]?.[c] ?? null;

                        return `<span class="hm-case" style="background:${options.color(value)}" data-tip="${esc(options.tip(r, c))}">${options.cell?.(value) ?? ''}</span>`;
                    })
                    .join('')}`,
        )
        .join('');

    host.innerHTML = `<div class="hm ${options.className ?? ''}" style="grid-template-columns:auto repeat(${options.cols.length}, minmax(0, 1fr))">${head}${body}</div>`;
}

/** Couleur séquentielle (bleu, du fond vers le plus soutenu) pour une valeur de 0 à 1. */
export function sequential(t: number | null): string {
    if (t === null || t <= 0) {
        return 'var(--hm-vide)';
    }

    return `color-mix(in oklab, var(--seq-haut) ${Math.round(12 + 88 * Math.min(1, t))}%, var(--seq-bas))`;
}

/** Couleur divergente autour de 50 % : rouge (défaites) — gris — bleu (victoires). */
export function diverging(r: number | null): string {
    if (r === null) {
        return 'var(--hm-vide)';
    }

    const strength = Math.min(1, Math.abs(r - 0.5) / 0.25);
    const pole = r >= 0.5 ? 'var(--div-haut)' : 'var(--div-bas)';

    return `color-mix(in oklab, ${pole} ${Math.round(strength * 100)}%, var(--div-milieu))`;
}
