// Visuels du jeu : emblème de chaque peuple, dos de carte (par peuple, et le dos neutre des cartes cachées) et motifs
// des emplacements marqués (pièges, bénédictions).
// Chaque visuel peut être remplacé par une image envoyée (recadrée à la taille du jeu) ou rendu à son origine.
// Les joueurs voient le nouveau visuel à leur prochain chargement du jeu.

import { FACTION_IDS } from '../../factions.ts';
import { backKeyOf, emblemKey, MARK_VISUALS, VISUAL_KEYS, VISUAL_KINDS, visualsState } from '../../visuals.ts';
import { api } from '../core/api.ts';
import { setVisuals, visualUrl } from '../core/card-data.ts';
import { esc, factionName, modal, toast, view } from '../core/dom.ts';
import { pageHeader, panel, setActive } from '../core/layout.ts';

/** Affiche la page des visuels. */
export async function visuals(): Promise<void> {
    setActive('visuels', [['Visuels']]);

    view().innerHTML = `
        ${pageHeader('Visuels', 'Emblèmes des peuples et dos de carte. Une image envoyée remplace celle du jeu pour tous les joueurs, à leur prochain chargement.')}
        <input type="file" id="visuel-fichier" accept="image/png,image/jpeg,image/webp" hidden>
        ${panel('Peuples', `<div class="grille-visuels">${FACTION_IDS.map(factionTile).join('')}</div>`)}
        ${panel('Dos neutre', `<div class="grille-visuels">${neutralTile()}</div>`, { help: 'Dos des cartes dont le peuple est caché (main adverse inconnue, pioche).' })}
        ${panel('Emplacements marqués', `<div class="grille-visuels">${Object.keys(MARK_VISUALS).map(markTile).join('')}</div>`, { help: 'Motif posé sur un emplacement piégé ou béni : PNG à fond transparent, petits objets éparpillés sur toute la surface (affiché en entier, sans rognage).' })}`;

    bind();
}

// ---------- tuiles ----------

function factionTile(faction: string): string {
    return `<div class="tuile-visuel">
        <h3>${esc(factionName(faction))}</h3>
        <div class="visuels-paire">
            ${slot(emblemKey(faction))}
            ${slot(backKeyOf(faction))}
        </div>
    </div>`;
}

function neutralTile(): string {
    return `<div class="tuile-visuel"><div class="visuels-paire">${slot(backKeyOf())}</div></div>`;
}

/** Motif d'un emplacement marqué, sous son nom (« Piège à dégâts »…). */
function markTile(key: string): string {
    return `<div class="tuile-visuel">
        <h3>${esc(MARK_VISUALS[key])}</h3>
        <div class="visuels-paire">${slot(key)}</div>
    </div>`;
}

/** Un visuel : image actuelle, sorte, état, boutons. */
function slot(key: string): string {
    const kind = VISUAL_KINDS[VISUAL_KEYS[key]];
    const custom = Boolean(visualsState()[key]);

    return `<figure class="visuel ${VISUAL_KEYS[key]}">
        <div class="visuel-image"><img alt="" src="${esc(visualUrl(key))}"></div>
        <figcaption>
            <b>${esc(kind.label)}</b>
            <span class="doux petit">${custom ? 'Remplacé' : 'D’origine'} · ${kind.width} × ${kind.height}</span>
            <span class="boutons">
                <button class="btn petit" data-remplacer="${esc(key)}">Remplacer…</button>
                ${custom ? `<button class="btn petit" data-origine="${esc(key)}">Origine</button>` : ''}
            </span>
        </figcaption>
    </figure>`;
}

// ---------- actions ----------

/** Visuel en cours de remplacement (en attendant le choix du fichier). */
let pendingKey = '';

function bind(): void {
    const input = document.querySelector<HTMLInputElement>('#visuel-fichier')!;

    document.querySelectorAll<HTMLElement>('[data-remplacer]').forEach((button) =>
        button.addEventListener('click', () => {
            pendingKey = button.dataset.remplacer!;
            input.click();
        }),
    );
    input.addEventListener('change', () => {
        const file = input.files?.[0];
        input.value = '';
        if (file && pendingKey) {
            void confirmUpload(pendingKey, file);
        }
    });
    document.querySelectorAll<HTMLElement>('[data-origine]').forEach((button) =>
        button.addEventListener('click', () => confirmReset(button.dataset.origine!)),
    );
}

/** Image choisie : recadrée à la taille du jeu, montrée, envoyée après confirmation. */
async function confirmUpload(key: string, file: File): Promise<void> {
    const kind = VISUAL_KINDS[VISUAL_KEYS[key]];

    try {
        const image = await fitImage(file, kind.width, kind.height);

        modal({
            title: `Remplacer : ${label(key)}`,
            intro: `<div class="visuel-comparaison">
                    <figure><img alt="" src="${esc(visualUrl(key))}"><figcaption>Actuel</figcaption></figure>
                    <figure><img alt="" src="${image}"><figcaption>Nouveau (${kind.width} × ${kind.height})</figcaption></figure>
                </div>
                <p class="doux petit">L’image est recadrée au centre pour garder les proportions du jeu.</p>`,
            confirm: 'Envoyer',
            onSubmit: async () => {
                const result = await api('visual', { key, image });
                setVisuals(result.visuals);
                toast(`${label(key)} remplacé.`);
                await visuals();
            },
        });
    } catch (error) {
        toast((error as Error).message, 'erreur');
    }
}

function confirmReset(key: string): void {
    modal({
        title: `Image d’origine : ${label(key)}`,
        intro: 'L’image envoyée sera supprimée ; le jeu reprend la sienne.',
        confirm: 'Rétablir',
        onSubmit: async () => {
            const result = await api('visual-reset', { key });
            setVisuals(result.visuals);
            toast(`${label(key)} : image d’origine.`);
            await visuals();
        },
    });
}

/** Nom lisible d'un visuel (« Emblème · Orcs », « Dos de carte neutre », « Piège à dégâts »). */
function label(key: string): string {
    if (MARK_VISUALS[key]) {
        return MARK_VISUALS[key];
    }
    const kind = VISUAL_KINDS[VISUAL_KEYS[key]].label;
    const faction = FACTION_IDS.find((f) => key === emblemKey(f) || key === backKeyOf(f));

    return faction ? `${kind} · ${factionName(faction)}` : `${kind} neutre`;
}

// ---------- préparation de l'image ----------

/**
 * Lit l'image choisie et la recadre au centre à la taille du jeu (WebP, transparence gardée).
 *
 * @param file
 * @param width   largeur voulue
 * @param height  hauteur voulue
 * @returns adresse « data: » de l'image WebP
 */
async function fitImage(file: File, width: number, height: number): Promise<string> {
    const image = await readImage(file);
    const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
    const sw = width / scale,
        sh = height / scale;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext('2d')!;
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, (image.naturalWidth - sw) / 2, (image.naturalHeight - sh) / 2, sw, sh, 0, 0, width, height);

    const data = canvas.toDataURL('image/webp', 0.9);
    if (!data.startsWith('data:image/webp')) {
        throw new Error('Ce navigateur ne sait pas produire de WebP.');
    }

    return data;
}

function readImage(file: File): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const image = new Image();

        image.onload = () => {
            URL.revokeObjectURL(url);
            resolve(image);
        };
        image.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error('Image illisible.'));
        };
        image.src = url;
    });
}
