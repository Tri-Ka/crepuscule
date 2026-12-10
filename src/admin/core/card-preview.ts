// Aperçu d'une carte dans l'éditeur (HTML : illustration, coût, nom, types, mots-clés, règles, ATQ / PV) et
// préparation d'une illustration envoyée : redimensionnée dans le navigateur, en WebP grand et réduit.

import { textLines } from '../../cards/helpers.ts';
import { FULL_ART } from '../../cards/legendes.ts';
import { editionOf, type Edition } from '../../cards/rarity.ts';
import { cropRect, type ArtCrop } from '../../cards/overrides.ts';
import { FACTION } from '../../factions.ts';
import { FRAMES } from '../../web/frames.ts';
import { frameScale } from '../../game/frame-inset.ts';
import type { Card, Keyword, Rarity } from '../../types.ts';
import { emblemUrl } from './card-data.ts';
import { esc } from './dom.ts';

/** Noms des mots-clés (sur la carte). */
export const KEYWORD_NAMES: Record<Keyword, string> = {
    raid: 'Raid',
    venin: 'Venin',
    perforant: 'Perforant',
    armure: 'Armure',
    rempart: 'Rempart',
};

/** Proportions de la carte du jeu (hauteur / largeur). */
const CARD_RATIO = 4 / 3;

/**
 * Fenêtre d'illustration de la carte dans le jeu (grand format : main, collection) : proportions et cadrage
 * habituel. Même mesure que src/game/card.ts, sans Phaser.
 *
 * @param card
 * @param rarity
 * @param edition  édition d'une légendaire (pleine illustration, or, prisme : l'image occupe toute la carte)
 */
export function artWindow(
    card: Card,
    rarity: Rarity,
    edition: Edition = editionOf(card.id),
): { ratio: number; crop: ArtCrop } {
    // légendaire pleine illustration, d'or ou prismatique (ou exclusive du code en pleine image) : toute la carte
    const full = rarity === 'legendaire' ? edition !== 'standard' : FULL_ART.has(card.id);
    if (full) {
        return { ratio: 1 / CARD_RATIO, crop: { x: 0.5, y: 0, zoom: 1 } };
    }

    const prefix = FACTION[card.faction]?.prefix ?? 'h';
    const suffix = rarity === 'rare' ? '_rare' : rarity === 'legendaire' ? '_leg' : '';
    const key = `cadre_${prefix}_${card.kind === 'spell' ? 'sort' : 'creature'}${suffix}`;
    const win = FRAMES[key]?.win ?? { left: 8, top: 7, width: 84, height: 46 };
    const [sx, sy] = frameScale(key);

    return { ratio: (win.width * sx) / (win.height * sy * CARD_RATIO), crop: { x: 0.5, y: 0.3, zoom: 1 } };
}

/** Au-delà de cette hauteur d'image (en % de la carte), la carte est en pleine image. */
const FULL_ART_THRESHOLD = 85;

/** Carte en pleine image : hauteur (en % de la carte) où se pose le nom, le texte en dessous. */
const FULL_ART_BAND = 60;

/**
 * HTML de l'aperçu d'une carte. L'illustration est placée par `placeArt` une fois l'image chargée.
 *
 * @param card    carte telle qu'elle sera (modifications comprises)
 * @param art     adresse de l'illustration à montrer
 * @param rarity  rareté (cadre)
 * @param ratio   largeur / hauteur de la fenêtre d'illustration
 */
export function cardPreview(card: Card, art: string, rarity: string, ratio: number): string {
    const color = FACTION[card.faction]?.color ?? '#999';
    const lines = safeLines(card);
    const keywords = card.keywords.map((k) => `<span class="ap-mot">${esc(KEYWORD_NAMES[k] ?? k)}</span>`).join('');
    const kind = card.kind === 'spell' ? 'Sort' : card.tags.join(' · ') || 'Créature';
    // hauteur de la fenêtre, en % de la carte : largeur / ratio, rapportée à la hauteur de la carte
    const height = Math.min(100, 100 / (ratio * CARD_RATIO));
    // carte en pleine image (légende illustrée ou d'or) : le nom et le texte passent par-dessus le bas de l'image
    const fullArt = height > FULL_ART_THRESHOLD;
    const band = fullArt ? FULL_ART_BAND : height;

    return `<div class="apercu rar-${esc(rarity)}${fullArt ? ' plein' : ''}" style="--f:${esc(color)};--haut:${height.toFixed(2)}%;--bandeau:${band.toFixed(2)}%">
        <div class="ap-image"><img alt="" src="${esc(art)}" onerror="this.style.visibility='hidden'"></div>
        <span class="ap-cout">${esc(card.cost)}</span>
        <img class="ap-embleme" alt="" title="${esc(FACTION[card.faction]?.name ?? card.faction)}" src="${esc(emblemUrl(card.faction))}">
        <div class="ap-nom">${esc(card.name)}</div>
        <div class="ap-texte">
            <small>${esc(kind)}</small>
            ${keywords ? `<div class="ap-mots">${keywords}</div>` : ''}
            ${lines.map((line) => `<p>${esc(line)}</p>`).join('')}
        </div>
        ${card.kind === 'creature' ? `<span class="ap-atq">${esc(card.atk)}</span><span class="ap-pv">${esc(card.hp)}</span>` : ''}
    </div>`;
}

/**
 * Place l'image dans sa fenêtre selon le cadrage, comme le jeu (dès qu'elle est chargée).
 *
 * @param img    image de l'aperçu (dans une fenêtre en `overflow: hidden`)
 * @param ratio  largeur / hauteur de la fenêtre
 * @param crop   cadrage
 */
export function placeArt(img: HTMLImageElement, ratio: number, crop: ArtCrop): void {
    const apply = () => {
        if (!img.naturalWidth) {
            return;
        }

        const r = cropRect(img.naturalWidth, img.naturalHeight, ratio, crop);
        // en % de la fenêtre : la partie gardée (r) occupe toute la fenêtre
        Object.assign(img.style, {
            width: `${(img.naturalWidth / r.width) * 100}%`,
            height: `${(img.naturalHeight / r.height) * 100}%`,
            left: `${(-r.left / r.width) * 100}%`,
            top: `${(-r.top / r.height) * 100}%`,
        });
    };

    if (img.complete) {
        apply();
    } else {
        img.addEventListener('load', apply, { once: true });
    }
}

/** Lignes de règle de la carte ; un effet mal formé ne casse pas l'aperçu. */
function safeLines(card: Card): string[] {
    try {
        return textLines(card).map((line) => line.text);
    } catch (error) {
        return [`⚠ ${(error as Error).message}`];
    }
}

// ---------- illustration envoyée ----------

/** Largeur des deux versions : comme les illustrations du jeu (grande) et celles des téléphones (réduite). */
export const ART_WIDTH = { large: 900, small: 512 };

/**
 * Lit une image choisie par l'admin et en tire deux WebP (900 et 512 px de large, proportions gardées).
 *
 * @param file
 * @returns les deux versions en « data URL » (base64), et la taille d'origine
 */
export async function prepareArt(file: File): Promise<{ large: string; small: string; width: number; height: number }> {
    const image = await loadImage(file);

    return {
        large: toWebp(image, ART_WIDTH.large),
        small: toWebp(image, ART_WIDTH.small),
        width: image.naturalWidth,
        height: image.naturalHeight,
    };
}

/** Charge un fichier image dans un élément <img>. */
function loadImage(file: File): Promise<HTMLImageElement> {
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

/** Redessine l'image à la largeur voulue (jamais agrandie) et l'encode en WebP. */
function toWebp(image: HTMLImageElement, width: number): string {
    const scale = Math.min(1, width / image.naturalWidth);
    const canvas = document.createElement('canvas');

    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);

    const context = canvas.getContext('2d')!;
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const data = canvas.toDataURL('image/webp', 0.86);
    if (!data.startsWith('data:image/webp')) {
        throw new Error('Ce navigateur ne sait pas produire du WebP : utilise Chrome, Edge ou Firefox.');
    }

    return data;
}
