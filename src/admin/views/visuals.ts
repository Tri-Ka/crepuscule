// Visuels du jeu : logo, icône du site et de l'application (onglet, écran d'accueil iPhone et Android), icônes du jeu,
// dos neutre des cartes cachées et motifs des emplacements marqués (pièges, bénédictions). Les images
// propres à un peuple (emblème, dos, cadres…) se remplacent dans sa fiche (views/factions.ts), avec les mêmes
// emplacements (visualSlot, bindVisualSlots).
// Chaque visuel peut être remplacé par une image envoyée (recadrée à la taille du jeu) ou rendu à son origine.
// Les joueurs voient le nouveau visuel à leur prochain chargement du jeu.

import {
    backKeyOf,
    DUEL_ORDER,
    duelKeys,
    LOGO_KEY,
    MARK_VISUALS,
    SCREEN_VISUALS,
    SITE_ICON_KEY,
    VISUAL_KINDS,
    visualKindOf,
    visualsState,
} from '../../visuals.ts';
import { GAME_ICON_GROUPS, GAME_ICONS, SITE_ICONS } from '../../game-icons.ts';
import { api } from '../core/api.ts';
import { setVisuals, visualUrl } from '../core/card-data.ts';
import { esc, factionName, modal, toast, view } from '../core/dom.ts';
import { pageHeader, panel, setActive } from '../core/layout.ts';

/** Affiche la page des visuels. */
export async function visuals(): Promise<void> {
    setActive('visuels', [['Visuels']]);

    view().innerHTML = `
        ${pageHeader('Visuels', 'Logo, icônes, dos neutre et emplacements marqués. Les emblèmes, dos et cadres d’un peuple se remplacent dans sa fiche (page <a href="#peuples">Peuples</a>). Les joueurs voient un changement à leur prochain chargement.')}
        ${panel(
            'Logo et icône du site',
            `<div class="grille-visuels">${tile('Logo du jeu', LOGO_KEY)}${tile('Icône du site et de l’application', SITE_ICON_KEY)}</div>`,
            {
                help: 'Logo : accueil, écran de chargement, bandeau, page de connexion (PNG transparent conseillé). Icône : une image carrée d’au moins 512 px ; l’admin en tire l’onglet du navigateur (32 px), l’écran d’accueil iPhone (180 px) et Android (192 et 512 px, plus une version « adaptative » sur fond violet nuit).',
            },
        )}
        ${panel(
            'Fonds et écrans',
            `<div class="grille-visuels grille-fonds">${Object.keys(SCREEN_VISUALS)
                .map((key) => tile('', key))
                .join('')}</div>`,
            {
                help: 'Chaque fond existe en deux formats : téléphone (portrait) et ordinateur (paysage). L’image est recadrée au centre ; garde le sujet au milieu.',
            },
        )}
        ${panel('Décors de combat', duelPanel(), {
            help: 'Chaque affrontement (peuple contre peuple) a son décor de jour et de nuit, sur téléphone et sur ordinateur. Le peuple de gauche est à gauche de l’image ; le jeu la retourne quand le joueur est l’autre peuple. Les plateaux de jour et de nuit ci-dessus servent quand un affrontement n’a pas de décor (peuples créés dans l’admin).',
        })}
        ${GAME_ICON_GROUPS.map((group) =>
            panel(
                `Icônes · ${group.label}`,
                `<div class="grille-visuels grille-icones">${Object.keys(group.icons)
                    .map((key) => tile('', key))
                    .join('')}</div>`,
                { help: 'PNG transparent, carré (256 × 256 conseillé) : l’icône est montrée en entier, sans rognage.' },
            ),
        ).join('')}
        ${panel('Dos neutre', `<div class="grille-visuels">${tile('', backKeyOf())}</div>`, { help: 'Dos des cartes dont le peuple est caché (main adverse inconnue, pioche).' })}
        ${panel(
            'Emplacements marqués',
            `<div class="grille-visuels">${Object.keys(MARK_VISUALS)
                .map((key) => tile(MARK_VISUALS[key], key))
                .join('')}</div>`,
            {
                help: 'Motif posé sur un emplacement piégé ou béni : PNG à fond transparent, petits objets éparpillés sur toute la surface (affiché en entier, sans rognage).',
            },
        )}`;

    bindVisualSlots(visuals);
    bindDuelPanel();
}

// ---------- décors de combat ----------

/** Affrontement montré (gardé entre deux visites) : les deux peuples, dans l'ordre des noms de fichiers. */
const duel = { a: DUEL_ORDER[0], b: DUEL_ORDER[1] };

/** Deux menus (peuple de gauche, peuple de droite) et les quatre décors de l'affrontement. */
function duelPanel(): string {
    const menu = (id: string, value: string) =>
        `<select id="${id}">${DUEL_ORDER.map(
            (f) => `<option value="${f}" ${f === value ? 'selected' : ''}>${esc(factionName(f))}</option>`,
        ).join('')}</select>`;

    return `<div class="filtres duel-choix">${menu('duel-a', duel.a)}<span class="doux">contre</span>${menu('duel-b', duel.b)}</div>
        <div class="grille-visuels grille-fonds" id="duel-decors">${duelTiles()}</div>`;
}

/** Les quatre décors de l'affrontement choisi : jour et nuit, téléphone et ordinateur. */
function duelTiles(): string {
    const phone = duelKeys(duel.a, duel.b, false);
    const desk = duelKeys(duel.a, duel.b, true);
    const name = `${factionName(duel.a)} contre ${factionName(duel.b)}`;

    return [
        [phone.day, 'Jour · téléphone'],
        [phone.night, 'Nuit · téléphone'],
        [desk.day, 'Jour · ordinateur'],
        [desk.night, 'Nuit · ordinateur'],
    ]
        .map(([key, label]) => `<div class="tuile-visuel">${visualSlot(key, `${name} · ${label}`)}</div>`)
        .join('');
}

/** Changer de peuple redessine les quatre décors (et rebranche leurs boutons). */
function bindDuelPanel(): void {
    for (const [id, side] of [
        ['#duel-a', 'a'],
        ['#duel-b', 'b'],
    ] as const) {
        document.querySelector<HTMLSelectElement>(id)!.addEventListener('change', (event) => {
            duel[side] = (event.target as HTMLSelectElement).value;
            const host = document.querySelector<HTMLElement>('#duel-decors')!;
            host.innerHTML = duelTiles();
            bindVisualSlots(visuals, host);
        });
    }
}

/** Tuile titrée autour d'un visuel. */
function tile(title: string, key: string): string {
    return `<div class="tuile-visuel">
        ${title ? `<h3>${esc(title)}</h3>` : ''}
        <div class="visuels-paire">${visualSlot(key)}</div>
    </div>`;
}

// ---------- emplacement d'un visuel (réutilisé par la fiche d'un peuple) ----------

/** Noms lisibles donnés aux visuels affichés (clé → nom), pour les fenêtres de confirmation. */
const LABELS = new Map<string, string>();

/**
 * Un visuel : image actuelle, sorte, état, boutons « Remplacer… » / « Origine ».
 *
 * @param key    clé de l'image du jeu (ex. dos_orcs)
 * @param label  nom affiché (par défaut : la sorte de visuel)
 * @param hasOrigin  le jeu a sa propre image (faux pour un peuple créé : rien à rétablir, juste « Retirer »)
 */
export function visualSlot(key: string, label?: string, hasOrigin = true): string {
    const sort = visualKindOf(key)!;
    const kind = VISUAL_KINDS[sort];
    const custom = Boolean(visualsState()[key]);
    LABELS.set(key, label ?? (MARK_VISUALS[key] || GAME_ICONS[key] || SCREEN_VISUALS[key]?.label || kind.label));
    const image =
        custom || hasOrigin
            ? `<img alt="" src="${esc(previewUrl(key))}">`
            : '<span class="visuel-manque">à fournir</span>';

    return `<figure class="visuel ${sort}">
        <div class="visuel-image">${image}</div>
        <figcaption>
            <b>${esc(LABELS.get(key)!)}</b>
            ${visualControls(key, LABELS.get(key)!, hasOrigin)}
        </figcaption>
    </figure>`;
}

/** Adresse de l'aperçu d'un visuel (l'icône du site d'origine n'existe qu'en PNG). */
function previewUrl(key: string): string {
    return key === SITE_ICON_KEY && !visualsState()[key] ? 'art/favicon-512.png' : visualUrl(key);
}

/** Visuels montrés en entier dans leur cadre (logo, icônes) au lieu d'être recadrés au centre. */
const isContained = (key: string): boolean => ['icone', 'logo', 'icone_site', 'trophee'].includes(visualKindOf(key)!);

/**
 * État et boutons d'un visuel, sans son image (« D’origine · 360 × 494 », « Remplacer… », « Origine »).
 *
 * @param key        clé de l'image du jeu
 * @param label      nom affiché dans les fenêtres de confirmation
 * @param hasOrigin  le jeu a sa propre image (sinon : « Envoyer… » / « Retirer »)
 */
export function visualControls(key: string, label: string, hasOrigin = true): string {
    const kind = VISUAL_KINDS[visualKindOf(key)!];
    const custom = Boolean(visualsState()[key]);
    LABELS.set(key, label);

    return `<span class="doux petit">${custom ? 'Remplacé' : hasOrigin ? 'D’origine' : 'Manquant'} · ${kind.width} × ${kind.height}</span>
        <span class="boutons">
            <button class="btn petit" data-remplacer="${esc(key)}">${custom || hasOrigin ? 'Remplacer…' : 'Envoyer…'}</button>
            ${custom ? `<button class="btn petit" data-origine="${esc(key)}">${hasOrigin ? 'Origine' : 'Retirer'}</button>` : ''}
        </span>`;
}

/**
 * Branche les boutons des visuels affichés.
 *
 * @param refresh  redessine la page après un envoi ou un retrait
 * @param root     partie de la page où chercher les boutons (toute la page par défaut)
 */
export function bindVisualSlots(refresh: () => Promise<void>, root: ParentNode = document): void {
    markMissing(root);
    root.querySelectorAll<HTMLElement>('[data-remplacer]').forEach((button) =>
        button.addEventListener('click', async () => {
            const file = await pickImage();
            if (file) await confirmUpload(button.dataset.remplacer!, file, refresh);
        }),
    );
    root.querySelectorAll<HTMLElement>('[data-origine]').forEach((button) =>
        button.addEventListener('click', () => confirmReset(button.dataset.origine!, refresh)),
    );
}

/**
 * Signale en rouge les visuels introuvables : image qui ne se charge pas (fichier absent du jeu) ou visuel d'un peuple
 * créé encore à fournir.
 */
function markMissing(root: ParentNode): void {
    root.querySelectorAll<HTMLElement>('.visuel-manque').forEach((hole) =>
        hole.closest('.visuel')?.classList.add('absent'),
    );
    root.querySelectorAll<HTMLImageElement>('.visuel-image img').forEach((img) => {
        const flag = () => {
            const figure = img.closest('.visuel');
            if (!figure) return;
            figure.classList.add('absent');
            const status = figure.querySelector('figcaption .doux');
            if (status) status.textContent = status.textContent!.replace('D’origine', 'Manquant');
            img.replaceWith(
                Object.assign(document.createElement('span'), { className: 'visuel-manque', textContent: 'manquant' }),
            );
        };
        if (img.complete && img.naturalWidth === 0 && img.src) flag();
        else img.addEventListener('error', flag, { once: true });
    });
}

/** Demande une image au navigateur (null : rien choisi). */
function pickImage(): Promise<File | null> {
    return new Promise((resolve) => {
        const picker = document.createElement('input');
        picker.type = 'file';
        picker.accept = 'image/png,image/jpeg,image/webp';
        picker.addEventListener('change', () => resolve(picker.files?.[0] ?? null));
        picker.click();
    });
}

/** Image choisie : recadrée à la taille du jeu, montrée, envoyée après confirmation. */
async function confirmUpload(key: string, file: File, refresh: () => Promise<void>): Promise<void> {
    const kind = VISUAL_KINDS[visualKindOf(key)!];
    const label = LABELS.get(key) ?? key;

    try {
        const contain = isContained(key);
        const image = await fitImage(file, kind.width, kind.height, contain);
        const icons = key === SITE_ICON_KEY ? await siteIcons(file) : undefined;
        const current = `<figure><img alt="" src="${esc(previewUrl(key))}"><figcaption>Actuel</figcaption></figure>`;

        modal({
            title: `Remplacer : ${label}`,
            intro: `<div class="visuel-comparaison">
                    ${current}
                    <figure><img alt="" src="${image}"><figcaption>Nouveau (${kind.width} × ${kind.height})</figcaption></figure>
                </div>
                <p class="doux petit">${contain ? 'L’image est montrée en entier, sur fond transparent.' : 'L’image est recadrée au centre pour garder les proportions du jeu.'}</p>`,
            confirm: 'Envoyer',
            onSubmit: async () => {
                const result = await api('visual', { key, image, icons });
                setVisuals(result.visuals);
                toast(`${label} : image envoyée.`);
                await refresh();
            },
        });
    } catch (error) {
        toast((error as Error).message, 'erreur');
    }
}

function confirmReset(key: string, refresh: () => Promise<void>): void {
    const label = LABELS.get(key) ?? key;
    modal({
        title: `Retirer l’image envoyée : ${label}`,
        intro: 'L’image envoyée sera supprimée ; le jeu reprend la sienne s’il en a une.',
        confirm: 'Retirer',
        onSubmit: async () => {
            const result = await api('visual-reset', { key });
            setVisuals(result.visuals);
            toast(`${label} : image envoyée retirée.`);
            await refresh();
        },
    });
}

// ---------- préparation de l'image ----------

/**
 * Lit l'image choisie et la recadre au centre à la taille du jeu (WebP, transparence gardée).
 *
 * @param file
 * @param width   largeur voulue
 * @param height  hauteur voulue
 * @param contain image montrée en entier (bandes transparentes) au lieu d'être recadrée au centre
 * @returns adresse « data: » de l'image WebP
 */
export async function fitImage(file: File, width: number, height: number, contain = false): Promise<string> {
    const canvas = drawFitted(await readImage(file), width, height, contain);
    const data = canvas.toDataURL('image/webp', 0.9);
    if (!data.startsWith('data:image/webp')) {
        throw new Error('Ce navigateur ne sait pas produire de WebP.');
    }

    return data;
}

/**
 * Dessine l'image à la taille voulue : recadrée au centre (cover) ou montrée en entier (contain), sur un fond
 * transparent ou de la couleur `background`, l'image occupant la part `inset` du cadre.
 */
function drawFitted(
    image: HTMLImageElement,
    width: number,
    height: number,
    contain: boolean,
    background = '',
    inset = 1,
): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d')!;
    context.imageSmoothingQuality = 'high';
    if (background) {
        context.fillStyle = background;
        context.fillRect(0, 0, width, height);
    }

    const pick = contain ? Math.min : Math.max;
    const scale = pick((width * inset) / image.naturalWidth, (height * inset) / image.naturalHeight);
    const w = image.naturalWidth * scale,
        h = image.naturalHeight * scale;
    context.drawImage(image, (width - w) / 2, (height - h) / 2, w, h);

    return canvas;
}

/** Fond de l'icône « adaptative » d'Android (comme celle fabriquée par build-web.mjs). */
const MASKABLE_BACKGROUND = '#1d1238';
/** Part de l'icône adaptative occupée par l'image : Android découpe les bords (rond, carré arrondi). */
const MASKABLE_INSET = 350 / 512;

/** Déclinaisons PNG de l'icône du site (onglet, iPhone, Android) : nom du fichier → adresse « data: ». */
async function siteIcons(file: File): Promise<Record<string, string>> {
    const image = await readImage(file);
    return Object.fromEntries(
        Object.entries(SITE_ICONS).map(([name, size]) => {
            const canvas = name.includes('maskable')
                ? drawFitted(image, size, size, true, MASKABLE_BACKGROUND, MASKABLE_INSET)
                : drawFitted(image, size, size, true);
            return [name, canvas.toDataURL('image/png')];
        }),
    );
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
