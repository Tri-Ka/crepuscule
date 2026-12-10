// Champ d'étiquettes : pastilles retirables (✕) et saisie avec suggestions parmi les étiquettes existantes.
// Entrée, virgule ou un clic sur une suggestion ajoute l'étiquette ; une étiquette inconnue est créée sur-le-champ.
// Flèches haut / bas pour choisir une suggestion, Retour arrière dans le champ vide pour retirer la dernière.

import { $, esc } from './dom.ts';

export interface TagInputOptions {
    /** Étiquettes de départ. */
    value: string[];
    /** Étiquettes proposées à la saisie (déjà triées, les plus utiles d'abord). */
    suggestions: () => string[];
    /** Appelé après chaque ajout ou retrait, avec la nouvelle liste. */
    onChange: (value: string[]) => void;
    placeholder?: string;
}

/** Nombre de suggestions montrées à la fois. */
const MAX_SUGGESTIONS = 8;

/** Même étiquette, sans tenir compte de la casse ni des espaces autour. */
const sameLabel = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * Dessine le champ d'étiquettes dans `host`.
 *
 * @returns `set(liste)` pour remplacer les étiquettes affichées (ex. version renvoyée par le serveur).
 */
export function tagInput(host: HTMLElement, options: TagInputOptions): { set: (value: string[]) => void } {
    let value = [...options.value];
    /** Suggestion surlignée au clavier (-1 : aucune). */
    let active = -1;
    /** Choix proposés sous le champ : étiquettes existantes, puis « Créer » si le texte est nouveau. */
    let choices: { label: string; create: boolean }[] = [];

    host.classList.add('etiquettes');
    host.innerHTML = `
        <div class="etiquettes-champ">
            <span class="etiquettes-liste"></span>
            <input type="text" autocomplete="off" placeholder="${esc(options.placeholder ?? 'Ajouter une étiquette…')}">
        </div>
        <ul class="etiquettes-choix" hidden></ul>`;

    const list = $('.etiquettes-liste', host);
    const input = $<HTMLInputElement>('input', host);
    const menu = $('.etiquettes-choix', host);

    const drawTags = () => {
        list.innerHTML = value
            .map(
                (label, i) =>
                    `<span class="etiquette">${esc(label)}<button type="button" data-i="${i}" aria-label="Retirer">✕</button></span>`,
            )
            .join('');
    };

    const change = (next: string[]) => {
        value = next;
        drawTags();
        options.onChange(value);
    };

    const add = (label: string) => {
        const clean = label.trim().replace(/\s+/g, ' ');
        input.value = '';
        closeMenu();

        if (clean && !value.some((v) => sameLabel(v, clean))) {
            change([...value, clean]);
        }
    };

    const closeMenu = () => {
        menu.hidden = true;
        active = -1;
    };

    const drawMenu = () => {
        const typed = input.value.trim();
        const query = typed.toLowerCase();
        const existing = options
            .suggestions()
            .filter((label) => !value.some((v) => sameLabel(v, label)) && label.toLowerCase().includes(query))
            .slice(0, MAX_SUGGESTIONS);
        const isNew =
            typed !== '' &&
            !options.suggestions().some((label) => sameLabel(label, typed)) &&
            !value.some((v) => sameLabel(v, typed));

        choices = [
            ...existing.map((label) => ({ label, create: false })),
            ...(isNew ? [{ label: typed, create: true }] : []),
        ];
        active = Math.min(active, choices.length - 1);

        if (!choices.length || document.activeElement !== input) {
            closeMenu();
            return;
        }

        menu.innerHTML = choices
            .map(
                (choice, i) =>
                    `<li data-i="${i}" class="${i === active ? 'actif' : ''}">${choice.create ? `Créer « <b>${esc(choice.label)}</b> »` : esc(choice.label)}</li>`,
            )
            .join('');
        menu.hidden = false;
    };

    list.addEventListener('click', (event) => {
        const button = (event.target as HTMLElement).closest('button');
        if (button) {
            change(value.filter((_, i) => i !== Number(button.dataset.i)));
        }
    });

    // mousedown (et non click) : choisir avant que le champ perde le focus et ferme la liste
    menu.addEventListener('mousedown', (event) => {
        const item = (event.target as HTMLElement).closest('li');
        if (item) {
            event.preventDefault();
            add(choices[Number(item.dataset.i)].label);
        }
    });

    input.addEventListener('input', () => {
        active = input.value.trim() ? 0 : -1;
        drawMenu();
    });
    input.addEventListener('focus', drawMenu);
    input.addEventListener('blur', closeMenu);
    input.addEventListener('keydown', (event) => onKey(event));

    const onKey = (event: KeyboardEvent) => {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            const step = event.key === 'ArrowDown' ? 1 : -1;
            active = choices.length ? (active + step + choices.length) % choices.length : -1;
            drawMenu();
        } else if (event.key === 'Enter' || event.key === ',') {
            event.preventDefault();
            add(active >= 0 && choices[active] ? choices[active].label : input.value);
        } else if (event.key === 'Escape') {
            closeMenu();
        } else if (event.key === 'Backspace' && !input.value && value.length) {
            change(value.slice(0, -1));
        }
    };

    $('.etiquettes-champ', host).addEventListener('click', (event) => {
        if (event.target === event.currentTarget) {
            input.focus();
        }
    });

    drawTags();

    return {
        set: (next) => {
            value = [...next];
            drawTags();
        },
    };
}
