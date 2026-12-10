// Réglage des emplacements dans les cadres d'un peuple (fiche du peuple, panneau « Cadres ») : fenêtre de
// l'illustration, bandeau du nom et encart du texte, posés sur l'image du cadre. Chaque zone se déplace à la souris
// (ses bords aussi) ou se règle au dixième près dans les champs. Les valeurs sont en % de l'image du cadre
// (src/frame-data.ts) ; les joueurs voient le changement à leur prochain chargement du jeu.

import { CARDS_OF } from '../../cards/index.ts';
import { rarityOf } from '../../cards/rarity.ts';
import { FACTION } from '../../factions.ts';
import { customFontName, factionDataOf } from '../../faction-data.ts';
import {
    BAND_SIDES,
    frameKeysOf,
    frameLayoutOf,
    frameLayoutState,
    isPlateFrame,
    type FrameBand,
    type FrameLayout,
} from '../../frame-data.ts';
import type { Card, Faction } from '../../types.ts';
import { visualsState } from '../../visuals.ts';
import { api } from '../core/api.ts';
import { artUrl, loadOverrides, visualUrl } from '../core/card-data.ts';
import { $, $$, esc, modal, toast } from '../core/dom.ts';
import { bindVisualSlots, visualControls } from './visuals.ts';

/** Zones réglables d'un cadre. */
type Zone = 'win' | 'name' | 'text';

/** Bord saisi à la souris (n, s, e, w) ou zone entière (move). */
type Grip = 'move' | 'n' | 's' | 'e' | 'w';

const ZONE_LABELS: Record<Zone, string> = { win: 'Illustration', name: 'Nom', text: 'Texte' };

/** Peuple et cadre affichés, et réglages en cours (non enregistrés) par cadre. */
let faction: Faction = 'humains';
let current = '';
const drafts = new Map<string, FrameLayout>();
let redraw: () => Promise<void> = async () => {};

/**
 * HTML du panneau des cadres d'un peuple.
 *
 * @param id  peuple
 */
export function framesPanel(id: Faction): string {
    if (faction !== id) {
        drafts.clear();
        current = '';
    }
    faction = id;
    const keys = frameKeysOf(FACTION[id].prefix);
    current ||= keys[0].key;

    const chips = keys
        .map(
            ({ key, label }) =>
                `<button class="puce ${key === current ? 'actif' : ''}" data-cadre="${esc(key)}">${esc(label)}${
                    frameLayoutState()[key] ? ' •' : ''
                }</button>`,
        )
        .join('');

    return `<div class="cadres-puces">${chips}</div>
        <div class="cadre-reglage">
            <div class="cadre-scene" id="cadre-scene">${scene()}</div>
            <div id="cadre-champs">${fields()}</div>
            <figure class="cadre-exemple-bloc"><div class="cadre-exemple" id="cadre-exemple"></div>
                <figcaption class="doux petit" id="cadre-exemple-nom"></figcaption></figure>
        </div>`;
}

/**
 * Branche le panneau des cadres.
 *
 * @param refresh  redessine la fiche du peuple (après un enregistrement)
 */
export function bindFramesPanel(refresh: () => Promise<void>): void {
    redraw = refresh;
    $$<HTMLButtonElement>('[data-cadre]').forEach((b) =>
        b.addEventListener('click', () => {
            current = b.dataset.cadre!;
            $$('[data-cadre]').forEach((x) => x.classList.toggle('actif', x === b));
            update();
        }),
    );
    bindScene();
    bindFields();
    drawExample();
}

// ---------- réglage en cours ----------

/** Réglage affiché du cadre courant (brouillon, sinon celui du jeu). */
function layout(): FrameLayout {
    if (!drafts.has(current)) drafts.set(current, frameLayoutOf(current));
    return drafts.get(current)!;
}

/** Le cadre courant a-t-il des changements pas encore enregistrés ? */
function dirty(): boolean {
    const saved = frameLayoutOf(current);
    const { updatedAt, by, ...now } = layout();
    const { updatedAt: _u, by: _b, ...before } = saved;
    return JSON.stringify(now) !== JSON.stringify(before);
}

/** Nom lisible du cadre courant (« créature rare »). */
const frameLabel = (): string =>
    (frameKeysOf(FACTION[faction].prefix).find((f) => f.key === current)?.label ?? current).toLowerCase();

/** Zones du cadre courant (pas de texte sur le plateau). */
const zones = (): Zone[] => (isPlateFrame(current) ? ['win', 'name'] : ['win', 'name', 'text']);

/** Redessine la scène et les champs après un changement. */
function update(): void {
    $('#cadre-scene').innerHTML = scene();
    $('#cadre-champs').innerHTML = fields();
    bindScene();
    bindFields();
    drawExample();
}

// ---------- scène : image du cadre et zones ----------

/** Bords gauche et droit d'une bande (réglés, sinon la largeur où le jeu écrit d'habitude : 11 % à 89 %). */
const sidesOf = (band: FrameBand): { left: number; right: number } => ({
    left: band.left ?? BAND_SIDES.left,
    right: band.right ?? BAND_SIDES.right,
});

/** Rectangle d'une zone, en % du cadre. */
function rectOf(zone: Zone): { left: number; top: number; width: number; height: number } {
    const l = layout();
    if (zone === 'win') return l.win;
    const band = (zone === 'name' ? l.name : l.text)!;
    const { left, right } = sidesOf(band);
    return { left, top: band.top, width: right - left, height: band.bottom - band.top };
}

function scene(): string {
    const hasImage = Boolean(visualsState()[current]) || !FACTION[faction].created;
    const d = factionDataOf(faction);
    const font = d.fontFile ? customFontName(faction) : d.font;
    const sample: Record<Zone, string> = {
        win: '',
        name: `<span style="font-family:'${esc(font)}'">Nom de la carte</span>`,
        text: '<span>Raid. En arrivant : inflige 2 dégâts à une créature.</span>',
    };

    const boxes = zones()
        .map((zone) => {
            const r = rectOf(zone);
            const grips = ['n', 's', 'e', 'w'];
            return `<div class="zone zone-${zone}" data-zone="${zone}" style="left:${r.left}%;top:${r.top}%;width:${r.width}%;height:${r.height}%">
                <em>${ZONE_LABELS[zone]}</em>${sample[zone]}
                ${grips.map((g) => `<i class="poignee ${g}" data-grip="${g}"></i>`).join('')}
            </div>`;
        })
        .join('');

    const image = hasImage
        ? `<img alt="" src="${esc(visualUrl(current))}" draggable="false">`
        : '<div class="cadre-absent">Image du cadre pas encore envoyée (panneau Visuels)</div>';

    return `${image}${boxes}`;
}

/** Déplacement à la souris : la zone entière, ou un de ses bords. */
function bindScene(): void {
    const stage = $('#cadre-scene');
    $$<HTMLElement>('[data-zone]', stage).forEach((box) =>
        box.addEventListener('pointerdown', (event) => {
            const zone = box.dataset.zone as Zone;
            const grip = ((event.target as HTMLElement).dataset.grip ?? 'move') as Grip;
            const start = { x: event.clientX, y: event.clientY, layout: structuredClone(layout()) };
            const size = stage.getBoundingClientRect();
            box.setPointerCapture(event.pointerId);
            event.preventDefault();

            const move = (e: PointerEvent) => {
                const dx = ((e.clientX - start.x) / size.width) * 100;
                const dy = ((e.clientY - start.y) / size.height) * 100;
                drag(zone, grip, start.layout, dx, dy);
                placeBoxes();
                placeExample();
                $('#cadre-champs').innerHTML = fields();
                bindFields();
            };
            const stop = () => {
                box.removeEventListener('pointermove', move);
                box.removeEventListener('pointerup', stop);
            };
            box.addEventListener('pointermove', move);
            box.addEventListener('pointerup', stop);
        }),
    );
}

/** Repositionne les zones sans redessiner la scène (pendant un déplacement). */
function placeBoxes(): void {
    for (const zone of zones()) {
        const box = $(`[data-zone="${zone}"]`);
        const r = rectOf(zone);
        Object.assign(box.style, {
            left: `${r.left}%`,
            top: `${r.top}%`,
            width: `${r.width}%`,
            height: `${r.height}%`,
        });
    }
}

const round = (n: number): number => Math.round(n * 10) / 10;
const clamp = (n: number, min: number, max: number): number => Math.min(max, Math.max(min, n));

/**
 * Applique un déplacement (dx, dy en % du cadre) à une zone, depuis son état au début du geste.
 */
function drag(zone: Zone, grip: Grip, from: FrameLayout, dx: number, dy: number): void {
    const l = layout();
    if (zone === 'win') {
        const w = { ...from.win };
        if (grip === 'move') {
            w.left = clamp(w.left + dx, 0, 100 - w.width);
            w.top = clamp(w.top + dy, 0, 100 - w.height);
        }
        if (grip === 'n') {
            const top = clamp(w.top + dy, 0, w.top + w.height - 5);
            w.height += w.top - top;
            w.top = top;
        }
        if (grip === 's') w.height = clamp(w.height + dy, 5, 100 - w.top);
        if (grip === 'w') {
            const left = clamp(w.left + dx, 0, w.left + w.width - 5);
            w.width += w.left - left;
            w.left = left;
        }
        if (grip === 'e') w.width = clamp(w.width + dx, 5, 100 - w.left);
        l.win = { left: round(w.left), top: round(w.top), width: round(w.width), height: round(w.height) };
        return;
    }

    const band: FrameBand = { ...(zone === 'name' ? from.name : from.text!) };
    const sides = sidesOf(band);
    if (grip === 'move') {
        const h = band.bottom - band.top;
        band.top = clamp(band.top + dy, 0, 100 - h);
        band.bottom = band.top + h;
    }
    if (grip === 'n') band.top = clamp(band.top + dy, 0, band.bottom - 2);
    if (grip === 's') band.bottom = clamp(band.bottom + dy, band.top + 2, 100);
    // bords gauche / droit : tirer l'un les règle tous les deux (la bande n'est plus centrée d'office)
    if (grip === 'w') sides.left = clamp(sides.left + dx, 0, sides.right - 10);
    if (grip === 'e') sides.right = clamp(sides.right + dx, sides.left + 10, 100);
    if (grip === 'move' && band.left !== undefined) {
        const wd = sides.right - sides.left;
        sides.left = clamp(sides.left + dx, 0, 100 - wd);
        sides.right = sides.left + wd;
    }
    const widened = grip === 'w' || grip === 'e' || band.left !== undefined;
    const out: FrameBand = {
        top: round(band.top),
        bottom: round(band.bottom),
        ...(widened ? { left: round(sides.left), right: round(sides.right) } : {}),
    };
    if (zone === 'name') l.name = out;
    else l.text = out;
}

// ---------- exemple : une vraie carte du peuple dans ce cadre ----------

/** Carte du peuple qui va dans le cadre courant (même type, même rareté si possible). */
function exampleCard(): Card | undefined {
    const cards = CARDS_OF[faction] ?? [];
    const spell = current.includes('_sort');
    const rarity = current.endsWith('_leg') ? 'legendaire' : current.endsWith('_rare') ? 'rare' : 'commune';
    const kind = (c: Card) => isPlateFrame(current) || (c.kind === 'spell') === spell;
    return (
        cards.find((c) => kind(c) && rarityOf(c.id) === rarity && c.text.length > 30) ??
        cards.find((c) => kind(c) && rarityOf(c.id) === rarity) ??
        cards.find(kind) ??
        cards[0]
    );
}

/** Dessine l'exemple : illustration dans sa fenêtre, cadre par-dessus, nom et texte dans leurs bandes. */
function drawExample(): void {
    const host = document.querySelector<HTMLElement>('#cadre-exemple');
    if (!host) return;
    const card = exampleCard();
    const d = factionDataOf(faction);
    const font = d.fontFile ? customFontName(faction) : d.font;
    $('#cadre-exemple-nom').textContent = card
        ? `Exemple : ${card.name}`
        : 'Aucune carte dans ce peuple pour l’exemple.';
    const lines = card ? card.text.split('\n').filter(Boolean) : [];
    const kinds = card?.kind === 'creature' ? card.tags.join(' · ') : 'Sort';

    host.innerHTML = `
        ${card ? `<img class="ex-art" alt="" src="${esc(artUrl(card.id))}" onerror="this.style.visibility='hidden'">` : ''}
        <img class="ex-cadre" alt="" src="${esc(visualUrl(current))}" onerror="this.style.visibility='hidden'">
        <div class="ex-nom" style="font-family:'${esc(font)}'"><span>${esc(card?.name ?? 'Nom de la carte')}</span></div>
        ${
            isPlateFrame(current)
                ? ''
                : `<div class="ex-texte"><div><small>${esc(kinds)}</small>${lines.map((l) => `<p>${esc(l)}</p>`).join('')}</div></div>`
        }`;
    const frame = host.querySelector<HTMLImageElement>('.ex-cadre')!;
    // proportions du cadre (les cadres de sort sont moins hauts que ceux de créature)
    frame.addEventListener('load', () => {
        host.style.aspectRatio = `${frame.naturalWidth} / ${frame.naturalHeight}`;
        placeExample();
    });
    // la police du peuple arrive parfois après le premier calcul : on remesure le nom une fois qu'elle est là
    void document.fonts.load(`700 20px "${font}"`).then(placeExample);
    placeExample();
}

/** Place les éléments de l'exemple selon le réglage en cours, et ajuste la taille des textes à leur bande. */
function placeExample(): void {
    const host = document.querySelector<HTMLElement>('#cadre-exemple');
    if (!host) return;
    const l = layout();
    const set = (sel: string, r: { left: number; top: number; width: number; height: number }) => {
        const el = host.querySelector<HTMLElement>(sel);
        if (el)
            Object.assign(el.style, {
                left: `${r.left}%`,
                top: `${r.top}%`,
                width: `${r.width}%`,
                height: `${r.height}%`,
            });
        return el;
    };
    set('.ex-art', l.win);
    const name = set('.ex-nom', rectOf('name'));
    const text = l.text ? set('.ex-texte', rectOf('text')) : null;
    // le nom peut remplir son bandeau comme dans le jeu (boîte du texte ≈ hauteur des lettres)
    if (name) fit(name, 1.1, 1.12);
    if (text) fit(text, 0.16);
}

/**
 * Plus grande police qui tient dans la boîte (en partant d'une fraction de sa hauteur).
 *
 * @param box    boîte à remplir
 * @param start  taille de départ, en fraction de la hauteur de la boîte
 * @param tall   hauteur permise du contenu, en fraction de celle de la boîte
 */
function fit(box: HTMLElement, start: number, tall = 0.96): void {
    // le contenu est mesuré lui-même : centré, il déborde des deux côtés sans agrandir la boîte
    const inner = box.firstElementChild as HTMLElement | null;
    const tooBig = () =>
        inner
            ? inner.offsetWidth > box.clientWidth * 0.9 || inner.offsetHeight > box.clientHeight * tall
            : box.scrollHeight > box.clientHeight + 1;
    let size = Math.max(6, box.clientHeight * start);
    box.style.fontSize = `${size}px`;
    while (size > 6 && tooBig()) {
        size -= 0.5;
        box.style.fontSize = `${size}px`;
    }
}

// ---------- champs ----------

/** Champ numérique d'une valeur (chemin pointé dans le réglage, ex. win.left). */
function num(path: string, label: string, value: number): string {
    return `<label class="champ-num"><span>${esc(label)}</span>
        <input type="number" step="0.1" min="0" max="100" data-v="${path}" value="${value}"></label>`;
}

function fields(): string {
    const l = layout();
    const saved = Boolean(frameLayoutState()[current]);
    // une bande : haut, bas, puis gauche et droite (montrés à la largeur habituelle tant qu'ils ne sont pas réglés)
    const bandFields = (zone: 'name' | 'text', band: FrameBand) => {
        const { left, right } = sidesOf(band);
        return `${num(`${zone}.top`, 'Haut', band.top)}${num(`${zone}.bottom`, 'Bas', band.bottom)}
            ${num(`${zone}.left`, 'Gauche', left)}${num(`${zone}.right`, 'Droite', right)}`;
    };
    const text = l.text ? `<fieldset><legend>Texte</legend>${bandFields('text', l.text)}</fieldset>` : '';

    return `<div class="cadre-valeurs">
            <fieldset><legend>Illustration</legend>
                ${num('win.left', 'Gauche', l.win.left)}${num('win.top', 'Haut', l.win.top)}
                ${num('win.width', 'Largeur', l.win.width)}${num('win.height', 'Hauteur', l.win.height)}
            </fieldset>
            <fieldset><legend>Nom</legend>${bandFields('name', l.name)}</fieldset>
            ${text}
        </div>
        <p class="doux petit">En % de l’image du cadre. ${saved ? 'Réglé dans l’admin.' : 'Mesure du jeu.'}${
            dirty() ? ' <span class="badge modif">non enregistré</span>' : ''
        }</p>
        <fieldset class="cadre-image"><legend>Image du cadre</legend>
            ${visualControls(current, `Cadre ${frameLabel()}`, !FACTION[faction].created)}
        </fieldset>
        <div class="boutons">
            <button class="btn primaire petit" data-cadre-act="enregistrer" ${dirty() ? '' : 'disabled'}>Enregistrer ce cadre</button>
            ${dirty() ? '<button class="btn petit" data-cadre-act="annuler">Annuler</button>' : ''}
            ${saved ? '<button class="btn petit" data-cadre-act="origine">Mesure du jeu</button>' : ''}
        </div>`;
}

function bindFields(): void {
    $$<HTMLInputElement>('[data-v]').forEach((input) =>
        input.addEventListener('change', () => {
            const [zone, key] = input.dataset.v!.split('.') as [Zone, string];
            const value = round(clamp(Number(input.value) || 0, 0, 100));
            const l = layout() as unknown as Record<string, Record<string, number>>;
            l[zone][key] = value;
            // une bande dont on règle un bord reçoit les deux (l'autre à sa valeur habituelle)
            if (zone !== 'win' && (key === 'left' || key === 'right')) {
                const sides = sidesOf(l[zone] as unknown as FrameBand);
                l[zone].left = round(Math.min(sides.left, sides.right - 10));
                l[zone].right = round(Math.max(sides.right, l[zone].left + 10));
            }
            update();
        }),
    );
    // image du cadre envoyée ou retirée : toute la fiche est redessinée (liste de ce qui manque comprise)
    bindVisualSlots(() => redraw(), $('#cadre-champs'));
    $$<HTMLButtonElement>('[data-cadre-act]').forEach((b) =>
        b.addEventListener('click', () => void act(b.dataset.cadreAct!)),
    );
}

async function act(action: string): Promise<void> {
    try {
        if (action === 'enregistrer') {
            const { updatedAt, by, ...l } = layout();
            await api('frame', { key: current, layout: l });
            await loadOverrides();
            drafts.delete(current);
            toast('Cadre enregistré : les joueurs le verront à leur prochain chargement.');
            return redraw();
        }
        if (action === 'annuler') {
            drafts.delete(current);
            return update();
        }
        if (action === 'origine')
            return modal({
                title: 'Revenir à la mesure du jeu',
                intro: 'Le réglage de ce cadre sera retiré : le jeu reprend sa propre mesure.',
                confirm: 'Confirmer',
                onSubmit: async () => {
                    await api('frame', { key: current, layout: null });
                    await loadOverrides();
                    drafts.delete(current);
                    toast('Mesure du jeu rétablie.');
                    await redraw();
                },
            });
    } catch (error) {
        toast((error as Error).message, 'erreur');
    }
}
