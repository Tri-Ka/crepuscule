// Textes plus rapides à créer et à ajuster.
//
// Chaque changement de style d'un texte Phaser (taille de police, largeur de retour à la ligne…) le redessine
// entièrement dans son canevas puis renvoie l'image à la carte graphique. Les ajustements de taille (fit, fitBox,
// fitLine) essayaient une taille après l'autre, de pixel en pixel : un seul titre pouvait être redessiné vingt fois.
// Mesuré : l'écran des peuples passait un quart de seconde (sur ordinateur) à redessiner ses textes.
//
// Ce module apporte deux remèdes, partagés par tout le jeu :
//  - les mesures d'une police (hauteur au-dessus et au-dessous de la ligne) sont gardées en mémoire au lieu d'être
//    recalculées à chaque changement de taille ;
//  - pendant un ajustement, le texte est seulement MESURÉ (largeur, hauteur), sans être dessiné ; il est dessiné une
//    seule fois, à sa taille finale.
import * as Phaser from 'phaser';

/** Mesures d'une police, telles que Phaser les calcule (TextStyle.metrics). */
type Metrics = { ascent: number; descent: number; fontSize: number };

/** Morceaux internes de Phaser utilisés ici (non décrits par ses types). */
type StyleInternals = {
    _font: string;
    fontStyle: string;
    fontSize: string;
    fontFamily: string;
    testString: string;
    metrics: Metrics;
    parent: TextInternals;
    syncFont: (c: HTMLCanvasElement, ctx: CanvasRenderingContext2D) => void;
    wordWrapWidth: number | null;
    wordWrapCallback: unknown;
    fixedWidth: number;
    fixedHeight: number;
};
type TextInternals = Phaser.GameObjects.Text & {
    _text: string;
    splitRegExp: RegExp;
    padding: { left: number; right: number; top: number; bottom: number };
    updateDisplayOrigin: () => void;
    /** Vrai pendant un ajustement : le texte est mesuré sans être dessiné. */
    measureOnly?: boolean;
};

/** Mesures déjà calculées, par police complète (« style taille famille » + chaîne de test). */
const metricsCache = new Map<string, Metrics>();

let installed = false;

/** Installe les deux accélérations (une seule fois, au chargement du jeu). */
export function installTextPerf() {
    if (installed) return;
    installed = true;
    cacheFontMetrics();
    allowMeasureOnly();
}

/** Les mesures d'une police ne changent pas : on les calcule une fois par police et par taille. */
function cacheFontMetrics() {
    const proto = Phaser.GameObjects.TextStyle.prototype as unknown as {
        update: (this: StyleInternals, recalc?: boolean) => unknown;
    };
    const measure = Phaser.GameObjects.MeasureText as unknown as (st: StyleInternals) => Metrics;
    proto.update = function (recalc) {
        if (recalc) {
            this._font = [this.fontStyle, this.fontSize, this.fontFamily].join(' ').trim();
            const key = `${this._font}|${this.testString}`;
            let m = metricsCache.get(key);
            if (!m) {
                m = measure(this);
                metricsCache.set(key, m);
            }
            this.metrics = { ...m };
        }
        return this.parent.updateText();
    };
}

/** Pendant un ajustement (voir measureText), updateText ne fait que calculer la largeur et la hauteur du texte. */
function allowMeasureOnly() {
    const proto = Phaser.GameObjects.Text.prototype as unknown as {
        updateText: (this: TextInternals) => unknown;
        runWordWrap: (this: TextInternals, s: string) => string;
    };
    const draw = proto.updateText;
    const textSize = Phaser.GameObjects.GetTextSize as unknown as (
        t: TextInternals,
        m: Metrics,
        lines: string[],
    ) => { width: number; height: number };
    proto.updateText = function () {
        if (!this.measureOnly) return draw.call(this);
        const style = this.style as unknown as StyleInternals;
        style.syncFont(this.canvas, this.context);
        const out =
            style.wordWrapWidth || style.wordWrapCallback ? proto.runWordWrap.call(this, this._text) : this._text;
        const size = textSize(this, style.metrics, out.split(this.splitRegExp));
        const pad = this.padding;
        this.width = style.fixedWidth || size.width + pad.left + pad.right;
        this.height = style.fixedHeight || size.height + pad.top + pad.bottom;
        return this;
    };
}

/**
 * Exécute `adjust` en mesurant seulement le ou les textes (aucun dessin), puis les dessine une fois à leur état final.
 *
 * @param t texte(s) à ajuster (les absents, null, sont ignorés)
 * @param adjust essais de tailles, de largeurs… (lire t.width et t.height pour décider)
 * @returns ce que renvoie `adjust`
 */
export function measureText<R>(t: Phaser.GameObjects.Text | (Phaser.GameObjects.Text | null)[], adjust: () => R): R {
    const all = (Array.isArray(t) ? t : [t]).filter((x): x is Phaser.GameObjects.Text => !!x) as TextInternals[];
    for (const x of all) x.measureOnly = true;
    try {
        return adjust();
    } finally {
        for (const x of all) {
            x.measureOnly = false;
            if (x.active) x.updateText();
        }
    }
}

/**
 * Plus grande taille de police entre `min` et `start` pour laquelle `fits()` est vrai (recherche par dichotomie :
 * quelques essais au lieu d'un par pixel). Si rien ne tient, renvoie `min`.
 *
 * @param t texte dont on change la taille
 * @param start taille de départ (la plus grande permise)
 * @param min plus petite taille permise
 * @param fits le texte, à sa taille actuelle, tient-il dans son cadre ?
 */
export function largestFontSize(t: Phaser.GameObjects.Text, start: number, min: number, fits: () => boolean) {
    const tryAt = (size: number) => {
        t.setFontSize(size);
        return fits();
    };
    if (start <= min || tryAt(start)) return start;
    let lo = min,
        hi = start - 1; // hi : plus grande taille encore possible
    while (lo < hi) {
        const mid = Math.ceil((lo + hi) / 2);
        if (tryAt(mid)) lo = mid;
        else hi = mid - 1;
    }
    t.setFontSize(lo);
    return lo;
}
