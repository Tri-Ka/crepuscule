// Choix du héros (3 par faction) : portrait, nom, pouvoir. Toucher un héros le choisit et ouvre le deck.
import * as Phaser from 'phaser';
import { HEROES_OF, type Hero } from '../../heroes.ts';
import { FACTION } from '../../factions.ts';
import { music } from '../audio.ts';
import { FR, pickHero, state } from '../state.ts';
import { L } from '../../i18n.ts';
import { cover, fit, FONT, FONT_BODY, H, LAND, OY, panel, roundButton, soundButton, sparks, text, W, helpButton, header, HEAD_Y , optionsButtons } from '../ui.ts';

export class HeroScene extends Phaser.Scene {
  constructor() { super('heros'); }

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
    HEROES_OF(state.faction).forEach((h, i) => {
      if (LAND) this.card(h, W / 2 + (i - 1) * 560, 640, 520, 760, i);
      else this.card(h, W / 2, 360 + OY * 0.5 + 250 + i * (500 + OY * 0.25), 980, 470, i);
    });
  }

  private card(h: Hero, x: number, y: number, w: number, hh: number, i: number) {
    const chosen = state.hero === h.id;
    const bg = panel(this, 0, 0, w, hh);
    const items: Phaser.GameObjects.GameObject[] = [bg];
    const pw = h.power;
    if (LAND) {
      const p = this.add.image(0, -hh / 2 + 250, `heros_${h.id}`).setDisplaySize(420, 420);
      items.push(p,
        text(this, 0, 110, h.name, 46, FACTION[h.faction].color),
        text(this, 0, 160, h.title, 28, '#b3ab98'),
        text(this, 0, 230, L(`${pw.name} · ${pw.cost} Lueur`, `${pw.name} · ${pw.cost} Glimmer`), 34, '#f0c24b'),
        text(this, 0, 290, pw.text, 28, '#efe8d8', { align: 'center', wordWrap: { width: w - 80 } }));
    } else {
      const p = this.add.image(-w / 2 + 215, 0, `heros_${h.id}`).setDisplaySize(370, 370);
      const tx = -w / 2 + 430;
      items.push(p,
        this.add.text(tx, -130, h.name, { fontFamily: FONT, fontSize: '60px', color: FACTION[h.faction].color, stroke: '#000', strokeThickness: 6 }).setOrigin(0, 0.5),
        this.add.text(tx, -68, h.title, { fontFamily: FONT_BODY, fontStyle: '800', fontSize: '36px', color: '#b3ab98' }).setOrigin(0, 0.5),
        this.add.text(tx, 14, L(`${pw.name} · ${pw.cost} Lueur`, `${pw.name} · ${pw.cost} Glimmer`), { fontFamily: FONT, fontSize: '42px', color: '#f0c24b', stroke: '#000', strokeThickness: 4 }).setOrigin(0, 0.5),
        this.add.text(tx, 105, pw.text, { fontFamily: FONT_BODY, fontStyle: '800', fontSize: '38px', color: '#efe8d8', wordWrap: { width: w - 470 } }).setOrigin(0, 0.5));
    }
    const c = this.add.container(x, y, items).setSize(w, hh).setInteractive({ useHandCursor: true }).setAlpha(0);
    this.tweens.add({ targets: c, alpha: 1, y: { from: y + 40, to: y }, duration: 420, delay: 100 + i * 110, ease: 'Cubic.out' });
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
