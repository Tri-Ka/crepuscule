// Petits outils d'interface de l'espace admin : échappement HTML, sélecteurs, formats (nombres, dates),
// notifications, fenêtres modales (confirmation, formulaire).

import { CARD_BY_ID } from '../../cards/index.ts';
import { RARITY_NAME } from '../../cards/rarity.ts';
import { FACTION } from '../../factions.ts';
import { HERO_BY_ID } from '../../heroes.ts';
import type { Faction, Rarity } from '../../types.ts';
import { autocomplete, type Suggestion } from './autocomplete.ts';
import { artUrl, emblemUrl } from './card-data.ts';

// ---------- HTML ----------

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Texte sûr à insérer dans du HTML. */
export const esc = (value: unknown): string => String(value ?? '').replace(/[&<>"']/g, (c) => ENTITIES[c]);

/** Premier élément qui correspond au sélecteur (dans `root`, le document par défaut). */
export const $ = <T extends HTMLElement = HTMLElement>(selector: string, root: ParentNode = document): T =>
    root.querySelector(selector) as T;

/** Tous les éléments qui correspondent au sélecteur. */
export const $$ = <T extends HTMLElement = HTMLElement>(selector: string, root: ParentNode = document): T[] =>
    Array.from(root.querySelectorAll<T>(selector));

/** Zone principale de la page (sous l'en-tête). */
export const view = (): HTMLElement => $('#vue');

// ---------- nombres ----------

const INTEGER = new Intl.NumberFormat('fr-FR');
const COMPACT = new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 });

/** Nombre entier lisible (« 12 345 »). */
export const num = (value: unknown): string =>
    value === null || value === undefined ? '—' : INTEGER.format(Number(value));

/** Nombre court pour les axes (« 12,3 k »). */
export const compact = (value: number): string => COMPACT.format(value);

/** Pourcentage arrondi, ou « — » sans données. */
export const pct = (part: number, total: number): string => (total ? `${Math.round((100 * part) / total)} %` : '—');

/** Taux (0 à 1), ou null sans données. */
export const rate = (part: number, total: number): number | null => (total ? part / total : null);

// ---------- dates ----------

const DATE_TIME = new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
});
const SHORT_DAY = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });
const LONG_DAY = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

/** Date et heure complètes. */
export const fullDate = (iso?: string | null): string => (iso ? DATE_TIME.format(new Date(iso)) : '—');

/** Jour court (« 9 déc. ») d'une clé AAAA-MM-JJ. */
export const shortDay = (day: string): string => SHORT_DAY.format(new Date(`${day}T12:00:00`));

/** Jour long (« mercredi 9 décembre ») d'une clé AAAA-MM-JJ. */
export const longDay = (day: string): string => LONG_DAY.format(new Date(`${day}T12:00:00`));

/** Durée écoulée depuis une date (« il y a 3 h »). */
export function ago(iso?: string | null): string {
    if (!iso) {
        return '—';
    }

    const seconds = (Date.now() - new Date(iso).getTime()) / 1000;

    if (seconds < 60) {
        return 'à l’instant';
    }
    if (seconds < 3600) {
        return `il y a ${Math.floor(seconds / 60)} min`;
    }
    if (seconds < 86400) {
        return `il y a ${Math.floor(seconds / 3600)} h`;
    }
    if (seconds < 86400 * 30) {
        return `il y a ${Math.floor(seconds / 86400)} j`;
    }

    return new Date(iso).toLocaleDateString('fr-FR');
}

/** Durée écoulée, avec la date complète au survol. */
export const when = (iso?: string | null): string => `<span title="${esc(fullDate(iso))}">${esc(ago(iso))}</span>`;

// ---------- noms du jeu ----------

/** Nom d'un peuple. */
export const factionName = (id?: string): string => FACTION[id as Faction]?.name ?? id ?? '—';

/** Pastille de peuple (couleur du peuple + nom). */
export const factionTag = (id?: string): string =>
    FACTION[id as Faction]
        ? `<span class="faction"><img class="embleme" alt="" src="${esc(emblemUrl(id!))}">${esc(factionName(id))}</span>`
        : `<span class="faction sans-embleme">${esc(factionName(id))}</span>`;

/** Nom d'un héros. */
export const heroName = (id?: string): string => HERO_BY_ID[id ?? '']?.name ?? id ?? '—';

/** Nom d'une carte. */
export const cardName = (id: string): string => CARD_BY_ID[id]?.name ?? id;

/** Lien vers la fiche d'une carte. */
export const cardLink = (id: string): string => `<a href="#carte/${encodeURIComponent(id)}">${esc(cardName(id))}</a>`;

/** Pastille de rareté. */
export const rarityTag = (rarity?: string): string =>
    `<span class="rar ${esc(rarity)}">${esc(RARITY_NAME[rarity as Rarity] ?? rarity ?? '')}</span>`;

/** Lien vers la fiche d'un joueur. */
export const playerLink = (pseudo: string): string =>
    `<a href="#joueur/${encodeURIComponent(pseudo)}">${esc(pseudo)}</a>`;

/** Miniature d'illustration de carte (version réduite, ou remplacée dans l'admin ; voir artUrl). */
export const cardThumb = (id: string, src?: string | null): string =>
    `<img class="vignette" loading="lazy" alt="" src="${esc(src ? `art/${src}` : artUrl(id))}" onerror="this.style.visibility='hidden'">`;

// ---------- notifications ----------

/**
 * Petit message en bas à droite, qui disparaît seul.
 *
 * @param message
 * @param kind  'ok' (vert) ou 'erreur' (rouge)
 */
export function toast(message: string, kind: 'ok' | 'erreur' = 'ok'): void {
    let host = $('#toasts');
    if (!host) {
        host = document.createElement('div');
        host.id = 'toasts';
        document.body.append(host);
    }

    const item = document.createElement('div');
    item.className = `toast ${kind}`;
    item.textContent = message;
    host.append(item);

    setTimeout(() => item.classList.add('part'), 3200);
    setTimeout(() => item.remove(), 3600);
}

// ---------- fenêtres modales ----------

export interface Field {
    name: string;
    label: string;
    type?: 'text' | 'number' | 'password' | 'textarea' | 'select';
    value?: string;
    placeholder?: string;
    options?: { value: string; label: string }[];
    help?: string;
    /** Suggestions proposées dans une liste déroulante sous le champ (voir autocomplete.ts). */
    suggest?: () => Suggestion[] | Promise<Suggestion[]>;
}

export interface ModalOptions {
    title: string;
    intro?: string;
    fields?: Field[];
    confirm: string;
    danger?: boolean;
    /** Appelé à la validation ; une erreur levée s'affiche dans la fenêtre, qui reste ouverte. */
    onSubmit: (values: Record<string, string>) => Promise<void> | void;
}

/** Ouvre une fenêtre modale (formulaire ou simple confirmation). Échap ou clic dehors : annule. */
export function modal(options: ModalOptions): void {
    const overlay = document.createElement('div');
    overlay.className = 'modale-fond';
    overlay.innerHTML = `
        <form class="modale" role="dialog" aria-modal="true">
            <header><h2>${esc(options.title)}</h2><button type="button" class="icone" data-close aria-label="Fermer">✕</button></header>
            ${options.intro ? `<p class="intro">${options.intro}</p>` : ''}
            ${(options.fields ?? []).map(fieldHtml).join('')}
            <p class="erreur" hidden></p>
            <footer>
                <button type="button" class="btn" data-close>Annuler</button>
                <button type="submit" class="btn ${options.danger ? 'danger' : 'primaire'}">${esc(options.confirm)}</button>
            </footer>
        </form>`;
    document.body.append(overlay);

    for (const field of options.fields ?? []) {
        if (field.suggest) {
            autocomplete($<HTMLInputElement>(`#f-${field.name}`, overlay), field.suggest);
        }
    }

    const form = $<HTMLFormElement>('form', overlay);
    const close = () => {
        overlay.remove();
        document.removeEventListener('keydown', onKey);
    };
    const onKey = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
            close();
        }
    };

    document.addEventListener('keydown', onKey);
    overlay.addEventListener('mousedown', (event) => {
        if (event.target === overlay) {
            close();
        }
    });
    $$('[data-close]', overlay).forEach((button) => button.addEventListener('click', close));
    form.addEventListener('submit', (event) => {
        event.preventDefault();
        void submit(form, options, close);
    });

    ($('input, textarea, select', form) ?? $('button[type=submit]', form))?.focus();
}

/** Valide le formulaire d'une modale : appelle onSubmit, ferme si tout va bien, sinon affiche l'erreur. */
async function submit(form: HTMLFormElement, options: ModalOptions, close: () => void): Promise<void> {
    const values = Object.fromEntries(new FormData(form).entries()) as Record<string, string>;
    const error = $('.erreur', form);
    const button = $<HTMLButtonElement>('button[type=submit]', form);

    button.disabled = true;
    error.hidden = true;

    try {
        await options.onSubmit(values);
        close();
    } catch (problem) {
        error.textContent = (problem as Error).message;
        error.hidden = false;
        button.disabled = false;
    }
}

/** HTML d'un champ de formulaire. */
function fieldHtml(field: Field): string {
    const common = `name="${esc(field.name)}" id="f-${esc(field.name)}" placeholder="${esc(field.placeholder ?? '')}"`;
    let input: string;

    if (field.type === 'textarea') {
        input = `<textarea ${common} rows="3">${esc(field.value ?? '')}</textarea>`;
    } else if (field.type === 'select') {
        const options = (field.options ?? [])
            .map(
                (o) =>
                    `<option value="${esc(o.value)}" ${o.value === field.value ? 'selected' : ''}>${esc(o.label)}</option>`,
            )
            .join('');
        input = `<select ${common}>${options}</select>`;
    } else {
        input = `<input type="${field.type ?? 'text'}" ${common} value="${esc(field.value ?? '')}" autocomplete="off">`;
    }

    return `<label class="champ"><span>${esc(field.label)}</span>${input}${field.help ? `<small>${esc(field.help)}</small>` : ''}</label>`;
}

/** Bouton « chargement » pendant une action asynchrone : désactivé, puis rétabli. */
export async function busy<T>(button: HTMLButtonElement, action: () => Promise<T>): Promise<T> {
    button.disabled = true;
    button.classList.add('charge');

    try {
        return await action();
    } finally {
        button.disabled = false;
        button.classList.remove('charge');
    }
}
