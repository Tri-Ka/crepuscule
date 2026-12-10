// Champ texte à suggestions (à la select2) : liste déroulante stylée sous le champ. À l'ouverture, toute la liste
// (le choix actuel en surbrillance), comme un menu déroulant ; dès qu'on tape, elle est filtrée sur le libellé,
// l'identifiant et le détail. Flèches haut / bas pour choisir, Entrée ou clic pour valider,
// Échap pour fermer la liste. La valeur du champ reste libre : on peut aussi taper un identifiant exact.
// Les suggestions sont chargées une seule fois (en mémoire) ; la liste n'en dessine qu'une tranche
// et ajoute les suivantes quand on approche du bas en la faisant défiler.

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

/** Nombre de lignes dessinées à la fois (les suivantes viennent au défilement). */
const PAGE = 40;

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
        return all;
    }

    const scored: [number, Suggestion][] = [];
    for (const item of all) {
        const text = fold(`${item.label ?? item.value} ${item.value} ${item.hint ?? ''}`);
        const position = text.indexOf(query);

        if (position >= 0) {
            scored.push([position === 0 ? 0 : 1, item]);
        }
    }

    return scored.sort((a, b) => a[0] - b[0]).map(([, item]) => item);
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
    /** Nombre de lignes de `shown` déjà dessinées dans la liste. */
    let rendered = 0;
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
            if (current) shown = [current, ...shown.filter((item) => item !== current)];
            active = current ? 0 : -1;
        }
        active = Math.min(active, shown.length - 1);
        rendered = 0;
        menu.innerHTML = shown.length ? '' : '<li class="vide">Aucun résultat</li>';
        menu.scrollTop = 0;
        renderUpTo(PAGE);
        place();
        menu.hidden = false;
    };

    /** Dessine les lignes suivantes jusqu'à `count` (sans redessiner celles déjà là). */
    const renderUpTo = (count: number) => {
        const end = Math.min(shown.length, count);
        if (end <= rendered) return;
        const html = shown
            .slice(rendered, end)
            .map((item, k) => itemHtml(item, rendered + k, rendered + k === active))
            .join('');
        menu.insertAdjacentHTML('beforeend', html);
        rendered = end;
    };

    /** Flèches du clavier : déplace la surbrillance et garde la ligne choisie visible. */
    const highlight = (index: number) => {
        menu.querySelector('li.actif')?.classList.remove('actif');
        active = index;
        if (index < 0) return;
        renderUpTo(Math.max(rendered, index + 1 + PAGE));
        const line = menu.querySelector(`li[data-i="${index}"]`);
        line?.classList.add('actif');
        line?.scrollIntoView({ block: 'nearest' });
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
    // (mais pas quand c'est la liste elle-même qu'on fait défiler)
    window.addEventListener(
        'scroll',
        (event) => {
            if (!menu.hidden && event.target !== menu) close();
        },
        true,
    );

    // mousedown (et non click) : choisir avant que le champ perde le focus
    // près du bas de la liste : la tranche suivante
    menu.addEventListener('scroll', () => {
        if (menu.scrollTop + menu.clientHeight > menu.scrollHeight - 200) {
            renderUpTo(rendered + PAGE);
        }
    });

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
            highlight(shown.length ? (active + step + shown.length) % shown.length : -1);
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
