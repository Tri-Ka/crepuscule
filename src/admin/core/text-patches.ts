// Corrections des textes du code (français + anglais), partagées par la page Textes et les éditeurs qui montrent
// leurs propres textes (répliques d'un héros…).
//
// Chaque texte porte une version « x.y » : x = version du code, y = corrections faites ici. Le jeu montre la plus
// grande : une correction 1.2 s'affiche tant que le code est en 1 ; si le texte est corrigé dans le code (2.0), c'est le
// code qui gagne et la correction passe « dépassée ». Les joueurs voient les corrections à leur prochain chargement.

import { api } from './api.ts';
import { esc, toast, when } from './dom.ts';

/** Texte du code, tel que relevé à la construction du site (dist/textes.json). */
export interface TextEntry {
    id: string;
    file: string;
    line: number;
    ctx: string;
    fr: string;
    en: string;
    /** cadres englobants dans les données (clé, position, attributs, premier argument d'un appel) */
    path?: TextFrame[];
    /** classement calculé par la page Textes */
    where?: { faction: string; group: string; step: string };
}

export interface TextFrame {
    k?: string;
    n?: number;
    a?: Record<string, string>;
    s?: string;
}

/** Correction faite dans l'admin. */
export interface TextPatch {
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

let catalog: TextEntry[] | null = null;
let versions: Record<string, number> = {};
let patches: Record<string, TextPatch> = {};
let useCount: Map<string, number> | null = null;

/** Catalogue des textes du code (chargé une fois) et corrections du serveur (rechargées à chaque appel). */
export async function loadTexts(): Promise<TextEntry[]> {
    const [list, data] = await Promise.all([catalog ?? fetchCatalog(), api('texts')]);
    catalog = list;
    versions = data.versions;
    patches = data.patches;
    useCount = null;
    return catalog;
}

async function fetchCatalog(): Promise<TextEntry[]> {
    const response = await fetch(`textes.json?v=${(globalThis as { CREP_V?: string }).CREP_V ?? ''}`);
    if (!response.ok) {
        throw new Error('Catalogue des textes introuvable (dist/textes.json).');
    }
    return response.json();
}

/** Correction d'un texte, s'il y en a une. */
export const patchOf = (id: string): TextPatch | undefined => patches[id];

/** Nombre d'endroits du code où apparaît exactement ce texte (une correction les change tous). */
function uses(t: TextEntry): number {
    if (!useCount) {
        useCount = new Map();
        for (const entry of catalog ?? []) {
            const key = `${entry.fr}\u0000${entry.en}`;
            useCount.set(key, (useCount.get(key) ?? 0) + 1);
        }
    }
    return useCount.get(`${t.fr}\u0000${t.en}`) ?? 1;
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

/**
 * Bloc d'édition d'un texte : français et anglais, version, bouton Enregistrer (et « Texte du code » s'il est corrigé).
 *
 * @param t      texte du catalogue
 * @param label  repère affiché en tête (ex. « Rubrique · étape ») ; à défaut, le fichier et la ligne seuls
 */
export function textItem(t: TextEntry, label = ''): string {
    const patch = patches[t.id];
    const fr = patch?.active ? patch.fr : t.fr;
    const en = patch?.active ? patch.en : t.en;
    const rows = (text: string) =>
        Math.min(12, Math.max(1, Math.ceil(text.length / 70) + (text.match(/\n/g)?.length ?? 0)));

    return `<div class="texte" data-id="${esc(t.id)}">
        <div class="texte-tete">
            ${label ? `<b class="texte-lieu">${esc(label)}</b>` : ''}
            <code>${esc(t.file)}:${t.line}</code>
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

/**
 * Branche les blocs de texte d'un conteneur : Enregistrer s'allume dès qu'un texte change ; enregistrer ou revenir au
 * texte du code prévient `onChange` (pour redessiner).
 */
export function bindTextItems(host: HTMLElement, onChange: () => void): void {
    host.querySelectorAll<HTMLElement>('.texte[data-id]').forEach((box) => {
        const id = box.dataset.id!;
        const save = box.querySelector<HTMLButtonElement>('[data-a="enregistrer"]')!;
        const areas = box.querySelectorAll<HTMLTextAreaElement>('textarea');
        const initial = [...areas].map((a) => a.value);

        areas.forEach((area) =>
            area.addEventListener('input', () => {
                save.disabled = [...areas].every((a, i) => a.value === initial[i]);
            }),
        );
        save.addEventListener('click', () => void saveText(id, box, save, onChange));
        box.querySelector('[data-a="origine"]')?.addEventListener('click', () => void resetText(id, onChange));
    });
}

async function saveText(id: string, box: HTMLElement, button: HTMLButtonElement, onChange: () => void): Promise<void> {
    const value = (lang: string) => box.querySelector<HTMLTextAreaElement>(`textarea[data-l="${lang}"]`)!.value;

    button.disabled = true;
    try {
        const result = await api('text', { id, fr: value('fr'), en: value('en') });
        setPatch(id, result.patch);
        toast(result.patch ? `Texte corrigé : v${result.patch.x}.${result.patch.y}` : 'Texte du code rétabli.');
        onChange();
    } catch (error) {
        button.disabled = false;
        toast((error as Error).message, 'erreur');
    }
}

async function resetText(id: string, onChange: () => void): Promise<void> {
    try {
        const result = await api('text-reset', { id });
        setPatch(id, result.patch);
        toast('Texte du code rétabli.');
        onChange();
    } catch (error) {
        toast((error as Error).message, 'erreur');
    }
}

function setPatch(id: string, patch: TextPatch | null): void {
    if (patch) {
        patches[id] = patch;
    } else {
        delete patches[id];
    }
}
