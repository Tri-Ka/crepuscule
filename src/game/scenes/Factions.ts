// Choix de la faction : carrousel horizontal de grandes cartes (illustration, nom dans sa police, accroche).
// Mène aux héros (Jouer) ou directement au deck (Collection).
import * as Phaser from 'phaser';
import type { Faction } from '../../types.ts';
import { pickFaction, state } from '../state.ts';
import { FACTION, FACTIONS } from '../../factions.ts';
import { FRAMES } from '../../web/frames.ts';
import { sfx } from '../audio.ts';
import { L } from '../../i18n.ts';
import { cover, dragScroll, fit, FONT, FONT_BODY, H, LAND, OY, roundButton, soundButton, text, W, helpButton, header, HEAD_Y , optionsButtons } from '../ui.ts';

/** Marges vides de chaque cadre de faction [gauche, haut, droite, bas] (bord réel, hors cimier), en fraction de l'image. */
const BODY: Record<string, [number, number, number, number]> = { h: [0, 0.004, 0, 0.002], o: [0, 0, 0, 0], sq: [0.008, 0.011, 0.008, 0], el: [0, 0, 0.003, 0], na: [0.011, 0.031, 0.011, 0], de: [0.011, 0.008, 0.011, 0.013] };

export class FactionScene extends Phaser.Scene {
  constructor() { super('factions'); }
  private next: 'heros' | 'deck' = 'heros';
  private dragged = () => false;

  init(data: { next?: 'heros' | 'deck' }) { this.next = data?.next ?? 'heros'; }

  create() {
    this.cameras.main.fadeIn(220, 5, 6, 10);
    cover(this, 'fond_menu');
    this.add.rectangle(W / 2, H / 2, W, H, 0x0b0d14, 0.35).setDepth(-9);
    roundButton(this, 80, HEAD_Y, '←', () => this.scene.start('menu')).setDepth(45);
    optionsButtons(this, W - 80, HEAD_Y);
    header(this, { title: this.next === 'deck' ? L('Collection', 'Collection') : L('Choisis ta faction', 'Pick your faction') });
    const row = this.add.container(0, 0);
    if (LAND) {
      // paysage : une rangée qui défile horizontalement
      const CW = 480, CH = CW * 4 / 3, GAP = 44, cy = 190 + CH / 2 + 20;
      const total = FACTIONS.length * CW + (FACTIONS.length - 1) * GAP;
      const x0 = total <= W - 80 ? (W - total) / 2 + CW / 2 : 60 + CW / 2;
      FACTIONS.forEach((f, i) => row.add(this.faction(x0 + i * (CW + GAP), cy, f.id, CW, CH, i)));
      const minX = Math.min(0, W - 60 - (x0 - CW / 2 + total));
      const sc = dragScroll(this, 'x', minX, (v) => { row.x = v; });
      this.dragged = () => sc.moved();
      if (minX < 0) {
        // flèches ‹ › : défilent d'une carte (glissement doux) ; masquées au bout de la rangée
        const step = CW + GAP, anim = { v: 0 };
        const slide = (d: number) => {
          anim.v = sc.get();
          const to = Math.max(minX, Math.min(0, Math.round((sc.get() - d * step) / step) * step));
          this.tweens.add({ targets: anim, v: to, duration: 320, ease: 'Cubic.out', onUpdate: () => sc.set(anim.v) });
        };
        const left = roundButton(this, 76, cy, '‹', () => slide(-1)).setDepth(5);
        const right = roundButton(this, W - 76, cy, '›', () => slide(1)).setDepth(5);
        const upd = () => { left.setAlpha(sc.get() < -4 ? 1 : 0.3); right.setAlpha(sc.get() > minX + 4 ? 1 : 0.3); };   // grisées au bout (restent là : un toucher ne tombe pas sur la carte dessous)
        this.events.on('update', upd);
        this.events.once('shutdown', () => this.events.off('update', upd));
        upd();
      }
    } else {
      // portrait : grille de 2 colonnes qui défile verticalement, sous un bandeau fixe
      const COLS = W >= 1300 ? 3 : 2, GAP = 40, CW = (W - GAP * (COLS + 1)) / COLS, CH = CW * 4 / 3, STEP = CH + 120;
      const top = 280 + OY * 0.3;
      FACTIONS.forEach((f, i) => row.add(this.faction(GAP + CW / 2 + (i % COLS) * (CW + GAP), top + CH / 2 + Math.floor(i / COLS) * STEP, f.id, CW, CH, i)));
      const rows = Math.ceil(FACTIONS.length / COLS);
      const minY = Math.min(0, H - 40 - (top + rows * STEP));
      const sc = dragScroll(this, 'y', minY, (v) => { row.y = v; });
      this.dragged = () => sc.moved();
      this.add.rectangle(W / 2, (top - 30) / 2, W, top - 30, 0x0b0d14, 0.85).setDepth(5);
    }
  }

  /** Carte de faction : son illustration dans le cadre de la faction, nom dans sa police, accroche dessous. */
  private faction(cx: number, y: number, f: Faction, cw: number, ch: number, i: number) {
    const info = FACTION[f];
    const frameKey = `cadre_${info.prefix}_plateau`;
    const win = FRAMES[frameKey]?.win ?? { left: 8, top: 7, width: 84, height: 76 };
    // le cadre est agrandi de ses marges vides pour que son bord réel tombe pile sur cw × ch (cadres alignés entre factions)
    const [ml, mt, mr, mb] = BODY[info.prefix] ?? [0, 0, 0, 0];
    const fw = cw / (1 - ml - mr), fh = ch / (1 - mt - mb), fx = -cw / 2 - ml * fw, fy = -ch / 2 - mt * fh;
    // l'illustration déborde un peu sous le cadre (fenêtre mesurée au plus juste : sinon un liseré vide en bas chez les Nains)
    const bleed = cw * 0.025;
    const ww = (fw * win.width) / 100 + bleed * 2, wh = (fh * win.height) / 100 + bleed * 2;
    const wx = fx + (fw * win.left) / 100 - bleed + ww / 2, wy = fy + (fh * win.top) / 100 - bleed + wh / 2;
    // illustration recadrée « cover » dans la fenêtre, centrée sur le haut (personnages) ; Humains : un peu plus bas (le roi était coupé)
    const key = `faction_${f}`, tex = this.textures.get(key), src = tex.getSourceImage() as { width: number; height: number };
    const fname = `fen_${cw}`;
    if (!tex.has(fname)) {
      const sc = Math.max(ww / src.width, wh / src.height), cwid = Math.min(src.width, ww / sc), chei = Math.min(src.height, wh / sc);
      tex.add(fname, 0, Math.round((src.width - cwid) / 2), Math.round((src.height - chei) * (f === 'humains' ? 0.4 : 0.12)), Math.round(cwid), Math.round(chei));
    }
    const art = this.add.image(wx, wy, key, fname).setDisplaySize(ww, wh);
    const frame = this.add.image(fx + fw / 2, fy + fh / 2, frameKey).setDisplaySize(fw, fh);
    // nom dans le bandeau de parchemin du cadre (sous la fenêtre)
    const bandTop = fy + (fh * (win.top + win.height)) / 100, bandBot = ch / 2 - ch * 0.045;
    const t = this.add.text(0, (bandTop + bandBot) / 2, info.name, { fontFamily: `"${info.font}", ${FONT}`, fontStyle: 'bold', fontSize: `${Math.round(cw * 0.12)}px`, color: info.color, stroke: '#1a1208', strokeThickness: 7 }).setOrigin(0.5);
    fit(t, ww - 30, (bandBot - bandTop) * 0.85, Math.round(cw * 0.12), 12);
    // accroche alignée en haut (même ligne de départ pour toutes les factions, qu'elle tienne sur une ou deux lignes)
    const d = this.add.text(0, ch / 2 + 14, info.tagline, { fontFamily: FONT_BODY, fontStyle: '800', fontSize: `${Math.round(cw * 0.075)}px`, color: '#f3ead8', align: 'center', stroke: '#0b0d14', strokeThickness: 5 }).setOrigin(0.5, 0);
    fit(d, cw + 10, 84, Math.round(cw * 0.07), 12);   // deux lignes possibles : même taille pour toutes les factions
    const glow = this.add.image(0, 0, 'spark').setTint(info.glow).setBlendMode('ADD').setDisplaySize(cw * 1.7, ch * 1.5).setAlpha(0);
    const c = this.add.container(cx, y, [glow, art, frame, t, d]).setSize(cw, ch).setInteractive({ useHandCursor: true }).setAlpha(0);
    this.tweens.add({ targets: c, alpha: 1, y: { from: y + 50, to: y }, duration: 480, delay: 120 + i * 80, ease: 'Cubic.out' });
    c.on('pointerover', () => { this.tweens.add({ targets: c, scale: 1.05, duration: 120 }); this.tweens.add({ targets: glow, alpha: 0.5, duration: 160 }); });
    c.on('pointerout', () => { this.tweens.add({ targets: c, scale: 1, duration: 120 }); this.tweens.add({ targets: glow, alpha: 0, duration: 160 }); });
    c.on('pointerup', () => {
      if (this.dragged()) return;
      pickFaction(f); sfx('chime'); state.browse = this.next === 'deck';
      this.tweens.add({ targets: c, scale: 1.1, duration: 140, yoyo: true });
      this.cameras.main.fadeOut(260, 5, 6, 10); this.time.delayedCall(280, () => this.scene.start(this.next));
    });
    return c;
  }

}
