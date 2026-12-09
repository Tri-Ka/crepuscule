// Tableau de données de l'espace admin : colonnes triables, pagination, clic sur une ligne.
// Les lignes sont déjà chargées (le filtrage se fait avant, par la vue) ; le journal, paginé par le serveur,
// utilise `pager()`.

import { $$, esc, num } from './dom.ts';

export interface Column<T> {
    key: string;
    label: string;
    /** Contenu HTML de la cellule. */
    cell: (row: T) => string;
    /** Valeur de tri (sans elle, la colonne n'est pas triable). */
    sort?: (row: T) => number | string;
    align?: 'droite';
    /** Largeur fixe (CSS), pour les vignettes par exemple. */
    width?: string;
}

export interface TableOptions<T> {
    columns: Column<T>[];
    rows: () => T[];
    /** Lignes par page. */
    perPage?: number;
    /** Tri de départ : clé de colonne et sens (1 croissant, -1 décroissant). */
    sort?: { key: string; dir: 1 | -1 };
    onClick?: (row: T) => void;
    /** Appelé à chaque dessin avec toutes les lignes, triées (toutes pages confondues). */
    onRows?: (rows: T[]) => void;
    empty?: string;
}

/**
 * Dessine un tableau triable et paginé dans `host`.
 *
 * @returns `refresh()` à appeler quand les lignes (ou les filtres) changent : retour à la première page.
 */
export function dataTable<T>(host: HTMLElement, options: TableOptions<T>): { refresh: () => void } {
    const perPage = options.perPage ?? 25;
    let sort = options.sort ?? null;
    let page = 0;

    const draw = () => {
        const rows = sorted(options.rows(), options.columns, sort);
        options.onRows?.(rows);
        const pages = Math.max(1, Math.ceil(rows.length / perPage));
        page = Math.min(page, pages - 1);
        const visible = rows.slice(page * perPage, (page + 1) * perPage);

        host.innerHTML = rows.length
            ? `<div class="table-cadre"><table class="donnees">
                <thead><tr>${options.columns.map((c) => headerCell(c, sort)).join('')}</tr></thead>
                <tbody>${visible.map((row, i) => bodyRow(row, i, options)).join('')}</tbody>
              </table></div>${pagination(page, pages, rows.length)}`
            : `<p class="vide">${esc(options.empty ?? 'Aucune ligne.')}</p>`;

        bind(visible);
    };

    const bind = (visible: T[]) => {
        $$<HTMLElement>('th[data-k]', host).forEach((th) =>
            th.addEventListener('click', () => {
                const key = th.dataset.k!;
                sort = { key, dir: sort?.key === key ? (-sort.dir as 1 | -1) : -1 };
                page = 0;
                draw();
            }),
        );

        if (options.onClick) {
            $$<HTMLElement>('tbody tr', host).forEach((tr) =>
                tr.addEventListener('click', () => options.onClick!(visible[Number(tr.dataset.i)])),
            );
        }

        $$<HTMLButtonElement>('.pages button', host).forEach((button) =>
            button.addEventListener('click', () => {
                page = Number(button.dataset.page);
                draw();
            }),
        );
    };

    draw();

    return {
        refresh: () => {
            page = 0;
            draw();
        },
    };
}

/** Lignes triées selon la colonne choisie. */
function sorted<T>(rows: T[], columns: Column<T>[], sort: { key: string; dir: 1 | -1 } | null): T[] {
    const column = sort && columns.find((c) => c.key === sort.key);
    if (!column?.sort) {
        return rows;
    }

    const value = column.sort;

    return [...rows].sort((a, b) => {
        const x = value(a);
        const y = value(b);
        const order = typeof x === 'string' ? x.localeCompare(String(y), 'fr') : (x as number) - (y as number);

        return order * sort!.dir;
    });
}

function headerCell<T>(column: Column<T>, sort: { key: string; dir: 1 | -1 } | null): string {
    const sortable = column.sort ? ` data-k="${esc(column.key)}" class="triable"` : '';
    const arrow = sort?.key === column.key ? `<i class="tri">${sort.dir > 0 ? '▲' : '▼'}</i>` : '';
    const style = column.width ? ` style="width:${column.width}"` : '';
    const align = column.align ? ` data-align="${column.align}"` : '';

    return `<th${sortable}${style}${align}>${esc(column.label)}${arrow}</th>`;
}

function bodyRow<T>(row: T, index: number, options: TableOptions<T>): string {
    const cells = options.columns
        .map((c) => `<td${c.align ? ` data-align="${c.align}"` : ''}>${c.cell(row)}</td>`)
        .join('');

    return `<tr data-i="${index}"${options.onClick ? ' class="cliquable"' : ''}>${cells}</tr>`;
}

/** Barre de pages : première, précédente, numéro, suivante, dernière. */
export function pagination(page: number, pages: number, total: number): string {
    if (pages <= 1) {
        return `<div class="pages"><span>${num(total)} ligne${total > 1 ? 's' : ''}</span></div>`;
    }

    const button = (target: number, label: string, disabled: boolean) =>
        `<button class="btn petit" data-page="${target}" ${disabled ? 'disabled' : ''}>${label}</button>`;

    return `<div class="pages">
        ${button(0, '«', page === 0)}${button(page - 1, '‹', page === 0)}
        <span>Page ${page + 1} / ${pages} · ${num(total)} lignes</span>
        ${button(page + 1, '›', page >= pages - 1)}${button(pages - 1, '»', page >= pages - 1)}
    </div>`;
}

/**
 * Liste paginée par le serveur (journal) : `load(offset)` renvoie le HTML d'une page et le nombre total.
 *
 * @returns `reset()` pour revenir à la première page (nouveau filtre).
 */
export function pager(
    host: HTMLElement,
    perPage: number,
    load: (offset: number) => Promise<{ html: string; total: number }>,
): { reset: () => void } {
    let page = 0;
    let sequence = 0;

    const draw = async () => {
        const mine = ++sequence;
        host.classList.add('charge');

        try {
            const result = await load(page * perPage);
            if (mine !== sequence) {
                return; // une page plus récente a été demandée entre-temps
            }

            const pages = Math.max(1, Math.ceil(result.total / perPage));
            host.innerHTML = result.html + pagination(page, pages, result.total);
            $$<HTMLButtonElement>('.pages button', host).forEach((button) =>
                button.addEventListener('click', () => {
                    page = Number(button.dataset.page);
                    void draw();
                }),
            );
        } catch (error) {
            host.innerHTML = `<p class="alerte">${esc((error as Error).message)}</p>`;
        } finally {
            host.classList.remove('charge');
        }
    };

    void draw();

    return {
        reset: () => {
            page = 0;
            void draw();
        },
    };
}
