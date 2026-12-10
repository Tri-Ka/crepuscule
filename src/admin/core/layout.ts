// Mise en page de l'espace admin : barre latérale de navigation (repliable sur téléphone), en-tête de page,
// choix de la période des statistiques, tuiles de chiffres clés.

import { $, $$, esc, num } from './dom.ts';

/** Entrées de la barre latérale, par rubrique. `route` : adresse après # (vide : tableau de bord). */
const NAVIGATION: { section: string; items: { route: string; label: string; icon: string }[] }[] = [
    {
        section: 'Pilotage',
        items: [
            { route: '', label: 'Tableau de bord', icon: 'grille' },
            { route: 'equilibrage', label: 'Équilibrage', icon: 'balance' },
            { route: 'economie', label: 'Économie', icon: 'gemme' },
        ],
    },
    {
        section: 'Gestion',
        items: [
            { route: 'joueurs', label: 'Joueurs', icon: 'joueurs' },
            { route: 'cartes', label: 'Cartes', icon: 'cartes' },
            { route: 'peuples', label: 'Peuples', icon: 'grille' },
            { route: 'heros', label: 'Héros', icon: 'joueurs' },
        ],
    },
    {
        section: 'Contenu',
        items: [
            { route: 'editeur', label: 'Campagnes', icon: 'livre' },
            { route: 'defis', label: 'Défis', icon: 'epee' },
            { route: 'visuels', label: 'Visuels', icon: 'image' },
            { route: 'textes', label: 'Textes', icon: 'texte' },
        ],
    },
    {
        section: 'Système',
        items: [{ route: 'journal', label: 'Journal', icon: 'liste' }],
    },
];

/** Icônes au trait (24 × 24), dessinées en SVG. */
const ICONS: Record<string, string> = {
    grille: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    balance: '<path d="M12 3v18M5 7h14M5 7l-3 7a4 4 0 0 0 6 0zM19 7l-3 7a4 4 0 0 0 6 0zM8 21h8"/>',
    gemme: '<path d="M6 3h12l3 6-9 12L3 9z"/><path d="M3 9h18M9 3l3 6 3-6M12 21 9 9M12 21l3-12"/>',
    joueurs:
        '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2A5 5 0 0 1 21.5 19"/>',
    cartes: '<rect x="4" y="4" width="11" height="16" rx="2"/><path d="M15 6.5l4.5 1.6a1.5 1.5 0 0 1 .9 1.9L16.6 20"/>',
    carte: '<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/>',
    livre: '<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H20v15H5.5A1.5 1.5 0 0 0 4 19.5z"/><path d="M4 19.5A1.5 1.5 0 0 0 5.5 21H20"/>',
    epee: '<path d="M14.5 3H21v6.5L9 21.5 2.5 15z"/><path d="M5 12l7 7M3 21l3-3"/>',
    liste: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    texte: '<path d="M4 6V4h16v2M12 4v16M8 20h8"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5L5 20"/>',
    sortie: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l-5-5 5-5M5 12h11"/>',
};

/** Icône SVG au trait. */
export const icon = (name: string): string =>
    `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] ?? ''}</svg>`;

/**
 * Pose la coquille de la page : barre latérale, en-tête, zone principale (#vue).
 *
 * @param pseudo  compte admin connecté
 */
export function mountShell(pseudo: string): void {
    document.body.innerHTML = `
        <aside id="barre">
            <a class="marque" href="#"><img src="art/favicon-32.png" alt=""><span>Crépuscule<small>Console d’administration</small></span></a>
            <nav>${NAVIGATION.map(sectionHtml).join('')}</nav>
            <div class="barre-pied">
                <span class="compte"><b>${esc(pseudo || 'admin')}</b><small>Administrateur</small></span>
                <a class="btn fantome" href="./" title="Retour au jeu">${icon('sortie')}</a>
            </div>
        </aside>
        <div id="voile"></div>
        <div id="page">
            <header id="haut">
                <button class="icone menu" id="ouvrir-menu" aria-label="Menu">${icon('menu')}</button>
                <div id="fil"></div>
            </header>
            <main id="vue"></main>
        </div>`;

    const toggle = (open: boolean) => document.body.classList.toggle('menu-ouvert', open);
    $('#ouvrir-menu').addEventListener('click', () => toggle(true));
    $('#voile').addEventListener('click', () => toggle(false));
    window.addEventListener('hashchange', () => toggle(false));
}

function sectionHtml(section: (typeof NAVIGATION)[number]): string {
    const items = section.items
        .map(
            (item) =>
                `<a href="#${item.route}" data-route="${item.route}">${icon(item.icon)}<span>${esc(item.label)}</span></a>`,
        )
        .join('');

    return `<div class="rubrique"><span>${esc(section.section)}</span>${items}</div>`;
}

/**
 * Marque l'entrée active de la barre latérale et écrit le fil d'Ariane.
 *
 * @param route  rubrique active
 * @param trail  étapes du fil : [libellé, lien éventuel]
 */
export function setActive(route: string, trail: [string, string?][]): void {
    $$<HTMLElement>('#barre nav a').forEach((link) => link.classList.toggle('actif', link.dataset.route === route));

    $('#fil').innerHTML = trail
        .map(([label, href], i) =>
            href && i < trail.length - 1 ? `<a href="${esc(href)}">${esc(label)}</a>` : `<span>${esc(label)}</span>`,
        )
        .join('<i>/</i>');
}

/**
 * En-tête d'une page : titre, sous-titre, actions à droite.
 *
 * @param title
 * @param subtitle  HTML
 * @param actions   HTML
 */
export function pageHeader(title: string, subtitle = '', actions = ''): string {
    return `<div class="entete">
        <div><h1>${esc(title)}</h1>${subtitle ? `<p class="sous-titre">${subtitle}</p>` : ''}</div>
        ${actions ? `<div class="entete-actions">${actions}</div>` : ''}
    </div>`;
}

// ---------- période ----------

const PERIOD_KEY = 'crep-admin.periode';
export const PERIODS = [7, 30, 90] as const;

/** Période choisie (jours), gardée d'une visite à l'autre. */
export function period(): number {
    try {
        const saved = Number(localStorage.getItem(PERIOD_KEY));
        return (PERIODS as readonly number[]).includes(saved) ? saved : 30;
    } catch {
        return 30;
    }
}

/** Boutons de période (7 / 30 / 90 jours) ; `onChange` redessine la page. */
export function periodPicker(): string {
    const current = period();

    return `<div class="segment" role="group" aria-label="Période">${PERIODS.map(
        (days) => `<button data-periode="${days}" class="${days === current ? 'actif' : ''}">${days} j</button>`,
    ).join('')}</div>`;
}

/** Relie les boutons de période : enregistre le choix et appelle `onChange`. */
export function bindPeriod(onChange: () => void): void {
    $$<HTMLButtonElement>('[data-periode]').forEach((button) =>
        button.addEventListener('click', () => {
            try {
                localStorage.setItem(PERIOD_KEY, button.dataset.periode!);
            } catch {
                // stockage bloqué : la période reste celle de la page
            }
            onChange();
        }),
    );
}

// ---------- tuiles ----------

export interface Kpi {
    label: string;
    value: number | string;
    /** Valeur de la période précédente : affiche l'évolution en %. */
    previous?: number;
    hint?: string;
    /** Une hausse est-elle une mauvaise nouvelle (ex. échecs de connexion) ? */
    lowerIsBetter?: boolean;
}

/** Rangée de tuiles de chiffres clés, avec l'évolution par rapport à la période précédente. */
export function kpis(items: Kpi[]): string {
    return `<div class="kpis">${items.map(kpiHtml).join('')}</div>`;
}

function kpiHtml(kpi: Kpi): string {
    const value = typeof kpi.value === 'number' ? num(kpi.value) : esc(kpi.value);

    return `<div class="kpi">
        <span class="kpi-nom">${esc(kpi.label)}</span>
        <b class="kpi-val">${value}</b>
        ${delta(kpi)}
        ${kpi.hint ? `<small class="kpi-aide">${esc(kpi.hint)}</small>` : ''}
    </div>`;
}

/** Évolution par rapport à la période précédente : ▲ / ▼ et pourcentage, avec un mot (jamais la couleur seule). */
function delta(kpi: Kpi): string {
    if (kpi.previous === undefined || typeof kpi.value !== 'number') {
        return '';
    }
    if (!kpi.previous) {
        return kpi.value ? '<span class="delta neutre">nouveau</span>' : '<span class="delta neutre">—</span>';
    }

    const change = (kpi.value - kpi.previous) / kpi.previous;
    const rounded = Math.round(change * 100);
    if (rounded === 0) {
        return '<span class="delta neutre">= stable</span>';
    }

    const good = kpi.lowerIsBetter ? change < 0 : change > 0;

    return `<span class="delta ${good ? 'bon' : 'mauvais'}" title="Période précédente : ${num(kpi.previous)}">${change > 0 ? '▲' : '▼'} ${Math.abs(rounded)} %</span>`;
}

/** Panneau (carte) avec titre, aide et contenu. */
/**
 * Onglets de la rubrique Campagnes : l'éditeur et les deux bilans (une seule entrée dans le menu).
 *
 * @param current  adresse de l'onglet affiché
 */
export function campaignTabs(current: 'editeur' | 'campagne' | 'histoires'): string {
    const tabs: [string, string][] = [
        ['editeur', 'Toutes les campagnes'],
        ['campagne', 'Bilan de la campagne'],
        ['histoires', 'Bilan des histoires'],
    ];
    return `<nav class="segment onglets-rubrique">${tabs
        .map(([route, label]) => `<a href="#${route}" class="${route === current ? 'actif' : ''}">${esc(label)}</a>`)
        .join('')}</nav>`;
}

export function panel(
    title: string,
    body: string,
    options: { help?: string; className?: string; actions?: string } = {},
): string {
    return `<section class="panneau ${options.className ?? ''}">
        <header><div><h2>${esc(title)}</h2>${options.help ? `<p>${options.help}</p>` : ''}</div>${options.actions ?? ''}</header>
        ${body}
    </section>`;
}
