// Éditeurs lisibles des petites listes d'une carte (pas de JSON) : une ligne par élément, des listes de choix et de
// petits nombres, la phrase du jeu à côté. Sert aux bonus selon le plateau, à la croissance Jour / Nuit et aux
// personnages de l'illustration (éditeur de cartes).
//
// Usage : container.innerHTML = rowsEditor(list, SPEC) ; bindRowsEditor(container, list, SPEC, onChange).

import { condText } from '../../cards/helpers.ts';
import type { Figure, Grow, Scaling, ScalingCond } from '../../types.ts';
import { esc } from './dom.ts';

/** Un champ d'une ligne : liste de choix, nombre ou texte, rangé à un chemin pointé de l'élément (ex. when.c). */
interface RowField<T> {
    path: string;
    label: string;
    kind: 'select' | 'num' | 'text';
    options?: [string, string][];
    min?: number;
    max?: number;
    /** Champ affiché seulement dans certains cas (ex. le type de créature d'un bonus « par voisin de type… »). */
    show?: (item: T) => boolean;
}

/** Description d'une liste éditable. */
export interface RowsSpec<T> {
    fields: RowField<T>[];
    /** Élément ajouté par « ＋ Ajouter ». */
    fresh: () => T;
    /** Phrase montrée au bout de la ligne (vide : rien). */
    sentence: (item: T) => string;
    empty: string;
    add: string;
    /** Après un changement de liste de choix : remet l'élément d'aplomb (ex. retire un champ devenu inutile). */
    tidy?: (item: T) => void;
}

// ---------- lecture / écriture d'un chemin pointé ----------

function get(item: unknown, path: string): unknown {
    return path.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], item);
}

function set(item: unknown, path: string, value: unknown): void {
    const keys = path.split('.');
    const parent = keys.slice(0, -1).reduce((o, k) => (o as Record<string, unknown>)[k], item) as Record<
        string,
        unknown
    >;
    parent[keys.at(-1)!] = value;
}

// ---------- éditeur ----------

/** HTML de l'éditeur d'une liste. */
export function rowsEditor<T>(items: T[], spec: RowsSpec<T>): string {
    const rows = items
        .map((item, i) => {
            const fields = spec.fields
                .filter((f) => !f.show || f.show(item))
                .map((f) => fieldHtml(f, i, get(item, f.path)))
                .join('');
            const phrase = spec.sentence(item);
            return `<div class="ef-ligne">
                <div class="ef-champs">${fields}</div>
                ${phrase ? `<p class="ef-phrase">« ${esc(phrase)} »</p>` : '<span class="ef-phrase"></span>'}
                <button type="button" class="btn petit fantome" data-rg-remove="${i}" title="Retirer">✕</button>
            </div>`;
        })
        .join('');

    return `<div class="ef-liste">${rows || `<p class="doux">${esc(spec.empty)}</p>`}</div>
        <button type="button" class="btn petit" data-rg-add>＋ ${esc(spec.add)}</button>`;
}

function fieldHtml<T>(f: RowField<T>, i: number, value: unknown): string {
    const attrs = `data-rg="${i}" data-path="${f.path}"`;
    if (f.kind === 'select') {
        const options = f
            .options!.map(([v, l]) => `<option value="${esc(v)}" ${v === value ? 'selected' : ''}>${esc(l)}</option>`)
            .join('');
        return `<label class="ef-champ"><span>${esc(f.label)}</span><select ${attrs}>${options}</select></label>`;
    }
    if (f.kind === 'num')
        return `<label class="ef-champ"><span>${esc(f.label)}</span><input type="number" ${attrs} min="${f.min ?? 0}" max="${f.max ?? 20}" value="${esc(value ?? '')}"></label>`;
    return `<label class="ef-champ"><span>${esc(f.label)}</span><input ${attrs} value="${esc(value ?? '')}" list="tags-connus" maxlength="20"></label>`;
}

/**
 * Branche l'éditeur : chaque changement modifie `items` sur place, puis appelle `onChange`. Un changement de liste de
 * choix, un ajout ou un retrait redessine l'éditeur (des champs peuvent apparaître ou disparaître).
 */
export function bindRowsEditor<T>(root: HTMLElement, items: T[], spec: RowsSpec<T>, onChange: () => void): void {
    const redraw = () => {
        root.innerHTML = rowsEditor(items, spec);
        bindRowsEditor(root, items, spec, onChange);
        onChange();
    };

    root.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-rg]').forEach((el) => {
        const item = items[Number(el.dataset.rg)];
        const field = spec.fields.find((f) => f.path === el.dataset.path)!;
        el.addEventListener(field.kind === 'select' ? 'change' : 'input', () => {
            const value =
                field.kind === 'num'
                    ? Math.max(field.min ?? 0, Math.min(field.max ?? 20, Math.round(Number(el.value) || 0)))
                    : field.kind === 'text'
                      ? el.value.trim().toLowerCase()
                      : el.value;
            set(item, field.path, value);
            if (field.kind === 'select') {
                spec.tidy?.(item);
                return redraw();
            }
            const phrase = el.closest('.ef-ligne')!.querySelector('.ef-phrase')!;
            const text = spec.sentence(item);
            phrase.textContent = text ? `« ${text} »` : '';
            onChange();
        });
    });
    root.querySelectorAll<HTMLButtonElement>('[data-rg-remove]').forEach((b) =>
        b.addEventListener('click', () => {
            items.splice(Number(b.dataset.rgRemove), 1);
            redraw();
        }),
    );
    root.querySelector<HTMLButtonElement>('[data-rg-add]')!.addEventListener('click', () => {
        items.push(spec.fresh());
        redraw();
    });
}

// ---------- listes d'une carte ----------

const STATS: [string, string][] = [
    ['atk', 'ATQ'],
    ['hp', 'PV'],
];

/** Conditions d'un bonus selon le plateau (src/types.ts, ScalingCond). */
const CONDITIONS: [ScalingCond['c'], string][] = [
    ['adjAlly', 'par allié voisin'],
    ['adjTag', 'par voisin d’un type…'],
    ['allies', 'par autre allié'],
    ['allyTag', 'par autre allié d’un type…'],
    ['enemies', 'par créature ennemie'],
    ['dead', 'par allié mort depuis sa pioche'],
    ['alone', 'si seul sur le plateau'],
    ['full', 'si le plateau allié est plein'],
    ['heartLE', 'si son Cœur est au plus…'],
    ['front', 'en 1re ligne'],
    ['back', 'en 2e ligne'],
    ['day', 'pendant le Jour'],
    ['night', 'pendant la Nuit'],
];

const signed = (n: number) => `${n > 0 ? '+' : ''}${n}`;
const statName = (s: string) => (s === 'atk' ? 'ATQ' : 'PV');

/** Bonus selon le plateau (« +1 ATQ par allié voisin »). */
export const SCALING_ROWS: RowsSpec<Scaling> = {
    fields: [
        { path: 'amount', label: 'Bonus', kind: 'num', min: -9, max: 9 },
        { path: 'stat', label: '', kind: 'select', options: STATS },
        { path: 'when.c', label: '', kind: 'select', options: CONDITIONS },
        {
            path: 'when.tag',
            label: 'Type',
            kind: 'text',
            show: (s) => s.when.c === 'adjTag' || s.when.c === 'allyTag',
        },
        { path: 'when.n', label: 'Cœur', kind: 'num', max: 30, show: (s) => s.when.c === 'heartLE' },
    ],
    fresh: () => ({ stat: 'atk', amount: 1, when: { c: 'adjAlly' } }),
    sentence: (s) => {
        try {
            return `${signed(s.amount)} ${statName(s.stat)} ${condText(s.when)}`;
        } catch {
            return '';
        }
    },
    empty: 'Aucun bonus.',
    add: 'Ajouter un bonus',
    // un bonus « par type » a besoin d'un type, « si Cœur ≤ » d'un nombre ; les autres n'en ont pas
    tidy: (s) => {
        const w = s.when as Record<string, unknown>;
        if (s.when.c === 'adjTag' || s.when.c === 'allyTag') w.tag ??= 'soldat';
        else delete w.tag;
        if (s.when.c === 'heartLE') w.n ??= 10;
        else delete w.n;
    },
};

/** Croissance à chaque Jour / Nuit (« +1 ATQ à chaque Nuit »). */
export const GROW_ROWS: RowsSpec<Grow> = {
    fields: [
        { path: 'amount', label: 'Gagne', kind: 'num', min: 1, max: 9 },
        { path: 'stat', label: '', kind: 'select', options: STATS },
        {
            path: 'when',
            label: '',
            kind: 'select',
            options: [
                ['day', 'à chaque Jour'],
                ['night', 'à chaque Nuit'],
            ],
        },
    ],
    fresh: () => ({ stat: 'atk', amount: 1, when: 'night' }),
    sentence: (g) =>
        `Grandit : +${g.amount} ${statName(g.stat)} ${g.when === 'day' ? 'à chaque Jour' : 'à chaque Nuit'}`,
    empty: 'Ne grandit pas.',
    add: 'Ajouter une croissance',
};

/** Personnages de l'illustration (« 2 × femme ») : les cris, voix et effets peuvent en dépendre. */
export const FIGURE_ROWS: RowsSpec<Figure> = {
    fields: [
        { path: 'n', label: 'Combien', kind: 'num', min: 1, max: 20 },
        {
            path: 'kind',
            label: '',
            kind: 'select',
            options: [
                ['homme', 'Homme'],
                ['femme', 'Femme'],
                ['enfant', 'Enfant'],
                ['animal', 'Animal'],
                ['oiseau', 'Oiseau'],
                ['insecte', 'Insecte'],
                ['reptile', 'Reptile'],
                ['poisson', 'Poisson'],
                ['plante', 'Plante'],
                ['monstre', 'Monstre'],
                ['mort', 'Mort-vivant (squelette, fantôme)'],
                ['golem', 'Golem (pierre, métal, élémentaire)'],
                ['objet', 'Objet (machine, navire…)'],
            ],
        },
    ],
    fresh: () => ({ kind: 'homme', n: 1 }),
    sentence: () => '',
    empty: 'Personne de précisé (deviné d’après le nom et les types).',
    add: 'Ajouter un personnage',
};
