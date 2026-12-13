// Avatar rond d'un héros : la seule règle pour afficher le visage d'un héros en médaillon (dialogues, bataille,
// campagnes, défis…). Certains héros n'ont pas d'avatar rond dessiné (leur avatar est le portrait carré) : on le
// découpe alors en cercle et on le cercle d'or, pour que tous les héros aient le même médaillon partout.
import type * as Phaser from 'phaser';
import { texOr } from './ui.ts';

/** Couleur et épaisseur (fraction du côté) du cercle doré posé autour d'un portrait découpé. */
const RING_COLOR = '#b98a4a';
const RING_WIDTH = 0.05;

/**
 * Clé de la texture ronde d'un héros : son avatar s'il est déjà rond (coins transparents), sinon l'avatar ou le
 * portrait découpé en cercle et cerclé d'or (texture `rond_<clé>`, créée une fois puis réutilisée).
 */
export function heroAvatarKey(scene: Phaser.Scene, heroId: string): string {
    const key = texOr(scene, `avatar_${heroId}`, `heros_${heroId}`);
    if (!scene.textures.exists(key)) return key;
    // un avatar rond a ses coins transparents : rien à faire
    if (scene.textures.getPixelAlpha(2, 2, key) === 0) return key;

    return roundTexture(scene, key);
}

/** Image ronde du héros `heroId`, centrée en (x, y), de `size` px de côté. */
export function heroAvatar(
    scene: Phaser.Scene,
    heroId: string,
    x: number,
    y: number,
    size: number,
): Phaser.GameObjects.Image {
    return scene.add.image(x, y, heroAvatarKey(scene, heroId)).setDisplaySize(size, size);
}

/**
 * Version ronde et cerclée d'une image carrée ou portrait (découpe centrée sur le haut, où est le visage).
 * Créée une fois par clé, puis réutilisée.
 */
function roundTexture(scene: Phaser.Scene, key: string): string {
    const round = `rond_${key}`;
    if (scene.textures.exists(round)) return round;

    const src = scene.textures.get(key).getSourceImage() as HTMLImageElement | HTMLCanvasElement;
    const side = Math.min(src.width, src.height);
    const canvas = scene.textures.createCanvas(round, side, side)!;
    const ctx = canvas.getContext();
    const ring = side * RING_WIDTH;
    const r = side / 2;

    // visage découpé en cercle, un peu en retrait pour laisser la place au cercle doré
    ctx.save();
    ctx.beginPath();
    ctx.arc(r, r, r - ring / 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(src, (src.width - side) / 2, 0, side, side, 0, 0, side, side);
    ctx.restore();

    // cercle doré
    ctx.beginPath();
    ctx.arc(r, r, r - ring / 2, 0, Math.PI * 2);
    ctx.lineWidth = ring;
    ctx.strokeStyle = RING_COLOR;
    ctx.stroke();
    canvas.refresh();

    return round;
}
