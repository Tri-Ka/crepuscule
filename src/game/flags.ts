// Drapeaux des langues, dessinés à la main (les emojis drapeaux ne s'affichent pas sous Windows) :
// en texture ronde pour Phaser (`flagKey`) et en SVG pour les écrans HTML (`flagSvg`).
import type * as Phaser from 'phaser';
import type { Lang } from '../i18n.ts';

type Ctx = CanvasRenderingContext2D;

/** Dessine le drapeau dans le rectangle 0,0 → w,h (le contexte est déjà découpé). */
function draw(ctx: Ctx, l: Lang, w: number, h: number) {
    if (l === 'fr') {
        [
            ['#0055a4', 0],
            ['#ffffff', 1],
            ['#ef4135', 2],
        ].forEach(([c, i]) => {
            ctx.fillStyle = c as string;
            ctx.fillRect((w / 3) * (i as number), 0, w / 3 + 1, h);
        });
        return;
    }
    // Royaume-Uni : fond bleu, sautoirs blanc et rouge, croix blanche et rouge
    ctx.fillStyle = '#012169';
    ctx.fillRect(0, 0, w, h);
    const line = (c: string, lw: number, pts: number[]) => {
        ctx.strokeStyle = c;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(pts[0], pts[1]);
        ctx.lineTo(pts[2], pts[3]);
        ctx.stroke();
    };
    const u = h / 30;
    line('#ffffff', 6 * u, [0, 0, w, h]);
    line('#ffffff', 6 * u, [w, 0, 0, h]);
    line('#c8102e', 2 * u, [0, 0, w, h]);
    line('#c8102e', 2 * u, [w, 0, 0, h]);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(w / 2 - 5 * u, 0, 10 * u, h);
    ctx.fillRect(0, h / 2 - 5 * u, w, 10 * u);
    ctx.fillStyle = '#c8102e';
    ctx.fillRect(w / 2 - 3 * u, 0, 6 * u, h);
    ctx.fillRect(0, h / 2 - 3 * u, w, 6 * u);
}

/** Clé d'une texture ronde du drapeau (créée au premier appel), cerclée d'un liseré sombre. */
export function flagKey(s: Phaser.Scene, l: Lang, size = 128): string {
    const key = `flag_${l}`;
    if (s.textures.exists(key)) return key;
    const tex = s.textures.createCanvas(key, size, size)!;
    const ctx = tex.getContext();
    const r = size / 2;
    ctx.save();
    ctx.beginPath();
    ctx.arc(r, r, r - 3, 0, Math.PI * 2);
    ctx.clip();
    // le drapeau, plus large que haut, centré dans le cercle
    const fw = size * 1.5;
    ctx.translate((size - fw) / 2, 0);
    draw(ctx, l, fw, size);
    ctx.restore();
    // reflet doux en haut, liseré
    const g = ctx.createLinearGradient(0, 0, 0, size);
    g.addColorStop(0, 'rgba(255,255,255,.28)');
    g.addColorStop(0.5, 'rgba(255,255,255,0)');
    g.addColorStop(1, 'rgba(0,0,0,.18)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(r, r, r - 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#2a1a0c';
    ctx.beginPath();
    ctx.arc(r, r, r - 3, 0, Math.PI * 2);
    ctx.stroke();
    tex.refresh();
    return key;
}

/** Drapeau en SVG (rectangle aux coins arrondis) pour les pages HTML. */
export function flagSvg(l: Lang, w = 24, h = 16): string {
    const body =
        l === 'fr'
            ? '<rect width="1" height="2" fill="#0055a4"/><rect x="1" width="1" height="2" fill="#fff"/><rect x="2" width="1" height="2" fill="#ef4135"/>'
            : '<rect width="3" height="2" fill="#012169"/><path d="M0,0L3,2M3,0L0,2" stroke="#fff" stroke-width=".4"/><path d="M0,0L3,2M3,0L0,2" stroke="#c8102e" stroke-width=".13"/>' +
              '<path d="M1.5,0V2M0,1H3" stroke="#fff" stroke-width=".66"/><path d="M1.5,0V2M0,1H3" stroke="#c8102e" stroke-width=".4"/>';
    return `<svg class="flag" width="${w}" height="${h}" viewBox="0 0 3 2" preserveAspectRatio="none" aria-hidden="true" style="border-radius:3px;vertical-align:-3px;box-shadow:0 0 0 1px rgba(0,0,0,.45)"><clipPath id="fc${l}"><rect width="3" height="2" rx=".2"/></clipPath><g clip-path="url(#fc${l})">${body}</g></svg>`;
}
