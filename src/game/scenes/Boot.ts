// Chargement de toutes les images (dist/art/), barre de progression, texture d'étincelle.
import * as Phaser from 'phaser';
import { ALL_CARDS } from '../../cards/index.ts';
import { EVENT_IDS } from '../../engine.ts';
import { HEROES } from '../../heroes.ts';
import { loadGame } from '../session.ts';
import { FACTIONS } from '../../factions.ts';
import { L } from '../../i18n.ts';
import { H, LAND, RES, W, text } from '../ui.ts';

export const ICONS = ['raid', 'venin', 'perforant', 'armure', 'rempart', 'lueur', 'atq', 'pv', 'coeur', 'jour', 'nuit', 'sommeil', 'sort', 'mort', 'embleme_humains', 'embleme_orcs', 'embleme_squelettes', 'embleme_elfes', 'embleme_nains', 'embleme_demons', 'tir', 'melee', 'danger', 'brouillard', 'terre_brulee', 'eclipse', 'marche_noir', 'trophee', 'trophee_perdu', 'classement', 'amis', 'bloque', 'sablier', 'sablier_rouge', 'renvoi', 'defausse'];
/** Éléments d'interface de la planche icones-03 (art/web/<nom>.webp). */
const UI2 = ['hb_cap_g', 'hb_seg', 'hb_cap_d', 'hb_plaque', 'hb_blason', 'bb_cap_g', 'bb_seg', 'bb_cap_d', 'plaque_titre', 'medaillon', 'cadre_legende', 'cadre_or', 'gemme_commune', 'gemme_rare', 'gemme_legendaire', 'badge_poison', 'badge_tir', 'jeton_plein', 'jeton_vide', 'cadenas', 'etiquette_carte',
  'rang_bronze', 'rang_argent', 'rang_or', 'rang_platine', 'rang_diamant', 'rang_legende'];
const UI = FACTIONS.map((f) => f.prefix).flatMap((f) => ['creature', 'sort'].flatMap((k) => ['', '_rare', '_leg'].map((r) => `cadre_${f}_${k}${r}`))).concat(FACTIONS.map((f) => `cadre_${f.prefix}_plateau`), [ 'dos_carte', 'emplacement',
  'gemme_cout', 'badge_atq', 'badge_pv', 'panneau', 'bouton_principal', 'bouton_secondaire', 'etiquette', 'bouton_rond', 'tablette_main', 'banniere_tour']);
const FX = ['fx_impact', 'fx_explosion', 'fx_soin', 'fx_renfort', 'fx_poison', 'fx_armure', 'fx_lumiere', 'fx_entaille', 'fx_poussiere'];
const DECOR = ['pack_mystere', 'pack_cadeau', 'i_cadeau', 'fond_menu', 'plateau_jour', 'plateau_nuit', 'fond_menu_l', 'plateau_jour_l', 'plateau_nuit_l', 'logo', 'pack_humains', 'pack_orcs', 'pack_squelettes', 'pack_elfes', 'pack_nains', 'pack_demons', 'fin_coupe', 'fin_crane', 'fx_lune', 'fx_soleil', 'fx_brume_a', 'fx_brume_b', 'fx_eclair', 'fx_eclair_b', 'fx_orage', 'fx_nuage', 'fx_chariot', 'fx_eclipse', 'fx_rayon', 'fx_flamme', 'fx_cavalier', 'fx_piece', 'fx_bourse'];

/** 1er temps : seulement l'illustration de chargement et le logo (légers), pour afficher tout de suite un bel écran. */
export class Boot extends Phaser.Scene {
  constructor() { super('boot'); }
  preload() {
    this.cameras.main.setZoom(RES).centerOn(W / 2, H / 2);
    this.load.setPath('art/');
    // numéro de version : chaque mise à jour recharge les images (le navigateur les garde 7 jours en cache)
    const v = (globalThis as { CREP_V?: string }).CREP_V;
    if (v) this.load.on('addfile', (_k: string, _t: string, _l: unknown, f: { url: string }) => { if (typeof f.url === 'string' && !f.url.startsWith('data:') && !f.url.includes('?')) f.url += `?v=${v}`; });
    this.load.image('chargement', LAND ? 'chargement_l.webp' : 'chargement.webp');
    this.load.image('logo', 'logo.webp');
  }
  create() {
    // étincelle (utilisée par la barre de chargement et les effets)
    const tex = this.textures.createCanvas('spark', 32, 32);
    if (tex) {
      const ctx = tex.getContext();
      const gr = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,240,200,.8)'); gr.addColorStop(1, 'rgba(255,200,120,0)');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, 32, 32); tex.refresh();
    }
    this.scene.start('preload');
  }
}

/** 2e temps : tout le reste, avec l'illustration, le logo et une barre de progression dorée. */
export class Preload extends Phaser.Scene {
  constructor() { super('preload'); }

  preload() {
    // écran de chargement : même zoom que les autres scènes (écrans haute densité : RES > 1), sinon il n'occupe qu'un coin
    this.cameras.main.setZoom(RES).centerOn(W / 2, H / 2);
    const bg = this.add.image(W / 2, H / 2, 'chargement');
    bg.setScale(Math.max(W / bg.width, H / bg.height));
    this.add.rectangle(W / 2, H / 2, W, H, 0x0b0d14, 0.15);
    const logo = this.add.image(W / 2, LAND ? H * 0.3 : H * 0.26, 'logo');
    logo.setScale((LAND ? 760 : 900) / logo.width).setAlpha(0);
    this.tweens.add({ targets: logo, alpha: 1, y: logo.y - 20, duration: 700, ease: 'Back.out' });
    this.tweens.add({ targets: logo, scale: logo.scale * 1.03, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.inOut', delay: 700 });
    // barre : cadre sombre bordé d'or, remplissage doré avec reflet, étincelle au bout, pourcentage
    const BW = LAND ? 760 : 820, BH = 34, by = LAND ? H * 0.82 : H * 0.84;
    const g = this.add.graphics();
    g.fillStyle(0x0b0d14, 0.85).fillRoundedRect(W / 2 - BW / 2 - 8, by - BH / 2 - 8, BW + 16, BH + 16, 18);
    g.lineStyle(4, 0xf0c24b, 1).strokeRoundedRect(W / 2 - BW / 2 - 8, by - BH / 2 - 8, BW + 16, BH + 16, 18);
    const fill = this.add.graphics();
    const spark = this.add.image(W / 2 - BW / 2, by, 'spark').setBlendMode('ADD').setDisplaySize(70, 70).setTint(0xffe9a0).setVisible(false);
    const pct = text(this, W / 2, by + 62, L('Chargement…', 'Loading…'), 32, '#f3ead8');
    this.load.on('progress', (p: number) => {
      fill.clear();
      fill.fillStyle(0xe2a92f, 1).fillRoundedRect(W / 2 - BW / 2, by - BH / 2, Math.max(BH, BW * p), BH, 12);
      fill.fillStyle(0xffe08a, 0.9).fillRoundedRect(W / 2 - BW / 2 + 4, by - BH / 2 + 4, Math.max(BH - 8, BW * p - 8), BH * 0.35, 8);
      spark.setVisible(true).setX(W / 2 - BW / 2 + BW * p);
      pct.setText(L(`Chargement… ${Math.round(p * 100)} %`, `Loading… ${Math.round(p * 100)}%`));
    });
    this.tweens.add({ targets: spark, scale: spark.scale * 1.3, alpha: 0.6, duration: 300, yoyo: true, repeat: -1 });
    this.load.setPath('art/');
    // numéro de version : chaque mise à jour recharge les images (le navigateur les garde 7 jours en cache)
    const v = (globalThis as { CREP_V?: string }).CREP_V;
    if (v) this.load.on('addfile', (_k: string, _t: string, _l: unknown, f: { url: string }) => { if (typeof f.url === 'string' && !f.url.startsWith('data:') && !f.url.includes('?')) f.url += `?v=${v}`; });
    // version artifact (claude.ai, 512 fichiers au plus) : les illustrations de cartes sont regroupées par faction
    // dans art/cartes-<faction>.json ({ id: data URI }) ; ailleurs, un fichier par carte
    if ((globalThis as { CREP_BUNDLE?: boolean }).CREP_BUNDLE) {
      for (const f of FACTIONS) {
        this.load.once(`filecomplete-json-bundle_${f.id}`, (_k: string, _t: string, data: Record<string, string>) => {
          for (const c of ALL_CARDS) if (c.faction === f.id) this.load.image(c.id, data[c.id] ?? `${c.id}.webp`);
        });
        this.load.json(`bundle_${f.id}`, `cartes-${f.id}.json`);
      }
    } else for (const c of ALL_CARDS) this.load.image(c.id, `${c.id}.webp`);
    for (const k of ICONS) this.load.image(`i_${k}`, `i_${k}.webp`);
    for (const k of [...UI, ...UI2, ...FX, ...DECOR, ...EVENT_IDS]) if (k !== 'logo') this.load.image(k, `${k}.webp`);
    for (const f of FACTIONS) this.load.image(`faction_${f.id}`, `faction_${f.id}.webp`);
    for (const h of HEROES) { this.load.image(`heros_${h.id}`, `heros_${h.id}.webp`); this.load.image(`avatar_${h.id}`, `avatar_${h.id}.webp`); }
  }

  create() {
    // Étincelle ronde et douce pour les particules.
    const tex = this.textures.createCanvas('spark', 32, 32);
    if (tex) {
      const ctx = tex.getContext();
      const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.4, 'rgba(255,240,200,.8)');
      g.addColorStop(1, 'rgba(255,200,120,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 32, 32);
      tex.refresh();
    }
    // confetti : petit rectangle blanc (teinté à l'émission)
    const cf = this.textures.createCanvas('confetti', 14, 8);
    if (cf) { const x = cf.getContext(); x.fillStyle = '#fff'; x.fillRect(0, 0, 14, 8); cf.refresh(); }
    // polices (art/fonts) : on attend qu'elles soient prêtes, sinon les premiers textes s'affichent dans la police de secours
    const ready = typeof document !== 'undefined' && document.fonts
      ? Promise.all([document.fonts.load('40px "Lilita One"'), document.fonts.load('800 20px "Nunito"'), document.fonts.load('italic 800 20px "Nunito"'), ...FACTIONS.map((f) => document.fonts.load(`700 30px "${f.font}"`))]).catch(() => undefined)
      : Promise.resolve();
    // partie en cours sauvegardée : on y retourne directement
    void Promise.race([ready, new Promise((r) => setTimeout(r, 3000))]).then(() => (loadGame() ? this.scene.start('play', { resume: true }) : this.scene.start('menu')));
  }
}
