// Textes du jeu : campagnes, histoires de peuple, défis, répliques des héros, héros, cartes et interface.
//
// Chaque texte (français + anglais) porte une version « x.y » : x = version du code, y = corrections faites ici.
// Le jeu montre la plus grande : une correction 1.2 s'affiche tant que le code est en 1 ; si le texte est corrigé
// dans le code (2.0), c'est le code qui gagne et la correction passe dans « Dépassés » (à reprendre si besoin).
// Les joueurs voient les corrections à leur prochain chargement du jeu.

import { api, type Json } from '../core/api.ts';
import { esc, num, toast, view, when } from '../core/dom.ts';
import { pageHeader, panel, setActive } from '../core/layout.ts';

interface TextEntry {
    id: string;
    file: string;
    line: number;
    ctx: string;
    fr: string;
    en: string;
}

interface Patch {
    x: number;
    y: number;
    baseFr: string;
    baseEn: string;
    fr: string;
    en: string;
    updatedAt: string;
    by: string;
    active: boolean;
}

/** Rubriques : nom et fichiers (chemins depuis src/) qui les composent. */
const SECTIONS: { id: string; label: string; match: (file: string) => boolean }[] = [
    { id: 'campagnes', label: 'Campagnes', match: (f) => /^game\/campaign/.test(f) },
    { id: 'histoires', label: 'Histoires de peuple', match: (f) => /^game\/(story-|faction-stories)/.test(f) },
    { id: 'defis', label: 'Défis', match: (f) => /^challenge/.test(f) },
    { id: 'repliques', label: 'Répliques des héros', match: (f) => f === 'game/hero-barks.ts' },
    { id: 'heros', label: 'Héros', match: (f) => f === 'heroes.ts' },
    { id: 'cartes', label: 'Cartes et règles', match: (f) => /^(cards\/|engine|game\/glossary)/.test(f) },
    { id: 'interface', label: 'Interface', match: () => true },
];

const PER_PAGE = 30;

/** État de la page (gardé entre deux visites pendant la session). */
const state = { section: 'campagnes', filter: 'tous', search: '', page: 0 };

let catalog: TextEntry[] = [];
let versions: Record<string, number> = {};
let patches: Record<string, Patch> = {};

/** Affiche la page des textes. */
export async function texts(): Promise<void> {
    setActive('textes', [['Textes']]);

    const [list, data] = await Promise.all([loadCatalog(), api<Json>('texts')]);
    catalog = list;
    useCount = null;
    versions = data.versions;
    patches = data.patches;

    view().innerHTML = `
        ${pageHeader('Textes', 'Tous les textes du jeu, en français et en anglais. Version x.y : x = version du code, y = corrections faites ici ; le jeu affiche la plus récente. Les joueurs voient une correction à leur prochain chargement.')}
        <div class="segment" id="t-rubriques">${SECTIONS.map(
            (s) => `<button data-s="${s.id}" class="${s.id === state.section ? 'actif' : ''}">${esc(s.label)} <span class="doux">${num(entriesOf(s.id).length)}</span></button>`,
        ).join('')}</div>
        <div class="filtres textes-filtres">
            <input type="search" id="t-recherche" placeholder="Rechercher un texte (français, anglais, fichier)…" value="${esc(state.search)}">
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

/** Catalogue des textes du code, écrit à la construction du site. */
async function loadCatalog(): Promise<TextEntry[]> {
    const response = await fetch(`textes.json?v=${(globalThis as { CREP_V?: string }).CREP_V ?? ''}`);
    if (!response.ok) {
        throw new Error('Catalogue des textes introuvable (dist/textes.json).');
    }
    return response.json();
}

// ---------- liste ----------

/** Rubrique d'un fichier : la première qui le reconnaît. */
const sectionOf = (file: string): string => SECTIONS.find((s) => s.match(file))!.id;

function entriesOf(section: string): TextEntry[] {
    return catalog.filter((t) => sectionOf(t.file) === section);
}

/** Textes à montrer : rubrique, filtre, recherche. */
function visibleEntries(): TextEntry[] {
    const needle = state.search.trim().toLowerCase();

    return entriesOf(state.section).filter((t) => {
        const patch = patches[t.id];
        if (state.filter === 'corriges' && !patch?.active) return false;
        if (state.filter === 'depasses' && !(patch && !patch.active)) return false;
        if (!needle) return true;

        return [t.fr, t.en, t.file, t.ctx, patch?.fr ?? '', patch?.en ?? ''].some((v) => v.toLowerCase().includes(needle));
    });
}

function drawList(): void {
    const host = $el('#t-liste');
    const list = visibleEntries();
    const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
    state.page = Math.min(state.page, pages - 1);

    const slice = list.slice(state.page * PER_PAGE, (state.page + 1) * PER_PAGE);
    host.innerHTML = slice.length
        ? `<p class="doux petit">${num(list.length)} texte(s)</p>${slice.map(item).join('')}${pager(pages)}`
        : '<p class="vide">Aucun texte.</p>';

    bindItems(host);
}

/** Version affichée : « 1.0 » (code), « 1.2 » (corrigé), ou alerte si le code a dépassé la correction. */
function versionBadge(t: TextEntry): string {
    const x = versions[t.id] ?? 1;
    const patch = patches[t.id];

    if (patch?.active) {
        return `<span class="badge modif" title="Corrigé par ${esc(patch.by)} ${esc(when(patch.updatedAt))}">v${patch.x}.${patch.y}</span>`;
    }
    if (patch) {
        return `<span class="badge alerte" title="Le texte a changé dans le code : la correction n'est plus appliquée">v${x}.0 · correction v${patch.x}.${patch.y} dépassée</span>`;
    }
    return `<span class="badge">v${x}.0</span>`;
}

/** Nombre d'endroits du code où apparaît exactement ce texte (une correction les change tous). */
function uses(t: TextEntry): number {
    if (!useCount) {
        useCount = new Map();
        for (const entry of catalog) {
            const key = `${entry.fr}\u0000${entry.en}`;
            useCount.set(key, (useCount.get(key) ?? 0) + 1);
        }
    }
    return useCount.get(`${t.fr}\u0000${t.en}`) ?? 1;
}

let useCount: Map<string, number> | null = null;

function item(t: TextEntry): string {
    const patch = patches[t.id];
    const fr = patch?.active ? patch.fr : t.fr;
    const en = patch?.active ? patch.en : t.en;
    const rows = (text: string) => Math.min(12, Math.max(1, Math.ceil(text.length / 70) + (text.match(/\n/g)?.length ?? 0)));

    return `<div class="texte" data-id="${esc(t.id)}">
        <div class="texte-tete">
            <code>${esc(t.file)}:${t.line}</code>
            <span class="doux petit texte-ctx">${esc(t.ctx)}</span>
            ${uses(t) > 1 ? `<span class="badge" title="Le même texte (français et anglais) apparaît ailleurs : la correction s'applique partout">${uses(t)} endroits</span>` : ''}
            ${versionBadge(t)}
        </div>
        ${patch && !patch.active ? `<p class="doux petit">Ta correction v${patch.x}.${patch.y} : « ${esc(patch.fr)} »</p>` : ''}
        <div class="texte-langues">
            <label><span>Français</span><textarea data-l="fr" rows="${rows(fr)}">${esc(fr)}</textarea></label>
            <label><span>Anglais</span><textarea data-l="en" rows="${rows(en)}">${esc(en)}</textarea></label>
        </div>
        <div class="boutons">
            <button class="btn petit primaire" data-a="enregistrer" disabled>Enregistrer</button>
            ${patch ? '<button class="btn petit" data-a="origine">Texte du code</button>' : ''}
        </div>
    </div>`;
}

function pager(pages: number): string {
    if (pages <= 1) {
        return '';
    }

    return `<div class="pages">${Array.from({ length: pages }, (_, p) => `<button data-page="${p}" class="${p === state.page ? 'actif' : ''}">${p + 1}</button>`).join('')}</div>`;
}

// ---------- évènements ----------

function bindPage(): void {
    $el('#t-rubriques').querySelectorAll<HTMLButtonElement>('button').forEach((button) =>
        button.addEventListener('click', () => {
            state.section = button.dataset.s!;
            state.page = 0;
            $el('#t-rubriques').querySelectorAll('button').forEach((b) => b.classList.toggle('actif', b === button));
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

    host.querySelectorAll<HTMLElement>('.texte').forEach((box) => {
        const id = box.dataset.id!;
        const save = box.querySelector<HTMLButtonElement>('[data-a="enregistrer"]')!;
        const areas = box.querySelectorAll<HTMLTextAreaElement>('textarea');
        const initial = [...areas].map((a) => a.value);

        areas.forEach((area) =>
            area.addEventListener('input', () => {
                save.disabled = [...areas].every((a, i) => a.value === initial[i]);
            }),
        );
        save.addEventListener('click', () => void saveText(id, box, save));
        box.querySelector('[data-a="origine"]')?.addEventListener('click', () => void resetText(id));
    });
}

async function saveText(id: string, box: HTMLElement, button: HTMLButtonElement): Promise<void> {
    const value = (lang: string) => box.querySelector<HTMLTextAreaElement>(`textarea[data-l="${lang}"]`)!.value;

    button.disabled = true;
    try {
        const result = await api('text', { id, fr: value('fr'), en: value('en') });
        setPatch(id, result.patch);
        toast(result.patch ? `Texte corrigé : v${result.patch.x}.${result.patch.y}` : 'Texte du code rétabli.');
        drawList();
    } catch (error) {
        button.disabled = false;
        toast((error as Error).message, 'erreur');
    }
}

async function resetText(id: string): Promise<void> {
    try {
        const result = await api('text-reset', { id });
        setPatch(id, result.patch);
        toast('Texte du code rétabli.');
        drawList();
    } catch (error) {
        toast((error as Error).message, 'erreur');
    }
}

function setPatch(id: string, patch: Patch | null): void {
    if (patch) {
        patches[id] = patch;
    } else {
        delete patches[id];
    }
}

// ---------- petites aides ----------

const $el = (selector: string): HTMLElement => document.querySelector<HTMLElement>(selector)!;
const $select = (selector: string): HTMLSelectElement => document.querySelector<HTMLSelectElement>(selector)!;
