import { heroUnlocked, STORIES } from '../faction-stories.ts';
// Choix du héros (3 par faction) : portrait, nom, pouvoir. Toucher un héros le choisit et ouvre le deck.
import * as Phaser from 'phaser';
import { PLAYABLE_HEROES_OF, type Hero } from '../../heroes.ts';
import { FACTION, FACTION_IDS } from '../../factions.ts';
import { loadLazy } from '../lazy-art.ts';
import { music } from '../audio.ts';
import { FR, pickHero, state } from '../state.ts';
import { L } from '../../i18n.ts';
import { cover, fit, FONT, FONT_BODY, H, LAND, OY, panel, roundButton, soundButton, sparks, text, W, helpButton, header, HEAD_Y , optionsButtons } from '../ui.ts';

/** Fenêtre de chaque cadre de portrait (fractions de l'image : gauche, haut, droite, bas), mesurée sur art/web/cadre_heros_*. */
export const HERO_WIN: Record<string, [number, number, number, number]> = {
  humains: [0.209, 0.298, 0.791, 0.817], orcs: [0.216, 0.303, 0.786, 0.808], squelettes: [0.205, 0.326, 0.797, 0.796],
  elfes: [0.217, 0.311, 0.781, 0.794], nains: [0.214, 0.337, 0.786, 0.788], demons: [0.217, 0.366, 0.783, 0.781],
  // nouvelles factions : cadres dessinés (planche cadres-heros-02), fenêtre mesurée sur art/web/cadre_heros_*
  fees: [0.212, 0.289, 0.791, 0.83], sauriens: [0.217, 0.298, 0.792, 0.788], pirates: [0.188, 0.309, 0.817, 0.825], dragons: [0.195, 0.273, 0.814, 0.796],
};

export class HeroScene extends Phaser.Scene {
  constructor() { super('heros'); }
  preload() { loadLazy(this, FACTION_IDS.map((f) => `cadre_heros_${f}`)); }   // téléphone : chargés ici seulement

  create() {
    this.cameras.main.fadeIn(220, 5, 6, 10);
    cover(this, 'fond_menu');
    this.add.rectangle(W / 2, H / 2, W, H, 0x0b0d14, 0.62).setDepth(-9);
    roundButton(this, 80, HEAD_Y, '←', () => this.scene.start('factions', { next: 'heros' })).setDepth(45);
    optionsButtons(this, W - 80, HEAD_Y);
    music.play('menu');
    header(this, { title: L(`Ton héros · ${FR[state.faction]}`, `Your hero · ${FR[state.faction]}`) });
    const intro = text(this, W / 2, LAND ? 205 : 290 + OY * 0.3, L(`${FACTION[state.faction].desc} Le pouvoir du héros s’utilise une fois par tour, en touchant son portrait.`, `${FACTION[state.faction].desc} The hero power can be used once per turn by tapping their portrait.`), 28, '#b3ab98', { align: 'center' });
    fit(intro, W - 140, LAND ? 80 : 130, LAND ? 28 : 34, 18);
    const heroes = PLAYABLE_HEROES_OF(state.faction), four = heroes.length > 3;
    heroes.forEach((h, i) => {
      if (LAND) this.card(h, W / 2 + (i - (heroes.length - 1) / 2) * (four ? 460 : 560), 640, four ? 440 : 520, 760, i);
      else if (four) this.card(h, W / 2, 525 + i * ((H - 550) / 4), 980, (H - 590) / 4, i);
      else this.card(h, W / 2, 360 + OY * 0.5 + 250 + i * (500 + OY * 0.25), 980, 470, i);
    });
  }

  /** Portrait du héros dans le cadre ornementé de sa faction, centré en (x, y) ; fw : largeur du cadre. */
  private framedPortrait(h: Hero, x: number, y: number, fw: number): Phaser.GameObjects.GameObject[] { return framedHero(this, h, x, y, fw); }

  private card(h: Hero, x: number, y: number, w: number, hh: number, i: number) {
    const locked = !heroUnlocked(h);
    const bg = panel(this, 0, 0, w, hh);
    const items: Phaser.GameObjects.GameObject[] = [bg];
    const pw = h.power;
    if (locked) {
      const portrait = this.framedPortrait(h, LAND ? 0 : -w / 2 + 215, LAND ? -hh / 2 + 235 : 0, LAND ? 390 : Math.min(350, hh * 0.9));
      (portrait[0] as Phaser.GameObjects.Image).setTint(0x171820);
      items.push(...portrait);
      const q = text(this, LAND ? 0 : -w / 2 + 215, LAND ? -hh / 2 + 235 : 0, '?', LAND ? 130 : 110, '#efe8d8');
      const story = STORIES[h.faction];
      const hint = text(this, LAND ? 0 : 210, LAND ? 210 : 0, story ? L(`Termine la campagne ${story.title} pour le débloquer`, `Complete the ${story.title} campaign to unlock` ) : L('Campagne à venir', 'Campaign coming soon'), 32, '#efe8d8', { align: 'center', wordWrap: { width: LAND ? w - 80 : 470 } });
      fit(hint, LAND ? w - 80 : 470, LAND ? 180 : hh - 40, 32, 18);
      items.push(q, hint);
    } else if (LAND) {
      items.push(...this.framedPortrait(h, 0, -hh / 2 + 235, 430),
        text(this, 0, 110, h.name, 46, FACTION[h.faction].color),
        text(this, 0, 160, h.title, 28, '#b3ab98'),
        text(this, 0, 230, L(`${pw.name} · ${pw.cost} Lueur`, `${pw.name} · ${pw.cost} Glimmer`), 34, '#f0c24b'),
        text(this, 0, 290, pw.text, 28, '#efe8d8', { align: 'center', wordWrap: { width: w - 80 } }));
    } else {
      const tx = -w / 2 + 430;
      items.push(...this.framedPortrait(h, -w / 2 + 215, 0, 400),
        this.add.text(tx, -130, h.name, { fontFamily: FONT, fontSize: '60px', color: FACTION[h.faction].color, stroke: '#000', strokeThickness: 6 }).setOrigin(0, 0.5),
        this.add.text(tx, -68, h.title, { fontFamily: FONT_BODY, fontStyle: '800', fontSize: '36px', color: '#b3ab98' }).setOrigin(0, 0.5),
        this.add.text(tx, 14, L(`${pw.name} · ${pw.cost} Lueur`, `${pw.name} · ${pw.cost} Glimmer`), { fontFamily: FONT, fontSize: '42px', color: '#f0c24b', stroke: '#000', strokeThickness: 4 }).setOrigin(0, 0.5),
        this.add.text(tx, 105, pw.text, { fontFamily: FONT_BODY, fontStyle: '800', fontSize: '38px', color: '#efe8d8', wordWrap: { width: w - 470 } }).setOrigin(0, 0.5));
    }
    if (!locked) for (const item of items) if (item instanceof Phaser.GameObjects.Text) fit(item, LAND ? w - 60 : w - 470, LAND ? 100 : Math.max(50, hh / 4), LAND ? 46 : 52, 18);
    if (!LAND && hh < 400 && !locked) { for (const item of items.slice(1)) { const obj = item as Phaser.GameObjects.Components.Transform; obj.y *= hh / 470; obj.scaleY *= hh / 470; } }
    const c = this.add.container(x, y, items).setSize(w, hh).setInteractive({ useHandCursor: true }).setAlpha(0);
    this.tweens.add({ targets: c, alpha: 1, y: { from: y + 40, to: y }, duration: 420, delay: 100 + i * 110, ease: 'Cubic.out' });
    if (locked) return;
    c.on('pointerover', () => this.tweens.add({ targets: c, scale: 1.03, duration: 100 }));
    c.on('pointerout', () => this.tweens.add({ targets: c, scale: 1, duration: 100 }));
    c.on('pointerup', () => {
      pickHero(h.id);
      sparks(this, x, y, FACTION[h.faction].glow, 30, 600);
      this.tweens.add({ targets: c, scale: 1.08, duration: 120, yoyo: true });
      this.cameras.main.fadeOut(260, 5, 6, 10);
      this.time.delayedCall(280, () => this.scene.start('deck'));
    });
  }
}

/** Portrait du héros dans le cadre ornementé de sa faction (cadre_heros_*), centré en (x, y) ; fw : largeur du cadre.
 *  Sans le cadre (pas encore chargé) : le portrait seul. Sert aussi à la fiche du pouvoir en partie. */
export function framedHero(s: Phaser.Scene, h: Hero, x: number, y: number, fw: number): Phaser.GameObjects.Image[] {
  const key = `cadre_heros_${h.faction}`;
  if (!s.textures.exists(key)) return [s.add.image(x, y, `heros_${h.id}`).setDisplaySize(fw * 0.85, fw * 0.85)];
  const fr = s.add.image(x, y, key);
  fr.setScale(fw / fr.width);
  const fh = fr.displayHeight, [l, t, r, b] = HERO_WIN[h.faction] ?? [0.2, 0.3, 0.8, 0.8];
  const wx = x - fw / 2 + ((l + r) / 2) * fw, wy = y - fh / 2 + ((t + b) / 2) * fh;
  const side = Math.max((r - l) * fw, (b - t) * fh) * 1.06;   // un peu plus grand que la fenêtre : les bords passent sous le cadre
  const p = s.add.image(wx, wy, `heros_${h.id}`).setDisplaySize(side, side);
  return [p, fr];
}
