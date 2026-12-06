// Campagne, en trois écrans :
//   - le choix de la campagne : 1 « Crépuscule » (six peuples) ou 2 « Les Éclats » (quatre peuples lointains) ;
//   - les royaumes de la campagne (six, ou quatre) : une carte illustrée par peuple (aperçu), avec ses 3 héros et la
//     progression ; plus, une fois tous les héros vaincus, la case du boss final (l'Éclipse, ou son Reflet) ;
//   - la carte d'un royaume (plein écran) : ses 3 héros dans leurs repaires, reliés par un chemin. Héros verrouillé
//     (cadenas) tant que le précédent n'est pas vaincu ; vaincu : sceau de cire ; pas encore récompensé : coffre.
// Toucher un héros ouvert : sa fiche, puis « Choisir mon deck ».
import * as Phaser from 'phaser';
import { music, sfx } from '../audio.ts';
import { state, loadBook, selectDeck, deckPlayable } from '../state.ts';
import { STORIES, allStories, storyOpen, storyWon } from '../faction-stories.ts';
import { FACTION_IDS } from '../../factions.ts';
import { beatenCount, bossOf, CAMPS, campOf, campOfFaction, chapterLines, contextLines, introOf, pendingChapters, isBeaten, isRewarded, isUnlocked, LEVEL_NAME, LEVELS, levelText, markSeen, KINGDOM, revealOf, wasSeen, type CampId, type Foe, type Line } from '../campaign.ts';
import { dialogue } from '../dialogue.ts';
import { coverIn, openBook, type BookKit } from '../book.ts';
import { loadLazy } from '../lazy-art.ts';
import { STORY_KEYS } from './Boot.ts';
import { FACTION, FACTIONS } from '../../factions.ts';
import { HERO_BY_ID, HEROES_OF } from '../../heroes.ts';
import { L } from '../../i18n.ts';
import type { Faction } from '../../types.ts';
import { WIN_GEMS } from '../collection.ts';
import { button, clipView, cover, dragScroll, fit, FONT, FONT_BODY, H, HEAD_Y, header, LAND, modalIn, modalOut, optionsButtons, modal, OY, panel, roundButton, scrollBar, sparks, text, W } from '../ui.ts';

/** Pied des 3 repaires sur la carte de chaque royaume (fractions de l'image : paysage, portrait), relevés sur les
 *  illustrations : le médaillon du héros se pose devant son repaire, sans le cacher. */
const SPOTS: Record<string, [number, number][][]> = {
  humains: [[[0.18, 0.76], [0.5, 0.62], [0.86, 0.36]], [[0.3, 0.78], [0.68, 0.56], [0.33, 0.35]]],
  orcs: [[[0.2, 0.78], [0.57, 0.6], [0.83, 0.34]], [[0.3, 0.75], [0.7, 0.48], [0.33, 0.25]]],
  squelettes: [[[0.15, 0.77], [0.46, 0.56], [0.81, 0.33]], [[0.28, 0.73], [0.72, 0.5], [0.35, 0.25]]],
  elfes: [[[0.19, 0.66], [0.51, 0.42], [0.82, 0.24]], [[0.28, 0.68], [0.68, 0.5], [0.45, 0.24]]],
  nains: [[[0.16, 0.76], [0.5, 0.53], [0.85, 0.25]], [[0.3, 0.8], [0.7, 0.6], [0.28, 0.3]]],
  demons: [[[0.16, 0.8], [0.48, 0.47], [0.81, 0.25]], [[0.35, 0.8], [0.65, 0.53], [0.35, 0.27]]],
  // campagne 2 (relevés sur les cartes générées)
  fees: [[[0.18, 0.78], [0.5, 0.62], [0.82, 0.36]], [[0.35, 0.82], [0.6, 0.52], [0.32, 0.26]]],
  sauriens: [[[0.19, 0.8], [0.52, 0.6], [0.86, 0.32]], [[0.3, 0.85], [0.68, 0.55], [0.33, 0.3]]],
  pirates: [[[0.17, 0.78], [0.49, 0.55], [0.87, 0.3]], [[0.6, 0.86], [0.66, 0.43], [0.3, 0.2]]],
  dragons: [[[0.2, 0.82], [0.52, 0.6], [0.84, 0.35]], [[0.44, 0.8], [0.72, 0.55], [0.35, 0.29]]],
};
const mapKey = (f: Faction) => `carte_${f}`;

export class CampaignScene extends Phaser.Scene {
  constructor() { super('campagne'); }
  private moved = () => false;
  private popup: Phaser.GameObjects.GameObject[] = [];
  private faction: Faction | null = null;
  /** Campagne ouverte (null : écran de choix de la campagne). Sans indication : celle du héros qu'on vient d'affronter. */
  private camp: CampId | null = null;
  private stories = false;
  private storyList = false;
  private storyFaction: Faction = 'humains';
  init(data: { camp?: CampId; faction?: Faction; pick?: boolean; stories?: boolean; storyList?: boolean; storyFaction?: Faction }) {
    this.storyFaction = data?.storyFaction ?? 'humains'; this.stories = !!data?.stories; this.storyList = !!data?.storyList;
    this.faction = data?.faction ?? null;
    this.camp = data?.pick ? null : data?.camp ?? (data?.faction ? campOfFaction(data.faction) : state.mode === 'campagne' && state.campaign ? campOf(state.campaign) : null);
  }

  /** Illustrations de l'histoire : d'habitude déjà arrivées en fond ; sinon on les attend ici. */
  preload() {
    const v = (globalThis as { CREP_V?: string }).CREP_V;
    this.load.setPath('art/');
    const keys = this.stories ? ['intro1', 'intro2', 'intro3', 'scene1', 'scene2', 'scene3', 'scene4', 'epilogue'].map(k => `hist_${this.storyFaction}_${k}`) : [];
    if (!this.stories && this.camp) keys.push(...STORY_KEYS().filter(k => !k.startsWith('hist_') && !k.startsWith('couv_hist_')));
    keys.push(...allStories().map(s => `couv_hist_${s.faction}`));
    for (const k of keys) if (!this.textures.exists(k)) this.load.image(k, `${k}.webp${v ? `?v=${v}` : ''}`);
    if (this.stories) for (const c of STORIES[this.storyFaction]?.chapters ?? []) if (c.reward.card && !this.textures.exists(c.reward.card)) this.load.image(c.reward.card, `${c.reward.card}.webp${v ? `?v=${v}` : ''}`);
    // portraits des adversaires (cartes de chapitre, fiche) : pas toujours arrivés quand on entre directement ici
    if (this.stories) for (const c of STORIES[this.storyFaction]?.chapters ?? []) for (const k of [`avatar_${c.foe}`, `heros_${c.foe}`]) if (!this.textures.exists(k) && !/^(avatar|heros)_(h_varn_repenti|o_chamane_cendres)$/.test(k)) this.load.image(k, `${k}.webp${v ? `?v=${v}` : ''}`);
    loadLazy(this, [...FACTIONS.flatMap((f) => [`carte_${f.id}`, `faction_${f.id}`]), 'fond_campagne', 'fond_eclipse', 'couv_camp1', 'couv_camp2', ...allStories().map(s => `couv_hist_${s.faction}`)]);   // téléphone
  }

  create() {
    music.play('menu');   // retour de bataille : fin du jingle, reprise de la musique de menu
    this.popup = [];
    this.moved = () => false;
    this.cameras.main.fadeIn(220, 5, 6, 10);
    if (this.stories) { this.storyView(); return; }
    if (!this.camp) { this.pickView(); return; }
    const camp = this.camp, C = CAMPS[camp], boss = bossOf(camp);
    if (this.faction) { this.mapView(this.faction); return; }
    // fond : la carte de guerre des six royaumes ; une fois l'Éclipse dévoilée (et tant qu'elle n'est pas vaincue), le soleil noir
    const bossOpen = isUnlocked(boss.id), bossDown = isBeaten(boss.id);
    const fond = bossOpen && !bossDown && camp === 1 ? 'fond_eclipse' : 'fond_campagne';
    cover(this, this.textures.exists(fond) ? fond : 'fond_menu');
    this.add.rectangle(W / 2, H / 2, W, H, 0x0b0d14, this.textures.exists(fond) ? 0.4 : 0.62).setDepth(-9);
    roundButton(this, 80, HEAD_Y, '←', () => this.scene.restart({ pick: true })).setDepth(45);
    optionsButtons(this, W - 80, HEAD_Y);
    const nb = beatenCount(camp), nTot = C.foes.length;
    const HB = header(this, { title: camp === 2 ? L(`Les Éclats · ${nb}/${nTot}`, `The Shards · ${nb}/${nTot}`) : L(`Campagne · ${nb}/${nTot}`, `Campaign · ${nb}/${nTot}`) });
    // revoir les récits déjà racontés (prologue, puis le rebondissement)
    this.storyButton(() => this.intro(() => { if (bossOpen) this.tell(revealOf(camp)); }));
    // champion : médaille dans l'en-tête une fois l'Éclipse vaincue
    if (bossDown && this.textures.exists('medaille_champion')) {
      const md = this.add.image(LAND ? 330 : 310, HEAD_Y + 6, 'medaille_champion').setDisplaySize(104, 104).setDepth(45);
      this.tweens.add({ targets: md, angle: { from: -5, to: 5 }, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
    const sheet = this.add.container(0, 0);
    if (LAND) {
      // paysage : 3 colonnes × 2 rangées (campagne 1) ou 2 × 2 (campagne 2), la case du boss à droite
      const top = 170, bw = bossOpen ? 380 : 0, cols = camp === 2 ? 2 : 3;
      const cw = (W - 100 - bw) / cols, ch = (H - top - 40) / 2;
      C.factions.forEach((f, i) => sheet.add(this.kingdom(f, 50 + cw * (i % cols + 0.5), top + ch * (Math.floor(i / cols) + 0.5), cw - 24, ch - 24)));
      if (bossOpen) sheet.add(this.bossCell(W - 50 - bw / 2, top + ch, bw - 24, ch * 2 - 24));
    } else {
      // téléphone : 2 colonnes, 3 rangées (campagne 1) ou 2 (campagne 2), la case du boss dessous ; la liste défile sous
      // l'en-tête, découpée net à sa zone (clipView) ; à droite, une colonne SB pour la barre de défilement
      const SB = 52, PAD = 30, view = { x: 0, y: HB, w: W - SB, h: H - HB };
      const top = Math.max(230 + OY * 0.4, HB + PAD - 12), cw = (W - SB - 60) / 2, ch = 560, rows = Math.ceil(C.factions.length / 2);
      C.factions.forEach((f, i) => sheet.add(this.kingdom(f, 30 + cw * (i % 2 + 0.5), top + ch * (Math.floor(i / 2) + 0.5), cw - 24, ch - 24)));
      const end = top + ch * rows;
      if (bossOpen) sheet.add(this.bossCell((W - SB) / 2, end + 250, W - SB - 84, 476));
      const fullH = end + (bossOpen ? 488 : -12) + PAD - HB;
      const minY = Math.min(0, view.h - fullH);
      // les fenêtres (fiche d'un héros, récits) passent au-dessus : la liste découpée, dessinée par-dessus tout, est alors cachée
      clipView(this, sheet, view, () => this.popup.length > 0);
      const sc = dragScroll(this, 'y', minY, (v) => { sheet.y = v; }, () => !this.popup.length);
      this.moved = () => sc.moved();
      scrollBar(this, W - SB / 2 - 6, view.y + 20, view.h - 40, view.h, fullH, minY, sc.get, sc.set, 9);
    }
    // récits racontés une seule fois : prologue à la 1re visite, puis le rebondissement quand les 18 héros sont tombés
    if (!wasSeen('intro', camp)) { markSeen('intro', camp); this.time.delayedCall(300, () => this.intro()); }
    else if (bossOpen && !wasSeen('reveal', camp)) { markSeen('reveal', camp); this.cameras.main.flash(900, 40, 0, 60); this.tell(revealOf(camp), 350); }
  }

  /** Choix de la campagne : une rangée de LIVRES fermés (couverture illustrée, titre gravé sur la plaque, progression) ;
   *  au clic, le livre s'ouvre. Paysage : 4 visibles, défilement horizontal ; portrait : liste verticale. */
  /** Copie grise (et assombrie) d'une texture, calculée une seule fois : bien moins coûteux qu'un filtre redessiné à chaque image. */
  private grey(key: string, max = 560): string {
    const k = `${key}__gris`;
    if (this.textures.exists(k) || !this.textures.exists(key)) return this.textures.exists(k) ? k : key;
    const src = this.textures.get(key).getSourceImage() as HTMLImageElement | HTMLCanvasElement;
    // réduite d'abord (le cadre de couverture est petit) : ~10 fois moins de pixels à traiter sur téléphone
    const r = Math.min(1, max / Math.max(src.width, src.height)), cw = Math.max(1, Math.round(src.width * r)), ch = Math.max(1, Math.round(src.height * r));
    const ct = this.textures.createCanvas(k, cw, ch);
    if (!ct) return key;
    const ctx = ct.getContext();
    ctx.drawImage(src, 0, 0, cw, ch);
    const im = ctx.getImageData(0, 0, cw, ch), d = im.data;
    for (let i = 0; i < d.length; i += 4) { const v = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) * 0.62; d[i] = d[i + 1] = d[i + 2] = v; }
    ctx.putImageData(im, 0, 0); ct.refresh();
    return k;
  }

  private pickView() {
    cover(this, this.textures.exists('fond_campagne') ? 'fond_campagne' : 'fond_menu');
    this.add.rectangle(W / 2, H / 2, W, H, 0x0b0d14, 0.5).setDepth(-9);
    roundButton(this, 80, HEAD_Y, '←', () => this.scene.start('modes')).setDepth(45);
    optionsButtons(this, W - 80, HEAD_Y);
    header(this, { title: L('Choisis ta campagne', 'Pick your campaign') });
    type Entry = { title: string; img: string; fy: number; emblems: string[]; pct: number; done: boolean; go: () => void; soon?: boolean };
    const entries: Entry[] = [];
    ([1, 2] as CampId[]).forEach((camp) => {
      const C = CAMPS[camp], nb = beatenCount(camp), tot = C.foes.length, done = isBeaten(C.boss.hero);
      entries.push({ title: camp === 1 ? L('Crépuscule', 'Twilight') : L('Les Éclats', 'The Shards'), img: camp === 1 ? 'couv_camp1' : 'couv_camp2', fy: camp === 1 ? 0.15 : 0.35,
        emblems: C.factions.map((f) => `i_embleme_${f}`), pct: Math.floor((100 * (nb + (done ? 1 : 0))) / (tot + 1)), done, go: () => this.scene.restart({ camp }) });
    });
    allStories().forEach((story) => {
      const n = story.chapters.filter((c) => storyWon(c.id)).length;
      entries.push({ title: story.title, img: [`couv_hist_${story.faction}`, `hist_${story.faction}_intro1`].find((k) => this.textures.exists(k)) ?? 'mode_campagne', fy: 0.4,
        emblems: [`i_embleme_${story.faction}`], pct: Math.floor((100 * n) / story.chapters.length), done: n === story.chapters.length,
        go: () => this.scene.restart({ stories: true, storyList: true, storyFaction: story.faction }) });
    });
    // factions sans campagne pour l'instant : un livre grisé, fermé (« Bientôt »)
    const told = new Set(allStories().map((st) => st.faction));
    FACTIONS.filter((fi) => !told.has(fi.id)).forEach((fi) => entries.push({ title: fi.name, img: [`faction_${fi.id}`, 'mode_campagne'].find((k) => this.textures.exists(k)) ?? 'mode_campagne', fy: 0.3,
      emblems: [`i_embleme_${fi.id}`], pct: 0, done: false, go: () => {}, soon: true }));

    // géométrie : livre_ferme (rapport ~0,73) ; zones de la couverture en fractions de l'image (art/ui/livre_ferme)
    const ASP = (() => { if (!this.textures.exists('livre_ferme')) return 0.73; const s = this.textures.get('livre_ferme').getSourceImage() as { width: number; height: number }; return s.width / s.height; })();
    const FRAME = { x: 0.22, y: 0.12, w: 0.6, h: 0.325 }, PLATE = { x: 0.25, y: 0.515, w: 0.53, h: 0.095 }, FOOT = { x: 0.2, y: 0.665, w: 0.62, h: 0.13 };
    const count = entries.length, top = LAND ? 185 : 270, GAP = LAND ? 50 : 60, M = 130, VIS = 4;
    let bw = LAND ? Math.min(620, (W - 2 * M + GAP) / Math.min(count, VIS) - GAP) : Math.min(640, W - 200);
    let bh = bw / ASP;
    if (LAND && bh > H - top - 40) { bh = H - top - 40; bw = bh * ASP; }
    // paysage : comme le choix de faction, la rangée défile sur toute la largeur de l'écran (pas de découpe nette) ;
    // portrait : liste découpée à sa zone (clipView)
    const fullW = LAND ? 60 + count * (bw + GAP) - GAP + 60 : 0, x0 = LAND && fullW <= W ? (W - fullW) / 2 + 60 : 60;
    const posX = (i: number) => (LAND ? x0 + bw / 2 + i * (bw + GAP) : (W - 52) / 2);
    const posY = (i: number) => (LAND ? top + (H - top - 20) / 2 : top + 20 + bh / 2 + i * (bh + GAP));
    const sheet = this.add.container(0, 0);
    const view = { x: 0, y: top - 30, w: W - 52, h: H - top + 30 };
    const full = LAND ? fullW : count * (bh + GAP) - GAP + 80;
    const min = Math.min(0, (LAND ? W : view.h) - full);
    if (!LAND) clipView(this, sheet, view);
    const baseX = sheet.x;   // clipView déplace le conteneur hors écran : on défile autour de cette origine
    const sc = dragScroll(this, LAND ? 'x' : 'y', min, (v) => { if (LAND) sheet.x = baseX + v; else sheet.y = v; });
    if (LAND && min < 0) {
      // flèches ‹ › : défilent d'un livre (glissement doux) ; grisées au bout de la rangée
      const stepW = bw + GAP, anim = { v: 0 };
      const slide = (d: number) => {
        sfx('click'); anim.v = sc.get();
        const to = Math.max(min, Math.min(0, Math.round((sc.get() - d * stepW) / stepW) * stepW));
        this.tweens.add({ targets: anim, v: to, duration: 320, ease: 'Cubic.out', onUpdate: () => sc.set(anim.v) });
      };
      const prev = roundButton(this, 76, posY(0), '‹', () => slide(-1)).setDepth(45);
      const next = roundButton(this, W - 76, posY(0), '›', () => slide(1)).setDepth(45);
      const tick = () => { prev.setAlpha(sc.get() < -4 ? 1 : 0.3); next.setAlpha(sc.get() > min + 4 ? 1 : 0.3); };
      this.events.on('update', tick); this.events.once('shutdown', () => this.events.off('update', tick)); tick();
    }
    if (!LAND) scrollBar(this, W - 26 - 6, view.y + 20, view.h - 40, view.h, full, min, sc.get, sc.set, 9);

    // titres gravés : même taille sur tous les livres (celle du plus long)
    const titles: Phaser.GameObjects.Text[] = [], progs: Phaser.GameObjects.Text[] = [];
    entries.forEach((e, i) => {
      const x = posX(i), y = posY(i), rx = (fx: number) => -bw / 2 + fx * bw, ry = (fy: number) => -bh / 2 + fy * bh;
      const items: Phaser.GameObjects.GameObject[] = [];
      // l'illustration d'abord (dans le creux du cadre), le livre par-dessus : son cadre doré borde l'image
      // livre grisé (« Bientôt ») : textures grises calculées une fois (voir grey)
      const img = e.soon ? this.grey(e.img) : e.img, bookKey = e.soon ? this.grey('livre_ferme', 1000) : 'livre_ferme';
      items.push(this.coverIn(img, rx(FRAME.x + FRAME.w / 2), ry(FRAME.y + FRAME.h / 2), FRAME.w * bw + 4, FRAME.h * bh + 4, e.fy));
      items.push(this.textures.exists('livre_ferme') ? this.add.image(0, 0, bookKey).setDisplaySize(bw, bh) : panel(this, 0, 0, bw, bh));
      if (this.textures.exists('livre_ferme')) {
        // le cadre de la texture a un fond sombre opaque : on remet l'image par-dessus, à l'intérieur exact du cadre
        items.push(this.coverIn(img, rx(FRAME.x + FRAME.w / 2), ry(FRAME.y + FRAME.h / 2), FRAME.w * bw, FRAME.h * bh, e.fy));
      }
      const t = text(this, rx(PLATE.x + PLATE.w / 2), ry(PLATE.y + PLATE.h / 2), e.title, 44, '#3a2412', { strokeThickness: 0 });
      fit(t, PLATE.w * bw, PLATE.h * bh, 44, 16); items.push(t); titles.push(t);
      const es = Math.min(54, (FOOT.w * bw) / 6 - 8), ey = ry(FOOT.y) + es / 2 + 4;
      e.emblems.forEach((k, j) => { if (this.textures.exists(k)) { const im = this.add.image(rx(FOOT.x + FOOT.w / 2) + (j - (e.emblems.length - 1) / 2) * (es + 8), ey, k); items.push(im.setScale(es / Math.max(im.width, im.height))); } });
      const pr = text(this, rx(FOOT.x + FOOT.w / 2), ry(FOOT.y + FOOT.h) - 14, e.soon ? L('Bientôt', 'Coming soon') : e.done ? L('Terminée ✓ · 100 %', 'Complete ✓ · 100%') : L(`Progression : ${e.pct} %`, `Progress: ${e.pct}%`), 32, e.done ? '#8dff9a' : '#f0c24b');
      fit(pr, FOOT.w * bw, 44, 32, 14); items.push(pr); progs.push(pr);
      if (e.soon) {
        // grisé : images ternies, textes éteints ; pas de clic
        items.forEach((g) => { if (g instanceof Phaser.GameObjects.Image && !g.texture.key.endsWith('__gris')) g.setTint(0x555555); else if (g instanceof Phaser.GameObjects.Text) g.setColor('#8a8a8a'); });
        const c = this.add.container(x, y, items).setSize(bw, bh).setAlpha(0);
        sheet.add(c);
        this.tweens.add({ targets: c, alpha: 1, y: { from: y + 40, to: y }, duration: 420, delay: 80 + i * 90, ease: 'Cubic.out' });
        return;
      }
      const c = this.add.container(x, y, items).setSize(bw, bh).setAlpha(0).setInteractive({ useHandCursor: true });
      sheet.add(c);
      this.tweens.add({ targets: c, alpha: 1, y: { from: y + 40, to: y }, duration: 420, delay: 80 + i * 90, ease: 'Cubic.out' });
      // survol : le livre se soulève légèrement
      // (interrompre l'apparition laisserait le livre à demi transparent : on le rend d'abord opaque)
      c.on('pointerover', () => { this.tweens.killTweensOf(c); c.setAlpha(1); this.tweens.add({ targets: c, scale: 1.04, y: y - 14, duration: 120, ease: 'Quad.out' }); });
      c.on('pointerout', () => { this.tweens.killTweensOf(c); c.setAlpha(1); this.tweens.add({ targets: c, scale: 1, y, duration: 120 }); });
      // clic : on plonge dans le livre (il vient au centre et grossit) en fondu, puis on l'ouvre
      c.on('pointerup', () => {
        if (sc.moved()) return;
        sfx('page'); c.disableInteractive();
        this.tweens.killTweensOf(c);
        // le livre passe au premier plan, à sa place à l'écran (en portrait, il sort de la liste découpée, dont la
        // caméra est dessinée par-dessus la principale : on efface cette caméra)
        const m = c.getWorldTransformMatrix(), main = this.cameras.main;
        const cam = this.cameras.cameras.find((k) => k !== main && k.worldView.contains(m.tx, m.ty));
        const px = cam ? m.tx - cam.worldView.x + cam.x / cam.zoom : m.tx, py = cam ? m.ty - cam.worldView.y + cam.y / cam.zoom : m.ty;
        const s0 = m.scaleX;
        if (cam) this.tweens.add({ targets: cam, alpha: 0, duration: 200 });
        sheet.remove(c);
        this.add.existing(c); c.setPosition(px, py).setScale(s0).setDepth(100);
        const veil = this.add.rectangle(W / 2, H / 2, W, H, 0x05060a, 0).setDepth(99);
        // le livre reste net : c'est la page autour qui s'éteint (voile + liste), puis on entre dans le livre
        this.tweens.add({ targets: veil, fillAlpha: 1, duration: 420, ease: 'Sine.in' });
        this.tweens.add({ targets: c, x: W / 2, y: H / 2 + 20, scale: s0 * ((H * 0.86) / bh), duration: 480, ease: 'Cubic.inOut' });
        this.time.delayedCall(560, e.go);
      });
    });
    [titles, progs].forEach((ts) => { const fs = Math.min(...ts.map((t) => parseFloat(String(t.style.fontSize)))); ts.forEach((t) => t.setFontSize(fs)); });
  }

  // ---------- histoire d'une faction : un LIVRE ouvert, une double page par chapitre ----------
  // page 0 : prologue ; pages 1 à 5 : les chapitres ; dernière page : l'épilogue (blanche tant que l'histoire n'est pas finie).
  // Paysage : livre ouvert (gauche : illustration et récit ; droite : enjeu, récompenses, bouton) ; portrait : une seule page.
  private storyView() {
    const story = STORIES[this.storyFaction]!, f = story.faction, n = story.chapters.length, pages = n + 2;
    const bgKey = [`couv_hist_${f}`, `hist_${f}_intro1`, 'fond_menu'].find((k) => this.textures.exists(k))!;
    cover(this, bgKey);
    this.cameras.main.setBackgroundColor('#101018');
    this.add.rectangle(W / 2, H / 2, W, H, 0x0b0d14, 0.62).setDepth(-9);
    roundButton(this, 80, HEAD_Y, '←', () => this.scene.restart({ pick: true })).setDepth(45);
    optionsButtons(this, W - 80, HEAD_Y);
    header(this, { title: story.title });
    const ended = storyWon(story.chapters[n - 1].id);
    const seenKey = `crepuscule.histoires.intro.${f}`;
    let seen = false; try { seen = !!localStorage.getItem(seenKey) || story.chapters.some((c) => storyWon(c.id)); localStorage.setItem(seenKey, '1'); } catch { /* */ }
    const next = story.chapters.findIndex((c, i) => storyOpen(story, i) && !storyWon(c.id));
    const cur = !seen ? 0 : ended ? pages - 1 : 1 + Math.max(0, next);

    // --- le livre (src/game/book.ts) : une double page par étape ---
    const build = (k: number, kit: BookKit): [Phaser.GameObjects.GameObject[], Phaser.GameObjects.GameObject[]] => {
      const { A, B, ink, prose, rule, picture, blank, story: tell, INK, INK2, RED } = kit;
      const L0: Phaser.GameObjects.GameObject[] = [], R0: Phaser.GameObjects.GameObject[] = [];
      if (k === 0 || k === pages - 1) {
        const pro = k === 0, lines = pro ? story.intro : story.epilogue;
        if (!pro && !ended) {
          R0.push(...blank(B, L('Épilogue · ???', 'Epilogue · ???'), L('Termine le dernier chapitre pour lire la fin de l’histoire.', 'Finish the last chapter to read how the story ends.')));
          L0.push(...blank(A, '', ''));
        } else {
          const pic = picture(lines[0]?.img ?? `hist_${f}_intro1`, A, A.h * 0.62); L0.push(...pic.objs);
          { const tt = ink(B.x + B.w / 2, B.y + 34, pro ? L('Prologue', 'Prologue') : L('Épilogue', 'Epilogue'), 52, '#5a1e0a'); R0.push(tt, rule(B.x + B.w * 0.2, B.y + 78, B.w * 0.6)); }
          // le premier paragraphe sous l'illustration (page de gauche), la suite à droite
          const split = lines.length > 1 && A.h - pic.h > 160;
          const tx = (split ? lines.slice(1) : lines).map((l) => l.text).join('\n\n');
          const ty = B.y + (100), bot = pro ? B.y + B.h - 30 : B.y + B.h - (ended ? 70 : 10);
          R0.push(tell(B.x + 10, ty, tx, B.w - 20, bot - ty));
          if (!pro) { const tt = ink(B.x + B.w / 2, B.y + B.h - 36, L(`Titre obtenu : ${story.titleReward}`, `Title earned: ${story.titleReward}`), 30, '#2e6b2e'); fit(tt, B.w - 20, 44, 30, 14); R0.push(tt); }
          if (split) { const ly = A.y + pic.h + 28; L0.push(tell(A.x + 10, ly, lines[0].text, A.w - 20, A.y + A.h - ly - 60)); }
        }
      } else {
        const i = k - 1, c = story.chapters[i], open = storyOpen(story, i), won = storyWon(c.id), boss = c.heart !== undefined;
        if (!open) {
          L0.push(...blank(A, '', ''));
          R0.push(...blank(B, L(`Chapitre ${k} · ???`, `Chapter ${k} · ???`), L('Ces pages sont encore blanches. Termine le chapitre précédent pour lire la suite.', 'These pages are still blank. Finish the previous chapter to read on.')));
        } else {
          // gauche : l'illustration puis le récit jusqu'ici
          const key = i < 4 ? `hist_${f}_scene${i + 1}` : `couv_hist_${f}`;
          // le récit du chapitre : un texte propre à cette page (jamais une redite du prologue ou de la scène déjà vue) ;
          // sans récit, l'illustration prend la page
          const recap = (c as { tale?: string }).tale ?? '';
          const ih = Math.min(A.w / 1.5, A.h);
          const pic = recap ? picture(key, A, A.h * 0.36)
            : picture(key, { ...A, y: A.y + (A.h - ih) / 2 }, A.h);
          L0.push(...pic.objs);
          const ry = A.y + pic.h + 22;
          if (recap && A.y + A.h - ry > 120) {   // téléphone : l'illustration prend toute la place, pas de récit
            L0.push(ink(A.x, ry, L('Le récit', 'The story so far'), LAND ? 24 : 30, INK2).setOrigin(0, 0));
            L0.push(tell(A.x, ry + 34, recap, A.w, A.y + A.h - ry - 40));
          }
          // droite : titre, adversaire, objectif, récompenses, bouton
          let y = B.y;
          R0.push(ink(B.x + B.w / 2, y + 16, L(`Chapitre ${k}`, `Chapter ${k}`), 26, INK2));
          const tt = ink(B.x + B.w / 2, y + 60, c.title, 50, '#5a1e0a'); fit(tt, B.w - 10, 64, 50, 18); R0.push(tt);
          y += 100; R0.push(rule(B.x + B.w * 0.1, y, B.w * 0.8)); y += 22;
          const ps = 104;
          R0.push(this.add.image(B.x + ps / 2, y + ps / 2, this.textures.exists(`avatar_${c.foe}`) ? `avatar_${c.foe}` : `heros_${c.foe}`).setDisplaySize(ps, ps));
          const tx = B.x + ps + 20, tw = B.w - ps - 20;
          R0.push(ink(tx, y + 2, boss ? L('BOSS FINAL', 'FINAL BOSS') : L('Adversaire', 'Opponent'), 22, boss ? RED : INK2).setOrigin(0, 0));
          const nm = ink(tx, y + 28, HERO_BY_ID[c.foe].name, 34).setOrigin(0, 0); fit(nm, tw, 44, 34, 16); R0.push(nm);
          if (boss) { const st = ink(tx, y + 70, L(`❤ Cœur ${c.heart}${c.mana ? ` · ✦ Lueur max +${c.mana}` : ''}`, `❤ Heart ${c.heart}${c.mana ? ` · ✦ Max Glimmer +${c.mana}` : ''}`), 24, RED).setOrigin(0, 0); fit(st, tw, 32, 24, 12); R0.push(st); }
          y += ps + 18;
          R0.push(ink(B.x, y, L('Objectif', 'Objective'), 22, INK2).setOrigin(0, 0));
          const goal = prose(B.x, y + 28, c.pitch, 28, B.w, false); fit(goal, B.w, 80, 28, 13); R0.push(goal);
          y += 28 + goal.displayHeight + 22;
          // récompenses : icônes en ligne
          const rewards: { key: string; label: string }[] = [];
          if (c.reward.gems) rewards.push({ key: 'gemme_verte', label: L(`${c.reward.gems} gemmes`, `${c.reward.gems} gems`) });
          if (c.reward.pack) rewards.push({ key: `pack_${f}`, label: L('Pack', 'Pack') });
          if (c.reward.card) rewards.push({ key: c.reward.card, label: L('Carte exclusive', 'Exclusive card') });
          rewards.push({ key: c.trophy, label: L('Trophée', 'Trophy') });
          if (c.reward.title) rewards.push({ key: 'i_chronique', label: L('Titre et héros', 'Title and hero') });
          R0.push(ink(B.x, y, L('Récompenses', 'Rewards'), 22, INK2).setOrigin(0, 0));
          const IS = 64, rw = Math.min(170, B.w / rewards.length), riy = y + 36 + IS / 2;
          rewards.forEach((r, m) => {
            const x = B.x + B.w / 2 - (rewards.length - 1) * rw / 2 + m * rw;
            if (this.textures.exists(r.key)) { const im = this.add.image(x, riy, r.key); R0.push(im.setScale(IS / Math.max(im.width, im.height))); }
            const lb = ink(x, riy + IS / 2 + 16, r.label, 20, INK); fit(lb, rw - 8, 28, 20, 11); R0.push(lb);
          });
          // en bas : jouer, ou le tampon « Vaincu » et rejouer
          const bY = B.y + B.h - 46;
          if (won) {
            const stamp = ink(B.x + B.w * 0.26, bY - 4, L('✓ Vaincu', '✓ Defeated'), 40, '#2e6b2e').setAngle(-8); R0.push(stamp);
            R0.push(button(this, B.x + B.w * 0.7, bY, Math.min(300, B.w * 0.5), L('Rejouer', 'Replay'), () => { if (!this.popup.length) this.storyDeck(i); }, false, 80));
          } else R0.push(button(this, B.x + B.w / 2, bY, Math.min(480, B.w - 30), L('Jouer ce chapitre', 'Play this chapter'), () => { if (!this.popup.length) this.storyDeck(i); }, true, 86));
        }
      }
      return [L0, R0];
    };


    const bk = openBook(this, {
      top: LAND ? 175 : 250, bottom: H - (LAND ? 30 : 40), pages, start: cur, build,
      canGo: (k, at) => k === 0 || (k === pages - 1 ? true : storyOpen(story, k - 1)) || k <= at + 1,
      tabs: { label: (k) => (k === 0 ? 'P' : k === pages - 1 ? 'É' : String(k)), locked: (k) => k > 0 && (k === pages - 1 ? !ended : !storyOpen(story, k - 1)) },
      where: (k) => (k === 0 ? L('Prologue', 'Prologue') : k === pages - 1 ? L('Épilogue', 'Epilogue') : L(`Chapitre ${k} / ${n}`, `Chapter ${k} / ${n}`)),
      blocked: () => this.popup.length > 0,
      coverIn: (key, x, y, w, h) => this.coverIn(key, x, y, w, h),
    });
    this.storyButton(() => bk.turnTo(0));   // la chronique ramène au prologue
  }

  /** Filet discret autour d'une image posée dans une fenêtre (pas de cadre de bois dans le cadre de la fenêtre). */
  private edge(x: number, y: number, w: number, h: number) {
    return this.add.rectangle(x, y, w, h).setStrokeStyle(3, 0xb9a98a, 0.55);
  }
  private storyDeck(i: number) {
    state.faction = this.storyFaction; if (HERO_BY_ID[state.hero]?.faction !== this.storyFaction) state.hero = HEROES_OF(this.storyFaction)[0].id; state.mode = 'campagne'; state.campaign = ''; state.duel = null;
    const story = STORIES[this.storyFaction]!; const book = loadBook(this.storyFaction); const valid = book.list.map((d, n) => ({ d, n })).filter(({ d }) => deckPlayable(this.storyFaction, d.cards));
    const m = modal(this, { w: LAND ? 900 : 960, h: LAND ? 900 : 1200, title: L(`Deck ${FACTION[this.storyFaction].name}`, `${FACTION[this.storyFaction].name} deck`), buttons: [{ label: L('Éditeur de deck', 'Deck editor'), w: 400, fn: () => { m.close(); this.scene.start('deck'); } }] });
    if (!valid.length) { const msg = text(this, W / 2, m.body.y + m.body.h / 2, L(`Aucun deck ${FACTION[this.storyFaction].name} valide de 30 cartes. Crée ou complète un deck dans l’éditeur.`, `No valid 30-card ${FACTION[this.storyFaction].name} deck. Create or complete one in the editor.`), 34, '#e8dcc0', { align: 'center', wordWrap: { width: m.body.w - 80 } }); fit(msg, m.body.w - 80, m.body.h - 50, 34, 16); m.add(msg); return; }
    valid.forEach(({ d, n }, j) => { const b = button(this, W / 2, m.body.y + (j + 0.5) * m.body.h / valid.length, Math.min(680, m.body.w - 60), d.name, () => { selectDeck(n); m.close(); const start = () => this.scene.start('play', { campaign: story.chapters[i].id }); start(); }, true, Math.min(85, m.body.h / valid.length - 8)); m.add(b); });
  }

  /** Narration d'une campagne : le même livre que les histoires de faction (src/game/book.ts), posé sur un voile ;
   *  une double page par étape (l'illustration à gauche, le récit à droite), « Commencer » à la dernière, ✕ pour passer. */
  private intro(done?: () => void, factionStory = false) {
    const story = STORIES[this.storyFaction]!;
    const INTRO = factionStory ? story.intro.map((l, i) => ({ title: L(`Prologue · ${i + 1}`, `Prologue · ${i + 1}`), img: l.img!, text: l.text })) : introOf(this.camp ?? 1);
    const D = 70, last = INTRO.length - 1;
    const veil = this.add.rectangle(W / 2, H / 2, W, H, 0x05060a, 0.86).setDepth(D - 2).setInteractive();
    let closing = false;
    const close = () => {
      if (closing) return; closing = true;
      const all = [veil, x, ...bk.objects()];
      this.tweens.add({ targets: all, alpha: 0, duration: 220, onComplete: () => { bk.destroy(); veil.destroy(); x.destroy(); if (this.popup === pop) this.popup = []; done?.(); } });
    };
    const bk = openBook(this, {
      top: LAND ? 150 : 200, bottom: H - (LAND ? 30 : 40), depth: D, pages: INTRO.length, start: 0,
      build: (k, { A, B, ink, prose, rule, picture, story, INK2 }) => {
        const pg = INTRO[k], img = this.textures.exists(pg.img) ? pg.img : 'fond_campagne';
        // gauche : l'illustration, centrée dans la page (téléphone : en haut, toute la largeur)
        const ih = Math.min(A.w / 1.5, A.h);
        const L0 = picture(img, { ...A, y: A.y + (A.h - ih) / 2 }, A.h).objs;
        // droite : le titre de l'étape, puis le récit
        const R0: Phaser.GameObjects.GameObject[] = [];
        const tt = ink(B.x + B.w / 2, B.y + (LAND ? 34 : 26), pg.title, LAND ? 48 : 40, '#5a1e0a'); fit(tt, B.w - 10, 64, LAND ? 48 : 40, 18); R0.push(tt);
        R0.push(rule(B.x + B.w * 0.2, B.y + (LAND ? 78 : 62), B.w * 0.6));
        const ty = B.y + (LAND ? 104 : 84), bot = B.y + B.h - (k === last ? 110 : 20);
        R0.push(story(B.x + 10, ty, pg.text, B.w - 20, bot - ty));
        if (k === last) R0.push(button(this, B.x + B.w / 2, B.y + B.h - 50, Math.min(440, B.w - 40), L('Commencer ▸', 'Begin ▸'), close, true, 84));
        else if (LAND) { const hint = prose(B.x + 10, B.y + B.h - 30, `${k + 1} / ${INTRO.length}`, 24, B.w - 20).setAlign('center').setColor(INK2); R0.push(hint); }
        return [L0, R0];
      },
      where: (k) => `${k + 1} / ${INTRO.length}`,
      coverIn: (key, cx, cy, w, h) => this.coverIn(key, cx, cy, w, h),
    });
    // ✕ : passer l'histoire (au coin du livre)
    const r = bk.rect;
    const x = roundButton(this, Math.min(W - 60, r.x + r.w / 2 - 10), Math.max(60, r.y - r.h / 2 + 10), '✕', close).setDepth(D + 45);
    const pop = [veil];
    this.popup = pop;
    [veil, x, ...bk.objects()].forEach((g) => { const t = g as unknown as Phaser.GameObjects.Components.Alpha; const a = t.alpha; t.setAlpha(0); this.tweens.add({ targets: g, alpha: a, duration: 260 }); });
  }

  /** Image `key` recadrée pour remplir exactement w × h (centrée en x, y). */
  /** Image recadrée pour remplir w×h ; fy : point d'ancrage vertical du recadrage (0 = haut, 0,5 = centre). */
  private coverIn(key: string, x: number, y: number, w: number, h: number, fy = 0.5) {
    return coverIn(this, key, x, y, w, h, fy);
  }

  /** Case d'un royaume : aperçu de sa carte, nom, ses 3 héros (vaincu / ouvert / verrouillé) et la progression. */
  private kingdom(f: Faction, x: number, y: number, w: number, h: number) {
    const fa = FACTION[f], foes = CAMPS[this.camp ?? 1].foes.filter((o) => o.faction === f), done = foes.filter((o) => isBeaten(o.hero)).length;
    const K = 1.4, bg = panel(this, 0, 0, w * K, h * K).setScale(1 / K);
    const items: Phaser.GameObjects.GameObject[] = [bg];
    // l'aperçu reste à l'intérieur du cadre (bordure métallique et rivets des coins ≈ 38 px)
    const IN = 38, iw = w - 2 * IN;
    const mh = h * (LAND ? 0.5 : 0.52) - IN + 16, my = -h / 2 + IN + mh / 2;
    const key = this.textures.exists(`${mapKey(f)}_l`) ? `${mapKey(f)}_l` : this.textures.exists(mapKey(f)) ? mapKey(f) : `faction_${f}`;
    if (this.textures.exists(key)) items.push(this.coverIn(key, 0, my, iw, mh));
    // bandeau du nom, en bas de l'aperçu
    const band = this.add.rectangle(0, my + mh / 2 - 34, iw, 68, 0x07080d, 0.72);
    const name = this.add.text(0, band.y, fa.name, { fontFamily: `"${fa.font}", ${FONT}`, fontStyle: 'bold', fontSize: LAND ? '46px' : '48px', color: fa.color, stroke: '#000', strokeThickness: 7 }).setOrigin(0.5);
    fit(name, w - 80, 62, LAND ? 46 : 48, 20);
    items.push(band, name);
    // les 3 héros en médaillons, sous l'aperçu
    // sous l'aperçu, au-dessus du bois du bas (≈ 56 px une fois le cadre réduit) : médaillons puis la ligne de progression
    const FB = 50, top0 = my + mh / 2 + 6, progY = h / 2 - FB - 12, zone = progY - 18 - top0;
    const as = Math.min((w - 60) / 3.4, zone * 0.96), ay = top0 + zone / 2;
    foes.forEach((o, i) => {
      const ax = (i - 1) * (w - 60) / 3;
      const open = isUnlocked(o.hero), beaten = isBeaten(o.hero);
      const av = this.add.image(ax, ay, this.textures.exists(`avatar_${o.hero}`) ? `avatar_${o.hero}` : `heros_${o.hero}`).setDisplaySize(as, as);
      if (!open) av.setTint(0x4a4a58);
      items.push(av);
      if (beaten) items.push(this.add.image(ax + as * 0.32, ay + as * 0.28, 'i_vaincu').setDisplaySize(as * 0.52, as * 0.52).setAngle(-12));
      else if (!open) items.push(this.add.image(ax, ay, 'i_verrou').setDisplaySize(as * 0.5, as * 0.5));
    });
    const prog = text(this, 0, progY, done === 3 ? L('Royaume libéré ✓', 'Kingdom freed ✓') : L(`${done}/3 héros libérés`, `${done}/3 heroes freed`), LAND ? 26 : 30, done === 3 ? '#8dff9a' : '#e8dcc0');
    fit(prog, w - 2 * FB, 32, LAND ? 26 : 30, 14);
    items.push(prog);
    const c = this.add.container(x, y, items).setSize(w, h).setInteractive({ useHandCursor: true });
    c.on('pointerover', () => this.tweens.add({ targets: c, scale: 1.03, duration: 100 }));
    c.on('pointerout', () => this.tweens.add({ targets: c, scale: 1, duration: 100 }));
    c.on('pointerup', () => {
      if (this.moved() || this.popup.length) return;
      sfx('click');
      this.cameras.main.fadeOut(200, 5, 6, 10);
      this.time.delayedCall(210, () => this.scene.restart({ camp: this.camp ?? 1, faction: f }));
    });
    return c;
  }

  /** Carte d'un royaume en plein écran : les 3 repaires reliés par un chemin pointillé. */
  private mapView(f: Faction) {
    const camp = this.camp ?? 1, fa = FACTION[f], foes = CAMPS[camp].foes.filter((o) => o.faction === f);
    const has = this.textures.exists(mapKey(f)) || this.textures.exists(`${mapKey(f)}_l`);
    const img = cover(this, has ? mapKey(f) : 'fond_campagne');
    this.add.rectangle(W / 2, H / 2, W, H, 0x0b0d14, has ? 0.12 : 0.5).setDepth(-9);
    roundButton(this, 80, HEAD_Y, '←', () => this.scene.restart({ camp })).setDepth(45);
    optionsButtons(this, W - 80, HEAD_Y);
    const done = foes.filter((o) => isBeaten(o.hero)).length;
    header(this, { title: L(`${fa.name} · ${done}/3`, `${fa.name} · ${done}/3`) });
    // position d'un repaire à l'écran (l'image est recadrée pour couvrir l'écran), gardée hors de l'en-tête et des bords
    const ps = LAND ? 170 : 220, ph = LAND ? 104 : 124;
    const at = (i: number) => {
      const [fx, fy] = SPOTS[f][LAND ? 0 : 1][i];
      const x = img.x + (fx - 0.5) * img.displayWidth, y = img.y + (fy - 0.5) * img.displayHeight + ps * 0.12;
      return { x: Phaser.Math.Clamp(x, LAND ? 190 : 200, W - (LAND ? 190 : 200)), y: Phaser.Math.Clamp(y, (LAND ? 128 : 196) + ps / 2 + 10, H - 20 - ph - ps / 2) };
    };
    const pts = foes.map((_, i) => at(i));
    // héros suivant à battre : anneau qui pulse
    const next = foes.find((o) => isUnlocked(o.hero) && !isBeaten(o.hero));
    foes.forEach((o, i) => this.lair(o, pts[i].x, pts[i].y, o === next, ps, ph).setDepth(2));
    // parchemin : rejouer l'histoire du royaume (arrivée, puis chaque héros déjà libéré : contexte et indice)
    // parchemin : rejouer toute l'histoire du royaume (arrivée, puis pour chaque héros libéré : sa scène et son chapitre)
    this.storyButton(() => this.tell([...KINGDOM[f], ...foes.filter((o) => isBeaten(o.hero)).flatMap((o) => [...contextLines(o.hero), ...chapterLines(o.hero)])]));
    // à l'arrivée : l'histoire du royaume (1re visite), puis la suite pour chaque héros libéré depuis la dernière visite
    const story = wasSeen(`k_${f}`, camp) ? [] : [...KINGDOM[f]];
    markSeen(`k_${f}`, camp);
    for (const hero of pendingChapters(f)) {
      // anciennes parties : le réveil et l'indice ont déjà été racontés en fin de combat
      story.push(...chapterLines(hero, !wasSeen(`clue_${hero}`, camp)));
      markSeen(`chap_${hero}`, camp);
    }
    if (story.length) this.tell(story, 450);
  }

  /** Parchemin dans l'en-tête, à droite du retour : revoir les récits déjà racontés. */
  private storyButton(play: () => void) {
    if (!this.textures.exists('i_parchemin')) return;
    const rd = this.add.image(LAND ? 210 : 200, HEAD_Y, 'i_parchemin').setDisplaySize(96, 96).setDepth(45).setInteractive({ useHandCursor: true });
    rd.on('pointerover', () => rd.setDisplaySize(106, 106));
    rd.on('pointerout', () => rd.setDisplaySize(96, 96));
    rd.on('pointerup', () => { if (this.popup.length) return; sfx('click'); play(); });
  }

  /** Repaire d'un héros sur la carte : médaillon, plaque du nom, étoiles, état. */
  private lair(foe: Foe, x: number, y: number, isNext: boolean, ps: number, ph: number) {
    const hero = HERO_BY_ID[foe.hero], open = isUnlocked(foe.hero), beaten = isBeaten(foe.hero), rewarded = isRewarded(foe.hero);
    const items: Phaser.GameObjects.GameObject[] = [];
    const shadow = this.add.ellipse(0, ps * 0.5, ps * 0.9, ps * 0.22, 0x000000, 0.45);
    items.push(shadow);
    if (isNext) {
      const ring = this.add.image(0, 0, 'spark').setTint(0xffd070).setBlendMode('ADD').setDisplaySize(ps * 1.7, ps * 1.7).setAlpha(0.8);
      this.tweens.add({ targets: ring, alpha: 0.35, scale: ring.scaleX * 1.12, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      items.push(ring);
    }
    const por = this.add.image(0, 0, this.textures.exists(`avatar_${foe.hero}`) ? `avatar_${foe.hero}` : `heros_${foe.hero}`).setDisplaySize(ps, ps);
    if (!open) por.setTint(0x55556a);
    items.push(por);
    // plaque sombre sous le médaillon : nom, étoiles, difficulté
    const pw = LAND ? 300 : 360, py = ps / 2 + ph / 2 - 6;
    const plate = this.add.rectangle(0, py, pw, ph, 0x0b0d14, 0.82).setStrokeStyle(3, 0xb98a4a);
    const nm = text(this, 0, py - ph / 2 + (LAND ? 28 : 32), hero.name, LAND ? 30 : 36, FACTION[foe.faction].color);
    fit(nm, pw - 24, 44, LAND ? 32 : 36, 14);
    const starImg = this.textures.exists('i_etoile');
    const lv = text(this, starImg ? 40 : 0, py + ph / 2 - (LAND ? 28 : 32), beaten ? L('Libre ✦', 'Freed ✦') : starImg ? LEVEL_NAME[foe.level] : `${'★'.repeat(foe.level + 1)} ${LEVEL_NAME[foe.level]}`, LAND ? 24 : 28, beaten ? '#f0c24b' : ['#d8cfbd', '#ffb36b', '#ff7a6b'][foe.level]);
    fit(lv, pw / 2, 34, LAND ? 24 : 28, 12);
    items.push(plate, nm, lv);
    if (starImg) items.push(...this.stars(foe.level + 1, -pw / 2 + 30 + (foe.level + 1) * (LAND ? 15 : 17), lv.y, LAND ? 36 : 40));
    if (!open) items.push(this.add.image(0, 0, 'i_verrou').setDisplaySize(ps * 0.48, ps * 0.48));
    else if (beaten) items.push(this.add.image(ps * 0.36, ps * 0.24, 'i_vaincu').setDisplaySize(ps * 0.46, ps * 0.46).setAngle(-12));
    if (open && !rewarded) {
      const chest = this.add.image(-ps * 0.42, ps * 0.26, 'i_recompense').setDisplaySize(ps * 0.38, ps * 0.38);
      this.tweens.add({ targets: chest, angle: { from: -6, to: 6 }, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      items.push(chest);
    }
    const c = this.add.container(x, y, items);
    if (!open) { c.setAlpha(0.85); return c; }
    // zones touchables : le médaillon et la plaque
    for (const o of [por, plate]) {
      o.setInteractive({ useHandCursor: true });
      o.on('pointerover', () => this.tweens.add({ targets: c, scale: 1.06, duration: 100 }));
      o.on('pointerout', () => this.tweens.add({ targets: c, scale: 1, duration: 100 }));
      o.on('pointerup', () => { if (!this.popup.length) this.sheetOf(foe); });
    }
    return c;
  }

  /** Raconte une suite de répliques (la feuille est bloquée pendant le récit). */
  private tell(lines: Line[], delay = 0) {
    this.popup = [this.add.zone(0, 0, 1, 1)];
    this.time.delayedCall(delay, () => dialogue(this, lines, () => { this.popup.forEach((o) => o.destroy()); this.popup = []; }, 60));
  }

  /** Étoiles de difficulté (images), centrées en (x, y). */
  private stars(n: number, x: number, y: number, size: number) {
    return Array.from({ length: n }, (_, i) => this.add.image(x + (i - (n - 1) / 2) * size * 0.8, y, 'i_etoile').setDisplaySize(size, size));
  }

  /** Case du boss final : grand portrait sous un halo violet (argenté pour le Reflet), « Combat final ». */
  private bossCell(x: number, y: number, w: number, h: number) {
    const camp = this.camp ?? 1, BOSS = bossOf(camp), beaten = isBeaten(BOSS.id), tint = camp === 2 ? 0x9fdcff : 0xb06bff;
    const K = 1.4, bg = panel(this, 0, 0, w * K, h * K).setScale(1 / K);
    const ps = Math.min(w * 0.86, h * (LAND ? 0.5 : 0.62));
    const py = LAND ? -h / 2 + 40 + ps / 2 : -h / 2 + 30 + ps / 2;
    const px = LAND ? 0 : -w / 2 + 40 + ps / 2;
    const sun = camp === 1 && this.textures.exists('i_soleil_noir');
    const halo = sun ? this.add.image(px, py, 'i_soleil_noir').setDisplaySize(ps * 1.35, ps * 1.35)
      : this.add.image(px, py, 'spark').setTint(tint).setBlendMode('ADD').setDisplaySize(ps * 1.6, ps * 1.6).setAlpha(0.7);
    this.tweens.add({ targets: halo, angle: 360, duration: 9000, repeat: -1 });
    const por = this.add.image(px, py, this.textures.exists(`avatar_${BOSS.id}`) ? `avatar_${BOSS.id}` : `heros_${BOSS.id}`).setDisplaySize(ps, ps);
    const tx = LAND ? 0 : px + ps / 2 + (w / 2 - (px + ps / 2)) / 2, tw = LAND ? w - 24 : w / 2 - (px + ps / 2) - 30;
    const ty = LAND ? py + ps / 2 + 60 : -70;
    const tag = text(this, tx, ty - (LAND ? 0 : 60), L('Combat final', 'Final battle'), LAND ? 30 : 40, '#ffd96a');
    fit(tag, tw, 44, LAND ? 30 : 40, 14);
    const nm = text(this, tx, tag.y + (LAND ? 50 : 70), BOSS.name, LAND ? 36 : 58, camp === 2 ? '#bfe6ff' : '#d8b0ff');
    fit(nm, tw, LAND ? 50 : 76, LAND ? 36 : 58, 14);
    const starImg = this.textures.exists('i_etoile');
    const lv = text(this, tx, nm.y + (LAND ? 46 : 70) + (starImg ? (LAND ? 40 : 50) : 0), starImg ? L('Légendaire', 'Legendary') : `★★★★ ${L('Légendaire', 'Legendary')}`, LAND ? 24 : 34, '#ff7a6b');
    fit(lv, tw, 40, LAND ? 24 : 34, 12);
    const items: Phaser.GameObjects.GameObject[] = [bg, halo, por, tag, nm, lv];
    if (starImg) items.push(...this.stars(4, tx, nm.y + (LAND ? 46 : 70), LAND ? 34 : 46));
    if (beaten) items.push(this.add.image(px + ps * 0.36, py + ps * 0.3, this.textures.exists('medaille_champion') ? 'medaille_champion' : 'i_vaincu').setDisplaySize(ps * 0.42, ps * 0.42).setAngle(-12));
    else {
      const chest = this.add.image(px - ps * 0.38, py + ps * 0.32, 'i_recompense').setDisplaySize(ps * 0.34, ps * 0.34);
      this.tweens.add({ targets: chest, angle: { from: -6, to: 6 }, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      items.push(chest);
      this.tweens.add({ targets: por, scale: por.scaleX * 1.04, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
    const c = this.add.container(x, y, items).setSize(w, h).setInteractive({ useHandCursor: true });
    c.on('pointerup', () => { if (!this.moved() && !this.popup.length) this.sheetOf(CAMPS[camp].boss); });
    return c;
  }

  /** Fiche du héros : difficulté, récompense, puis choix de son deck pour l'affronter. */
  private sheetOf(foe: Foe) {
    sfx('click');
    const hero = HERO_BY_ID[foe.hero], rewarded = isRewarded(foe.hero);
    const PW = LAND ? 900 : 960, PH = LAND ? 960 : 1180, ps = LAND ? 250 : 330;
    // fenêtre commune (ui.modal) : le nom du héros sur le ruban, son portrait, difficulté, pouvoir, récompense
    const m = modal(this, {
      w: PW, h: PH, title: hero.name,
      buttons: [
        { label: L('Choisir mon deck', 'Pick my deck'), primary: true, w: Math.min(520, PW - 460), fn: () => {
          state.mode = 'campagne'; state.campaign = foe.hero; state.duel = null;
          sparks(this, W / 2, H / 2, 0xffd070, 30, 600);
          this.cameras.main.fadeOut(240, 5, 6, 10);
          this.time.delayedCall(250, () => this.scene.start('factions', { next: 'heros' }));
        } },
      ],
      onClose: () => { if (this.popup === m.objs) this.popup = []; },
    });
    const cx = W / 2, y0 = m.body.y + 10;
    const por = this.add.image(cx, y0 + ps / 2, `heros_${foe.hero}`).setDisplaySize(ps, ps);
    const tt = text(this, cx, por.y + ps / 2 + 40, hero.title, 32, foe.level === 3 ? (campOf(foe.hero) === 2 ? '#bfe6ff' : '#d8b0ff') : FACTION[foe.faction].color);
    fit(tt, PW - 100, 44, 32, 16);
    const diff = text(this, cx, tt.y + 64, `${'★'.repeat(foe.level + 1)} ${LEVEL_NAME[foe.level]} · ${levelText(foe.level, campOf(foe.hero))}`, 34, ['#e8dcc0', '#ffb36b', '#ff7a6b', '#ff7a6b'][foe.level], { align: 'center', wordWrap: { width: PW - 100 } });
    fit(diff, PW - 100, 80, 34, 18);
    const pow = text(this, cx, diff.y + 72, L(`Pouvoir : ${hero.power.name} — ${hero.power.text}`, `Power: ${hero.power.name} — ${hero.power.text}`), 28, '#d8cfbd', { align: 'center', wordWrap: { width: PW - 120 } });
    fit(pow, PW - 120, 76, 28, 16);
    // récompense de la 1re victoire en icônes : gemmes, packs, légendaire (héros 3), trophée ; déjà gagnée : grisée, ✓
    const rw = this.add.container(cx, pow.y + 86);
    {
      const lv = LEVELS[foe.level], pack = foe.level === 3 ? 'pack_mystere' : `pack_${foe.faction}`;
      const items: [string, string, number][] = [['gemme_verte', `+${WIN_GEMS}`, 58], [pack, `×${lv.packs}`, 84]];
      if (lv.legendary) items.push(['bd_legendaires', '×1', 70]);
      items.push([`tr_${foe.hero}`, '', 84]);
      const parts: Phaser.GameObjects.GameObject[] = [];
      let x = 0;
      for (const [key, label, ih] of items) {
        if (!this.textures.exists(key)) continue;
        const im = this.add.image(0, 0, key); im.setScale(ih / im.height);
        const tx = label ? text(this, 0, 0, label, 34, key === 'gemme_verte' ? '#8dff7a' : '#ffd96a', { stroke: '#000', strokeThickness: 5 }).setOrigin(0, 0.5) : null;
        im.setX(x + im.displayWidth / 2); x += im.displayWidth + (tx ? 8 : 0);
        if (tx) { tx.setX(x); x += tx.width; }
        x += 46;
        // déjà gagnée : gemmes / packs / légendaire grisés (le trophée, lui, est à toi)
        if (rewarded && !key.startsWith('tr_')) { im.setAlpha(0.4); tx?.setAlpha(0.4); }
        parts.push(im); if (tx) parts.push(tx);
      }
      const tot = x - 46;
      for (const o of parts) (o as Phaser.GameObjects.Image).x -= tot / 2;
      rw.add(parts);
      if (rewarded) { const ok = text(this, 0, 62, L('✓ Déjà gagnée · tu peux le défier à nouveau', '✓ Already won · you can challenge them again'), 24, '#8dff9a'); fit(ok, PW - 120, 34, 24, 14); rw.add(ok); }
    }
    m.add(por, tt, diff, pow, rw);
    this.popup = m.objs;
  }
}
