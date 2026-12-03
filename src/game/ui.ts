// Briques d'interface Phaser : textes, boutons, panneaux, étiquettes, effets, bannière, attentes.
import * as Phaser from 'phaser';
import { FX_SOUND, sfx, soundOn, toggleSound } from './audio.ts';
import { openGlossary } from './glossary.ts';
import { L, LANG, LANGS, setLang, type Lang } from '../i18n.ts';
import { flagKey } from './flags.ts';

const vw = typeof window === 'undefined' ? 1080 : Math.max(1, window.innerWidth);
const vh = typeof window === 'undefined' ? 1920 : Math.max(1, window.innerHeight);
/** Écran large (ordinateur, tablette couchée) : mise en page paysage 1920×1080 au lieu du portrait 1080×1920.
 *  Choisie au chargement ; recharger la page après avoir beaucoup changé la forme de la fenêtre. */
export const LAND = vw / vh > 1.15;
/** Surface de jeu. Portrait : 1080 de large, hauteur selon l'écran. Paysage : 1080 de haut, largeur selon l'écran. */
export const W = LAND ? Math.round(Math.min(2560, Math.max(1920, (1080 * vw) / vh)))
  : Math.round(Math.min(1560, Math.max(1080, (1920 * vw) / vh)));   // tablette en portrait : plus large, sans bandes
export const H = LAND ? 1080 : Math.round(Math.min(2400, Math.max(1920, (1080 * vh) / vw)));
/** Décalages pour centrer une mise en page conçue en 1080×1920 (portrait) ou 1920×1080 (paysage). */
/** Netteté : rendu à la vraie résolution de l'écran (taille affichée × densité de pixels), entre 1 et 2 fois la
 *  surface logique W × H. Les scènes travaillent toujours en coordonnées logiques (caméra zoomée, voir main.ts). */
export const RES = typeof window === 'undefined' ? 1
  : Math.max(1, Math.min(2, Math.round(Math.min(vw / W, vh / H) * (window.devicePixelRatio || 1) * 4) / 4));
export const OY = LAND ? 0 : Math.round((H - 1920) / 2);
export const OX = LAND ? Math.round((W - 1920) / 2) : Math.round((W - 1080) / 2);
/** Polices (art/fonts, Google Fonts) : Lilita One pour titres, noms, chiffres et boutons ; Nunito pour les textes longs. */
export const FONT = '"Lilita One", "Trebuchet MS", system-ui, sans-serif';
export const FONT_BODY = '"Nunito", "Trebuchet MS", system-ui, sans-serif';
export const reducedMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Durées d'animation (raccourcies à presque rien si le système demande moins d'animations). */
export const ms = (d: number) => (reducedMotion ? 1 : d);

export type Scene = Phaser.Scene;
type Txt = Phaser.GameObjects.Text;

/** Style de texte avec contour sombre (lisible sur les décors). */
export function style(size: number, color = '#f3ead8', extra: Phaser.Types.GameObjects.Text.TextStyle = {}): Phaser.Types.GameObjects.Text.TextStyle {
  return { fontFamily: FONT, fontSize: `${size}px`, color, stroke: '#0b0d14', strokeThickness: Math.max(2, Math.round(size * 0.14)), ...extra };
}

export const text = (s: Scene, x: number, y: number, str: string, size: number, color?: string, extra?: Phaser.Types.GameObjects.Text.TextStyle) =>
  s.add.text(x, y, str, style(size, color, extra)).setOrigin(0.5);

/** Réduit la police jusqu'à ce que le texte tienne dans la boîte. */
/** Comme fit(), mais sur une seule ligne (libellés de boutons : jamais de retour à la ligne qui toucherait le cadre). */
export function fitLine(t: Txt, maxW: number, start: number, min = 8) {
  let size = start;
  t.setWordWrapWidth(null as unknown as number);
  t.setFontSize(size);
  while (t.width > maxW && size > min) { size -= 1; t.setFontSize(size); }
  return t;
}

export function fit(t: Txt, maxW: number, maxH: number, start: number, min = 8) {
  let size = start;
  t.setWordWrapWidth(maxW, true);
  t.setFontSize(size);
  while ((t.height > maxH || t.width > maxW) && size > min) { size -= 1; t.setFontSize(size); }
  return t;
}

export function tween(s: Scene, cfg: Phaser.Types.Tweens.TweenBuilderConfig): Promise<void> {
  return new Promise((resolve) => {
    if (reducedMotion) cfg = { ...cfg, duration: 1, delay: 0 };
    s.tweens.add({ ...cfg, onComplete: (...a: unknown[]) => { (cfg.onComplete as ((...x: unknown[]) => void) | undefined)?.(...a); resolve(); } });
  });
}

export const wait = (s: Scene, d: number) => new Promise<void>((r) => s.time.delayedCall(ms(d), r));

/** Taille d'origine d'une texture (pour les tranches des NineSlice). */
const texSize = (s: Scene, key: string) => { const img = s.textures.get(key).getSourceImage() as { width: number; height: number }; return { w: img.width, h: img.height }; };

/** Panneau bois/fer étirable. `edge` : part du bord gardée intacte (fraction de la texture). */
export function panel(s: Scene, x: number, y: number, w: number, h: number, key = 'panneau', edge = 0.22) {
  const t = texSize(s, key);
  return s.add.nineslice(x, y, key, undefined, w, h, t.w * edge, t.w * edge, t.h * edge, t.h * edge);
}

export interface Button extends Phaser.GameObjects.Container { setEnabled(on: boolean): Button; setLabel(l: string): Button }

/** Bouton forgé (principal en or, secondaire en fer), avec appui animé. */
export function button(s: Scene, x: number, y: number, w: number, label: string, onClick: () => void, primary = false, h = 112): Button {
  const key = primary ? 'bouton_principal' : 'bouton_secondaire';
  const t = texSize(s, key);
  const bg = s.add.nineslice(0, 0, key, undefined, w, h, t.w * 0.2, t.w * 0.2, t.h * 0.34, t.h * 0.34);
  const fs = Math.round(Math.max(40, h * 0.36));
  const lbl = text(s, 0, -2, label, fs, primary ? '#3b2604' : '#f3ead8', primary ? { stroke: '#ffe9a0', strokeThickness: 2 } : {});
  // reflet lumineux (survol) : copie du fond en mode additif, invisible au repos
  const glow = s.add.nineslice(0, 0, key, undefined, w, h, t.w * 0.2, t.w * 0.2, t.h * 0.34, t.h * 0.34).setBlendMode('ADD').setAlpha(0);
  const c = s.add.container(x, y, [bg, glow, lbl]) as Button;
  c.setSize(w, h).setInteractive({ useHandCursor: true });
  let enabled = true;
  juice(s, c, glow, () => enabled, () => { onClick(); }, w);
  c.setEnabled = (on: boolean) => { enabled = on; c.setAlpha(on ? 1 : 0.45); return c; };
  c.setLabel = (l: string) => { lbl.setText(l); fitLine(lbl, w - 70, fs, 16); return c; };
  fitLine(lbl, w - 70, fs, 16);   // libellé long (« Défier <pseudo> ») : réduit sur une ligne pour tenir dans le bouton
  return c;
}

/** Bouton « ? » : ouvre le lexique des termes du jeu (présent sur tous les écrans). */
export function helpButton(s: Scene, x: number, y: number) {
  return roundButton(s, x, y, '?', () => openGlossary());
}

/** Vie des boutons : au survol, il grossit un peu et s'illumine (petit tic sonore) ; à l'appui, il s'enfonce ;
 *  au relâchement, il rebondit avec une gerbe d'étincelles. L'échelle de base est celle du bouton au premier survol. */
function juice(s: Scene, c: Phaser.GameObjects.Container, glow: Phaser.GameObjects.Components.Alpha & Phaser.GameObjects.GameObject, enabled: () => boolean, onClick: () => void, w: number, round = false) {
  let base = 0, hover = false, down = false;
  const b = () => (base ||= c.scaleX || 1);
  const to = (scale: number, ms: number, ease = 'Sine.out') => s.tweens.add({ targets: c, scaleX: b() * scale, scaleY: b() * scale, duration: ms, ease });
  c.on('pointerover', () => {
    if (!enabled() || hover) return;
    hover = true; b();
    to(1.05, 120);
    s.tweens.add({ targets: glow, alpha: round ? 0.35 : 0.32, duration: 120 });
    sfx('hover');
  });
  c.on('pointerout', () => {
    hover = false; down = false;
    if (base) to(1, 140);
    s.tweens.add({ targets: glow, alpha: 0, duration: 160 });
  });
  c.on('pointerdown', () => {
    if (!enabled()) return;
    down = true; b();
    to(0.93, 60);
    sfx('press');
  });
  c.on('pointerup', () => {
    if (!enabled()) return;
    if (!down && !hover) return;
    down = false;
    s.tweens.add({ targets: c, scaleX: b() * (hover ? 1.05 : 1), scaleY: b() * (hover ? 1.05 : 1), duration: 220, ease: 'Back.out' });
    s.tweens.add({ targets: glow, alpha: { from: 0.6, to: hover ? 0.32 : 0 }, duration: 260 });
    if (!reducedMotion && s.textures.exists('spark')) sparks(s, c.x + (c.parentContainer?.x ?? 0), c.y + (c.parentContainer?.y ?? 0), 0xffe08a, round ? 10 : 14, Math.max(120, w * 0.6));
    onClick();
  });
}

/** Bouton rond (retour). */
/** Flèche « retour » centrée dans un bouton rond de diamètre `d` : trait crème cerclé de sombre, comme le texte des boutons. */
function backArrow(s: Scene, d: number) {
  const g = s.add.graphics(), L = d * 0.2, H = d * 0.15;
  const path = (w: number, col: number) => {
    g.lineStyle(w, col, 1);
    g.beginPath(); g.moveTo(L, 0); g.lineTo(-L, 0); g.strokePath();
    g.beginPath(); g.moveTo(-L + H, -H); g.lineTo(-L, 0); g.lineTo(-L + H, H); g.strokePath();
  };
  g.lineCap = 'round'; g.lineJoin = 'round';
  path(d * 0.15, 0x0b0d14); path(d * 0.075, 0xf3ead8);
  return g;
}

export function roundButton(s: Scene, x: number, y: number, label: string, onClick: () => void, d = 118) {
  const bg = s.add.image(0, 0, 'bouton_rond').setDisplaySize(d, d);
  const glow = s.add.image(0, 0, 'bouton_rond').setDisplaySize(d, d).setBlendMode('ADD').setAlpha(0);
  // flèche retour dessinée (pas le caractère « ← » : sur téléphone il vient d'une police de secours, décalé du centre)
  const face = label === '←' ? backArrow(s, d) : text(s, 0, -3, label, 56);
  const c = s.add.container(x, y, [bg, glow, face]);
  c.setSize(d, d).setInteractive({ useHandCursor: true });
  juice(s, c, glow, () => true, () => { onClick(); }, d, true);
  return c;
}

/** Options de l'en-tête. Ordinateur : boutons ronds « ? » (lexique) et « ♪ » (son), le son à `x`, l'aide à `x - gap`.
 *  Téléphone : un seul bouton « ☰ » à `x` qui déplie un petit menu (Lexique, Son) ; toucher ailleurs le replie. */
export function optionsButtons(s: Scene, x: number, y: number, opt: { scale?: number; depth?: number; gap?: number } = {}) {
  const sc = opt.scale ?? 1, depth = opt.depth ?? 45;
  if (LAND) {
    soundButton(s, x, y).setScale(sc).setDepth(depth);
    helpButton(s, x - (opt.gap ?? 130) * sc, y).setScale(sc).setDepth(depth);
    // langue : pas en pleine partie (le changement recharge la page ; la place y est prise par le texte du tour)
    if (s.scene.key !== 'play') langButton(s, x - 2 * (opt.gap ?? 130) * sc, y, sc).setDepth(depth);
    return;
  }
  let m: { close: () => boolean } | null = null;
  const open = () => {
    if (m?.close()) { m = null; return; }
    m = dropMenu(s, x, y, sc, depth, [
      { icon: '?', label: L('Lexique', 'Glossary'), fn: () => openGlossary() },
      { icon: '♪', label: soundOn() ? L('Son : activé', 'Sound: on') : L('Son : coupé', 'Sound: off'), fn: () => { toggleSound(); }, dim: !soundOn() },
      { flag: LANG, label: `${LANGS.find((l) => l.id === LANG)!.name}  ▸`, fn: () => { m = langMenu(s, x, y, sc, depth, btn); } },
    ], btn);
  };
  const btn = roundButton(s, x, y, '☰', open).setScale(sc).setDepth(depth);
  s.events.once('shutdown', () => m?.close());
}

type MenuRow = { icon?: string; flag?: Lang; label: string; fn: () => void; dim?: boolean; on?: boolean };

/** Petit menu déroulant sous un bouton rond (en x, y) : une rangée par choix, icône ronde à gauche.
 *  Toucher un choix le referme puis lance son action ; toucher ailleurs le referme. `close()` renvoie true s'il était ouvert.
 *  Dessiné en HTML, au-dessus du canevas : il passe ainsi par-dessus les panneaux HTML (Amis…) au lieu d'être caché dessous. */
export function dropMenu(s: Scene, x: number, y: number, sc: number, _depth: number, rows: MenuRow[], owner?: Phaser.GameObjects.GameObject) {
  let menu: HTMLDivElement | null = null;
  // toucher le bouton qui a ouvert le menu : c'est lui qui le referme (sinon il le rouvrirait aussitôt)
  const outside = (_p: unknown, over: Phaser.GameObjects.GameObject[]) => { if (!over.some((o) => o === owner)) close(); };
  // un appui ailleurs dans la page (hors canevas et hors menu) referme aussi le menu
  const domOutside = (e: Event) => { if (!(e.target instanceof HTMLCanvasElement) && !menu?.contains(e.target as Node)) close(); };
  let raf = 0;
  const close = () => {
    const was = !!menu;
    cancelAnimationFrame(raf); s.input.off('pointerdown', outside); document.removeEventListener('pointerdown', domOutside, true);
    window.removeEventListener('resize', place);
    if (menu) { const m = menu; m.style.opacity = '0'; m.style.pointerEvents = 'none'; setTimeout(() => m.remove(), 160); }
    menu = null; return was;
  };
  const PW = 400, RH = 96;
  // le menu suit le canevas (taille et position à l'écran) : mesures du jeu × échelle d'affichage
  const place = () => {
    if (!menu) return;
    const r = s.game.canvas.getBoundingClientRect(), k = (r.width / W) * sc;
    const right = x < W / 2 ? x - 59 * sc + PW * sc : x + 59 * sc;
    Object.assign(menu.style, { left: `${r.left + (right - PW * sc) * (r.width / W)}px`, top: `${r.top + (y + 70 * sc) * (r.height / H)}px`, width: `${PW}px`, transform: `scale(${k})` });
  };
  const img = (key: string) => { try { return s.textures.getBase64(key); } catch { return ''; } };
  const esc = (t: string) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  menu = document.createElement('div');
  menu.className = 'drop-menu';
  menu.innerHTML = `<style>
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
</style>` + rows.map((r, i) => `<div class="r${r.on ? ' on' : ''}${r.dim ? ' dim' : ''}" data-i="${i}">
  <span class="ic${r.flag ? ' flag' : ''}" style="background-image:url(${r.flag ? img(flagKey(s, r.flag)) : img('bouton_rond')})">${r.flag ? '' : esc(r.icon ?? '')}</span>
  <span class="t">${esc(r.label)}</span>${r.on ? '<span class="ck">✓</span>' : ''}</div>`).join('');
  menu.querySelectorAll<HTMLElement>('.r').forEach((el) => el.addEventListener('click', () => { const r = rows[Number(el.dataset.i)]; sfx('click'); close(); r.fn(); }));
  document.body.appendChild(menu);
  place();
  // libellé trop long : police réduite jusqu'à ce qu'il tienne dans sa rangée
  menu.querySelectorAll<HTMLElement>('.t').forEach((t) => { let f = 36; while (t.scrollWidth > t.clientWidth && f > 20) t.style.fontSize = `${--f}px`; });
  requestAnimationFrame(() => menu?.classList.add('on'));
  window.addEventListener('resize', place);
  const follow = () => { place(); raf = requestAnimationFrame(follow); };
  raf = requestAnimationFrame(follow);
  // toucher en dehors : repli (au prochain appui, pas celui qui vient d'ouvrir)
  s.time.delayedCall(0, () => { if (menu) { s.input.on('pointerdown', outside); document.addEventListener('pointerdown', domOutside, true); } });
  s.events.once('shutdown', close);
  return { close };
}

/** Liste des langues avec leur drapeau, la langue actuelle cochée. */
function langMenu(s: Scene, x: number, y: number, sc: number, depth: number, owner?: Phaser.GameObjects.GameObject) {
  return dropMenu(s, x, y, sc, depth, LANGS.map((l) => ({ flag: l.id, label: l.name, on: l.id === LANG, fn: () => switchLang(s, l.id) })), owner);
}

/** Change de langue en douceur : l'écran s'assombrit avec un mot dans la nouvelle langue, puis la page se recharge
 *  (les textes sont fixés au chargement). */
export function switchLang(s: Scene, l: Lang) {
  if (l === LANG) return;
  const veil = s.add.rectangle(W / 2, H / 2, W, H, 0x06070c, 1).setDepth(10000).setAlpha(0).setInteractive();
  const f = s.add.image(W / 2, H / 2 - 60, flagKey(s, l)).setDisplaySize(150, 150).setDepth(10001).setAlpha(0);
  const t = text(s, W / 2, H / 2 + 70, l === 'fr' ? 'Français…' : 'English…', 52, '#f0c24b').setDepth(10001).setAlpha(0);
  s.tweens.add({ targets: [veil, f, t], alpha: 1, duration: 260, ease: 'Sine.out', onComplete: () => s.time.delayedCall(120, () => setLang(l)) });
}

/** Bouton rond de langue (ordinateur) : le drapeau de la langue actuelle ; toucher = liste des langues. */
export function langButton(s: Scene, x: number, y: number, sc = 1) {
  let m: { close: () => boolean } | null = null;
  const b = roundButton(s, x, y, '', () => { if (m?.close()) { m = null; return; } m = langMenu(s, x, y, sc, b.depth, b); });
  b.setScale(sc);
  b.addAt(s.add.image(0, -2, flagKey(s, LANG)).setDisplaySize(70, 70), 2);
  return b;
}

/** Bouton rond qui coupe / remet le son (musique et bruitages). */
export function soundButton(s: Scene, x: number, y: number) {
  const b = roundButton(s, x, y, '♪', () => { b.setAlpha(toggleSound() ? 1 : 0.4); });
  b.setAlpha(soundOn() ? 1 : 0.4);
  return b;
}

/** Étiquette de cuir avec texte. */
export function pill(s: Scene, x: number, y: number, label: string, color = '#f6e7cc', size = 32) {
  const t = texSize(s, 'etiquette');
  const lbl = text(s, 0, -1, label, size, color);
  const w = Math.max(150, lbl.width + 70);
  const bg = s.add.nineslice(0, 0, 'etiquette', undefined, w, size * 2.1, t.w * 0.25, t.w * 0.25, t.h * 0.4, t.h * 0.4);
  const c = s.add.container(x, y, [bg, lbl]) as Phaser.GameObjects.Container & { set(label: string, color?: string): void };
  c.set = (l: string, col?: string) => { lbl.setText(l); if (col) lbl.setColor(col); bg.setSize(Math.max(150, lbl.width + 70), size * 2.1); };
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
export function fx(s: Scene, key: string, x: number, y: number, size: number, delay = 0) {
  if (FX_SOUND[key]) sfx(FX_SOUND[key], delay / 1000);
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
export function sparks(s: Scene, x: number, y: number, tint: number, n = 18, speed = 420) {
  if (reducedMotion) return;
  const e = s.add.particles(x, y, 'spark', {
    speed: { min: speed * 0.3, max: speed }, angle: { min: 0, max: 360 }, lifespan: { min: 300, max: 650 },
    scale: { start: 1.1, end: 0 }, alpha: { start: 1, end: 0 }, tint, blendMode: 'ADD', gravityY: 600, emitting: false,
  }).setDepth(910);
  e.explode(n);
  s.time.delayedCall(800, () => e.destroy());
}

/** Chiffre flottant (dégâts en rouge, soins en vert). */
export function floatNum(s: Scene, x: number, y: number, value: number) {
  if (reducedMotion) return;
  const t = text(s, x, y, (value > 0 ? '+' : '') + value, 64, value > 0 ? '#6be28b' : '#ff6a62').setDepth(950).setScale(0.6);
  s.tweens.chain({ targets: t, tweens: [{ scale: 1.25, y: y - 20, duration: 150, ease: 'Back.out' }, { y: y - 110, alpha: 0, scale: 1, duration: 750, ease: 'Sine.in' }], onComplete: () => t.destroy() });
}

/** Grande bannière violette (changement de tour). */
export function banner(s: Scene, label: string, icon?: string) {
  sfx('turn');
  if (reducedMotion) return;
  const bg = s.add.image(0, 0, 'banniere_tour');
  const bw = Math.min(W * (LAND ? 0.5 : 0.72), 640);
  bg.setDisplaySize(bw, (bw * bg.height) / bg.width);
  const items: Phaser.GameObjects.GameObject[] = [bg];
  // « Titre · suite » : titre en grand (avec l'icône), la suite en dessous, plus petite.
  const [head, ...rest] = label.split(' · ');
  const sub = rest.join(' · ');
  const ty = sub ? -20 : -4;
  const t = text(s, icon ? 26 : 0, ty, head, 42, '#ffe9a8');
  fit(t, bw * 0.58, 56, 42, 22);
  items.push(t);
  if (icon) items.push(s.add.image(t.x - t.displayWidth / 2 - 30, ty, icon).setDisplaySize(52, 52));
  if (sub) items.push(fit(text(s, 0, 24, sub, 28, '#f3ead8'), bw * 0.6, 40, 28, 18));
  const c = s.add.container(W / 2, H * 0.42, items).setDepth(980).setAlpha(0).setScale(0.8);
  s.tweens.chain({
    targets: c,
    tweens: [{ alpha: 1, scale: 1, duration: 220, ease: 'Back.out' }, { alpha: 1, duration: 900 }, { alpha: 0, y: H * 0.42 - 30, duration: 320 }],
    onComplete: () => c.destroy(),
  });
}

/** Petit tremblement de caméra. */
export const shake = (s: Scene, strength = 0.004) => { if (!reducedMotion) s.cameras.main.shake(200, strength); };

/** Défilement au doigt / à la souris avec inertie (lancer) et molette.
 *  `axis` : 'x' ou 'y' ; `min` : position minimale (≤ 0), la maximale est 0 ; `apply(v)` : place le contenu.
 *  Renvoie `moved()` : vrai si le dernier geste était un glisser (pour ne pas le prendre pour un toucher), et `set(v)`. */
export function dragScroll(s: Scene, axis: 'x' | 'y', min: number, apply: (v: number) => void, enabled: () => boolean = () => true) {
  let pos = 0, vel = 0, last: number | null = null, lastT = 0, moved = 0, held = false;
  const clamp = (v: number) => Math.max(min, Math.min(0, v));
  const set = (v: number) => { pos = clamp(v); apply(pos); };
  const coord = (p: Phaser.Input.Pointer) => (axis === 'x' ? p.worldX : p.worldY);
  s.input.on('pointerdown', (p: Phaser.Input.Pointer) => { if (!enabled()) return; held = true; last = coord(p); lastT = p.time; vel = 0; moved = 0; });
  s.input.on('pointermove', (p: Phaser.Input.Pointer) => {
    if (!held || last === null || !p.isDown || !enabled()) return;
    const c = coord(p), d = c - last, dt = Math.max(1, p.time - lastT);
    moved += Math.abs(d);
    vel = 0.75 * (d / dt) + 0.25 * vel;   // vitesse lissée (px/ms)
    last = c; lastT = p.time;
    set(pos + d);
  });
  const release = () => { held = false; last = null; };
  s.input.on('pointerup', release);
  s.input.on('pointerupoutside', release);
  // molette : on vise une position, rejointe en douceur (pas de saut brusque)
  let target: number | null = null;
  s.input.on('wheel', (_p: unknown, _o: unknown, dx: number, dy: number) => {
    if (!enabled()) return;
    vel = 0;
    target = clamp((target ?? pos) - (axis === 'x' ? dx || dy : dy) * 1.2);
  });
  // inertie : la vitesse décroît après le lâcher
  const tick = (_t: number, dt: number) => {
    if (target !== null && !held) {
      const d = target - pos;
      if (Math.abs(d) < 0.5) { set(target); target = null; } else set(pos + d * Math.min(1, dt / 90));
      return;
    }
    if (held) target = null;
    if (held || Math.abs(vel) < 0.02) return;
    set(pos + vel * dt);
    vel *= Math.pow(0.94, dt / 16.7);
    if (pos === min || pos === 0) vel = 0;
  };
  s.events.on('update', tick);
  s.events.once('shutdown', () => s.events.off('update', tick));   // pas d'accumulation d'une visite à l'autre
  return { moved: () => moved > 14, set, get: () => pos };
}

/** Barre ornementale (bois, or, ferrures) sur toute la largeur, centrée verticalement sur `y`.
 *  `kind` 'haut' : festons vers le bas et plaques de fer ; 'bas' : festons vers le haut. Les segments sont coupés aux
 *  creux du feston : ils se raccordent sans couture. Renvoie les objets créés. */
export function trimBar(s: Scene, y: number, h: number, kind: 'haut' | 'bas', depth = 40) {
  const p = kind === 'haut' ? 'hb' : 'bb', out: Phaser.GameObjects.Image[] = [];
  const tex = (k: string) => s.textures.get(k).getSourceImage() as { width: number; height: number };
  const sc = h / tex(`${p}_seg`).height;
  const cl = tex(`${p}_cap_g`).width * sc, cr = tex(`${p}_cap_d`).width * sc, sw0 = tex(`${p}_seg`).width * sc;
  const n = Math.max(1, Math.round((W - cl - cr) / sw0)), sw = (W - cl - cr) / n;
  out.push(s.add.image(0, y, `${p}_cap_g`).setOrigin(0, 0.5).setDisplaySize(cl, h));
  for (let i = 0; i < n; i++) out.push(s.add.image(cl + i * sw - 0.5, y, `${p}_seg`).setOrigin(0, 0.5).setDisplaySize(sw + 1, h));
  out.push(s.add.image(W, y, `${p}_cap_d`).setOrigin(1, 0.5).setDisplaySize(cr, h));
  if (kind === 'haut') {
    const pw = tex('hb_plaque').width * sc, ph = tex('hb_plaque').height * sc;
    for (let i = 1; i < n; i += 2) out.push(s.add.image(cl + i * sw + sw - 44 * sc, y - h / 2, 'hb_plaque').setOrigin(0.5, 0).setDisplaySize(pw, ph));
  }
  out.forEach((o) => o.setDepth(depth));
  return out;
}

/** En-tête commun à tous les écrans : fond sombre, barre ornementale en bas ; au centre, le logo sur un blason
 *  (accueil) ou le titre de l'écran sur une plaque dorée. Renvoie la hauteur occupée (bas des festons). */
export function header(s: Scene, opts: { title?: string; logo?: boolean; height?: number } = {}) {
  const HB = opts.height ?? (LAND ? 128 : 196), bh = LAND ? 74 : 92;
  const bg = s.add.graphics().setDepth(38);
  bg.fillGradientStyle(0x0a0c13, 0x0a0c13, 0x151a28, 0x151a28, 0.97, 0.97, 0.97, 0.97).fillRect(0, 0, W, HB);
  trimBar(s, HB, bh, 'haut', 39);
  if (opts.logo) {
    const bl = s.add.image(W / 2, HB - bh * 0.2, 'hb_blason').setOrigin(0.5, 0.3).setDepth(41);
    bl.setScale((LAND ? 170 : 220) / bl.width);
  } else if (opts.title) {
    const pl = s.add.image(W / 2, HB - bh * 0.05, 'plaque_titre').setDepth(41);
    pl.setScale((LAND ? 520 : 640) / pl.width);
    const t = text(s, W / 2, pl.y - 2, opts.title, LAND ? 40 : 48, '#4a2a08', { stroke: '#ffe9b0', strokeThickness: 2 }).setDepth(42);
    fit(t, pl.displayWidth * 0.72, pl.displayHeight * 0.5, LAND ? 40 : 48, 18);
  }
  return HB + bh * 0.5;
}

/** Milieu vertical de l'en-tête standard (boutons ronds, gemmes…). */
export const HEAD_Y = LAND ? 64 : 98;

/** Pied commun : barre ornementale au-dessus d'un fond sombre qui va jusqu'en bas de l'écran. */
export function footer(s: Scene, top: number, depth = 8) {
  const bh = LAND ? 52 : 64;
  s.add.rectangle(W / 2, (top + H) / 2, W, H - top, 0x0b0d14, 1).setDepth(depth);
  trimBar(s, top, bh, 'bas', depth + 1);
}
