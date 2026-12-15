// Briques d'interface Phaser : textes, boutons, panneaux, étiquettes, effets, bannière, attentes.
import * as Phaser from 'phaser';
import { cycleSound, FX_SOUND, sfx, soundMode, type SoundMode } from './audio.ts';
import { openGlossary } from './glossary.ts';
import { openRules } from './regles.ts';
import { openSettings } from './settings.ts';
import { account } from './account.ts';
import { accountBar, accountMenu, walletBar } from './account-bar.ts';
import { L, LANG, LANGS, setLang, type Lang } from '../i18n.ts';
import { flagKey } from './flags.ts';
import { installTextPerf, largestFontSize, measureText } from './text-perf.ts';

installTextPerf(); // textes : mesures de police gardées, ajustements sans dessin (text-perf.ts)

/** Clé du réglage « Plein écran » (fenêtre Réglages). */
export const FULLSCREEN_KEY = 'crepuscule.pleinecran';
/** Le joueur a choisi le plein écran (et le navigateur le permet) : la mise en page est faite pour l'écran entier. */
export const WANTS_FULLSCREEN = (() => {
    try {
        return (
            typeof document !== 'undefined' &&
            document.fullscreenEnabled &&
            localStorage.getItem(FULLSCREEN_KEY) === '1'
        );
    } catch {
        return false;
    }
})();
/**
 * Place réellement disponible pour le jeu, en pixels de la page : la fenêtre (ou l'écran entier) moins les zones
 * cachées par le téléphone (barre d'état, encoche, Dynamic Island), que la page retire déjà de #app (build-web.mjs).
 */
export function displayArea(fullscreen = false): { width: number; height: number } {
    if (typeof window === 'undefined') return { width: 1080, height: 1920 };
    const app = document.getElementById('app')?.getBoundingClientRect();
    const hiddenX = app?.width ? window.innerWidth - app.width : 0;
    const hiddenY = app?.height ? window.innerHeight - app.height : 0;
    return {
        width: Math.max(1, (fullscreen ? screen.width : window.innerWidth) - hiddenX),
        height: Math.max(1, (fullscreen ? screen.height : window.innerHeight) - hiddenY),
    };
}
// taille de la surface d'affichage, lue une fois au chargement : la fenêtre, ou l'écran entier si le plein écran est choisi
// (la page n'y est pas encore : elle y passe au premier toucher, voir main.ts)
const { width: vw, height: vh } = displayArea(WANTS_FULLSCREEN);
/** Écran large (ordinateur, tablette couchée) : mise en page paysage 1920×1080 au lieu du portrait 1080×1920.
 *  Choisie au chargement ; recharger la page après avoir beaucoup changé la forme de la fenêtre. */
export const LAND = vw / vh > 1.15;
/** Appareil léger (téléphone, tablette — écran tactile — ou portrait) : illustrations réduites et chargées à la
 *  demande seulement. Ne dépend pas de l'orientation : une tablette couchée a la mémoire graphique d'une tablette. */
export const LIGHT = !LAND || (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches);
/** Écran tactile (doigt, moins précis qu'une souris). */
export const COARSE = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
/**
 * Tolérance d'un toucher, en unités de la surface de jeu : un doigt qui bouge de moins que ça pendant un appui (court
 * ou long) ne fait ni glisser ni annuler. À 14 (≈ 5 px à l'écran d'un téléphone), un appui long sautait au moindre
 * tremblement du doigt. Téléphone : 36 (≈ 13 px) ; tablette couchée : 24 (≈ 18 px) ; souris : 14.
 */
export const TAP_SLOP = !COARSE && LAND ? 14 : LAND ? 24 : 36;
/** Surface de jeu. Portrait : 1080 de large, hauteur selon l'écran. Paysage : 1080 de haut, largeur selon l'écran. */
export const W = LAND
    ? Math.round(Math.min(2560, Math.max(1920, (1080 * vw) / vh)))
    : Math.round(Math.min(1560, Math.max(1080, (1920 * vw) / vh))); // tablette en portrait : plus large, sans bandes
// paysage moins large que 16:9 (écran 3:2, 16:10, 4:3) : la surface gagne en hauteur au lieu de laisser des bandes
// vides en haut et en bas ; les écrans calent leurs pieds sur H (le haut reste à sa place)
export const H = LAND
    ? Math.round(Math.min(1440, Math.max(1080, (1920 * vh) / vw)))
    : Math.round(Math.min(2400, Math.max(1920, (1080 * vh) / vw)));
/** Décalages pour centrer une mise en page conçue en 1080×1920 (portrait) ou 1920×1080 (paysage). */
/** Netteté : rendu à la vraie résolution de l'écran (taille affichée × densité de pixels), entre 1 et 2 fois la
 *  surface logique W × H. Les scènes travaillent toujours en coordonnées logiques (caméra zoomée, voir main.ts). */
export const RES =
    typeof window === 'undefined'
        ? 1
        : Math.max(1, Math.min(2, Math.round(Math.min(vw / W, vh / H) * (window.devicePixelRatio || 1) * 4) / 4));
export const OY = LAND ? 0 : Math.round((H - 1920) / 2);
export const OX = LAND ? Math.round((W - 1920) / 2) : Math.round((W - 1080) / 2);
/** Proportions de l'image des gemmes (hauteur / largeur : 214 / 256) : ne jamais l'afficher en carré, elle serait étirée. */
export const GEM_RATIO = 214 / 256;
/** Polices (art/fonts, Google Fonts) : Lilita One pour titres, noms, chiffres et boutons ; Nunito pour les textes longs. */
export const FONT = '"Lilita One", "Trebuchet MS", system-ui, sans-serif';
export const FONT_BODY = '"Nunito", "Trebuchet MS", system-ui, sans-serif';

/** Style de base du texte courant (répliques, descriptions, sous-titres) : police du corps, en gras 800.
 *  À étaler (`...BODY_STYLE`) puis compléter : taille, couleur, et au besoin un autre `fontStyle` (italique, 900). */
export const BODY_STYLE: Phaser.Types.GameObjects.Text.TextStyle = { fontFamily: FONT_BODY, fontStyle: '800' };
export const reducedMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Durées d'animation (raccourcies à presque rien si le système demande moins d'animations). */
export const ms = (d: number) => (reducedMotion ? 1 : d);

export type Scene = Phaser.Scene;
type Txt = Phaser.GameObjects.Text;

/**
 * Taille des textes d'interface sur téléphone : réglage unique pour tout le jeu (×1,4 : l'écran est petit ; à ×1,25,
 * un texte courant faisait à peine 11 px à l'écran d'un téléphone de 412 px de large).
 * Appliqué par style(), fit() et fitLine() ; fit() réduit encore la police si le texte ne tient pas dans son cadre.
 * Les textes des cartes n'en dépendent pas (fitBox, taille relative à la carte).
 */
export const TEXT_SCALE = LAND ? 1 : 1.4;
const up = (px: number) => Math.round(px * TEXT_SCALE);

/** Texte de carte : créé sans passer par la fabrique (donc sans le réglage téléphone). */
export function rawText(s: Scene, x: number, y: number, str: string, st: Phaser.Types.GameObjects.Text.TextStyle) {
    return s.add.existing(new Phaser.GameObjects.Text(s, x, y, str, st));
}

// Réglage global : sur téléphone, chaque texte créé par scene.add.text voit sa police agrandie de TEXT_SCALE.
if (TEXT_SCALE !== 1) {
    const factory = Phaser.GameObjects.GameObjectFactory.prototype as unknown as {
        text: (x: number, y: number, t: string | string[], st?: Phaser.Types.GameObjects.Text.TextStyle) => Txt;
    };
    const make = factory.text;
    factory.text = function (x, y, t, st) {
        const px = st && parseFloat(String(st.fontSize ?? ''));
        if (st && px) {
            const big = up(px);
            st = { ...st, fontSize: `${big}px` };
            // contour proportionnel à la nouvelle taille
            if (typeof st.strokeThickness === 'number')
                st.strokeThickness = Math.round((st.strokeThickness * big) / px);
        }
        return make.call(this, x, y, t, st);
    };
}

/** Style de texte avec contour sombre (lisible sur les décors). */
export function style(
    size: number,
    color = '#f3ead8',
    extra: Phaser.Types.GameObjects.Text.TextStyle = {},
): Phaser.Types.GameObjects.Text.TextStyle {
    return {
        fontFamily: FONT,
        fontSize: `${size}px`,
        color,
        stroke: '#0b0d14',
        strokeThickness: Math.max(2, Math.round(size * 0.14)),
        ...extra,
    };
}

export const text = (
    s: Scene,
    x: number,
    y: number,
    str: string,
    size: number,
    color?: string,
    extra?: Phaser.Types.GameObjects.Text.TextStyle,
) => s.add.text(x, y, str, style(size, color, extra)).setOrigin(0.5);

/** Réduit la police jusqu'à ce que le texte tienne dans la boîte. */
/** Comme fit(), mais sur une seule ligne (libellés de boutons : jamais de retour à la ligne qui toucherait le cadre). */
export function fitLine(t: Txt, maxW: number, start: number, min = 8) {
    // mesuré sans dessin, puis dessiné une fois à la taille trouvée (voir text-perf.ts)
    measureText(t, () => {
        t.setWordWrapWidth(null as unknown as number);
        largestFontSize(t, up(start), min, () => t.width <= maxW);
    });
    return t;
}

export function fit(t: Txt, maxW: number, maxH: number, start: number, min = 8) {
    return fitBox(t, maxW, maxH, up(start), min);
}

/** Comme fit(), sans le réglage téléphone : textes des cartes, dont la taille suit celle de la carte. */
export function fitBox(t: Txt, maxW: number, maxH: number, start: number, min = 8) {
    // mesuré sans dessin, puis dessiné une fois à la taille trouvée (voir text-perf.ts)
    measureText(t, () => {
        t.setWordWrapWidth(maxW, true);
        largestFontSize(t, start, min, () => t.height <= maxH && t.width <= maxW);
    });
    return t;
}

export function tween(s: Scene, cfg: Phaser.Types.Tweens.TweenBuilderConfig): Promise<void> {
    return new Promise((resolve) => {
        if (reducedMotion) cfg = { ...cfg, duration: 1, delay: 0 };
        s.tweens.add({
            ...cfg,
            onComplete: (...a: unknown[]) => {
                (cfg.onComplete as ((...x: unknown[]) => void) | undefined)?.(...a);
                resolve();
            },
        });
    });
}

export const wait = (s: Scene, d: number) => new Promise<void>((r) => s.time.delayedCall(ms(d), r));

/**
 * Clé de texture à afficher : `key` si elle est chargée, sinon `fallback`.
 * Seule façon d'écrire « cette image, ou à défaut celle-là ».
 */
export function texOr(s: Scene, key: string, fallback: string): string {
    return s.textures.exists(key) ? key : fallback;
}

/** Taille d'origine d'une texture (pour les tranches des NineSlice). */
const texSize = (s: Scene, key: string) => {
    const img = s.textures.get(key).getSourceImage() as { width: number; height: number };
    return { w: img.width, h: img.height };
};

/** Panneau bois/fer étirable. `edge` : part du bord gardée intacte (fraction de la texture). */
/** Panneau de bois ferré à la taille voulue sans rien étirer : les 4 coins (ferrures) gardent leur taille, les bords de
 *  bois sont RÉPÉTÉS en mosaïque (pas étirés : le grain reste net sur un grand panneau), le fond uni est mis à la taille.
 *  `edge` : part de l'image prise par un coin (les ferrures entières, sans les couper). */
/** Panneau de bois. Le cadre est posé juste au-dessus du fond mais SOUS le contenu : une carte, une pastille ou un
 *  bouton qui chevauche le bord reste entièrement visible (les infos d'interface ne sont jamais cachées). `under = false` :
 *  cadre PAR-DESSUS le contenu, seulement pour une liste qui défile et doit passer sous le bois. */
export function panel(
    s: Scene,
    x: number,
    y: number,
    w: number,
    h: number,
    key = 'panneau',
    edge = 0.28,
    under = true,
) {
    // fond : centre uni de `key` ; cadre : `<key>_cadre` (même image, centre évidé), sinon `key` lui-même
    const fk = texOr(s, `${key}_cadre`, key);
    const tex = s.textures.get(fk),
        t = texSize(s, fk),
        tb = texSize(s, key);
    const ex = Math.round(t.w * edge),
        ey = Math.round(t.h * edge);
    const k = Math.min(1, w / (2 * ex + 2), h / (2 * ey + 2)); // très petit panneau : coins réduits
    const cx = ex * k,
        cy = ey * k,
        mw = w - 2 * cx,
        mh = h - 2 * cy;
    const fr = (n: string, fx: number, fy: number, fw: number, fh: number) => {
        const id = `${fk}#p${n}`;
        if (!tex.has(id)) tex.add(id, 0, fx, fy, fw, fh);
        return id;
    };
    const W0 = t.w,
        H0 = t.h,
        iw = W0 - 2 * ex,
        ih = H0 - 2 * ey;
    // fond (uni : peut s'étirer), jusque sous le milieu des bords
    const c = s.add.container(x, y),
        bx = Math.round(tb.w * edge),
        by = Math.round(tb.h * edge);
    const btex = s.textures.get(key),
        bid = `${key}#pfond`;
    if (!btex.has(bid)) btex.add(bid, 0, bx, by, tb.w - 2 * bx, tb.h - 2 * by);
    c.add(s.add.image(0, 0, key, bid).setDisplaySize(w - cx, h - cy));
    // cadre : posé PAR-DESSUS le contenu du panneau (ce qui déborde passe sous le bois)
    const f = s.add.container(x, y);
    const tile = (
        n: string,
        fx: number,
        fy: number,
        fw: number,
        fh: number,
        px: number,
        py: number,
        dw: number,
        dh: number,
    ) => f.add(s.add.tileSprite(px, py, dw / k, dh / k, fk, fr(n, fx, fy, fw, fh)).setScale(k));
    tile('t', ex, 0, iw, ey, 0, -h / 2 + cy / 2, mw, cy);
    tile('b', ex, H0 - ey, iw, ey, 0, h / 2 - cy / 2, mw, cy);
    tile('l', 0, ey, ex, ih, -w / 2 + cx / 2, 0, cx, mh);
    tile('r', W0 - ex, ey, ex, ih, w / 2 - cx / 2, 0, cx, mh);
    for (const [n, fx, fy, sx, sy] of [
        ['tl', 0, 0, -1, -1],
        ['tr', W0 - ex, 0, 1, -1],
        ['bl', 0, H0 - ey, -1, 1],
        ['br', W0 - ex, H0 - ey, 1, 1],
    ] as const)
        f.add(
            s.add.image(sx * (w / 2 - cx / 2), sy * (h / 2 - cy / 2), fk, fr(n, fx, fy, ex, ey)).setDisplaySize(cx, cy),
        );
    c.setSize(w, h);
    // le cadre suit le fond à chaque image (position, échelle, transparence, visibilité, tweens compris) ; dans un conteneur,
    // il passe en dernier (dessus) ; sinon il prend une profondeur au-dessus du contenu (fond + 9)
    const sync = () => {
        if (!c.active) return;
        const p = c.parentContainer;
        if (p) {
            if (f.parentContainer !== p) p.add(f);
            if (under) {
                if (p.getIndex(f) !== p.getIndex(c) + 1) {
                    p.remove(f);
                    p.addAt(f, p.getIndex(c) + 1);
                }
            } else if (p.getIndex(f) !== p.length - 1) p.bringToTop(f);
        } else f.setDepth(c.depth + (under ? 0.01 : 9));
        f.setPosition(c.x, c.y).setScale(c.scaleX, c.scaleY).setAngle(c.angle).setAlpha(c.alpha).setVisible(c.visible);
    };
    sync();
    s.events.on('postupdate', sync);
    c.once('destroy', () => {
        s.events.off('postupdate', sync);
        f.destroy();
    });
    return c;
}

/** Tapis de jeu (néoprène cousu, paysage imprimé aux deux bouts) de w × h, composé une fois en une seule image :
 *  le milieu (bande centrale du tapis, couture comprise) s'étire sur toute la largeur, puis chaque bout est posé à
 *  ses proportions (hauteur = h, au plus 30 % de la largeur), en transparence (40 %), et se fond dans le milieu par un long dégradé. */
export function mat(s: Scene, x: number, y: number, w: number, h: number, key = 'tapis') {
    const W2 = Math.round(w),
        H2 = Math.round(h),
        id = `${key}@${W2}x${H2}`,
        M = 30; // M : marge de l'ombre portée
    if (!s.textures.exists(id)) {
        const src = s.textures.get(key).getSourceImage() as HTMLImageElement,
            TW = src.width,
            TH = src.height,
            k = H2 / TH;
        const ct = s.textures.createCanvas(id, W2 + 2 * M, H2 + 2 * M)!,
            g = ct.context;
        // ombre portée douce sous le tapis (il est posé sur le décor)
        g.save();
        g.shadowColor = 'rgba(0,0,0,0.75)';
        g.shadowBlur = 24;
        g.shadowOffsetY = 8;
        g.fillStyle = '#000';
        g.beginPath();
        g.roundRect(M + 2, M + 2, W2 - 4, H2 - 4, H2 * 0.09);
        g.fill();
        g.restore();
        g.translate(M, M);
        // fond neutre + couture haut / bas, rogné aux coins arrondis du tapis
        g.save();
        g.beginPath();
        g.roundRect(1, 1, W2 - 2, H2 - 2, H2 * 0.09);
        g.clip();
        g.drawImage(src, TW * 0.47, 0, TW * 0.06, TH, 0, 0, W2, H2);
        g.restore();
        const side = Math.min(TW * 0.32 * k, W2 * 0.3),
            sw = side / k; // largeur affichée / prise dans l'image
        for (const right of [false, true]) {
            const o = document.createElement('canvas');
            o.width = Math.ceil(side);
            o.height = H2;
            const og = o.getContext('2d')!;
            og.drawImage(src, right ? TW - sw : 0, 0, sw, TH, 0, 0, side, H2);
            // fondu vers l'intérieur sur 75 % du bout
            const grad = og.createLinearGradient(right ? side : 0, 0, right ? 0 : side, 0);
            grad.addColorStop(0, 'rgba(0,0,0,1)');
            grad.addColorStop(0.25, 'rgba(0,0,0,1)');
            grad.addColorStop(1, 'rgba(0,0,0,0)');
            og.globalCompositeOperation = 'destination-in';
            og.fillStyle = grad;
            og.fillRect(0, 0, side, H2);
            g.globalAlpha = 0.4;
            g.drawImage(o, right ? W2 - side : 0, 0);
            g.globalAlpha = 1; // décor discret : il ne vole pas la vedette aux cartes
        }
        // liseré sombre du bord (pas de bande d'image opaque : elle laissait un filet clair)
        g.lineWidth = 3;
        g.strokeStyle = 'rgba(8,6,12,0.9)';
        g.beginPath();
        g.roundRect(1.5, 1.5, W2 - 3, H2 - 3, H2 * 0.09);
        g.stroke();
        ct.refresh();
    }
    return s.add.image(x, y, id);
}

/** Ombre portée douce (rectangle arrondi flou) de w × h centrée en (x, y), à poser sous une carte ou un panneau. */
export function softShadow(s: Scene, x: number, y: number, w: number, h: number, r = 16) {
    const W2 = Math.round(w),
        H2 = Math.round(h),
        id = `ombre@${W2}x${H2}`,
        M = 40;
    if (!s.textures.exists(id)) {
        const ct = s.textures.createCanvas(id, W2 + 2 * M, H2 + 2 * M)!,
            g = ct.context;
        g.shadowColor = 'rgba(0,0,0,0.85)';
        g.shadowBlur = 30;
        g.shadowOffsetX = 2000;
        g.fillStyle = '#000';
        g.beginPath();
        g.roundRect(M - 2000, M, W2, H2, r);
        g.fill(); // seul le flou est dessiné (la forme est hors champ)
        ct.refresh();
    }
    return s.add.image(x, y, id);
}

export interface Button extends Phaser.GameObjects.Container {
    setEnabled(on: boolean): Button;
    setLabel(l: string): Button;
}

/** Cadre de bois ferré évidé (centre transparent), à poser PAR-DESSUS une image de w × h : son bord de bois recouvre
 *  le bord de l'image (rien ne dépasse). Sans la texture : le panneau plein, derrière l'image. */
export function frameOver(s: Scene, x: number, y: number, w: number, h: number) {
    if (!s.textures.exists('cadre_vide')) return panel(s, x, y, w + 44, h + 44).setDepth(-1);
    // coupe à 28 % (comme panel) : les plaques de métal des coins (~27 % de l'image) restent entières, jamais étirées
    const t = texSize(s, 'cadre_vide'),
        e = Math.round(Math.min(t.w, t.h) * 0.28),
        o = 30;
    return s.add.nineslice(x, y, 'cadre_vide', undefined, w + 2 * o, h + 2 * o, e, e, e, e);
}

/** Plaque de bouton forgée, à la largeur voulue sans rien déformer : l'image est mise à la hauteur h, ses deux bouts
 *  (20 % de chaque côté) et son ornement central (pointe ou rivet, 40 à 60 %) gardent leurs proportions ; seules deux
 *  bandes lisses prises dans la partie unie s'allongent entre eux. Bouton trop étroit : l'image entière, aplatie. */
function forgedBar(s: Scene, key: string, w: number, h: number, add = false): Phaser.GameObjects.Container {
    const tex = s.textures.get(key),
        src = tex.getSourceImage() as { width: number; height: number };
    const TW = src.width,
        TH = src.height,
        k = h / TH;
    const frame = (n: string, a: number, b: number) => {
        const id = `${key}#${n}`;
        if (!tex.has(id)) tex.add(id, 0, Math.round(a * TW), 0, Math.round((b - a) * TW), TH);
        return id;
    };
    const cap = 0.2 * TW * k,
        mid = 0.2 * TW * k,
        fill = (w - 2 * cap - mid) / 2;
    const c = s.add.container(0, 0);
    const put = (id: string, x: number, dw: number) => {
        const im = s.add.image(x, 0, key, id).setOrigin(0, 0.5).setDisplaySize(dw, h);
        if (add) im.setBlendMode('ADD');
        c.add(im);
    };
    if (fill < 2) {
        put(frame('all', 0, 1), -w / 2, w);
        return c;
    }
    const plain = frame('uni', 0.29, 0.37);
    put(plain, -w / 2 + cap - 1, fill + 2); // bandes lisses d'abord (un pixel de recouvrement : pas de jour)
    put(plain, mid / 2 - 1, fill + 2);
    put(frame('g', 0, 0.2), -w / 2, cap);
    put(frame('m', 0.4, 0.6), -mid / 2, mid);
    put(frame('d', 0.8, 1), w / 2 - cap, cap);
    return c;
}

/** Bouton forgé (principal en or, secondaire en fer), avec appui animé. */
export function button(
    s: Scene,
    x: number,
    y: number,
    w: number,
    label: string,
    onClick: () => void,
    primary = false,
    h = 112,
): Button {
    // téléphone : jamais de petit bouton (au moins 132 px de haut et 300 de large : facile à toucher, lisible)
    if (!LAND) {
        h = Math.max(h, 132);
        w = Math.max(w, 300);
    }
    const key = primary ? 'bouton_principal' : 'bouton_secondaire';
    // même hauteur de plaque : le corps du bouton d'or n'occupe que 86 % de son image (pointes en haut et en bas), celui
    // du bouton de fer 99 % ; le fer est donc dessiné un peu moins haut (sinon il paraît plus gros que l'or)
    const bh = primary ? h : Math.round(h * 0.872);
    const bg = forgedBar(s, key, w, bh);
    const fs = Math.round(Math.max(40, h * 0.36));
    const lbl = text(
        s,
        0,
        -2,
        label,
        fs,
        primary ? '#3b2604' : '#f3ead8',
        primary ? { stroke: '#ffe9a0', strokeThickness: 2 } : {},
    );
    // reflet lumineux (survol) : copie du fond en mode additif, invisible au repos
    const glow = forgedBar(s, key, w, bh, true).setAlpha(0);
    const c = s.add.container(x, y, [bg, glow, lbl]) as Button;
    c.setSize(w, h).setInteractive({ useHandCursor: true });
    let enabled = true;
    juice(
        s,
        c,
        glow as unknown as Parameters<typeof juice>[2],
        () => enabled,
        () => {
            onClick();
        },
        w,
    );
    c.setEnabled = (on: boolean) => {
        enabled = on;
        c.setAlpha(on ? 1 : 0.45);
        return c;
    };
    c.setLabel = (l: string) => {
        lbl.setText(l);
        fitLine(lbl, w - 70, fs, 16);
        return c;
    };
    fitLine(lbl, w - 70, fs, 16); // libellé long (« Défier <pseudo> ») : réduit sur une ligne pour tenir dans le bouton
    return c;
}

/** Bouton « ? » : ouvre le lexique des termes du jeu (présent sur tous les écrans). */
export function helpButton(s: Scene, x: number, y: number) {
    return roundButton(s, x, y, '?', () => openGlossary());
}

/** Vie des boutons : au survol, il grossit un peu et s'illumine (petit tic sonore) ; à l'appui, il s'enfonce ;
 *  au relâchement, il rebondit avec une gerbe d'étincelles. L'échelle de base est celle du bouton au premier survol. */
function juice(
    s: Scene,
    c: Phaser.GameObjects.Container,
    glow: Phaser.GameObjects.Components.Alpha & Phaser.GameObjects.GameObject,
    enabled: () => boolean,
    onClick: () => void,
    w: number,
    round = false,
) {
    let base = 0,
        hover = false,
        down = false;
    const b = () => (base ||= c.scaleX || 1);
    const to = (scale: number, ms: number, ease = 'Sine.out') =>
        s.tweens.add({ targets: c, scaleX: b() * scale, scaleY: b() * scale, duration: ms, ease });
    c.on('pointerover', (p?: Phaser.Input.Pointer) => {
        // au doigt, pas de survol : sinon le bouton reste grossi et illuminé (le doigt ne « sort » jamais)
        if (!enabled() || hover || isTouch(p)) return;
        hover = true;
        b();
        to(1.05, 120);
        s.tweens.add({ targets: glow, alpha: round ? 0.35 : 0.32, duration: 120 });
        sfx('hover');
    });
    c.on('pointerout', (p?: Phaser.Input.Pointer) => {
        hover = false;
        // au doigt, l'appui reste valable : le bouton rapetisse sous le doigt et le moindre tremblement le fait
        // « sortir » ; tap-guard.ts décide seul si le relâché compte (doigt resté près de son point d'appui)
        if (!isTouch(p)) down = false;
        if (base) to(1, 140);
        s.tweens.add({ targets: glow, alpha: 0, duration: 160 });
    });
    c.on('pointerdown', () => {
        if (!enabled()) return;
        down = true;
        b();
        to(0.93, 60);
        sfx('press');
    });
    c.on('pointerup', () => {
        if (!enabled()) return;
        if (!down && !hover) return;
        down = false;
        s.tweens.add({
            targets: c,
            scaleX: b() * (hover ? 1.05 : 1),
            scaleY: b() * (hover ? 1.05 : 1),
            duration: 220,
            ease: 'Back.out',
        });
        s.tweens.add({ targets: glow, alpha: { from: 0.6, to: hover ? 0.32 : 0 }, duration: 260 });
        if (!reducedMotion && s.textures.exists('spark'))
            sparks(
                s,
                c.x + (c.parentContainer?.x ?? 0),
                c.y + (c.parentContainer?.y ?? 0),
                0xffe08a,
                round ? 10 : 14,
                Math.max(120, w * 0.6),
            );
        onClick();
    });
}

/** Bouton rond (retour). */
/** Flèche « retour » centrée dans un bouton rond de diamètre `d` : trait crème cerclé de sombre, comme le texte des boutons. */
function backArrow(s: Scene, d: number) {
    const g = s.add.graphics(),
        L = d * 0.2,
        H = d * 0.15;
    const path = (w: number, col: number) => {
        g.lineStyle(w, col, 1);
        g.beginPath();
        g.moveTo(L, 0);
        g.lineTo(-L, 0);
        g.strokePath();
        g.beginPath();
        g.moveTo(-L + H, -H);
        g.lineTo(-L, 0);
        g.lineTo(-L + H, H);
        g.strokePath();
    };
    Object.assign(g, { lineCap: 'round', lineJoin: 'round' }); // propriétés lues par le rendu, absentes des types de Phaser
    path(d * 0.15, 0x0b0d14);
    path(d * 0.075, 0xf3ead8);
    return g;
}

function arrowIcon(s: Scene, d: number) {
    const im = s.add.image(0, 0, 'i_retour_a');
    return im.setScale((d * 0.62) / im.width);
}

/** Grossissement au survol, le même partout pour une même sorte d'élément. */
export const HOVER = {
    /** grandes tuiles (modes, campagnes, rangées de défis, peuples) */
    tile: 1.03,
    /** icônes, médaillons, pastilles, liens */
    icon: 1.08,
};

/** Options de hoverScale(). */
type HoverOptions = {
    /** grossissement (HOVER.tile ou HOVER.icon) ; HOVER.icon par défaut */
    k?: number;
    /** objet qui grossit, si ce n'est pas celui qu'on survole */
    target?: Phaser.GameObjects.Components.Transform;
    /** échelle de repos de la cible ; 1 par défaut */
    base?: number;
    /** survol actif seulement si cette condition est vraie au moment du survol */
    when?: () => boolean;
    /** actions en plus : au survol (true) et au départ du pointeur (false) */
    extra?: (over: boolean) => void;
};

/** Le pointeur est-il un doigt (écran tactile) ? Le survol ne s'applique qu'à la souris. */
export function isTouch(p?: Phaser.Input.Pointer): boolean {
    return !!p?.wasTouch;
}

/**
 * Seule façon de faire grossir un élément au survol : la cible grossit de `k` et revient à `base` au départ du pointeur.
 * Les boutons (button()) ont leur propre survol, avec halo et son.
 * @param obj Objet interactif survolé.
 */
export function hoverScale(obj: Phaser.GameObjects.GameObject, opts: HoverOptions = {}) {
    const k = opts.k ?? HOVER.icon;
    const target = opts.target ?? (obj as unknown as Phaser.GameObjects.Components.Transform);
    const base = opts.base ?? 1;
    const scene = obj.scene;

    obj.on('pointerover', (p?: Phaser.Input.Pointer) => {
        // au doigt, pas de survol : l'élément resterait grossi (le doigt ne « sort » jamais)
        if (isTouch(p) || (opts.when && !opts.when())) return;
        scene.tweens.add({ targets: target, scale: base * k, duration: 100 });
        opts.extra?.(true);
    });
    obj.on('pointerout', () => {
        scene.tweens.add({ targets: target, scale: base, duration: 100 });
        opts.extra?.(false);
    });

    return obj;
}

/** Pastille de compteur : la même partout (menu, onglets de quêtes, demandes d'amis). */
export type CountBadge = Phaser.GameObjects.Container & {
    /** Change le nombre affiché ; 0 cache la pastille. */
    setCount(n: number): void;
};

/**
 * Pastille rouge cerclée d'or avec un nombre (notifications, quêtes à réclamer, demandes d'amis).
 * @param x Centre horizontal (dans le conteneur parent).
 * @param y Centre vertical.
 * @param n Nombre affiché ; 0 : pastille cachée.
 * @param r Rayon (22 par défaut).
 */
export function countBadge(s: Scene, x: number, y: number, n: number, r = 22): CountBadge {
    const dot = s.add.circle(0, 0, r, 0xd83a2a).setStrokeStyle(Math.max(3, r * 0.16), 0xffe9a0);
    const label = text(s, 0, -2, '', Math.round(r * 1.15), '#ffffff');
    const badge = s.add.container(x, y, [dot, label]) as CountBadge;
    badge.setCount = (count: number) => {
        label.setText(String(count));
        badge.setVisible(count > 0);
    };
    badge.setCount(n);

    return badge;
}

/**
 * Logo du jeu en petit dans le bandeau, à partir de `x` (bord gauche), centré en `y` : toucher = retour à l'accueil
 * (comme le logo d'un site). Au survol il grossit un peu. Renvoie son bord droit.
 */
export function homeLogo(s: Scene, x: number, y: number, sc = 1, depth = 45): number {
    const logo = s.add.image(0, y, 'logo').setDepth(depth);
    logo.setScale((78 * sc) / logo.height);
    logo.setX(x + logo.displayWidth / 2);
    const base = logo.scale;
    hoverScale(logo.setInteractive({ useHandCursor: true }), { base });
    logo.on('pointerup', () => {
        sfx('click');
        s.cameras.main.fadeOut(220, 5, 6, 10);
        s.time.delayedCall(230, () => s.scene.start('menu'));
    });
    return x + logo.displayWidth;
}

export function roundButton(s: Scene, x: number, y: number, label: string, onClick: () => void, d = 118) {
    const bg = s.add.image(0, 0, 'bouton_rond').setDisplaySize(d, d);
    const glow = s.add.image(0, 0, 'bouton_rond').setDisplaySize(d, d).setBlendMode('ADD').setAlpha(0);
    // flèche retour dessinée (pas le caractère « ← » : sur téléphone il vient d'une police de secours, décalé du centre)
    // flèche retour : icône dessinée (argent et or) ; à défaut, flèche tracée
    const face =
        label === '←'
            ? s.textures.exists('i_retour_a')
                ? arrowIcon(s, d)
                : backArrow(s, d)
            : text(s, 0, -3, label, 56);
    const c = s.add.container(x, y, [bg, glow, face]);
    c.setSize(d, d).setInteractive({ useHandCursor: true });
    juice(
        s,
        c,
        glow,
        () => true,
        () => {
            onClick();
        },
        d,
        true,
    );
    return c;
}

/**
 * Largeur commune de toutes les fenêtres au téléphone : celle des fenêtres HTML (ui-dom.ts : largeur de l'écran moins
 * 24 px CSS de chaque côté), convertie en unités du jeu. Toutes les fenêtres ont ainsi la même largeur.
 */
export const PHONE_MODAL_W = Math.round(W - (2 * 24 * W) / Math.max(320, window.innerWidth || 375));
/** Téléphone : un pixel CSS en unités du jeu (pour donner aux fenêtres du jeu les tailles des fenêtres HTML). */
const CSS_PX = W / Math.max(320, window.innerWidth || 375);
/**
 * Téléphone debout : l'œillet de la caméra perce l'écran en haut, au milieu. Les rangées collées en haut laissent vide
 * une bande de CAMERA_HALF de chaque côté du centre ; les fenêtres commencent sous TOP_FREE.
 */
export const CAMERA_HALF = 64;
const TOP_FREE = LAND ? 0 : Math.round(36 * CSS_PX);

/** Bouton de fermeture des fenêtres : rond de fer à croix rouge (art/web/jouer_fermer, le même que les fenêtres HTML),
 *  avec la vie des boutons ronds (survol, appui, rebond). Diamètre `d`. */
export function closeButton(s: Scene, x: number, y: number, onClick: () => void, d = 88) {
    // jamais hors de l'écran (fenêtre presque aussi large que le téléphone : la croix y déborderait)
    x = Math.min(x, W - d / 2 - 10);
    y = Math.max(y, d / 2 + 10);
    if (!s.textures.exists('jouer_fermer')) return roundButton(s, x, y, '✕', onClick, d);
    const bg = s.add.image(0, 0, 'jouer_fermer').setDisplaySize(d, d);
    const glow = s.add.image(0, 0, 'jouer_fermer').setDisplaySize(d, d).setBlendMode('ADD').setAlpha(0);
    const c = s.add.container(x, y, [bg, glow]);
    c.setSize(d, d).setInteractive({ useHandCursor: true });
    juice(
        s,
        c,
        glow,
        () => true,
        () => {
            onClick();
        },
        d,
        true,
    );
    return c;
}

/** Options de l'en-tête. Ordinateur : boutons ronds « ? » (lexique) et « ♪ » (son), le son à `x`, l'aide à `x - gap`.
 *  Téléphone : un seul bouton « ☰ » à `x` qui déplie un petit menu (Lexique, Son) ; toucher ailleurs le replie.
 *
 * @param opt.rows choix ajoutés en tête du menu (ex. en partie : Abandonner, Journal)
 * @param opt.menu force le bouton « ☰ » et son menu, même sur ordinateur (en partie, pour un en-tête épuré)
 */
export function optionsButtons(
    s: Scene,
    x: number,
    y: number,
    opt: { scale?: number; depth?: number; gap?: number; rows?: MenuRow[]; menu?: boolean } = {},
) {
    const sc = opt.scale ?? 1,
        depth = opt.depth ?? 45;
    s.data.remove(HEAD_LEFT); // posé plus bas seulement si la bourse occupe la gauche de l'en-tête
    // ordinateur, connecté, hors partie : même barre du compte que l'accueil (pseudo ▾ + amis) ; réglages et lexique
    // sont dans le menu du compte
    if (LAND && !opt.menu && s.scene.key !== 'play' && account.online && account.pseudo) {
        accountBar(s, x, y, sc, depth);
        // à gauche, après le bouton retour (posé en x = 80 sur ces écrans) : logo (raccourci vers l'accueil), puis gemmes et trophées
        const logoRight = homeLogo(s, 80 + 76 * sc, y - 9 * sc, sc, depth); // le logo sert de raccourci vers l'accueil
        const walletRight = walletBar(s, logoRight + 24 * sc, y, sc, depth);
        // bord droit de ce qui occupe la gauche de l'en-tête : un bouton ajouté ensuite (parchemin…) se pose après
        s.data.set(HEAD_LEFT, walletRight);
        return;
    }
    if (LAND && !opt.menu) {
        soundButton(s, x, y).setScale(sc).setDepth(depth);
        helpButton(s, x - (opt.gap ?? 130) * sc, y)
            .setScale(sc)
            .setDepth(depth);
        // langue : pas en pleine partie (le changement recharge la page ; la place y est prise par le texte du tour)
        if (s.scene.key !== 'play') langButton(s, x - 2 * (opt.gap ?? 130) * sc, y, sc).setDepth(depth);
        return;
    }
    let m: { close: () => boolean } | null = null;
    const rows = [...homeRow(s), ...(opt.rows ?? [])];
    const open = () => {
        if (m?.close()) {
            m = null;
            return;
        }
        // connecté, hors partie : le menu du compte, comme sur l'accueil ; sinon réglages et lexique seulement
        m =
            account.online && account.pseudo && s.scene.key !== 'play'
                ? accountMenu(s, x, y, sc, btn, rows)
                : dropMenu(s, x, y, sc, depth, [...rows, ...settingsRows(s)], btn);
    };
    const btn = roundButton(s, x, y, '☰', open).setScale(sc).setDepth(depth);
    s.events.once('shutdown', () => m?.close());
}

/**
 * Rangée « Accueil » des menus ☰ (téléphone) : retour direct à l'accueil depuis n'importe quel écran, sans
 * remonter page par page (le paysage a déjà le logo pour ça). Absente de l'accueil lui-même, de la partie (drapeau
 * blanc) et de l'éditeur de deck (son ← demande d'abord s'il faut enregistrer).
 *
 * @param s  scène qui affiche le menu
 */
function homeRow(s: Scene): MenuRow[] {
    if (['menu', 'play', 'deck'].includes(s.scene.key)) return [];
    return [
        {
            img: texOr(s, 'i_accueil', 'logo'),
            label: L('Accueil', 'Home'),
            fn: () => {
                s.cameras.main.fadeOut(220, 5, 6, 10);
                s.time.delayedCall(230, () => s.scene.start('menu'));
            },
        },
    ];
}

/** Rangées communes aux menus déroulants : fenêtre Réglages (langue, musique, bruitages, conteur…), règles et lexique. */
export function settingsRows(s: Scene): MenuRow[] {
    return [
        { img: 'i_reglages', label: L('Réglages', 'Settings'), fn: () => openSettings(s) },
        { img: texOr(s, 'nav_regles', 'i_parchemin'), label: L('Règles', 'Rules'), fn: () => openRules() },
        { img: 'i_parchemin', label: L('Lexique', 'Glossary'), fn: () => openGlossary() },
    ];
}

export type MenuRow = {
    icon?: string;
    flag?: Lang;
    /** Image du jeu (clé de texture) à la place de l'icône ronde. */
    img?: string;
    label: string;
    /** Petite ligne sous le libellé (état, rappel). */
    sub?: string;
    fn: () => void;
    dim?: boolean;
    on?: boolean;
    /** Pastille rouge à droite (nombre de demandes…). */
    badge?: number;
    /** Rangée mise en avant en orange (action conseillée : garder sa progression, confirmer son e-mail). */
    warn?: boolean;
    /** Action à part (déconnexion) : texte rouge pâle. */
    danger?: boolean;
    /** Trait de séparation au-dessus de la rangée (groupe suivant). */
    sep?: boolean;
};

/** En-tête facultatif du menu déroulant : image (blason du rang), titre (pseudo) et ligne dessous. */
export type MenuHead = { img?: string; title: string; sub?: string };

/** Petit menu déroulant sous un bouton rond (en x, y) : une rangée par choix, icône ronde à gauche.
 *  Toucher un choix le referme puis lance son action ; toucher ailleurs le referme. `close()` renvoie true s'il était ouvert.
 *  Dessiné en HTML, au-dessus du canevas : il passe ainsi par-dessus les panneaux HTML (Amis…) au lieu d'être caché dessous. */
export function dropMenu(
    s: Scene,
    x: number,
    y: number,
    sc: number,
    _depth: number,
    rows: MenuRow[],
    owner?: Phaser.GameObjects.GameObject,
    head?: MenuHead,
    width = 400,
) {
    let menu: HTMLDivElement | null = null;
    // toucher le bouton qui a ouvert le menu : c'est lui qui le referme (sinon il le rouvrirait aussitôt)
    const outside = (_p: unknown, over: Phaser.GameObjects.GameObject[]) => {
        if (!over.some((o) => o === owner)) close();
    };
    // un appui ailleurs dans la page (hors canevas et hors menu) referme aussi le menu
    const domOutside = (e: Event) => {
        if (!(e.target instanceof HTMLCanvasElement) && !menu?.contains(e.target as Node)) close();
    };
    let raf = 0;
    const close = () => {
        const was = !!menu;
        cancelAnimationFrame(raf);
        s.input.off('pointerdown', outside);
        document.removeEventListener('pointerdown', domOutside, true);
        window.removeEventListener('resize', place);
        if (menu) {
            const m = menu;
            m.style.opacity = '0';
            m.style.pointerEvents = 'none';
            setTimeout(() => m.remove(), 160);
        }
        menu = null;
        return was;
    };
    const PW = width,
        RH = 96,
        // hauteur d'une rangée à l'écran, au plus (px CSS) : sur un grand écran, le menu à l'échelle du jeu était énorme
        // (téléphone : rangées plus petites que ça, inchangées)
        MAX_ROW = 56;
    // le menu suit le canevas (taille et position à l'écran) : mesures du jeu × échelle d'affichage, plafonnée
    const place = () => {
        if (!menu) return;
        const r = s.game.canvas.getBoundingClientRect(),
            px = r.width / W, // px CSS par unité de jeu
            k = Math.min(px * sc, MAX_ROW / RH),
            mw = (PW * k) / px; // largeur du menu, en unités de jeu
        const right = x < W / 2 ? x - 59 * sc + mw : x + 59 * sc;
        Object.assign(menu.style, {
            left: `${r.left + (right - mw) * px}px`,
            top: `${r.top + (y + 70 * sc) * (r.height / H)}px`,
            width: `${PW}px`,
            transform: `scale(${k})`,
        });
    };
    const img = (key: string) => {
        try {
            return s.textures.getBase64(key);
        } catch {
            return '';
        }
    };
    const esc = (t: string) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
    menu = document.createElement('div');
    menu.className = 'drop-menu';
    menu.innerHTML =
        `<style>
.drop-menu{position:fixed;z-index:60;transform-origin:0 0;box-sizing:border-box;padding:12px 0;background:#161b27;border:5px solid #b98a4a;border-radius:22px;
  box-shadow:6px 10px 0 rgba(0,0,0,.45);font-family:${FONT.replace(/"/g, "'")};opacity:0;margin-top:-16px;transition:opacity .16s,margin-top .16s cubic-bezier(.2,.8,.3,1)}
.drop-menu.on{opacity:1;margin-top:0}
.drop-menu .r{position:relative;display:flex;align-items:center;height:${RH}px;margin:0 10px;padding:0 0 0 20px;border-radius:12px;cursor:pointer;color:#f3ead8;font-size:36px;gap:20px}
.drop-menu .r+.r::before{content:'';position:absolute;left:10px;right:10px;top:-1px;height:2px;background:#3a3020}
.drop-menu .r:hover{background:rgba(240,194,75,.12)} .drop-menu .r.on{background:rgba(240,194,75,.14);color:#f0c24b} .drop-menu .r.on:hover{background:rgba(240,194,75,.2)}
.drop-menu .ic{position:relative;flex:none;width:72px;height:72px;display:grid;place-items:center;background:center/contain no-repeat;font-size:38px;color:#f3ead8;text-shadow:0 2px 0 #000}
.drop-menu .ic.flag{width:66px;height:66px;margin:0 3px}
.drop-menu .r.dim .ic{opacity:.5}
.drop-menu .t{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 2px 0 #000}
.drop-menu .ck{flex:none;width:50px;font-size:40px;color:#f0c24b}
/* glyphe posé au centre du disque de bois (l'image a son ombre en bas : le disque est un peu plus haut) */
.drop-menu .ic .g{display:block;line-height:1;transform:translateY(-3px);text-shadow:none}
/* même liseré sombre autour de toutes les icônes (lettre, dessin ou image) */
.drop-menu .ic .g{filter:drop-shadow(2px 0 0 #1a120a) drop-shadow(-2px 0 0 #1a120a) drop-shadow(0 2px 0 #1a120a) drop-shadow(0 -2px 0 #1a120a)}
/* image illustrée (buste, cadenas, roue…) posée seule, sans disque ni contour ajouté */
.drop-menu .ic .pic{display:block;width:62px;height:62px;background:center/contain no-repeat}
.drop-menu .tx{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center}
.drop-menu .tx .t{flex:none}
.drop-menu .sub{font-size:22px;color:#9a927f;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-family:Nunito,system-ui;font-weight:800}
.drop-menu .bd{flex:none;min-width:44px;height:44px;margin-right:18px;padding:0 10px;box-sizing:border-box;border-radius:22px;background:#e0303a;border:3px solid #fff;color:#fff;font-size:26px;display:grid;place-items:center}
.drop-menu .r.warn{background:rgba(255,179,107,.12);color:#ffb36b} .drop-menu .r.warn .sub{color:#e9c9a4}
.drop-menu .r.danger{color:#ff9a8f}
.drop-menu .r.sep{margin-top:14px} .drop-menu .r.sep::before{content:'';position:absolute;left:10px;right:10px;top:-8px;height:3px;background:#5a4426}
.drop-menu .hd{display:flex;align-items:center;gap:18px;margin:0 10px 10px;padding:6px 18px 18px;border-bottom:3px solid #5a4426}
.drop-menu .hd .em{flex:none;width:92px;height:92px;background:center/contain no-repeat}
.drop-menu .hd .tt{font-size:42px;color:#f0c24b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 2px 0 #000}
.drop-menu .hd .sub{font-size:24px}
</style>` +
        (head
            ? `<div class="hd">${head.img ? `<span class="em" style="background-image:url(${img(head.img)})"></span>` : ''}<div class="tx"><span class="tt">${esc(head.title)}</span>${head.sub ? `<span class="sub">${esc(head.sub)}</span>` : ''}</div></div>`
            : '') +
        rows
            .map((r, i) => {
                const cls = ['r', r.on && 'on', r.dim && 'dim', r.warn && 'warn', r.danger && 'danger', r.sep && 'sep']
                    .filter(Boolean)
                    .join(' ');
                const ic = r.img
                    ? `<span class="ic"><span class="pic" style="background-image:url(${img(r.img)})"></span></span>`
                    : `<span class="ic${r.flag ? ' flag' : ''}" style="background-image:url(${r.flag ? img(flagKey(s, r.flag)) : img('bouton_rond')})">${r.flag ? '' : `<span class="g">${esc(r.icon ?? '')}</span>`}</span>`;
                const label = r.sub
                    ? `<span class="tx"><span class="t">${esc(r.label)}</span><span class="sub">${esc(r.sub)}</span></span>`
                    : `<span class="t">${esc(r.label)}</span>`;
                return `<div class="${cls}" data-i="${i}">${ic}${label}${r.badge ? `<span class="bd">${r.badge}</span>` : ''}${r.on ? '<span class="ck">✓</span>' : ''}</div>`;
            })
            .join('');
    menu.querySelectorAll<HTMLElement>('.r').forEach((el) =>
        el.addEventListener('click', () => {
            const r = rows[Number(el.dataset.i)];
            sfx('click');
            close();
            r.fn();
        }),
    );
    document.body.appendChild(menu);
    place();
    // libellé trop long : police réduite jusqu'à ce qu'il tienne dans sa rangée
    menu.querySelectorAll<HTMLElement>('.t').forEach((t) => {
        let f = 36;
        while (t.scrollWidth > t.clientWidth && f > 20) t.style.fontSize = `${--f}px`;
    });
    requestAnimationFrame(() => menu?.classList.add('on'));
    window.addEventListener('resize', place);
    const follow = () => {
        place();
        raf = requestAnimationFrame(follow);
    };
    raf = requestAnimationFrame(follow);
    // toucher en dehors : repli (au prochain appui, pas celui qui vient d'ouvrir)
    s.time.delayedCall(0, () => {
        if (menu) {
            s.input.on('pointerdown', outside);
            document.addEventListener('pointerdown', domOutside, true);
        }
    });
    s.events.once('shutdown', close);
    return { close };
}

/** Liste des langues avec leur drapeau, la langue actuelle cochée. */
function langMenu(s: Scene, x: number, y: number, sc: number, depth: number, owner?: Phaser.GameObjects.GameObject) {
    return dropMenu(
        s,
        x,
        y,
        sc,
        depth,
        LANGS.map((l) => ({ flag: l.id, label: l.name, on: l.id === LANG, fn: () => switchLang(s, l.id) })),
        owner,
    );
}

/** Change de langue en douceur : l'écran s'assombrit avec un mot dans la nouvelle langue, puis la page se recharge
 *  (les textes sont fixés au chargement). */
export function switchLang(s: Scene, l: Lang) {
    if (l === LANG) return;
    const veil = s.add
        .rectangle(W / 2, H / 2, W, H, 0x06070c, 1)
        .setDepth(10000)
        .setAlpha(0)
        .setInteractive();
    const f = s.add
        .image(W / 2, H / 2 - 60, flagKey(s, l))
        .setDisplaySize(150, 150)
        .setDepth(10001)
        .setAlpha(0);
    const t = text(s, W / 2, H / 2 + 70, l === 'fr' ? 'Français…' : 'English…', 52, '#f0c24b')
        .setDepth(10001)
        .setAlpha(0);
    s.tweens.add({
        targets: [veil, f, t],
        alpha: 1,
        duration: 260,
        ease: 'Sine.out',
        onComplete: () => s.time.delayedCall(120, () => setLang(l)),
    });
}

/** Bouton rond de langue (ordinateur) : le drapeau de la langue actuelle ; toucher = liste des langues. */
export function langButton(s: Scene, x: number, y: number, sc = 1) {
    let m: { close: () => boolean } | null = null;
    const b = roundButton(s, x, y, '', () => {
        if (m?.close()) {
            m = null;
            return;
        }
        m = langMenu(s, x, y, sc, b.depth, b);
    });
    b.setScale(sc);
    b.addAt(s.add.image(0, -2, flagKey(s, LANG)).setDisplaySize(70, 70), 2);
    return b;
}

/** Réglage du son : icône et libellé (menu téléphone). */
const SOUND_ICON: Record<SoundMode, string> = { on: '♪', sfx: '♪', music: '♪', off: '✕' };
const SOUND_LABEL: Record<SoundMode, string> = {
    on: L('Son : musique et bruitages', 'Sound: music and effects'),
    sfx: L('Son : bruitages seuls', 'Sound: effects only'),
    music: L('Son : musique seule', 'Sound: music only'),
    off: L('Son : coupé', 'Sound: off'),
};

/** Bouton rond du son, 3 réglages à la suite : tout → musique coupée (bruitages gardés) → tout coupé.
 *  Icône : ♪ (tout), ♪ barré de rouge (plus de musique), haut-parleur barré d'une croix rouge (silence). */
export function soundButton(s: Scene, x: number, y: number) {
    const b = roundButton(s, x, y, '♪', () => {
        cycleSound();
        draw();
    });
    const note = b.list[2] as Phaser.GameObjects.Text;
    const g = s.add.graphics();
    b.add(g);
    const draw = () => {
        const m = soundMode();
        g.clear();
        note.setVisible(m !== 'off');
        if (m === 'sfx')
            g.lineStyle(9, 0x000000, 0.8)
                .lineBetween(-30, 30, 30, -30)
                .lineStyle(6, 0xe8402a, 1)
                .lineBetween(-30, 30, 30, -30);
        if (m === 'off') {
            // haut-parleur (blanc cassé, contour sombre) et croix rouge
            g.fillStyle(0xf3ead8, 1).lineStyle(4, 0x1a120a, 1);
            g.beginPath();
            g.moveTo(-30, -11);
            g.lineTo(-16, -11);
            g.lineTo(0, -26);
            g.lineTo(0, 26);
            g.lineTo(-16, 11);
            g.lineTo(-30, 11);
            g.closePath();
            g.fillPath();
            g.strokePath();
            g.lineStyle(6, 0xe8402a, 1).lineBetween(10, -12, 30, 12).lineBetween(10, 12, 30, -12);
        }
        b.setAlpha(m === 'off' ? 0.7 : 1);
    };
    draw();
    return b;
}

/** Étiquette de cuir avec texte. */
/**
 * Étiquette avec un texte (statut, compteur…), étirée par le milieu pour suivre la longueur du texte.
 *
 * @param key texture du fond : `etiquette` (par défaut) ou `pastille_tour` (bois cerclé d'or, statut du tour)
 */
/**
 * Fond d'un champ (recherche, menu déroulant) : l'étiquette de cuir du jeu, étirée en largeur sans déformer ses bouts.
 *
 * @param s  scène
 * @param x  centre
 * @param y  centre
 * @param w  largeur
 * @param h  hauteur
 */
export function fieldBg(s: Scene, x: number, y: number, w: number, h: number) {
    const t = texSize(s, 'etiquette'),
        k = h / t.h;
    return s.add
        .nineslice(x, y, 'etiquette', undefined, w / k, t.h, t.w * 0.25, t.w * 0.25, t.h * 0.4, t.h * 0.4)
        .setScale(k);
}

export function pill(s: Scene, x: number, y: number, label: string, color = '#f6e7cc', size = 32, key = 'etiquette') {
    const t = texSize(s, key);
    const lbl = text(s, 0, -1, label, size, color);
    const h = size * 2.1;
    // la texture est mise à l'échelle de la hauteur voulue : ses bouts arrondis gardent leur forme
    const k = key === 'etiquette' ? 1 : h / t.h;
    const sideW = key === 'etiquette' ? t.w * 0.25 : t.h * 0.5;
    const widthOf = () => Math.max(150, lbl.width + 70) / k;
    const bg = s.add
        .nineslice(
            0,
            0,
            key,
            undefined,
            widthOf(),
            h / k,
            sideW,
            sideW,
            key === 'etiquette' ? t.h * 0.4 : 0,
            key === 'etiquette' ? t.h * 0.4 : 0,
        )
        .setScale(k);
    const c = s.add.container(x, y, [bg, lbl]) as Phaser.GameObjects.Container & {
        set(label: string, color?: string): void;
    };
    c.set = (l: string, col?: string) => {
        lbl.setText(l);
        if (col) lbl.setColor(col);
        bg.setSize(widthOf(), h / k);
    };
    return c;
}

/** Image plein écran recadrée (comme background-size: cover). */
export function cover(s: Scene, key: string, depth = -10) {
    // en paysage, le décor dédié (`<clé>_l`, format 16:9) remplace le décor portrait
    if (LAND && s.textures.exists(`${key}_l`)) key = `${key}_l`;
    const img = s.add.image(W / 2, H / 2, key).setDepth(depth);
    const sc = Math.max(W / img.width, H / img.height);
    return img.setScale(sc);
}

/** Effet visuel (sprite fx_*) : apparaît, grossit, s'efface. */
/** `sound` : false quand l'appelant joue déjà son propre bruitage (impacts typés, voir projectiles.ts). */
export function fx(s: Scene, key: string, x: number, y: number, size: number, delay = 0, sound = true) {
    if (sound && FX_SOUND[key]) sfx(FX_SOUND[key], delay / 1000);
    if (reducedMotion) return;
    const img = s.add.image(x, y, key).setDepth(900).setAlpha(0);
    const base = size / Math.max(img.width, img.height);
    img.setScale(base * 0.25).setAngle(-10);
    s.tweens.chain({
        targets: img,
        tweens: [
            { scale: base * 1.08, alpha: 1, angle: 0, duration: 170, delay, ease: 'Back.out' },
            { scale: base * 1.25, alpha: 0, duration: 520, delay: 120, ease: 'Sine.in' },
        ],
        onComplete: () => img.destroy(),
    });
}

/** Gerbe d'étincelles (particules). */
// ---------- fenêtres (modales) : entrée et sortie animées ----------
// Une fenêtre = une liste d'objets posés à plat sur la scène (voile plein écran, panneau, textes, boutons…).
// modalIn : le voile apparaît en fondu, le reste jaillit du centre (rebond léger) ; modalOut : tout se replie en
// fondu, puis est détruit. Un voile = un rectangle aussi large que l'écran.
type Modal = Phaser.GameObjects.GameObject & {
    x: number;
    y: number;
    scaleX: number;
    scaleY: number;
    alpha: number;
    width?: number;
    setAlpha?: (a: number) => unknown;
};
const isVeil = (o: Modal) => o instanceof Phaser.GameObjects.Rectangle && (o.width ?? 0) >= W - 1;
export function modalIn(s: Scene, objs: Phaser.GameObjects.GameObject[], cx = W / 2, cy = H / 2, delay = 0) {
    const K = 0.8;
    for (const g of objs as Modal[]) {
        if (!g.active || typeof g.x !== 'number') continue;
        const a = g.alpha ?? 1;
        if (isVeil(g)) {
            g.alpha = 0;
            s.tweens.add({ targets: g, alpha: a, duration: 200, ease: 'Sine.out' });
            continue;
        }
        const x = g.x,
            y = g.y,
            sx = g.scaleX,
            sy = g.scaleY;
        g.x = cx + (x - cx) * K;
        g.y = cy + (y - cy) * K + 30;
        g.scaleX = sx * K;
        g.scaleY = sy * K;
        g.alpha = 0;
        s.tweens.add({ targets: g, x, y, scaleX: sx, scaleY: sy, duration: 340, delay, ease: 'Back.out' });
        s.tweens.add({ targets: g, alpha: a, duration: 180, delay, ease: 'Sine.out' });
    }
}
export function modalOut(s: Scene, objs: Phaser.GameObjects.GameObject[], done?: () => void, cx = W / 2, cy = H / 2) {
    const live = (objs as Modal[]).filter((o) => o.active && !o.getData?.('closing'));
    if (!live.length) {
        done?.();
        return;
    }
    for (const g of live) {
        g.setData('closing', true);
        g.disableInteractive?.();
        s.tweens.killTweensOf(g);
        if (isVeil(g) || typeof g.x !== 'number') {
            s.tweens.add({ targets: g, alpha: 0, duration: 200 });
            continue;
        }
        const K = 0.86;
        s.tweens.add({
            targets: g,
            x: cx + (g.x - cx) * K,
            y: cy + (g.y - cy) * K + 20,
            scaleX: g.scaleX * K,
            scaleY: g.scaleY * K,
            alpha: 0,
            duration: 170,
            ease: 'Cubic.in',
        });
    }
    s.time.delayedCall(210, () => {
        live.forEach((o) => o.destroy());
        done?.();
    });
}

export function sparks(s: Scene, x: number, y: number, tint: number, n = 18, speed = 420) {
    if (reducedMotion) return;
    const e = s.add
        .particles(x, y, 'spark', {
            speed: { min: speed * 0.3, max: speed },
            angle: { min: 0, max: 360 },
            lifespan: { min: 300, max: 650 },
            scale: { start: 1.1, end: 0 },
            alpha: { start: 1, end: 0 },
            tint,
            blendMode: 'ADD',
            gravityY: 600,
            emitting: false,
        })
        .setDepth(910);
    e.explode(n);
    s.time.delayedCall(800, () => e.destroy());
}

/** Chiffre flottant (dégâts en rouge, soins en vert). */
export function floatNum(s: Scene, x: number, y: number, value: number) {
    if (reducedMotion) return;
    const t = text(s, x, y, (value > 0 ? '+' : '') + value, 64, value > 0 ? '#6be28b' : '#ff6a62')
        .setDepth(950)
        .setScale(0.6);
    s.tweens.chain({
        targets: t,
        tweens: [
            { scale: 1.25, y: y - 20, duration: 150, ease: 'Back.out' },
            { y: y - 110, alpha: 0, scale: 1, duration: 750, ease: 'Sine.in' },
        ],
        onComplete: () => t.destroy(),
    });
}

/** Grande bannière violette (changement de tour). */
export function banner(s: Scene, label: string, icon?: string) {
    sfx('turn');
    if (reducedMotion) return;
    const bw = Math.min(W * (LAND ? 0.5 : 0.72), 640);
    // bannière qui flotte : le tissu est tendu sur une « corde » de points (Rope) qui ondule, vague qui court le long
    // de la bannière ; un peu plus claire sur les pentes qui montent, plus sombre dans celles qui descendent
    const tex = s.textures.get('banniere_tour'),
        src = tex.getSourceImage() as { width: number; height: number };
    const N = 48,
        sc = bw / src.width,
        bh = src.height * sc;
    const pts = Array.from({ length: N }, (_, i) => ({ x: -src.width / 2 + (src.width * i) / (N - 1), y: 0 }));
    const rope = s.add.rope(0, 0, 'banniere_tour', undefined, pts).setScale(sc);
    const items: Phaser.GameObjects.GameObject[] = [rope];
    const inner = s.add.container(0, 0); // texte et icône : suivent le tissu au centre
    // « Titre · suite » : titre en grand (avec l'icône), la suite en dessous, plus petite.
    const [head, ...rest] = label.split(' · ');
    const sub = rest.join(' · ');
    const ty = sub ? -20 : -4;
    const t = text(s, icon ? 26 : 0, ty, head, 42, '#ffe9a8');
    fit(t, bw * 0.58, 56, 42, 22);
    inner.add(t);
    if (icon) inner.add(s.add.image(t.x - t.displayWidth / 2 - 30, ty, icon).setDisplaySize(52, 52));
    if (sub) inner.add(fit(text(s, 0, 24, sub, 28, '#f3ead8'), bw * 0.6, 40, 28, 18));
    items.push(inner);
    const c = s.add
        .container(W / 2, H * 0.42, items)
        .setDepth(980)
        .setAlpha(0)
        .setScale(0.8);
    const amp = bh * 0.045,
        K = (Math.PI * 2 * 1.4) / (N - 1); // hauteur de la vague ; 1,4 vague sur la largeur
    const cols: number[] = new Array(N).fill(0xffffff);
    let ph = 0;
    const stop = () => s.events.off('update', wave);
    const wave = (_t: number, dt: number) => {
        if (!rope.active || !rope.points?.length) {
            stop();
            return;
        } // bannière détruite (fin d'animation, écran fermé)
        ph += dt * 0.0055;
        for (let i = 0; i < N; i++) {
            const a = ph - i * K,
                edge = 0.55 + 0.45 * Math.sin((Math.PI * i) / (N - 1)); // les pointes bougent un peu moins
            rope.points[i].y = (Math.sin(a) * amp * edge) / sc;
            const l = Math.round(234 + 21 * Math.cos(a));
            cols[i] = (l << 16) | (l << 8) | l;
        }
        rope.setColors(cols);
        rope.setDirty();
        inner.y = Math.sin(ph - ((N - 1) / 2) * K) * amp * 0.8;
    };
    wave(0, 0);
    s.events.on('update', wave);
    c.once('destroy', stop);
    s.events.once('shutdown', stop);
    s.tweens.chain({
        targets: c,
        tweens: [
            { alpha: 1, scale: 1, duration: 220, ease: 'Back.out' },
            { alpha: 1, duration: 900 },
            { alpha: 0, y: H * 0.42 - 30, duration: 320 },
        ],
        onComplete: () => c.destroy(),
    });
}

/** Petit tremblement de caméra. */
export const shake = (s: Scene, strength = 0.004) => {
    if (!reducedMotion) s.cameras.main.shake(200, strength);
};

/** Défilement au doigt / à la souris avec inertie (lancer) et molette.
 *  `axis` : 'x' ou 'y' ; `min` : position minimale (≤ 0), la maximale est 0 ; `apply(v)` : place le contenu.
 *  `zone` (coordonnées écran) : le geste ne compte que s'il commence dans cette zone — indispensable quand une même
 *  scène a deux listes qui défilent (sinon les deux bougent ensemble).
 *  Renvoie `moved()` : vrai si le dernier geste était un glisser (pour ne pas le prendre pour un toucher), et `set(v)`. */
export function dragScroll(
    s: Scene,
    axis: 'x' | 'y',
    min: number,
    apply: (v: number) => void,
    enabled: () => boolean = () => true,
    zone?: { x: number; y: number; w: number; h: number },
) {
    const inZone = (p: Phaser.Input.Pointer) => {
        if (!zone) return true;
        const x = p.x / RES,
            y = p.y / RES;
        return x >= zone.x && x <= zone.x + zone.w && y >= zone.y && y <= zone.y + zone.h;
    };
    let pos = 0,
        vel = 0,
        last: number | null = null,
        lastT = 0,
        moved = 0,
        held = false;
    const clamp = (v: number) => Math.max(min, Math.min(0, v));
    const set = (v: number) => {
        pos = clamp(v);
        apply(pos);
    };
    const coord = (p: Phaser.Input.Pointer) => (axis === 'x' ? p.x : p.y) / RES;
    const down = (p: Phaser.Input.Pointer) => {
        if (!enabled() || !inZone(p)) return;
        held = true;
        last = coord(p);
        lastT = p.time;
        vel = 0;
        moved = 0;
    };
    const move = (p: Phaser.Input.Pointer) => {
        if (!held || last === null || !p.isDown || !enabled()) return;
        const c = coord(p),
            d = c - last,
            dt = Math.max(1, p.time - lastT);
        moved += Math.abs(d);
        last = c;
        lastT = p.time;
        // tremblement du doigt (moins que TAP_SLOP depuis l'appui) : la liste ne bouge pas, ce n'est pas un glisser
        if (moved <= TAP_SLOP) return;
        vel = 0.75 * (d / dt) + 0.25 * vel; // vitesse lissée (px/ms)
        set(pos + d);
    };
    const release = () => {
        if (moved <= TAP_SLOP) vel = 0; // simple toucher : pas d'élan au lâcher
        held = false;
        last = null;
    };
    // molette : on vise une position, rejointe en douceur (pas de saut brusque)
    let target: number | null = null;
    const wheel = (p: Phaser.Input.Pointer, _o: unknown, dx: number, dy: number) => {
        if (!enabled() || !inZone(p)) return;
        vel = 0;
        target = clamp((target ?? pos) - (axis === 'x' ? dx || dy : dy) * 1.2);
    };
    // inertie : la vitesse décroît après le lâcher
    const tick = (_t: number, dt: number) => {
        if (target !== null && !held) {
            const d = target - pos;
            if (Math.abs(d) < 0.5) {
                set(target);
                target = null;
            } else set(pos + d * Math.min(1, dt / 90));
            return;
        }
        if (held) target = null;
        if (held || Math.abs(vel) < 0.02) return;
        set(pos + vel * dt);
        vel *= Math.pow(0.94, dt / 16.7);
        if (pos === min || pos === 0) vel = 0;
    };
    const destroy = () => {
        s.input
            .off('pointerdown', down)
            .off('pointermove', move)
            .off('pointerup', release)
            .off('pointerupoutside', release)
            .off('wheel', wheel);
        s.events.off('update', tick).off('shutdown', destroy);
    };
    s.input
        .on('pointerdown', down)
        .on('pointermove', move)
        .on('pointerup', release)
        .on('pointerupoutside', release)
        .on('wheel', wheel);
    s.events.on('update', tick).once('shutdown', destroy);
    return { moved: () => moved > TAP_SLOP, set, get: () => pos, destroy };
}

/** « overflow: hidden » pour une liste qui défile : le conteneur est posé loin à droite du monde (hors de l'écran
 *  principal) et montré par une 2e caméra dont la fenêtre est exactement `rect` (coordonnées écran) ; ce qui sort de la
 *  zone est découpé net. Les enfants gardent leurs coordonnées écran habituelles. Marche en WebGL comme en Canvas.
 *  Attention : la caméra se dessine par-dessus tout ; elle se cache seule sous une fenêtre (modal) ouverte après elle, sinon
 *  la cacher avec `hide(true)` pendant une fiche agrandie, ou donner
 *  `hideWhen()`, consulté à chaque image) ; le pointeur garde un worldY normal dans la zone mais son worldX y est décalé
 *  (pour les tests de zone, utiliser `screenXY(p)`). Une caméra cachée ne reçoit plus les touchers.
 *  Les fondus de la caméra principale (fadeIn / fadeOut) sont reproduits sur la zone.
 *  Renvoie { hide, destroy } (destroy aussi appelé à la fermeture de la scène ou à la destruction du conteneur). */
const CLIP_OFF = 100000;
let clipN = 0;
/** Marque du voile d'une fenêtre ouverte (modal), lue par clipView. */
const MODAL_VEIL = 'modalVeil';

/** Nombre de fenêtres (modal) ouvertes dans la scène. */
function openModals(s: Scene): number {
    let n = 0;
    for (const o of s.children.list) if (o.active && o.getData?.(MODAL_VEIL)) n++;
    return n;
}

export function clipView(
    s: Scene,
    content: Phaser.GameObjects.Container,
    rect: { x: number; y: number; w: number; h: number },
    hideWhen?: () => boolean,
) {
    const off = CLIP_OFF * (1 + (clipN++ % 20)); // plusieurs listes découpées à la fois : chacune sa région du monde
    content.x += off;
    // la caméra principale est zoomée de RES (écrans haute densité) : fenêtre en pixels du canevas, même zoom
    const cam = s.cameras
        .add(Math.round(rect.x * RES), Math.round(rect.y * RES), Math.round(rect.w * RES), Math.round(rect.h * RES))
        .setZoom(RES)
        .centerOn(rect.x + off + rect.w / 2, rect.y + rect.h / 2);
    const main = s.cameras.main;
    const fadeIn = (_c: unknown, _e: unknown, d: number, r: number, g: number, b: number) => cam.fadeIn(d, r, g, b);
    const fadeOut = (_c: unknown, _e: unknown, d: number, r: number, g: number, b: number) => cam.fadeOut(d, r, g, b);
    main.on('camerafadeinstart', fadeIn);
    main.on('camerafadeoutstart', fadeOut);
    const f = main.fadeEffect as Phaser.Cameras.Scene2D.Effects.Fade & { red: number; green: number; blue: number };
    if (f.isRunning)
        (f.direction ? cam.fadeOut : cam.fadeIn).call(
            cam,
            Math.max(1, f.duration * (1 - f.progress)),
            f.red,
            f.green,
            f.blue,
        );
    let alive = true,
        hidden = false;
    // une liste découpée a sa propre caméra, dessinée par-dessus toute la scène : une fenêtre ouverte après elle
    // serait cachée dessous. Elle se masque donc tant qu'une fenêtre plus récente qu'elle est ouverte (celles d'une
    // fenêtre, créées avec elle, restent visibles).
    const level = openModals(s);
    // chaque objet n'est dessiné que par sa caméra : la principale ignore la liste (posée hors de son champ, elle la
    // dessinait quand même, pour rien) et la caméra de découpe ignore le reste de la scène (fond, barres, boutons)
    const camFilter = (o: Phaser.GameObjects.GameObject) => o as unknown as { cameraFilter: number };
    camFilter(content).cameraFilter |= main.id;
    const root = (() => {
        let o: Phaser.GameObjects.GameObject = content;
        while (o.parentContainer) o = o.parentContainer;
        return o;
    })();
    const ignoreOthers = () => {
        for (const o of s.children.list) if (o !== root) camFilter(o).cameraFilter |= cam.id;
    };
    /** Une fenêtre posée au-dessus de la liste est en train de se replier (modalOut) : la liste attend la fin de
     *  l'animation pour revenir, sinon sa caméra la dessinerait par-dessus la fenêtre qui s'efface. */
    const closingAbove = () => {
        const list = s.children.list,
            from = list.indexOf(root);
        for (let i = from + 1; i < list.length; i++) {
            const o = list[i] as Modal;
            if (o.active && o.getData?.('closing') && isVeil(o)) return true;
        }
        return false;
    };
    const tick = () => {
        if (!alive) return;
        cam.setVisible(!(hidden || hideWhen?.() || openModals(s) > level || closingAbove()));
        ignoreOthers(); // objets ajoutés depuis l'image précédente
    };
    s.events.on('postupdate', tick);
    const destroy = () => {
        if (!alive) return;
        alive = false;
        // numéros de caméra réutilisés ensuite : on efface nos marques pour ne pas cacher les objets à une future caméra
        for (const o of s.children.list) camFilter(o).cameraFilter &= ~cam.id;
        camFilter(content).cameraFilter &= ~main.id;
        s.cameras.remove(cam);
        s.events.off('postupdate', tick);
        main.off('camerafadeinstart', fadeIn);
        main.off('camerafadeoutstart', fadeOut);
    };
    s.events.once('shutdown', destroy);
    content.once('destroy', destroy);
    tick();
    return {
        hide: (h: boolean) => {
            hidden = h;
            tick();
        },
        destroy,
    };
}

/** Position écran (surface logique W × H) du pointeur, quelle que soit la caméra sous lui (voir clipView). */
export const screenXY = (p: Phaser.Input.Pointer) => ({ x: p.x / RES, y: p.y / RES });

/**
 * Ruban de parchemin (ruban_nom) étiré par le milieu : les bouts enroulés gardent leur forme.
 * Seule façon de dessiner ce ruban (titres de fenêtre, nom du héros, événements, étapes de campagne).
 * @param x Centre horizontal.
 * @param y Centre vertical.
 * @param w Largeur affichée.
 * @param h Hauteur affichée.
 * @returns Le ruban (NineSlice mis à l'échelle).
 */
export function ribbon(s: Scene, x: number, y: number, w: number, h: number): Phaser.GameObjects.NineSlice {
    const src = texSize(s, 'ruban_nom');
    const k = h / src.h;
    const end = src.w * 0.3;

    return s.add.nineslice(x, y, 'ruban_nom', undefined, w / k, src.h, end, end, 0, 0).setScale(k);
}

/** Largeur affichée d'un bout enroulé du ruban pour une hauteur `h` (pour réserver la place du texte). */
export function ribbonEnd(s: Scene, h: number): number {
    const src = texSize(s, 'ruban_nom');

    return src.w * 0.3 * (h / src.h);
}

/** Largeur naturelle du ruban (image non étirée) pour une hauteur `h`. */
export function ribbonNaturalWidth(s: Scene, h: number): number {
    const src = texSize(s, 'ruban_nom');

    return src.w * (h / src.h);
}

/** Titre de fenêtre sur le ruban de parchemin (voir ribbon()).
 *  Centré en (x, y) ; `maxW` : largeur maximale du ruban ; `size` : taille du texte. Renvoie un conteneur. */
export function ribbonTitle(
    s: Scene,
    x: number,
    y: number,
    label: string,
    maxW = 700,
    size = 50,
): Phaser.GameObjects.Container {
    const rh = size * 2.3;
    const end = ribbonEnd(s, rh);
    const t = s.add
        .text(0, -rh * 0.07, label, { fontFamily: FONT, fontSize: `${size}px`, color: '#3a2412' })
        .setOrigin(0.5);
    fitLine(t, maxW - end * 2.4, size, 18); // toujours sur une ligne (jamais un « ? » seul en dessous)
    const rw = Math.min(maxW, Math.max(ribbonNaturalWidth(s, rh), t.displayWidth + end * 2.6));

    return s.add.container(x, y, [ribbon(s, 0, 0, rw, rh), t]).setSize(rw, rh);
}

/** Barre de défilement verticale dans le style du jeu : rail de bois (art/ui/defil_rail) et poignée dorée
 *  (art/ui/defil_poignee) qu'on peut tirer. Centrée en x, de `top` sur `h` px. `view` : hauteur visible, `full` : hauteur
 *  du contenu ; `get()` / `set(v)` : position de défilement (0 en haut, `min` ≤ 0 en bas). Suit le défilement à chaque image.
 *  Rien n'est affiché si tout le contenu tient. Renvoie les objets créés (à détruire avec la liste). */
export function scrollBar(
    s: Scene,
    x: number,
    top: number,
    h: number,
    view: number,
    full: number,
    min: number,
    get: () => number,
    set: (v: number) => void,
    depth = 50,
): Phaser.GameObjects.GameObject[] {
    if (min >= 0 || full <= view) return [];
    const th = Math.max(90, (h * view) / full),
        tw = 30;
    const rail = s.textures.exists('defil_rail')
        ? s.add.nineslice(x, top + h / 2, 'defil_rail', undefined, 26, h, 0, 0, 40, 40)
        : s.add.rectangle(x, top + h / 2, 10, h, 0x000000, 0.35);
    // poignée : pilule lisse (defil_lisse) qui s'allonge, rainures (defil_grip) posées au milieu à leur taille : jamais étirées
    const pk = texOr(s, 'defil_lisse', 'defil_poignee');
    const thumb = (
        s.textures.exists(pk)
            ? s.add.nineslice(x, top + th / 2, pk, undefined, tw, th, 0, 0, 30, 30)
            : s.add.rectangle(x, top + th / 2, 10, th, 0xf0c24b, 0.85)
    ).setInteractive({ useHandCursor: true, draggable: true });
    // reflet au survol : copie additive de la poignée, visible tant que le pointeur est dessus ou qu'on la tire
    const grip = s.textures.exists('defil_grip') ? s.add.image(x, thumb.y, 'defil_grip').setScale(tw / 40) : null;
    const glow = (
        s.textures.exists(pk)
            ? s.add.nineslice(x, thumb.y, pk, undefined, tw, th, 0, 0, 30, 30)
            : s.add.rectangle(x, thumb.y, 10, th, 0xffffff, 1)
    )
        .setBlendMode('ADD')
        .setAlpha(0);
    rail.setDepth(depth);
    thumb.setDepth(depth + 1);
    grip?.setDepth(depth + 1.5);
    glow.setDepth(depth + 2);
    let over = false,
        dragging = false;
    const lit = () => {
        s.tweens.killTweensOf(glow);
        s.tweens.add({ targets: glow, alpha: over || dragging ? 0.35 : 0, duration: 120 });
    };
    thumb.on('pointerover', () => {
        over = true;
        lit();
    });
    thumb.on('pointerout', () => {
        over = false;
        lit();
    });
    thumb.on('dragstart', () => {
        dragging = true;
        lit();
    });
    thumb.on('dragend', () => {
        dragging = false;
        lit();
    });
    // saisir la poignée ne lance pas aussi le glisser de la liste (dragScroll écoute les appuis de toute la scène)
    thumb.on('pointerdown', (_p: unknown, _x: unknown, _y: unknown, e: { stopPropagation(): void }) =>
        e.stopPropagation(),
    );
    thumb.on('drag', (_p: Phaser.Input.Pointer, _x: number, y: number) =>
        set(Math.max(0, Math.min(1, (y - top - th / 2) / (h - th))) * min),
    );
    const tick = () => {
        if (!thumb.active) return;
        thumb.y = top + th / 2 + (get() / min) * (h - th);
        if (glow.active) {
            glow.y = thumb.y;
            glow.setVisible(thumb.visible);
        }
        if (grip?.active) {
            grip.y = thumb.y;
            grip.setVisible(thumb.visible).setAlpha(thumb.alpha);
        }
    };
    s.events.on('update', tick);
    thumb.once('destroy', () => {
        s.events.off('update', tick);
        glow.destroy();
        grip?.destroy();
    });
    tick();
    return grip ? [rail, thumb, grip, glow] : [rail, thumb, glow];
}

// ---------- fenêtre (modale) commune ----------
export type ModalButton = {
    label: string;
    fn: () => void;
    primary?: boolean;
    w?: number;
    /** gemme verte après le libellé (bouton qui coûte des gemmes) */
    gem?: boolean;
};
export interface ModalOpts {
    /** Taille du cadre (centré en cx, cy : par défaut le milieu de l'écran). */
    w: number;
    h: number;
    cx?: number;
    cy?: number;
    /** Titre sur le ruban de parchemin, à cheval sur le bord haut du cadre. */
    title: string;
    titleSize?: number;
    /** Ligne sous le titre (gris). */
    subtitle?: string;
    /** Hauteur réservée sous le titre (et le sous-titre) avant le corps : onglets, bascules… posés à `m.headY`. */
    headerH?: number;
    /** Ligne d'aide grise en bas du cadre (sous le corps, au-dessus des boutons s'il y en a). */
    footer?: string;
    /** Échap : renvoyer true si l'appelant l'a traité (fermer une fiche ouverte par-dessus) au lieu de fermer la fenêtre. */
    escape?: () => boolean;
    /** Profondeur du voile ; le reste est posé au-dessus (par défaut 50). */
    depth?: number;
    /** Toucher le voile referme (par défaut oui). Échap referme toujours. */
    veilClose?: boolean;
    veilAlpha?: number;
    /** Actions en bas du cadre (button() du jeu), dans la même rangée que le bouton Fermer (toujours présent, à gauche). */
    buttons?: ModalButton[];
    /** Libellé du bouton de fer qui referme (« Fermer » par défaut ; « Annuler » pour une confirmation). */
    closeLabel?: string;
    /** Corps qui défile : découpé net (clipView), barre de défilement, glisser et molette ; appeler ensuite m.setScroll(bas). */
    scroll?: boolean;
    /** Position de défilement de départ (réouverture). */
    scrollStart?: number;
    /** Appelé dès la fermeture (avant la fin de l'animation). */
    onClose?: () => void;
    /** Animation d'entrée (par défaut oui). */
    animate?: boolean;
}
export interface ModalWin {
    /** Objets de la fenêtre (voile, cadre, titre, boutons…) ; ajouter les siens avec add() ou track(). */
    objs: Phaser.GameObjects.GameObject[];
    /** Conteneur du contenu : ses enfants sont en coordonnées écran ; découpé à `body` si scroll. */
    content: Phaser.GameObjects.Container;
    /** Zone libre pour le contenu (coordonnées écran), entre le titre (ou le sous-titre) et la rangée de boutons. */
    body: { x: number; y: number; w: number; h: number };
    /** Marge à garder entre le contenu et les bords haut / bas du corps qui défile. */
    pad: number;
    /** Haut de la zone réservée par `headerH` (coordonnées écran). */
    headY: number;
    top: number;
    bot: number;
    cx: number;
    cy: number;
    depth: number;
    /** Boutons d'action (sans le bouton Fermer). */
    buttons: Button[];
    subtitle: Phaser.GameObjects.Text | null;
    /** Ajoute au contenu (profondeur et animation de la fenêtre). */
    add: (...o: Phaser.GameObjects.GameObject[]) => void;
    /** Objet posé hors du contenu (au-dessus du cadre) : animé et détruit avec la fenêtre. */
    track: <T extends Phaser.GameObjects.GameObject>(o: T) => T;
    /** Corps qui défile : `bottom` = bas (coordonnées écran, à défilement nul) du dernier élément du contenu. */
    setScroll: (bottom: number) => void;
    getScroll: () => number;
    /** Vrai si le dernier geste dans le corps était un glisser (ne pas le prendre pour un toucher). */
    moved: () => boolean;
    /** Cache le corps découpé (sa caméra se dessine par-dessus tout) pendant une fiche ou une fenêtre posée au-dessus. */
    hide: (h: boolean) => void;
    setTitle: (label: string) => void;
    /** Ferme (animation modalOut) ; `instant` : détruit tout de suite (fenêtre reconstruite à l'identique). */
    close: (instant?: boolean) => void;
    readonly closed: boolean;
}

/** Fenêtre commune à tout le jeu : voile, cadre de bois (panel), titre sur le ruban (ribbonTitle) à cheval sur le bord
 *  haut, sous-titre, ✕ rond, corps (fixe ou qui défile : clipView + scrollBar + glisser + molette), rangée de boutons,
 *  animations modalIn / modalOut, Échap. */
/** Écart entre deux boutons d'une fenêtre, et largeur sous laquelle button() ne descend pas. */
const MODAL_GAP = 30,
    MIN_BUTTON_W = 300;

/**
 * Rangées de boutons du bas d'une fenêtre : d'habitude une seule (Fermer puis les actions). Si elle ne tient pas
 * dans le cadre (boutons jamais plus étroits que MIN_BUTTON_W), les actions montent d'une rangée et Fermer reste
 * seul dessous : les boutons ne se chevauchent jamais.
 *
 * @param btns  Fermer en premier, puis les actions
 * @param w     largeur de la fenêtre
 * @param by    centre de la rangée du bas
 * @param btnH  hauteur des boutons
 * @returns     les rangées, de haut en bas, avec la largeur de chaque bouton
 */
function modalButtonRows<B extends { w?: number }>(
    btns: B[],
    w: number,
    by: number,
    btnH: number,
): { y: number; btns: B[]; w: number[] }[] {
    const room = w - 120;
    const widths = (list: B[], free: number) =>
        list.map((b) => Math.max(MIN_BUTTON_W, b.w ?? Math.min(LAND ? 380 : 600, free)));
    const [close, ...acts] = btns;
    const nAct = Math.max(1, acts.length);
    // une rangée : les actions se partagent la place laissée par Fermer
    const one = widths(btns, (room - (close.w ?? MIN_BUTTON_W) - MODAL_GAP * acts.length) / nAct);
    if (one.reduce((a, b) => a + b, 0) + MODAL_GAP * (btns.length - 1) <= room + 40) return [{ y: by, btns, w: one }];
    // deux rangées : les actions au-dessus, Fermer seul en bas
    const up = widths(acts, (room - MODAL_GAP * (acts.length - 1)) / nAct);
    return [
        { y: by - btnH - 18, btns: acts, w: up },
        { y: by, btns: [close], w: widths([close], room) },
    ];
}

export function modal(s: Scene, o: ModalOpts): ModalWin {
    const D = o.depth ?? 50,
        cx = o.cx ?? W / 2,
        cy = o.cy ?? H / 2,
        w = LAND ? Math.min(o.w, W - 20) : PHONE_MODAL_W,
        // téléphone : titre, croix et boutons aux tailles des fenêtres HTML (ui-dom.ts : titre 26 px, croix 52 px…)
        TS = o.titleSize ?? (LAND ? 46 : Math.round(26 * CSS_PX));
    // le ruban dépasse du bord haut : le cadre est raccourci s'il le faut pour que tout reste à l'écran, sous la caméra
    const h = Math.min(o.h, 2 * Math.min(cy - (TS * 2.3) / 2 + 6 - TOP_FREE, H - 10 - cy));
    const top = cy - h / 2,
        bot = cy + h / 2;
    const objs: Phaser.GameObjects.GameObject[] = [];
    const veil = s.add
        .rectangle(W / 2, H / 2, W, H, 0x05060a, o.veilAlpha ?? 0.82)
        .setDepth(D)
        .setInteractive();
    const bg = panel(s, cx, cy, w, h)
        .setDepth(D + 1)
        .setInteractive(); // le cadre avale les touchers
    objs.push(veil, bg);
    // titre : le ruban est à cheval sur le bord haut ; le ✕ en haut à droite, dans le cadre
    const xb = true; // toutes les fenêtres se ferment de la même façon : la croix du coin (et Échap)
    const tMax = Math.min(780, w - (xb ? 2 * 110 : 80));
    let rib = ribbonTitle(s, cx, top + 14, o.title, tMax, TS).setDepth(D + 5);
    objs.push(rib);
    const rh = TS * 2.3;
    let y = top + 14 + rh / 2 + 14;
    let sub: Phaser.GameObjects.Text | null = null;
    if (o.subtitle) {
        sub = text(s, cx, y + 22, o.subtitle, LAND ? 28 : 30, '#b3ab98', { align: 'center' }).setDepth(D + 4);
        fit(sub, w - 140, 72, LAND ? 28 : 30, 14);
        y = sub.y + sub.displayHeight / 2 + 14;
        objs.push(sub);
    }
    const headY = y;
    y += o.headerH ?? 0;
    // rangée du bas : toujours le bouton Fermer (fer, même largeur partout), puis les actions de la fenêtre
    const CLOSE_W = 300;
    const btnH = LAND ? 96 : Math.round(52 * CSS_PX),
        btns: (ModalButton & { close?: boolean })[] = [
            { label: o.closeLabel ?? L('Fermer', 'Close'), fn: () => close(), w: CLOSE_W, close: true },
            ...(o.buttons ?? []),
        ];
    const by = bot - (LAND ? 106 : btnH / 2 + 30 * CSS_PX); // les boutons ne collent pas au bas du cadre : ~60 px de bois et de marge dessous
    const rows = modalButtonRows(btns, w, by, btnH);
    let bodyBot = rows[0].y - btnH / 2 - 22;
    if (o.footer) {
        const ft = text(s, cx, bodyBot - 22, o.footer, 28, '#b3ab98').setDepth(D + 4);
        fit(ft, w - 160, 40, 28, 14);
        objs.push(ft);
        bodyBot -= 54;
    }
    const SBW = o.scroll ? 56 : 0;
    const body = { x: cx - w / 2 + 44, y, w: w - 88 - SBW, h: bodyBot - y };
    const content = s.add.container(0, 0).setDepth(D + 2);
    veil.setData(MODAL_VEIL, true); // fenêtre ouverte : les listes découpées de dessous se cachent (clipView)
    let closed = false,
        hidden = false;
    const buttons: Button[] = [];
    const close = (instant = false) => {
        if (closed) return;
        closed = true;
        if (veil.active) veil.setData(MODAL_VEIL, false); // la liste de dessous revient à la fin du repli (clipView)
        off();
        if (instant) {
            objs.forEach((x) => x.destroy());
            o.onClose?.();
            return;
        }
        if (clip) {
            const c = content;
            s.tweens.add({ targets: c, alpha: 0, duration: 150, onComplete: () => c.destroy() });
        }
        modalOut(s, clip ? objs.filter((x) => x !== content) : objs);
        o.onClose?.();
    };
    // ✕ : rond de fer à croix rouge, posé sur le coin haut droit du cadre
    if (xb)
        objs.push(
            (LAND
                ? closeButton(s, cx + w / 2 - 26, top + 26, () => s.time.delayedCall(0, () => close()))
                : closeButton(
                      s,
                      cx + w / 2 - 12 * CSS_PX,
                      top + 6 * CSS_PX,
                      () => s.time.delayedCall(0, () => close()),
                      52 * CSS_PX,
                  )
            ).setDepth(D + 6),
        );
    for (const row of rows) {
        let x = cx - (row.w.reduce((a, b) => a + b, 0) + MODAL_GAP * (row.btns.length - 1)) / 2;
        row.btns.forEach((b, i) => {
            const bt = button(
                s,
                x + row.w[i] / 2,
                row.y,
                row.w[i],
                b.label,
                b.fn,
                !!b.primary && !b.close,
                btnH,
            ).setDepth(D + 4);
            if (b.gem) withGem(s, bt);
            x += row.w[i] + MODAL_GAP;
            if (!b.close) buttons.push(bt);
            objs.push(bt);
        });
    }
    objs.push(content);
    // corps qui défile
    const PAD = 30;
    const clip = o.scroll ? clipView(s, content, body) : null;
    let pos = 0,
        goal = 0,
        min = 0,
        held: number | null = null,
        moved = 0,
        bar: Phaser.GameObjects.GameObject[] = [];
    const apply = () => {
        content.y = pos;
    };
    const inBody = (p: Phaser.Input.Pointer) => {
        const q = screenXY(p);
        return q.x > body.x - 30 && q.x < body.x + body.w + 30 && q.y > body.y && q.y < body.y + body.h;
    };
    const onDown = (p: Phaser.Input.Pointer) => {
        moved = 0;
        held = clip && !hidden && inBody(p) ? screenXY(p).y : null;
    };
    const onMove = (p: Phaser.Input.Pointer) => {
        if (held === null || !p.isDown) return;
        const yy = screenXY(p).y,
            d = yy - held;
        held = yy;
        moved += Math.abs(d);
        pos = goal = Math.max(min, Math.min(0, pos + d));
        apply();
    };
    const onUp = () => {
        held = null;
    };
    const onWheel = (p: Phaser.Input.Pointer, _o: unknown, _dx: number, dy: number) => {
        if (clip && !hidden && inBody(p)) goal = Math.max(min, Math.min(0, goal - dy * 1.2));
    };
    const glide = (_t: number, dt: number) => {
        if (held !== null || Math.abs(goal - pos) < 0.5) return;
        pos += (goal - pos) * Math.min(1, dt / 70);
        apply();
    };
    const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape' && !closed && !o.escape?.()) close();
    };
    if (clip) {
        s.input.on('pointerdown', onDown);
        s.input.on('pointermove', onMove);
        s.input.on('pointerup', onUp);
        s.input.on('wheel', onWheel);
        s.events.on('update', glide);
    }
    window.addEventListener('keydown', onKey);
    function off() {
        window.removeEventListener('keydown', onKey);
        s.input.off('pointerdown', onDown);
        s.input.off('pointermove', onMove);
        s.input.off('pointerup', onUp);
        s.input.off('wheel', onWheel);
        s.events.off('update', glide);
    }
    s.events.once('shutdown', off);
    if (o.veilClose !== false)
        veil.on('pointerup', () => {
            if (moved < 14) close();
        });
    const m: ModalWin = {
        objs,
        content,
        body,
        pad: PAD,
        headY,
        top,
        bot,
        cx,
        cy,
        depth: D,
        buttons,
        subtitle: sub,
        add: (...a) => {
            content.add(a);
        },
        track: (x) => {
            objs.push(x);
            if (o.animate !== false && !closed) modalIn(s, [x], cx, cy);
            return x;
        }, // entre avec le cadre
        setScroll: (bottom) => {
            if (!clip) return;
            const full = bottom - body.y + PAD;
            min = Math.min(0, body.h - full);
            pos = goal = Math.max(min, Math.min(0, o.scrollStart ?? 0));
            apply();
            bar.forEach((x) => x.destroy());
            bar = scrollBar(
                s,
                body.x + body.w + 30,
                body.y + 10,
                body.h - 20,
                body.h,
                full,
                min,
                () => pos,
                (v) => {
                    pos = goal = v;
                    apply();
                },
                D + 3,
            );
            objs.push(...bar);
        },
        getScroll: () => pos,
        moved: () => moved > TAP_SLOP,
        hide: (x) => {
            hidden = x;
            clip?.hide(x);
        },
        setTitle: (label) => {
            const i = objs.indexOf(rib);
            const r = ribbonTitle(s, cx, top + 14, label, tMax, TS).setDepth(D + 5);
            rib.destroy();
            rib = r;
            if (i >= 0) objs[i] = r;
        },
        close,
        get closed() {
            return closed;
        },
    };
    if (o.animate !== false) {
        modalIn(s, clip ? objs.filter((x) => x !== content) : objs, cx, cy);
        if (clip) {
            content.setAlpha(0);
            s.tweens.add({ targets: content, alpha: 1, duration: 220, delay: 120 });
        }
    }
    return m;
}

/** Barre ornementale (bois, or, ferrures) sur toute la largeur, centrée verticalement sur `y`.
 *  `kind` 'haut' : festons vers le bas et plaques de fer ; 'bas' : festons vers le haut. Les segments sont coupés aux
 *  creux du feston : ils se raccordent sans couture. Renvoie les objets créés. */
export function trimBar(s: Scene, y: number, h: number, kind: 'haut' | 'bas', depth = 40) {
    const p = kind === 'haut' ? 'hb' : 'bb',
        out: Phaser.GameObjects.Image[] = [];
    const tex = (k: string) => s.textures.get(k).getSourceImage() as { width: number; height: number };
    const sc = h / tex(`${p}_seg`).height;
    const cl = tex(`${p}_cap_g`).width * sc,
        cr = tex(`${p}_cap_d`).width * sc,
        sw0 = tex(`${p}_seg`).width * sc;
    const n = Math.max(1, Math.round((W - cl - cr) / sw0)),
        sw = (W - cl - cr) / n;
    out.push(s.add.image(0, y, `${p}_cap_g`).setOrigin(0, 0.5).setDisplaySize(cl, h));
    for (let i = 0; i < n; i++)
        out.push(
            s.add
                .image(cl + i * sw - 0.5, y, `${p}_seg`)
                .setOrigin(0, 0.5)
                .setDisplaySize(sw + 1, h),
        );
    out.push(s.add.image(W, y, `${p}_cap_d`).setOrigin(1, 0.5).setDisplaySize(cr, h));
    if (kind === 'haut') {
        const pw = tex('hb_plaque').width * sc,
            ph = tex('hb_plaque').height * sc;
        for (let i = 1; i < n; i += 2)
            out.push(
                s.add
                    .image(cl + i * sw + sw - 44 * sc, y - h / 2, 'hb_plaque')
                    .setOrigin(0.5, 0)
                    .setDisplaySize(pw, ph),
            );
    }
    // sans les festons (les « dents » dorées) : on ne garde que la bande de bois cerclée d'or, recentrée sur `y`
    const teeth = kind === 'haut' ? 0.36 : 0.3;
    for (const o of out) {
        const fh = o.frame.height,
            fw = o.frame.width;
        if (o.texture.key === 'hb_plaque') o.y += (h * teeth) / 2;
        else if (kind === 'haut') {
            o.setCrop(0, 0, fw, fh * (1 - teeth));
            o.y += (h * teeth) / 2;
        } else {
            o.setCrop(0, fh * teeth, fw, fh * (1 - teeth));
            o.y -= (h * teeth) / 2;
        }
    }
    out.forEach((o) => o.setDepth(depth));
    return out;
}

/** En-tête commun à tous les écrans : fond sombre, barre ornementale en bas ; au centre, le logo sur un blason
 *  (accueil) ou le titre de l'écran sur une plaque dorée. Renvoie la hauteur occupée (bas des festons). */
export function header(s: Scene, opts: { title?: string; logo?: boolean; height?: number } = {}) {
    const HB = opts.height ?? (LAND ? 128 : 196),
        bh = LAND ? 74 : 92;
    const bg = s.add.graphics().setDepth(38);
    bg.fillGradientStyle(0x0a0c13, 0x0a0c13, 0x151a28, 0x151a28, 0.97, 0.97, 0.97, 0.97).fillRect(0, 0, W, HB);
    trimBar(s, HB, bh, 'haut', 39);
    if (opts.logo) {
        const bl = s.add
            .image(W / 2, HB - bh * 0.2, 'hb_blason')
            .setOrigin(0.5, 0.3)
            .setDepth(41);
        bl.setScale((LAND ? 170 : 220) / bl.width);
    } else if (opts.title) {
        const pl = s.add.image(W / 2, HB - bh * 0.05, 'plaque_titre').setDepth(41);
        pl.setScale((LAND ? 520 : 640) / pl.width);
        const t = text(s, W / 2, pl.y - 2, opts.title, LAND ? 40 : 48, '#4a2a08', {
            stroke: '#ffe9b0',
            strokeThickness: 2,
        }).setDepth(42);
        fit(t, pl.displayWidth * 0.72, pl.displayHeight * 0.5, LAND ? 40 : 48, 18);
    }
    return HB + bh * 0.5;
}

/** Clé de scène : bord droit occupé à gauche de l'en-tête (retour, logo, bourse), posée par optionsButtons. */
export const HEAD_LEFT = 'enTeteGauche';

/**
 * Abscisse du centre d'un bouton de largeur `w` à ajouter à gauche de l'en-tête, après ce qui y est déjà
 * (sinon `fallback`).
 */
export function headSlotX(s: Scene, w: number, fallback: number): number {
    const right = s.data?.get(HEAD_LEFT) as number | undefined;
    return right ? right + 24 + w / 2 : fallback;
}

/** Milieu vertical de l'en-tête standard (boutons ronds, gemmes…). */
export const HEAD_Y = LAND ? 64 : 98;

/** Pied commun : barre ornementale au-dessus d'un fond sombre qui va jusqu'en bas de l'écran. */
export function footer(s: Scene, top: number, depth = 8) {
    const bh = LAND ? 52 : 64;
    s.add.rectangle(W / 2, (top + H) / 2, W, H - top, 0x0b0d14, 1).setDepth(depth);
    trimBar(s, top, bh, 'bas', depth + 1);
}

/** Gemmes qui s'envolent de (x0, y0) vers le compteur (x1, y1) en arc, l'une après l'autre ; impact à l'arrivée
 *  (étincelles, petit choc), `onHit(i)` à chaque gemme arrivée, `onDone` à la fin. */
export function flyGems(
    s: Scene,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    n: number,
    onHit: (i: number) => void,
    onDone?: () => void,
    depth = 60,
    tex = 'gemme_verte',
    tint = 0x8dff7a,
) {
    let left = n;
    for (let i = 0; i < n; i++) {
        const g = s.add
            .image(x0 + (Math.random() - 0.5) * 60, y0 + (Math.random() - 0.5) * 30, tex)
            .setDisplaySize(52, 54)
            .setDepth(depth)
            .setAlpha(0);
        const sc = g.scale;
        const p = { t: 0 },
            sx = g.x,
            sy = g.y;
        // point de contrôle : la gemme part d'abord sur le côté, puis file vers le compteur
        const cx = (sx + x1) / 2 + (Math.random() - 0.5) * 300,
            cy = Math.min(sy, y1) - 80 - Math.random() * 120;
        s.tweens.add({ targets: g, alpha: 1, scale: { from: sc * 0.4, to: sc * 1.15 }, duration: 160, delay: i * 70 });
        s.tweens.add({
            targets: p,
            t: 1,
            duration: reducedMotion ? 1 : 620,
            delay: i * 70 + 120,
            ease: 'Cubic.in',
            onUpdate: () => {
                const t = p.t,
                    u = 1 - t;
                g.setPosition(u * u * sx + 2 * u * t * cx + t * t * x1, u * u * sy + 2 * u * t * cy + t * t * y1)
                    .setScale(sc * (1.15 - 0.45 * t))
                    .setAngle(t * 200);
            },
            onComplete: () => {
                g.destroy();
                sparks(s, x1, y1, tint, 8, 260);
                const ring = s.add
                    .circle(x1, y1, 18)
                    .setStrokeStyle(5, tint, 1)
                    .setDepth(depth + 1);
                s.tweens.add({ targets: ring, scale: 2.6, alpha: 0, duration: 320, onComplete: () => ring.destroy() });
                sfx('gemme'); // tintement à chaque gemme qui arrive au compteur
                onHit(i);
                if (--left === 0) onDone?.();
            },
        });
    }
}

/**
 * Scène affichée au premier plan (hors chargeur d'images) : pour ouvrir une fenêtre depuis du code qui n'a pas de
 * scène sous la main (invitation reçue, attente d'un adversaire…).
 */
export function topScene(): Scene {
    const g = (window as unknown as { crepuscule: Phaser.Game }).crepuscule;
    const live = g.scene.getScenes(true).filter((sc) => sc.scene.key !== 'artloader');
    return live[live.length - 1];
}

/**
 * Grand choix d'une fenêtre : bouton d'or avec une icône à gauche, un titre et une ligne d'explication.
 *
 * @param s      scène
 * @param x      centre
 * @param y      centre
 * @param w      largeur
 * @param icon   texture de l'icône
 * @param title  titre (une ligne)
 * @param sub    explication (une ou deux lignes)
 * @param fn     action au toucher
 */
export function choiceButton(
    s: Scene,
    x: number,
    y: number,
    w: number,
    icon: string,
    title: string,
    sub: string,
    fn: () => void,
): Button {
    const h = LAND ? 170 : 210;
    const b = button(s, x, y, w, '', fn, true, h);
    // tout reste dans le panneau intérieur du bouton : la bordure d'or (~16 % de la hauteur de chaque côté,
    // un peu plus sur les pointes gauche et droite) ne porte ni texte ni icône
    const padX = h * 0.36,
        innerH = h * 0.62;
    const ic = innerH * 0.92;
    const left = -w / 2 + padX;
    if (s.textures.exists(icon)) b.add(s.add.image(left + ic / 2, 0, icon).setDisplaySize(ic, ic));
    const tx = left + ic + h * 0.12,
        tw = w / 2 - padX - tx;
    // titre et explication forment un bloc centré verticalement dans le panneau
    const titleSize = LAND ? 38 : 46,
        subSize = LAND ? 22 : 27;
    const t = text(s, tx, -innerH * 0.2, title, titleSize, '#3b2604', { stroke: '#ffe9a0', strokeThickness: 2 });
    t.setOrigin(0, 0.5);
    fitLine(t, tw, titleSize, 20);
    // explication : brun franc, sans contour (le contour sombre la rendait pâteuse sur l'or), sur une seule ligne
    const st = text(s, tx, innerH * 0.24, sub, subSize, '#4a2a04', { fontFamily: FONT_BODY, fontStyle: '800' });
    st.setOrigin(0, 0.5).setStroke('#000', 0).setShadow(0, 0, '#000', 0);
    fitLine(st, tw, subSize, 14);
    b.add([t, st]);
    return b;
}

/** Champ de texte du jeu : fond d'étiquette de cuir dessiné dans le jeu, saisie HTML posée par-dessus. */
export interface TextField {
    el: HTMLInputElement;
    bg: Phaser.GameObjects.NineSlice;
    /** Retire le champ HTML et son fond. */
    destroy: () => void;
}

/**
 * Champ de texte posé sur le jeu : le fond (étiquette de cuir) est un objet du jeu, la saisie un <input> HTML
 * transparent recalé à chaque image sur sa place (seul moyen d'avoir le clavier du téléphone).
 *
 * @param s       scène
 * @param x       centre
 * @param y       centre
 * @param w       largeur
 * @param h       hauteur
 * @param opts    valeur de départ, texte d'attente, taille du texte (unités du jeu), longueur maximale
 * @param hidden  vrai tant que le champ doit être caché (une fenêtre passe par-dessus)
 */
export function textField(
    s: Scene,
    x: number,
    y: number,
    w: number,
    h: number,
    opts: { value?: string; placeholder?: string; size?: number; max?: number; depth?: number } = {},
    hidden: () => boolean = () => false,
): TextField {
    const size = opts.size ?? 30;
    const bg = fieldBg(s, x, y, w, h).setDepth(opts.depth ?? 10);
    const el = document.createElement('input');
    el.type = 'text';
    el.className = 'crep-champ';
    el.value = opts.value ?? '';
    el.placeholder = opts.placeholder ?? '';
    el.spellcheck = false;
    el.autocomplete = 'off';
    if (opts.max) el.maxLength = opts.max;
    if (!document.getElementById('crep-champ-style')) {
        const st = document.createElement('style');
        st.id = 'crep-champ-style';
        st.textContent = '.crep-champ::placeholder{color:#c9b48f;opacity:1}';
        document.head.appendChild(st);
    }
    document.body.appendChild(el);

    // recale le champ HTML sur son fond (le jeu peut être mis à l'échelle ou déplacé)
    const place = () => {
        const r = s.game.canvas.getBoundingClientRect(),
            v = s.cameras.main.worldView,
            k = r.width / v.width,
            pad = 22;
        Object.assign(el.style, {
            position: 'fixed',
            zIndex: '5',
            boxSizing: 'border-box',
            left: `${r.left + (x - w / 2 + pad - v.x) * k}px`,
            top: `${r.top + (y - h / 2 - v.y) * k}px`,
            width: `${(w - 2 * pad) * k}px`,
            height: `${h * k}px`,
            padding: '0',
            outline: 'none',
            border: 'none',
            background: 'transparent',
            color: '#f6e7cc',
            caretColor: '#f0c24b',
            textAlign: 'center',
            font: `${Math.round(size * k)}px ${FONT}`,
            textShadow: '0 2px 0 #1a0f06',
            // caché tant que son fond est invisible (animation d'entrée) ou qu'une fenêtre passe par-dessus
            visibility: hidden() || bg.alpha < 0.5 || !bg.visible ? 'hidden' : '',
        });
    };
    let raf = 0;
    const loop = () => {
        place();
        raf = requestAnimationFrame(loop);
    };
    loop();

    // retire le champ HTML (le fond, objet du jeu, part avec sa fenêtre ou avec la scène)
    const removeInput = () => {
        cancelAnimationFrame(raf);
        el.remove();
        s.events.off('shutdown', removeInput);
    };
    const destroy = () => {
        removeInput();
        if (bg.active) bg.destroy();
    };
    bg.once('destroy', removeInput);
    // scène arrêtée (l'éditeur se redessine) : seulement le champ HTML, Phaser détruit lui-même le fond
    s.events.once('shutdown', removeInput);

    return { el, bg, destroy };
}

/**
 * Fenêtre de saisie d'un texte (renommer un deck…) : un champ, « Annuler » et un bouton de validation.
 *
 * @param s  scène
 * @param o  titre, valeur de départ, libellé du bouton, longueur maximale, action avec le texte saisi
 */
export function askText(
    s: Scene,
    o: { title: string; value: string; ok: string; max?: number; onOk: (value: string) => void },
): ModalWin {
    const submit = () => {
        if (m.closed) return;
        const v = field.el.value;
        m.close();
        o.onOk(v);
    };
    const m = modal(s, {
        w: LAND ? 820 : 960,
        h: LAND ? 440 : 600,
        depth: 120,
        title: o.title,
        closeLabel: L('Annuler', 'Cancel'),
        buttons: [{ label: o.ok, primary: true, fn: submit }],
    });
    const fh = LAND ? 84 : Math.round(56 * CSS_PX);
    const field = textField(s, m.body.x + m.body.w / 2, m.body.y + m.body.h / 2, Math.min(m.body.w - 40, 640), fh, {
        value: o.value,
        size: LAND ? 34 : Math.round(20 * CSS_PX),
        max: o.max,
        depth: m.depth + 4,
    });
    m.track(field.bg);
    field.el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') submit();
        if (e.key === 'Escape') m.close();
    });
    // le clavier s'ouvre tout de suite, texte sélectionné (le retaper remplace l'ancien nom)
    s.time.delayedCall(360, () => {
        field.el.focus();
        field.el.select();
    });

    return m;
}

/**
 * Fenêtre de confirmation commune (choix d'un deck, achat en gemmes…) : titre, phrase, et un bouton d'or qui valide ;
 * « Fermer » (ou toucher à côté, Échap) annule. Une image du jeu peut illustrer la question (gemmes, héros…).
 *
 * @param s        scène
 * @param o.title  question courte, sur le ruban
 * @param o.text   précision dessous
 * @param o.ok     libellé du bouton qui valide
 * @param o.img    clé d'une image posée au-dessus du texte (facultative)
 * @param o.onYes  action validée (la fenêtre est déjà refermée)
 */
/**
 * Ajoute la gemme verte après le libellé d'un bouton (prix en gemmes), le tout recentré.
 * @param b  bouton (button()) dont le libellé se termine par un prix
 */
export function withGem(s: Scene, b: Button) {
    const lbl = b.list.find((o) => o instanceof Phaser.GameObjects.Text) as Phaser.GameObjects.Text | undefined;
    if (!lbl || !s.textures.exists('gemme_verte')) return;
    const sz = lbl.displayHeight * 0.9;
    const g = s.add.image(0, -2, 'gemme_verte').setDisplaySize(sz, sz * GEM_RATIO);
    b.add(g);
    lbl.setX(lbl.x - sz * 0.58);
    g.setX(lbl.x + lbl.displayWidth / 2 + sz * 0.62);
}

export function confirmBox(
    s: Scene,
    o: { title: string; text: string; ok: string; img?: string; gem?: boolean; onYes: () => void },
): ModalWin {
    const m = modal(s, {
        w: LAND ? 820 : 960,
        h: LAND ? (o.img ? 600 : 480) : o.img ? 900 : 720,
        depth: 120,
        title: o.title,
        closeLabel: L('Annuler', 'Cancel'),
        buttons: [
            {
                label: o.ok,
                primary: true,
                gem: o.gem,
                fn: () => {
                    if (m.closed) return;
                    m.close();
                    o.onYes();
                },
            },
        ],
    });
    const cx = m.body.x + m.body.w / 2;
    let top = m.body.y;
    if (o.img && s.textures.exists(o.img)) {
        const side = Math.min(170, m.body.h * 0.5);
        const im = s.add.image(cx, top + side / 2 + 6, o.img);
        im.setScale(side / Math.max(im.width, im.height));
        m.add(im);
        top += side + 16;
    }
    const size = LAND ? 32 : Math.round(18 * CSS_PX); // téléphone : le corps de texte des fenêtres HTML (18 px)
    const t = text(s, cx, (top + m.body.y + m.body.h) / 2, o.text, size, '#f3ead8', {
        wordWrap: { width: m.body.w - 60 },
        align: 'center',
    });
    fit(t, m.body.w - 40, m.body.y + m.body.h - top - 10, size, 16);
    m.add(t);
    return m;
}
