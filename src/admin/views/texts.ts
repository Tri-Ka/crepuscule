// Textes du jeu qui n'ont pas d'éditeur à eux : interface, règles et lexique, textes généraux des campagnes.
//
// Les autres se corrigent là où ils servent : textes d'une carte dans son éditeur, d'un héros (nom, pouvoir,
// répliques) dans sa fiche, d'un peuple dans la fiche du peuple, d'un défi dans le gestionnaire des défis, des
// campagnes et histoires dans l'éditeur de campagnes. Le principe des versions est expliqué dans core/text-patches.ts.

import { esc, num, view } from '../core/dom.ts';
import {
    bindTextItems,
    loadTexts,
    patchOf,
    textItem,
    type TextEntry,
    type TextFrame as Frame,
} from '../core/text-patches.ts';
import { pageHeader, setActive } from '../core/layout.ts';
import { FACTION, ALL_FACTION_IDS } from '../../factions.ts';

/** Rubriques : nom et fichiers (chemins depuis src/) qui les composent. */
const SECTIONS: { id: string; label: string; match: (file: string) => boolean }[] = [
    { id: 'interface', label: 'Interface', match: (f) => !/^(engine|game\/glossary)/.test(f) },
    { id: 'regles', label: 'Règles et lexique', match: (f) => /^(engine|game\/glossary)/.test(f) },
];

/** Textes qui se corrigent dans leur propre éditeur : absents de cette page. */
const ELSEWHERE = (file: string): boolean =>
    /^(cards\/|challenge|game\/hero-barks\.ts$|heroes\.ts$|factions\.ts$|game\/(story-|faction-stories)|campagnes\/)/.test(
        file,
    );

const PER_PAGE = 30;

/** État de la page (gardé entre deux visites pendant la session). */
const state = { section: 'interface', filter: 'tous', search: '', page: 0, faction: '', group: '', step: '' };

let catalog: TextEntry[] = [];

/** Affiche la page des textes. */
export async function texts(): Promise<void> {
    setActive('textes', [['Textes']]);

    catalog = (await loadTexts()).filter((t) => !ELSEWHERE(t.file));
    if (!SECTIONS.some((section) => section.id === state.section)) state.section = 'interface';
    classify(catalog);

    view().innerHTML = `
        ${pageHeader('Textes', 'Textes de l\'interface et des règles, en français et en anglais. Version x.y : x = version du code, y = corrections faites ici ; le jeu affiche la plus récente. Les autres textes se corrigent là où ils servent : <a href="#cartes">cartes</a>, <a href="#heros">héros</a> (nom, pouvoir, répliques), <a href="#peuples">peuples</a>, <a href="#defis">défis</a>, <a href="#editeur">campagnes</a>.')}
        <div class="segment" id="t-rubriques">${SECTIONS.map(
            (s) =>
                `<button data-s="${s.id}" class="${s.id === state.section ? 'actif' : ''}">${esc(s.label)} <span class="doux">${num(entriesOf(s.id).length)}</span></button>`,
        ).join('')}</div>
        <div class="filtres textes-filtres">
            <input type="search" id="t-recherche" placeholder="Rechercher un texte (français, anglais, fichier)…" value="${esc(state.search)}">
            <select id="t-peuple"></select>
            <select id="t-groupe"></select>
            <select id="t-etape"></select>
            <select id="t-filtre">
                <option value="tous">Tous les textes</option>
                <option value="corriges">Corrigés ici</option>
                <option value="depasses">Dépassés par le code</option>
            </select>
        </div>
        <div id="t-liste"></div>`;

    $select('#t-filtre').value = state.filter;
    bindPage();
    drawList();
}

// ---------- classement ----------

const factionName = (id: string): string => FACTION[id as keyof typeof FACTION]?.name ?? id;
const isFaction = (v?: string): v is string => !!v && (ALL_FACTION_IDS as readonly string[]).includes(v);

/** Toutes les valeurs d'un chemin (clés, attributs, arguments) dans l'ordre, de l'extérieur vers l'intérieur. */
function pathValues(path: Frame[]): string[] {
    return path.flatMap((f) => [f.k, ...Object.values(f.a ?? {}), f.s].filter((v): v is string => !!v));
}

/** Noms lisibles de quelques fichiers (sinon : le nom du fichier). */
const GROUP_NAMES: Record<string, string> = {
    campaign: 'Carte de campagne (niveaux des boss, titres de pages)',
    glossary: 'Lexique',
};

/** Classe chaque texte : le peuple qu'il nomme, et le fichier du jeu qui l'affiche (son écran). */
function classify(list: TextEntry[]): void {
    for (const t of list) {
        const faction = pathValues(t.path ?? []).find(isFaction) ?? '';
        const file = t.file.replace(/^game\/(scenes\/)?/, '').replace(/\.ts$/, '');
        t.where = { faction, group: GROUP_NAMES[file] ?? file, step: '' };
    }
}

// ---------- liste ----------

/** Repère d'un texte dans la liste : groupe et étape. */
const placeLabel = (t: TextEntry): string => (t.where ? [t.where.group, t.where.step].filter(Boolean).join(' · ') : '');

/** Rubrique d'un fichier : la première qui le reconnaît. */
const sectionOf = (file: string): string => SECTIONS.find((s) => s.match(file))!.id;

function entriesOf(section: string): TextEntry[] {
    return catalog.filter((t) => sectionOf(t.file) === section);
}

/** Textes de la rubrique, filtrés par peuple, groupe et étape. */
function placedEntries(upTo: 'faction' | 'group' | 'step' | 'all' = 'all'): TextEntry[] {
    const order = ['faction', 'group', 'step', 'all'];
    const keep = (level: string) => order.indexOf(level) < order.indexOf(upTo);

    return entriesOf(state.section).filter((t) => {
        const w = t.where!;
        if (keep('faction') && state.faction && w.faction !== state.faction) return false;
        if (keep('group') && state.group && w.group !== state.group) return false;
        if (keep('step') && state.step && w.step !== state.step) return false;
        return true;
    });
}

/** Remplit un menu déroulant avec les valeurs présentes (et le nombre de textes de chacune). */
function fillSelect(
    select: HTMLSelectElement,
    all: string,
    entries: TextEntry[],
    pick: (t: TextEntry) => string,
    label: (v: string) => string,
    current: string,
): string {
    const counts = new Map<string, number>();
    for (const t of entries) {
        const v = pick(t);
        if (v) counts.set(v, (counts.get(v) ?? 0) + 1);
    }

    const values = [...counts.keys()];
    const value = values.includes(current) ? current : '';
    select.innerHTML = `<option value="">${esc(all)}</option>${values
        .map(
            (v) =>
                `<option value="${esc(v)}" ${v === value ? 'selected' : ''}>${esc(label(v))} (${counts.get(v)})</option>`,
        )
        .join('')}`;
    select.hidden = values.length < 2 && !value;

    return value;
}

/** Met à jour les trois menus (peuple → groupe → étape), chacun limité par les précédents. */
function drawFilters(): void {
    state.faction = fillSelect(
        $select('#t-peuple'),
        'Tous les peuples',
        placedEntries('faction'),
        (t) => t.where!.faction,
        factionName,
        state.faction,
    );
    state.group = fillSelect(
        $select('#t-groupe'),
        'Tous les groupes',
        placedEntries('group'),
        (t) => t.where!.group,
        (v) => v,
        state.group,
    );
    state.step = fillSelect(
        $select('#t-etape'),
        'Toutes les étapes',
        placedEntries('step'),
        (t) => t.where!.step,
        (v) => v,
        state.step,
    );
}

/** Textes à montrer : rubrique, filtre, recherche. */
function visibleEntries(): TextEntry[] {
    const needle = state.search.trim().toLowerCase();

    return placedEntries().filter((t) => {
        const patch = patchOf(t.id);
        if (state.filter === 'corriges' && !patch?.active) return false;
        if (state.filter === 'depasses' && !(patch && !patch.active)) return false;
        if (!needle) return true;

        return [t.fr, t.en, t.file, t.ctx, patch?.fr ?? '', patch?.en ?? ''].some((v) =>
            v.toLowerCase().includes(needle),
        );
    });
}

function drawList(): void {
    drawFilters();
    const host = $el('#t-liste');
    const list = visibleEntries();
    const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
    state.page = Math.min(state.page, pages - 1);

    const slice = list.slice(state.page * PER_PAGE, (state.page + 1) * PER_PAGE);
    host.innerHTML = slice.length
        ? `<p class="doux petit">${num(list.length)} texte(s)</p>${slice.map((t) => textItem(t, placeLabel(t))).join('')}${pager(pages)}`
        : '<p class="vide">Aucun texte.</p>';

    bindItems(host);
}

function pager(pages: number): string {
    if (pages <= 1) {
        return '';
    }

    return `<div class="pages">${Array.from({ length: pages }, (_, p) => `<button data-page="${p}" class="${p === state.page ? 'actif' : ''}">${p + 1}</button>`).join('')}</div>`;
}

// ---------- évènements ----------

function bindPage(): void {
    $el('#t-rubriques')
        .querySelectorAll<HTMLButtonElement>('button')
        .forEach((button) =>
            button.addEventListener('click', () => {
                state.section = button.dataset.s!;
                state.page = 0;
                state.faction = state.group = state.step = '';
                $el('#t-rubriques')
                    .querySelectorAll('button')
                    .forEach((b) => b.classList.toggle('actif', b === button));
                drawList();
            }),
        );

    let timer = 0;
    $el('#t-recherche').addEventListener('input', (event) => {
        clearTimeout(timer);
        timer = window.setTimeout(() => {
            state.search = (event.target as HTMLInputElement).value;
            state.page = 0;
            drawList();
        }, 200);
    });
    for (const [id, key] of [
        ['#t-peuple', 'faction'],
        ['#t-groupe', 'group'],
        ['#t-etape', 'step'],
    ] as const) {
        $select(id).addEventListener('change', (event) => {
            state[key] = (event.target as HTMLSelectElement).value;
            if (key === 'faction') state.group = state.step = '';
            if (key === 'group') state.step = '';
            state.page = 0;
            drawList();
        });
    }
    $select('#t-filtre').addEventListener('change', (event) => {
        state.filter = (event.target as HTMLSelectElement).value;
        state.page = 0;
        drawList();
    });
}

function bindItems(host: HTMLElement): void {
    host.querySelectorAll<HTMLButtonElement>('[data-page]').forEach((button) =>
        button.addEventListener('click', () => {
            state.page = Number(button.dataset.page);
            drawList();
            host.scrollIntoView({ block: 'start' });
        }),
    );

    bindTextItems(host, drawList);
}

// ---------- petites aides ----------

const $el = (selector: string): HTMLElement => document.querySelector<HTMLElement>(selector)!;
const $select = (selector: string): HTMLSelectElement => document.querySelector<HTMLSelectElement>(selector)!;
