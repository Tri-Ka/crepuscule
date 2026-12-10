// Champ texte à suggestions (à la select2) : liste déroulante stylée sous le champ. À l'ouverture, toute la liste
// (le choix actuel en surbrillance), comme un menu déroulant ; dès qu'on tape, elle est filtrée sur le libellé,
// l'identifiant et le détail. Flèches haut / bas pour choisir, Entrée ou clic pour valider,
// Échap pour fermer la liste. La valeur du champ reste libre : on peut aussi taper un identifiant exact.

import { esc } from './dom.ts';

export interface Suggestion {
    /** Valeur mise dans le champ. */
    value: string;
    /** Libellé affiché (par défaut : la valeur). */
    label?: string;
    /** Détail affiché en plus petit (ex. identifiant, peuple). */
    hint?: string;
    /** Petite image à gauche (ex. illustration de la carte). */
    image?: string;
}

/** Nombre de suggestions montrées à la fois. */
const MAX_SHOWN = 12;

/** Texte sans accents ni majuscules, pour comparer « pelerin » et « Pèlerin ». */
const fold = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/**
 * Suggestions qui contiennent la saisie : celles qui commencent par elle d'abord.
 *
 * @param all    toutes les suggestions
 * @param typed  texte tapé
 */
function matching(all: Suggestion[], typed: string): Suggestion[] {
    const query = fold(typed.trim());
    if (!query) {
        return all.slice(0, MAX_SHOWN);
    }

    const scored: [number, Suggestion][] = [];
    for (const item of all) {
        const text = fold(`${item.label ?? item.value} ${item.value} ${item.hint ?? ''}`);
        const position = text.indexOf(query);

        if (position >= 0) {
            scored.push([position === 0 ? 0 : 1, item]);
        }
    }

    return scored
        .sort((a, b) => a[0] - b[0])
        .slice(0, MAX_SHOWN)
        .map(([, item]) => item);
}

/** Une ligne de la liste. */
function itemHtml(item: Suggestion, index: number, active: boolean): string {
    const image = item.image
        ? `<img alt="" loading="lazy" src="${esc(item.image)}" onerror="this.style.visibility='hidden'">`
        : '';
    const hint = item.hint ? `<small>${esc(item.hint)}</small>` : '';

    return `<li data-i="${index}" class="${active ? 'actif' : ''}">${image}<span>${esc(item.label ?? item.value)}${hint}</span></li>`;
}

/**
 * Ajoute une liste de suggestions à un champ texte.
 *
 * @param input   champ à équiper (il est enveloppé dans un bloc positionné)
 * @param source  suggestions (chargées au premier focus ; une promesse est attendue)
 */
export function autocomplete(input: HTMLInputElement, source: () => Suggestion[] | Promise<Suggestion[]>): void {
    let all: Suggestion[] | null = null;
    let shown: Suggestion[] = [];
    let active = -1;
    /** Le joueur a tapé depuis l'ouverture : la liste est filtrée ; sinon elle montre tout. */
    let typed = false;

    const wrapper = document.createElement('div');
    wrapper.className = 'combo';
    input.replaceWith(wrapper);
    wrapper.append(input);
    input.autocomplete = 'off';

    const menu = document.createElement('ul');
    menu.className = 'combo-liste';
    menu.hidden = true;
    wrapper.append(menu);

    const close = () => {
        menu.hidden = true;
        active = -1;
    };

    const draw = async () => {
        all ??= await source();
        if (document.activeElement !== input) {
            return;
        }

        shown = matching(all, typed ? input.value : '');
        if (!typed) {
            // le choix actuel en tête de liste et en surbrillance
            const current = all.find((item) => item.value === input.value.trim());
            if (current) shown = [current, ...shown.filter((item) => item !== current)].slice(0, MAX_SHOWN);
            active = current ? 0 : -1;
        }
        active = Math.min(active, shown.length - 1);
        menu.innerHTML = shown.length
            ? shown.map((item, i) => itemHtml(item, i, i === active)).join('')
            : '<li class="vide">Aucun résultat</li>';
        place();
        menu.hidden = false;
    };

    /** Pose la liste sous le champ, en position fixe : elle déborde des fenêtres modales au lieu d'y être coupée. */
    const place = () => {
        const box = input.getBoundingClientRect();
        const below = window.innerHeight - box.bottom - 12;
        const above = box.top - 12;
        const upward = below < 200 && above > below;

        menu.style.left = `${box.left}px`;
        menu.style.width = `${box.width}px`;
        menu.style.maxHeight = `${Math.min(320, upward ? above : below)}px`;
        menu.style.top = upward ? '' : `${box.bottom + 4}px`;
        menu.style.bottom = upward ? `${window.innerHeight - box.top + 4}px` : '';
    };

    const choose = (item: Suggestion) => {
        input.value = item.value;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        close();
    };

    input.addEventListener('focus', () => {
        typed = false;
        // texte sélectionné : taper le remplace, comme dans un menu déroulant
        input.select();
        void draw();
    });
    input.addEventListener('input', (event) => {
        // un choix dans la liste (évènement envoyé par choose) ne compte pas comme une frappe
        if (!event.isTrusted) return;
        typed = true;
        if (!menu.hidden || document.activeElement === input) {
            active = input.value.trim() ? 0 : -1;
            void draw();
        }
    });
    input.addEventListener('blur', close);
    // la liste est fixe à l'écran : on la ferme si la page ou la fenêtre défile sous elle
    window.addEventListener('scroll', () => !menu.hidden && close(), true);

    // mousedown (et non click) : choisir avant que le champ perde le focus
    menu.addEventListener('mousedown', (event) => {
        event.preventDefault();
        const item = (event.target as HTMLElement).closest<HTMLElement>('li[data-i]');
        if (item) {
            choose(shown[Number(item.dataset.i)]);
        }
    });

    input.addEventListener('keydown', (event) => {
        if (menu.hidden) {
            if (event.key === 'ArrowDown') {
                void draw();
            }
            return;
        }

        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            const step = event.key === 'ArrowDown' ? 1 : -1;
            active = shown.length ? (active + step + shown.length) % shown.length : -1;
            void draw();
        } else if (event.key === 'Enter' && active >= 0 && shown[active]) {
            // valide la suggestion au lieu d'envoyer le formulaire
            event.preventDefault();
            choose(shown[active]);
        } else if (event.key === 'Escape') {
            // ferme la liste sans fermer la fenêtre
            event.stopPropagation();
            close();
        }
    });
}
