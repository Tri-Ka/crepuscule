// Constructeur de deck : les cartes de la faction en grille. Toucher une carte ouvre sa fiche en grand avec Ajouter / Retirer
// (classiques : autant que possédés ; rares : 2 ; légendaires : 1).
// Les cartes pas encore obtenues sont verrouillées (packs de la boutique).
import * as Phaser from 'phaser';
import { CARD_BY_ID, CARDS_OF } from '../../cards/index.ts';
import type { Card } from '../../types.ts';
import { maxCopies, rarityLabel, rarityRank } from '../../cards/rarity.ts';
import { CONFIG } from '../../config.ts';
import { randomDeck } from '../../sim.ts';
import { CardView, tapOrHold } from '../card.ts';
import { sfx } from '../audio.ts';
import { openPlayMenu } from '../online.ts';
import { sendDuel } from '../friends.ts';
import { collection, isUnseen, markSeen, owned, ownedCount, poolOf, sellable, sellOne, sellPrice, usable } from '../collection.ts';
import { deckName, deckPlayable, FR, saveDeck, state } from '../state.ts';
import { decksCount, openDecks } from '../decks-ui.ts';
import { L, P } from '../../i18n.ts';
import { button, cover, dragScroll, fit, fitLine, H, LAND, OX, pill, roundButton, text, W, type Button, helpButton, footer, trimBar , optionsButtons, banner } from '../ui.ts';

// Portrait : 4 colonnes (5 sur tablette) de grandes cartes sous un en-tête compact (titre, puis une rangée d'actions). Paysage : 10 colonnes sous une ligne d'en-tête.
const COLS = LAND ? 10 : W >= 1300 ? 5 : 4, CW = LAND ? 150 : 220, GAP_X = (W - COLS * CW) / (COLS + 1), TOP = LAND ? 262 : 300, STEP_Y = CW * (4 / 3) + (LAND ? 56 : 60);
const count = (id: string) => state.deck.filter((x) => x === id).length;
/** Portrait : hauteur de la rangée d'actions (sous le titre). */
const PROW_Y = 192;

/** Tri et filtre de la grille (gardés d'une visite à l'autre). */
const SORTS = [
  { id: 'cout', label: L('Coût', 'Cost') }, { id: 'rarete', label: L('Rareté', 'Rarity') }, { id: 'nom', label: L('Nom', 'Name') },
  { id: 'atq', label: L('Attaque', 'Attack') }, { id: 'pv', label: L('PV', 'HP') }, { id: 'possedes', label: L('Possédées', 'Owned') },
] as const;
type SortId = (typeof SORTS)[number]['id'];
const pref = (k: string, d: string) => { try { return localStorage.getItem(`crepuscule.deck.${k}`) ?? d; } catch { return d; } };
const setPref = (k: string, v: string) => { try { localStorage.setItem(`crepuscule.deck.${k}`, v); } catch { /* ignoré */ } };
/** Recherche rapide (ordinateur) : gardée quand l'écran se redessine (tri, filtre), vidée en revenant d'un autre écran. */
let search = '', keepSearch = false;
const norm = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const matches = (c: Card, q: string) => !q || norm(`${c.name} ${c.text} ${c.tags.join(' ')}`).includes(q);

export class DeckScene extends Phaser.Scene {
  private views = new Map<string, CardView>();
  private tags = new Map<string, Phaser.GameObjects.Container>();
  /** Compteurs « n/20 » et coût moyen (paysage : deux pastilles ; portrait : une seule étiquette sur deux lignes). */
  private stats!: (n: number, avg: string) => void;
  private play!: Button;
  /** Portrait : bouton « Trier / filtrer » (position, taille) et son menu déroulant. */
  private sortBtn = { x: 0, y: 0, w: 0, h: 0 };
  private sortMenu: Phaser.GameObjects.Container | null = null;
  private syncSort = () => {};
  private grid!: Phaser.GameObjects.Container;
  private scrollY = 0;
  private dragged = () => false;
  private gemTxt!: Phaser.GameObjects.Text;
  /** Fiche ouverte : la grille ne défile pas. */
  private detailOpen = false;
  /** Ordre de la grille (flèches de la fiche). */
  private order: string[] = [];

  constructor() { super('deck'); }

  /** Redessine l'écran sans perdre la recherche en cours. */
  private again(data?: object) { keepSearch = true; this.scene.restart(data); }

  create(data: { sortMenu?: boolean; typing?: boolean } = {}) {
    if (!keepSearch) search = '';
    keepSearch = false;
    // frappe dans la recherche : pas de fondu ni d'apparition des cartes une à une
    const typing = !!data.typing;
    this.views.clear();
    this.tags.clear();
    this.scrollY = 0;
    this.sortMenu = null;
    this.syncSort = () => {};
    // restart() sans données reprend les précédentes : le menu de tri ne se rouvre qu'à la demande
    const reopenSort = !!data.sortMenu;
    this.sys.settings.data = {};
    if (!typing) this.cameras.main.fadeIn(220, 5, 6, 10);
    cover(this, 'fond_menu');
    this.add.rectangle(W / 2, H / 2, W, H, 0x0b0d14, 0.72).setDepth(-9);
    if (!LAND) optionsButtons(this, W - 80, 80, { depth: 9 });
    roundButton(this, 80, 80, '←', () => (state.browse ? this.scene.start('factions', { next: 'deck' }) : this.scene.start('heros')));
    // titre : faction et nombre de decks, puis le nom du deck courant ; toucher ouvre « Mes decks » (choisir, créer, renommer…)
    {
      // paysage : à gauche, après la flèche ; portrait : centré entre la flèche et le menu
      const tx = LAND ? 160 : W / 2, ox = LAND ? 0 : 0.5, maxW = LAND ? 390 : W - 2 * 170;
      const sub = text(this, tx, 50, `${FR[state.faction]} · ${decksCount()}`, 26, '#b3ab98').setOrigin(ox, 0.5);
      fit(sub, maxW, 34, 26, 16);
      const nm = text(this, tx, 96, `${deckName()} ▾`, 44, '#f0c24b').setOrigin(ox, 0.5);
      fit(nm, maxW, 56, 44, 22);
      const zw = Math.max(sub.width, nm.width) + 30;
      const z = this.add.zone(LAND ? tx - 15 + zw / 2 : tx, 75, zw, 110).setInteractive({ useHandCursor: true });
      z.on('pointerover', () => nm.setColor('#ffe9a0')).on('pointerout', () => nm.setColor('#f0c24b'));
      z.on('pointerup', () => { sfx('click'); openDecks(() => this.again()); });
    }
    const duel = state.duel, duelLabel = duel ? (duel.to ? L(`Défier ${duel.to}`, `Challenge ${duel.to}`) : L(`Accepter ${duel.from}`, `Accept ${duel.from}`)) : '';
    const playLabel = duel ? duelLabel : L('Jouer', 'Play');
    const onRandom = () => { state.deck = randomDeck(state.faction, state.rng, poolOf(state.faction)).cards; saveDeck(); this.refresh(true); };
    const onClear = () => { state.deck = []; saveDeck(); this.refresh(true); };
    const onPlay = async () => {
      if (!deckPlayable(state.faction, state.deck)) return;
      if (state.duel) {   // duel entre amis : le défi (ou l'acceptation) part avec ce deck et ce héros
        const err = await sendDuel(state.deck, state.hero);
        if (err) banner(this, err);
        return;
      }
      const go = (data: { code?: string }) => { this.cameras.main.fadeOut(220, 5, 6, 10); this.time.delayedCall(230, () => this.scene.start('play', data)); };
      openPlayMenu(state.deck, state.hero, () => go({}), (code) => go({ code }));
    };
    if (LAND) {
      // paysage : tout l'en-tête sur une ligne
      const hy = 80;
      const count = pill(this, 680, 80, ''), avg = pill(this, 900, 80, '');
      this.stats = (n, a) => { count.set(`${n}/${CONFIG.DECK_SIZE}`, n === CONFIG.DECK_SIZE ? '#a8f0bd' : '#ffb4ab'); avg.set(L(`coût moy. ${a}`, `avg. cost ${a}`)); };
      button(this, W - 730, hy, 260, L('Aléatoire', 'Random'), onRandom);
      button(this, W - 470, hy, 220, L('Vider', 'Clear'), onClear);
      this.play = button(this, W - 180, hy, 320, playLabel, onPlay, true);
    } else {
      // portrait compact : une seule rangée sous le titre — Aléatoire (dé) et Vider (croix) en boutons ronds,
      // l'étiquette des compteurs, le bouton « Trier / filtrer » (menu déroulant) et le gros bouton Jouer
      const ry = PROW_Y, rd = 96, m = 22;
      const icon = (x: number, draw: (g: Phaser.GameObjects.Graphics) => void, fn: () => void) => {
        const b = roundButton(this, x, ry, '', fn, rd);
        const g = this.add.graphics(); draw(g); b.add(g);
        return b;
      };
      const ink = 0xf3ead8, dark = 0x0b0d14;
      // dé : carré arrondi et cinq points
      icon(m + rd / 2, (g) => {
        g.fillStyle(dark, 1).fillRoundedRect(-22, -25, 44, 44, 9);
        g.fillStyle(ink, 1).fillRoundedRect(-19, -22, 38, 38, 7);
        g.fillStyle(0x3b2604, 1);
        for (const [px, py] of [[-9, -12], [9, -12], [0, -3], [-9, 6], [9, 6]]) g.fillCircle(px, py, 4.2);
      }, onRandom);
      // vider : croix
      icon(m + rd * 1.5 + 12, (g) => {
        for (const [w, c] of [[13, dark], [8, ink]] as const) {
          g.lineStyle(w, c, 1).beginPath().moveTo(-14, -17).lineTo(14, 11).moveTo(14, -17).lineTo(-14, 11).strokePath();
        }
      }, onClear);
      const playW = Math.round(Math.min(400, W * 0.31)), playX = W - m - playW / 2;
      this.play = button(this, playX, ry, playW, playLabel, onPlay, true, 100);
      // zone du milieu : compteurs puis tri
      const x0 = m + rd * 2 + 12 + 16, x1 = W - m - playW - 16, gap = 14;
      const statW = Math.min(220, (x1 - x0 - gap) * 0.44), sortW = Math.min(330, x1 - x0 - gap - statW);
      const mx = (x0 + x1) / 2 - (statW + gap + sortW) / 2;
      const et = this.textures.get('etiquette').getSourceImage() as { width: number; height: number };
      const sx = mx + statW / 2, sh = 96, lh = 108;
      this.add.nineslice(sx, ry, 'etiquette', undefined, statW, lh, et.width * 0.25, et.width * 0.25, et.height * 0.4, et.height * 0.4);
      const nT = text(this, sx, ry - 14, '', 32), aT = text(this, sx, ry + 19, '', 20, '#d9cdb4');
      this.stats = (n, a) => {
        nT.setText(`${n}/${CONFIG.DECK_SIZE}`).setColor(n === CONFIG.DECK_SIZE ? '#a8f0bd' : '#ffb4ab'); fitLine(nT, statW - 60, 32, 18);
        aT.setText(L(`coût moy. ${a}`, `avg. cost ${a}`)); fitLine(aT, statW - 64, 20, 12);
      };
      this.sortBtn = { x: mx + statW + gap + sortW / 2, y: ry, w: sortW, h: sh };
    }
    // collection : cartes obtenues, gemmes, accès à la boutique
    const cy = LAND ? H - 46 : H - 70;
    // pied : à gauche la collection et les gemmes, à droite (paysage) l'aide et la boutique
    const col = text(this, LAND ? 60 : 40, cy, L(`Collection : ${ownedCount(state.faction)}/${CARDS_OF[state.faction].length} cartes`, `Collection: ${ownedCount(state.faction)}/${CARDS_OF[state.faction].length} cards`), 30, '#b3ab98').setOrigin(0, 0.5);
    const gx = col.x + col.width + 60;
    this.add.image(gx, cy, 'gemme_cout').setDisplaySize(50, 52);
    this.gemTxt = text(this, gx + 32, cy, String(collection.gems), 34, '#d8b0ff').setOrigin(0, 0.5);
    if (LAND) helpButton(this, W - 190 - 150 - 60, cy).setScale(0.62);
    // bouton dessiné à sa taille normale puis réduit : ses ornements gardent leurs proportions (pas d'effet écrasé)
    button(this, W - (LAND ? 190 : 170), cy, 400, L('Boutique', 'Shop'), () => this.scene.start('shop', { back: 'deck' }), true, 120).setScale(LAND ? 0.66 : 0.75);

    // bandeaux fixes en haut et en bas ; la grille de cartes défile entre les deux (molette ou glisser)
    const footH = LAND ? 104 : 140;
    // en-tête et pied communs (barres de bois et d'or) ; la grille défile entre les deux
    this.add.rectangle(W / 2, (TOP - 24) / 2, W, TOP - 24, 0x0b0d14, 0.96).setDepth(8);
    trimBar(this, TOP - 24, LAND ? 46 : 56, 'haut', 8.5);
    footer(this, H - footH, 8);
    this.children.list.filter((o) => (o as unknown as { depth: number }).depth === 0 && o !== this.grid).forEach((o) => (o as unknown as { setDepth(d: number): void }).setDepth(9));
    this.grid = this.add.container(0, 0).setDepth(1);
    // barre de tri et case « débloquées seulement »
    const sortId = pref('tri', 'cout') as SortId, onlyOwned = pref('debloquees', '0') === '1';
    if (LAND) {
      // paysage : pastilles de tri et case « débloquées seulement » sur une ligne
      const by = TOP - 82, cyb = by;
      const fs = 28, ph = 48, padX = 16, gap = 12;
      const label = text(this, 60, by, L('Trier :', 'Sort:'), 30, '#b3ab98').setOrigin(0, 0.5).setDepth(9);
      const pills = SORTS.map((so) => {
        const on = so.id === sortId;
        const t = text(this, 0, by, so.label, fs, on ? '#3b2604' : '#efe8d8', on ? { stroke: '#ffe9a0', strokeThickness: 0 } : {}).setOrigin(0, 0.5).setDepth(10);   // texte foncé sans contour noir sur la pastille dorée
        return { so, on, t, pw: t.width + padX * 2 };
      });
      let sx = 60 + label.width + 24;
      for (const { so, on, t, pw } of pills) {
        t.setX(sx + padX);
        const bg = this.add.graphics().setDepth(9);
        bg.fillStyle(on ? 0xf0c24b : 0x2a2f3c, 1).fillRoundedRect(sx, by - ph / 2, pw, ph, ph / 2).lineStyle(2, on ? 0xffe9a0 : 0x4a4f5c, 1).strokeRoundedRect(sx, by - ph / 2, pw, ph, ph / 2);
        const hit = this.add.zone(sx + pw / 2, by, pw, ph + 10).setDepth(11).setInteractive({ useHandCursor: true });
        hit.on('pointerup', () => { if (!on) { setPref('tri', so.id); sfx('click'); this.again(); } });
        hit.on('pointerover', () => t.setScale(1.06)).on('pointerout', () => t.setScale(1));
        sx += pw + gap;
      }
      const bs = 40;
      const lb = text(this, 0, cyb, L('Débloquées seulement', 'Unlocked only'), 28, '#efe8d8').setOrigin(0, 0.5).setDepth(10);
      const cbx = W - 470;
      lb.setX(cbx + bs / 2 + 14);
      const box = this.add.graphics().setDepth(9);
      const drawBox = (v: boolean) => { box.clear().fillStyle(v ? 0xf0c24b : 0x0b0d14, 1).fillRoundedRect(cbx - bs / 2, cyb - bs / 2, bs, bs, 8).lineStyle(3, 0xf0c24b, 1).strokeRoundedRect(cbx - bs / 2, cyb - bs / 2, bs, bs, 8); };
      drawBox(onlyOwned);
      const tick = text(this, cbx, cyb - 2, '✓', bs * 0.85, '#3b2604').setDepth(10).setVisible(onlyOwned);
      const zone = this.add.zone(cbx - bs / 2 + (bs + 14 + lb.width) / 2, cyb, bs + 34 + lb.width, 64).setDepth(11).setInteractive({ useHandCursor: true });
      zone.on('pointerup', () => { setPref('debloquees', onlyOwned ? '0' : '1'); sfx('click'); tick.setVisible(!onlyOwned); this.again(); });
      this.searchBox(sx + 10, cbx - bs / 2 - 36, by, typing);
    } else {
      this.sortToggle(sortId, onlyOwned);
      if (reopenSort) this.openSortMenu(sortId, onlyOwned);
    }
    const rarRank = (c: Card) => rarityRank(c.id);
    const cmp: Record<SortId, (a: Card, b: Card) => number> = {
      cout: (a, b) => a.cost - b.cost || a.kind.localeCompare(b.kind),
      rarete: (a, b) => rarRank(b) - rarRank(a) || a.cost - b.cost,
      nom: (a, b) => a.name.localeCompare(b.name, L('fr', 'en')),
      atq: (a, b) => b.atk - a.atk || a.cost - b.cost,
      pv: (a, b) => b.hp - a.hp || a.cost - b.cost,
      possedes: (a, b) => owned(b.id) - owned(a.id) || a.cost - b.cost,
    };
    const q = LAND ? norm(search.trim()) : '';
    const cards = CARDS_OF[state.faction].filter((c) => (!onlyOwned || owned(c.id) > 0) && matches(c, q)).sort(cmp[sortId]);
    if (!cards.length && q) text(this, W / 2, TOP + 120, L(`Aucune carte ne correspond à « ${search.trim()} ».`, `No card matches “${search.trim()}”.`), 32, '#9a927f').setDepth(2);
    else if (!cards.length) text(this, W / 2, TOP + 120, L('Aucune carte débloquée : ouvre des packs à la boutique.', 'No cards unlocked: open packs in the shop.'), 32, '#9a927f').setDepth(2);
    this.order = cards.map((c) => c.id);
    cards.forEach((c, i) => {
      const x = GAP_X + CW / 2 + (i % COLS) * (CW + GAP_X), y = TOP + CW * (2 / 3) + Math.floor(i / COLS) * STEP_Y;
      const v = new CardView(this, c.id, CW, { still: true }).setPosition(x, y).setInteractive({ useHandCursor: true }).setAlpha(0);
      this.grid.add(v);
      if (typing) v.setAlpha(1); else this.tweens.add({ targets: v, alpha: 1, duration: 250, delay: i * 12 });
      tapOrHold(v, () => c.id, () => {
        if (this.dragged()) return;
        markSeen(c.id);
        this.detail(c.id);   // fiche en grand avec Ajouter / Retirer
      });
      v.on('pointerover', () => markSeen(c.id));
      // étiquette sous la carte : rareté, exemplaires dans le deck / possédés, « nouveau », verrou
      const tag = this.add.container(x, y + CW * (2 / 3) + 24);
      this.grid.add(tag);
      this.views.set(c.id, v);
      this.tags.set(c.id, tag);
    });
    // défilement
    const rows = Math.ceil(cards.length / COLS);
    const minY = Math.min(0, H - footH - 30 - (TOP + rows * STEP_Y));
    // seules les cartes visibles sont dessinées (le reste de la grille est masqué pendant le défilement)
    const cull = () => {
      for (const [id, v] of this.views) {
        const sy = v.y + this.grid.y, on = sy > TOP - CW * 1.5 && sy < H + CW * 1.5;
        v.setVisible(on); this.tags.get(id)?.setVisible(on);
      }
    };
    const sc = dragScroll(this, 'y', minY, (v) => { this.scrollY = v; this.grid.y = v; cull(); }, () => !this.detailOpen && !this.sortMenu);
    cull();
    this.dragged = () => sc.moved();
    this.refresh();
  }

  /** Ordinateur : champ « Rechercher » (HTML posé sur le jeu, entre les tris et « Débloquées seulement »).
   *  Cherche dans le nom, le texte et le type des cartes, sans tenir compte des accents ; Échap vide le champ. */
  private searchBox(x0: number, x1: number, y: number, focus: boolean) {
    const ph = 48, el = document.createElement('input');
    el.type = 'search'; el.value = search; el.spellcheck = false; el.autocomplete = 'off';
    el.placeholder = L('🔍 Rechercher…', '🔍 Search…');
    el.setAttribute('aria-label', L('Rechercher une carte', 'Search for a card'));
    document.body.appendChild(el);
    const place = () => {
      const r = this.game.canvas.getBoundingClientRect(), v = this.cameras.main.worldView, k = r.width / v.width;
      Object.assign(el.style, { position: 'fixed', zIndex: '5', boxSizing: 'border-box', left: `${r.left + (x0 - v.x) * k}px`, top: `${r.top + (y - ph / 2 - v.y) * k}px`,
        width: `${Math.max(120, x1 - x0) * k}px`, height: `${ph * k}px`, padding: `0 ${16 * k}px`, borderRadius: `${ph * k}px`, outline: 'none',
        border: `${Math.max(1, 2 * k)}px solid ${search ? '#f0c24b' : '#4a4f5c'}`, background: '#2a2f3c', color: '#efe8d8', caretColor: '#f0c24b',
        font: `800 ${Math.round(26 * k)}px Nunito, system-ui, sans-serif` });
      // la fiche d'une carte passe au-dessus : on masque le champ pendant qu'elle est ouverte
      el.style.visibility = this.detailOpen || this.sortMenu ? 'hidden' : '';
    };
    let raf = 0;
    const loop = () => { place(); raf = requestAnimationFrame(loop); };
    loop();
    let t: ReturnType<typeof setTimeout> | undefined;
    el.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { search = el.value; this.again({ typing: true }); }, 180); });
    // les touches tapées restent dans le champ (pas de raccourcis du jeu pendant la frappe)
    el.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') { if (el.value) { el.value = ''; search = ''; this.again({ typing: true }); } else el.blur(); }
      if (e.key === 'Enter') el.blur();
    });
    if (focus) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
    this.events.once('shutdown', () => { clearTimeout(t); cancelAnimationFrame(raf); el.remove(); });
  }

  /** Portrait : bouton « Trier / filtrer » — icône, petit titre et tri actuel ; un point doré si le filtre est actif. Toucher ouvre / ferme le menu. */
  private sortToggle(sortId: SortId, onlyOwned: boolean) {
    const { x, y, w, h } = this.sortBtn;
    (globalThis as { __sortBtn?: number[] }).__sortBtn = [x, y];
    const c = this.add.container(x, y).setDepth(9);
    const bg = this.add.graphics();
    const draw = (open: boolean) => bg.clear().fillStyle(open ? 0x3a3f4c : 0x2a2f3c, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 22)
      .lineStyle(3, open ? 0xf0c24b : 0x6a6252, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, 22);
    draw(!!this.sortMenu);
    // icône : trois traits de longueur décroissante (tri)
    const ic = this.add.graphics(), ix = -w / 2 + 20;
    for (const [i, len] of [36, 26, 16].entries()) ic.fillStyle(0x0b0d14, 1).fillRoundedRect(ix - 2, -20 + i * 15 - 2, len + 4, 10, 5).fillStyle(0xf0c24b, 1).fillRoundedRect(ix, -20 + i * 15, len, 6, 3);
    c.add([bg, ic]);
    if (onlyOwned) c.add(this.add.circle(w / 2 - 14, -h / 2 + 14, 9, 0x8dff9a).setStrokeStyle(3, 0x0b0d14));
    const tx = ix + 50, tw = w / 2 - 34 - tx;
    const t1 = text(this, tx, -17, L('Trier / filtrer', 'Sort / filter'), 22, '#b3ab98').setOrigin(0, 0.5);
    fitLine(t1, tw, 22, 12);
    const cur = SORTS.find((so) => so.id === sortId)?.label ?? '';
    const t2 = text(this, tx, 17, cur, 32, '#efe8d8').setOrigin(0, 0.5);
    fitLine(t2, tw, 32, 14);
    const arrow = text(this, w / 2 - 24, 4, '▾', 30, '#f0c24b');
    c.add([t1, t2, arrow]);
    c.setSize(w, h).setInteractive({ useHandCursor: true });
    c.on('pointerover', () => c.setScale(1.03)).on('pointerout', () => c.setScale(1));
    c.on('pointerup', () => { sfx('click'); if (this.sortMenu) this.closeSortMenu(); else this.openSortMenu(sortId, onlyOwned); });
    this.syncSort = () => { draw(!!this.sortMenu); arrow.setAngle(this.sortMenu ? 180 : 0); };
  }

  private closeSortMenu() { this.sortMenu?.destroy(); this.sortMenu = null; this.syncSort(); }

  /** Portrait : menu déroulant sous l'en-tête — les tris en deux colonnes, puis la case « Débloquées seulement ».
   *  Toucher à côté le referme (sans toucher la carte dessous). */
  private openSortMenu(sortId: SortId, onlyOwned: boolean) {
    this.closeSortMenu();
    const PW = Math.min(W - 40, 720), pad = 24, cols = 2, RH = 82, cg = 14;
    const cw = (PW - 2 * pad - cg) / cols, rows = Math.ceil(SORTS.length / cols);
    const head = 54, sortH = rows * RH, cbH = 96, PH = pad + head + sortH + 20 + cbH + pad * 0.5;
    const px = Math.min(W - 20 - PW / 2, Math.max(20 + PW / 2, this.sortBtn.x)), py = this.sortBtn.y + this.sortBtn.h / 2 + 14;
    const items: Phaser.GameObjects.GameObject[] = [];
    // voile : toucher en dehors du menu le referme
    const veil = this.add.rectangle(W / 2 - px, H / 2 - py, W, H, 0x05060a, 0.45).setInteractive();
    veil.on('pointerup', () => this.closeSortMenu());
    const bg = this.add.graphics();
    bg.fillStyle(0x000000, 0.45).fillRoundedRect(-PW / 2 + 6, 10, PW, PH, 22);
    bg.fillStyle(0x161b27, 0.98).fillRoundedRect(-PW / 2, 0, PW, PH, 22).lineStyle(5, 0xb98a4a, 1).strokeRoundedRect(-PW / 2, 0, PW, PH, 22);
    const block = this.add.zone(0, PH / 2, PW, PH).setInteractive();   // le panneau arrête les touchers
    items.push(veil, bg, block);
    const hd = text(this, -PW / 2 + pad, pad + head / 2 - 6, L('Trier par', 'Sort by'), 30, '#b3ab98').setOrigin(0, 0.5);
    fitLine(hd, PW - 2 * pad, 30, 16);
    items.push(hd);
    SORTS.forEach((so, i) => {
      const on = so.id === sortId;
      const cx = -PW / 2 + pad + (i % cols) * (cw + cg) + cw / 2, cy = pad + head + Math.floor(i / cols) * RH + RH / 2;
      const ph = RH - 16;
      const g = this.add.graphics();
      g.fillStyle(on ? 0xf0c24b : 0x2a2f3c, 1).fillRoundedRect(cx - cw / 2, cy - ph / 2, cw, ph, ph / 2).lineStyle(2, on ? 0xffe9a0 : 0x4a4f5c, 1).strokeRoundedRect(cx - cw / 2, cy - ph / 2, cw, ph, ph / 2);
      const t = text(this, cx, cy, so.label, 32, on ? '#3b2604' : '#efe8d8', on ? { stroke: '#ffe9a0', strokeThickness: 0 } : {});
      fitLine(t, cw - 40, 32, 16);
      const hit = this.add.zone(cx, cy, cw, RH).setInteractive({ useHandCursor: true });
      hit.on('pointerover', () => t.setScale(1.06)).on('pointerout', () => t.setScale(1));
      hit.on('pointerup', () => { sfx('click'); if (!on) setPref('tri', so.id); this.closeSortMenu(); this.again(); });
      items.push(g, t, hit);
    });
    // séparateur puis case à cocher (le menu reste ouvert pour voir le changement)
    const sy = pad + head + sortH + 10;
    items.push(this.add.rectangle(0, sy, PW - 2 * pad, 2, 0x3a3020));
    const cyb = sy + 10 + cbH / 2, bs = 46, cbx = -PW / 2 + pad + bs / 2;
    const box = this.add.graphics();
    box.fillStyle(onlyOwned ? 0xf0c24b : 0x0b0d14, 1).fillRoundedRect(cbx - bs / 2, cyb - bs / 2, bs, bs, 8).lineStyle(3, 0xf0c24b, 1).strokeRoundedRect(cbx - bs / 2, cyb - bs / 2, bs, bs, 8);
    const tick = text(this, cbx, cyb - 2, '✓', bs * 0.85, '#3b2604').setVisible(onlyOwned);
    const lb = text(this, cbx + bs / 2 + 18, cyb, L('Débloquées seulement', 'Unlocked only'), 32, '#efe8d8').setOrigin(0, 0.5);
    fitLine(lb, PW - 2 * pad - bs - 18, 32, 16);
    const zone = this.add.zone(0, cyb, PW - 2 * pad, cbH).setInteractive({ useHandCursor: true });
    zone.on('pointerup', () => { sfx('click'); setPref('debloquees', onlyOwned ? '0' : '1'); this.closeSortMenu(); this.again({ sortMenu: true }); });
    items.push(box, tick, lb, zone);
    this.sortMenu = this.add.container(px, py, items).setDepth(30).setAlpha(0);
    this.tweens.add({ targets: this.sortMenu, alpha: 1, duration: 140, ease: 'Cubic.out' });
    this.syncSort();
  }

  /** Fiche d'une carte (portrait) : la carte en grand, ses exemplaires, et Ajouter / Retirer. Toucher à côté referme. */
  private lastFlip = 0;

  private detail(id: string, from = 0) {
    const objs: Phaser.GameObjects.GameObject[] = [];
    const keys = this.input.keyboard;
    // touche maintenue : la répétition du clavier est trop rapide pour reconstruire la fiche à chaque fois ; une carte
    // toutes les 160 ms au plus
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { close(); return; }
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const now = this.time.now;
      if (now - this.lastFlip < 160) return;
      this.lastFlip = now;
      go(e.key === 'ArrowLeft' ? -1 : 1);
    };
    this.detailOpen = true;
    const close = () => { objs.forEach((o) => o.destroy()); keys?.off('keydown', onKey); this.detailOpen = false; };
    // carte précédente / suivante de la grille, sans refermer la fiche
    const go = (d: number) => {
      const i = (this.order.indexOf(id) + d + this.order.length) % this.order.length;
      close(); markSeen(this.order[i]); this.detail(this.order[i], d);
    };
    keys?.on('keydown', onKey);
    const dim = this.add.rectangle(W / 2, H / 2, W, H, 0x05060a, 0.86).setDepth(50).setInteractive();
    // pas le toucher qui l'ouvre ; et seulement un toucher (pas la fin d'un glisser sur la carte qu'on fait pivoter)
    this.time.delayedCall(0, () => dim.on('pointerup', (p: Phaser.Input.Pointer) => { if (Math.hypot(p.upX - p.downX, p.upY - p.downY) < 15) close(); }));
    objs.push(dim);
    const cw = LAND ? 400 : Math.min(600, W * 0.56), cy = LAND ? H * 0.38 : H * 0.4;
    const big = new CardView(this, id, cw).setPosition(W / 2 + from * 80, cy).setDepth(51).setScale(from ? 1 : 0.7).setAlpha(0).setInteractive();
    this.tweens.add({ targets: big, x: W / 2, scale: 1, alpha: 1, duration: from ? 140 : 180, ease: from ? 'Cubic.out' : 'Back.out', onComplete: () => { if (big.active) big.enableTilt(); } });   // fiche déjà remplacée (défilement rapide) : rien
    objs.push(big);
    // flèches gauche / droite (et touches ← →) pour passer d'une carte à l'autre
    const ax = Math.min(cw / 2 + 120, W / 2 - 70);
    const prev = roundButton(this, W / 2 - ax, cy, '‹', () => go(-1)).setDepth(52);
    const next = roundButton(this, W / 2 + ax, cy, '›', () => go(1)).setDepth(52);
    objs.push(prev, next);
    const draw = () => {
      objs.splice(4).forEach((o) => o.destroy());
      const n = count(id), have = owned(id), use = usable(id), full = state.deck.length >= CONFIG.DECK_SIZE;
      const by = cy + cw * (2 / 3) + 70;
      const info = !have ? L('Pas encore obtenue : elle se trouve dans les packs de la boutique.', 'Not owned yet: you’ll find it in shop packs.')
        : L(`Dans le deck : ${n} / ${use}   ·   possédées : ${have}${full && n < use ? '   ·   deck plein' : ''}`, `In deck: ${n} / ${use}   ·   owned: ${have}${full && n < use ? '   ·   deck full' : ''}`)
          + (have > use ? L(`\n(${use} au plus dans un deck, les autres se revendent)`, `\n(${use} max in a deck, sell the rest)`) : '');
      const t = text(this, W / 2, by, info, 34, have ? '#efe8d8' : '#ffb4ab').setDepth(51);
      fit(t, W * 0.86, 90, 34, 20);
      objs.push(t);
      if (have) {
        const add = button(this, W / 2 + 190, by + 110, 340, L('Ajouter', 'Add'), () => {
          state.deck = [...state.deck, id]; sfx('place'); saveDeck(); this.refresh(); draw();
        }, true).setDepth(51);
        add.setEnabled(n < use && !full);
        const rem = button(this, W / 2 - 190, by + 110, 340, L('Retirer', 'Remove'), () => {
          const i = state.deck.lastIndexOf(id); state.deck = state.deck.filter((_, k) => k !== i); sfx('draw'); saveDeck(); this.refresh(); draw();
        }).setDepth(51);
        rem.setEnabled(n > 0);
        objs.push(add, rem);
      }
      if (have) {
        // revente : jamais le dernier exemplaire (ni les 2 offerts d'une carte de base)
        const sell = button(this, W / 2 - 190, by + 240, 340, L(`Revendre · +${sellPrice(id)}`, `Sell · +${sellPrice(id)}`), () => {
          if (!sellOne(id)) return;
          sfx('pack');
          while (count(id) > usable(id)) { const i = state.deck.lastIndexOf(id); state.deck = state.deck.filter((_, k) => k !== i); }
          saveDeck(); this.gemTxt.setText(String(collection.gems)); this.refresh(); draw();
        }).setDepth(51);
        sell.setEnabled(sellable(id) > 0);
        objs.push(sell);
      }
      const done = button(this, have ? W / 2 + 190 : W / 2, by + (have ? 240 : 120), have ? 340 : 300, L('Fermer', 'Close'), close).setDepth(51);
      objs.push(done);
    };
    draw();
  }

  private drawTag(id: string) {
    const tag = this.tags.get(id)!;
    tag.removeAll(true);
    const n = count(id), have = owned(id), max = maxCopies(id), r = CARD_BY_ID[id].rarity ?? 'commune';
    // sous la carte : un jeton par exemplaire utilisable (plein = dans le deck), puis le stock possédé ;
    // carte pas encore obtenue : grand cadenas sur la carte. La rareté se lit sur le cadre.
    if (!have) tag.add(this.add.image(0, -CW * (2 / 3) - 70, 'cadenas').setDisplaySize(64, 64));
    else {
      // sous la carte, en clair : exemplaires dans le deck / maximum, puis ceux en réserve (revendables)
      const slots = Math.min(have, max), extra = have - slots;
      const t = text(this, 0, 0, `Deck ${n}/${slots}${extra > 0 ? L(`  ·  +${extra} en réserve`, `  ·  +${extra} spare`) : ''}`, 24, n ? '#f0c24b' : '#9a927f');
      fit(t, CW + 30, 34, 24, 14);
      tag.add(t);
    }
    if (isUnseen(id)) tag.add(text(this, 0, -CW * 1.3, L('NOUVEAU', 'NEW'), 22, '#8dff9a').setAngle(-8));
  }

  private refresh(bounce = false) {
    const n = state.deck.length;
    const avg = n ? (state.deck.reduce((t, id) => t + CARD_BY_ID[id].cost, 0) / n).toFixed(1) : '–';
    this.stats(n, avg);
    this.play.setEnabled(deckPlayable(state.faction, state.deck));
    for (const [id, v] of this.views) {
      const on = count(id) > 0, locked = !owned(id);
      v.setDim(!on).setGlow(on ? 0xf0c24b : null).setAlpha(locked ? 0.45 : 1);
      if (!bounce) this.tweens.add({ targets: v, scale: on ? 1 : 0.9, duration: 150 });
      if (bounce && on) this.tweens.add({ targets: v, scale: 1.06, duration: 110, yoyo: true, delay: Math.random() * 150 });
      this.drawTag(id);
    }
  }
}
