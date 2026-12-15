// Fabrique les icônes du site et de l'application à partir de l'emblème dessiné sur fond vert (art/planches/icone-eclipse.png) :
// détourage, recadrage carré, puis art/web/favicon-32.png, favicon-180.png et favicon-512.png. build-web.mjs en tire les
// icônes Android (icon-192, icon-maskable-512).
// Usage (depuis jeu-cartes/) : node art/icone-site.mjs
import sharp from 'sharp';

const SOURCE = 'art/planches/icone-eclipse.png';
const EMBLEM = 'art/decor/icone_eclipse.png';
/** Fond violet nuit de l'icône iPhone : iOS remplit la transparence en noir ou en blanc. */
const IPHONE_BACKGROUND = '#1d1238';

/**
 * Retire le fond vert : un pixel est d'autant plus transparent que son vert dépasse ses deux autres couleurs. Le jaune
 * et l'orange des flammes (rouge ≥ vert) restent intacts.
 *
 * @param {string} file  Image sur fond vert pur.
 * @returns {Promise<Buffer>} PNG transparent, recadré sur l'emblème.
 */
async function removeGreen(file) {
    const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });

    for (let i = 0; i < data.length; i += 4) {
        const strongest = Math.max(data[i], data[i + 2]);
        const excess = data[i + 1] - strongest;
        if (excess <= 8) continue;
        data[i + 1] = strongest; // plus aucun reflet vert sur le contour
        data[i + 3] = excess > 150 ? 0 : Math.round(255 * (1 - excess / 255));
    }

    return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
        .png()
        .toBuffer()
        .then((png) => sharp(png).trim({ threshold: 10 }).png().toBuffer());
}

/** Emblème centré dans un carré transparent de `size` pixels. */
const square = (emblem, size) =>
    sharp(emblem)
        .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png();

const emblem = await removeGreen(SOURCE);
await sharp(emblem).toFile(EMBLEM);
await square(emblem, 32).toFile('art/web/favicon-32.png');
await square(emblem, 512).toFile('art/web/favicon-512.png');
await sharp({ create: { width: 180, height: 180, channels: 4, background: IPHONE_BACKGROUND } })
    .composite([{ input: await square(emblem, 156).toBuffer(), gravity: 'center' }])
    .removeAlpha()
    .png()
    .toFile('art/web/favicon-180.png');
console.log('Icônes du site écrites dans art/web/');
