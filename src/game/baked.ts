// Dessins vectoriels « cuits » en textures partagées.
//
// Un Graphics de Phaser est retracé (découpé en triangles) à chaque image : un seul coûte autant que des dizaines
// d'images. Une carte en portait plusieurs (halo, pastilles de mots-clés, pastilles d'effet) : avec un plateau plein,
// le rendu passait l'essentiel de son temps à les retracer, et les téléphones ramaient et chauffaient.
// Ici, chaque forme est dessinée une seule fois dans une texture, puis affichée comme une simple image.
import * as Phaser from 'phaser';

/** Fonction de dessin : reçoit le Graphics et le centre de la texture (dessiner autour de ce centre). */
export type BakeDraw = (g: Phaser.GameObjects.Graphics, cx: number, cy: number) => void;

/**
 * Texture d'un dessin vectoriel, créée au premier appel puis réutilisée (même clé = même dessin).
 *
 * @param scene scène qui crée la texture (la texture est ensuite commune à toutes les scènes)
 * @param key clé de la texture ; elle doit changer dès que le dessin change
 * @param w largeur de la texture, en pixels
 * @param h hauteur de la texture, en pixels
 * @param draw dessin, centré sur (w / 2, h / 2)
 * @returns la clé de la texture
 */
export function bakedTex(scene: Phaser.Scene, key: string, w: number, h: number, draw: BakeDraw): string {
    if (scene.textures.exists(key)) return key;
    const g = scene.make.graphics({}, false);
    draw(g, w / 2, h / 2);
    g.generateTexture(key, Math.ceil(w), Math.ceil(h));
    g.destroy();
    return key;
}

/**
 * Image d'un dessin cuit, posée en (x, y) et affichée à l'échelle `scale` (taille de texture × scale).
 *
 * @param scene scène où ajouter l'image
 * @param x position horizontale
 * @param y position verticale
 * @param key clé de la texture
 * @param w largeur de la texture
 * @param h hauteur de la texture
 * @param draw dessin (utilisé seulement la première fois)
 * @param scale échelle d'affichage
 */
export function bakedImage(
    scene: Phaser.Scene,
    x: number,
    y: number,
    key: string,
    w: number,
    h: number,
    draw: BakeDraw,
    scale = 1,
): Phaser.GameObjects.Image {
    return scene.add.image(x, y, bakedTex(scene, key, w, h, draw)).setScale(scale);
}
