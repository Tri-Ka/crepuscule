// Accueil : en-tête (gemmes, profil, son), logo, grands choix (Jouer, Collection, Boutique, Historique, Règles).
import * as Phaser from 'phaser';
import { CONFIG } from '../../config.ts';
import { FACTION } from '../../factions.ts';
import { sfx } from '../audio.ts';
import { history } from '../session.ts';
import { collection, dailyReady } from '../collection.ts';
import { account } from '../account.ts';
import { pendingCode, showWaiting } from '../online.ts';
import { openProfile } from '../profile.ts';
import { openRules } from '../regles.ts';
import { abandonDuel, friendsBadge, mountFriendsPanel, onFriendsChange, openFriends } from '../friends.ts';
import { music } from '../audio.ts';
import { button, cover, fit, fitLine, FONT, FONT_BODY, H, LAND, OY, panel, roundButton, soundButton, sparks, text, W, helpButton, header , optionsButtons } from '../ui.ts';
import { L, P } from '../../i18n.ts';
import { markTrophiesSeen, openRanking, seenTrophies, tierOf } from '../trophies.ts';

/** Règles en pages courtes : icônes, titre, 2 ou 3 phrases. */
const RULES: { icons: string[]; title: string; text: string }[] = [
  { icons: ['i_lueur'], title: L('La Lueur', 'Glimmer'),
    text: L(`Chaque carte coûte de la Lueur : 1 au premier tour, +1 par tour jusqu'à ${CONFIG.MAX_MANA}.\nTout le monde pioche à chaque début de tour. Le 2e joueur reçoit +${CONFIG.SECOND_FIRST_TURN} Lueur à ses ${CONFIG.SECOND_TURNS} premiers tours.`,
      `Every card costs Glimmer: 1 on your first turn, +1 each turn up to ${CONFIG.MAX_MANA}.\nEveryone draws at the start of each turn. The second player gets +${CONFIG.SECOND_FIRST_TURN} Glimmer on their first ${CONFIG.SECOND_TURNS} turns.`) },
  { icons: ['i_rempart', 'emplacement'], title: L('Deux lignes', 'Two rows'),
    text: L(`Ton plateau a 2 lignes de ${CONFIG.ROW_SIZE} emplacements.\nLa 1re ligne protège : au corps à corps, on ne peut viser qu'elle et les créatures de 2e ligne qui n'ont personne devant elles (à découvert). Le reste de la 2e ligne n'est exposé qu'aux attaques à distance.`,
      `Your board has 2 rows of ${CONFIG.ROW_SIZE} slots.\nThe front row protects: in melee, you can only target it and back-row creatures with nobody in front of them (exposed). The rest of the back row can only be hit by ranged attacks.`) },
  { icons: ['i_melee', 'i_tir'], title: L('Corps à corps et tir', 'Melee and ranged'),
    text: L('Corps à corps (badge orange) : vise la 1re ligne adverse et la 2e ligne à découvert ; en 2e ligne, il n\'attaque que si l\'emplacement devant lui est libre.\nÀ distance (badge vert : archers, mages, chamans, lanceurs) : attaque depuis n\'importe quelle ligne, vise n\'importe quelle créature et ne subit jamais de riposte.',
      'Melee (orange badge): targets the enemy front row and exposed back-row creatures; from the back row, it only attacks if the slot in front of it is empty.\nRanged (green badge: archers, mages, shamans, throwers): attacks from either row, targets any creature and never takes retaliation.') },
  { icons: ['i_coeur'], title: L('Le Cœur', 'The Heart'),
    text: L(`${CONFIG.HEART} PV. Le héros devient attaquable dès qu'une colonne adverse est vide sur les deux lignes (une brèche, signalée par un panneau danger) : n'importe laquelle de tes créatures peut alors le frapper. Un Rempart en 1re ligne doit être abattu d'abord.\nChaque coup retire 1 PV, quelle que soit la force. Cœur à 0 : défaite.`,
      `${CONFIG.HEART} HP. The hero can be attacked as soon as an enemy column is empty in both rows (a breach, marked by a danger sign): any of your creatures can then hit it. A Bulwark in the front row must be taken down first.\nEach hit removes 1 HP, whatever its strength. Heart at 0: defeat.`) },
  { icons: ['avatar_h_aube', 'avatar_o_grok'], title: L('Les héros', 'Heroes'),
    text: L('Choisis un héros parmi 3 par camp. Son pouvoir s\'utilise une fois par tour, contre de la Lueur, en touchant son portrait.',
      'Pick one of 3 heroes per side. Their power can be used once per turn, for some Glimmer, by tapping their portrait.') },
  { icons: ['i_sommeil'], title: L('Ton tour', 'Your turn'),
    text: L(`Pose des cartes, attaque avec les créatures prêtes (halo vert), déplace une créature d'une ligne à l'autre ou rappelle-la en main (${CONFIG.RECALL_COST} Lueur).\nUne créature posée ce tour-ci dort, sauf Raid.`,
      `Play cards, attack with ready creatures (green glow), move a creature from one row to the other or recall it to your hand (${CONFIG.RECALL_COST} Glimmer).\nA creature played this turn is asleep, unless it has Charge.`) },
  { icons: ['i_rempart', 'i_armure', 'i_venin', 'i_perforant', 'i_raid'], title: L('Mots-clés', 'Keywords'),
    text: L('Rempart : à attaquer en premier. Armure : absorbe le prochain dégât. Venin : empoisonne (−1 PV par tour pendant 3 tours). Perforant : l\'excédent touche le Cœur. Raid : attaque dès sa pose.',
      'Bulwark: must be attacked first. Armor: absorbs the next damage. Venom: poisons (−1 HP per turn for 3 turns). Piercing: excess damage hits the Heart. Charge: attacks as soon as it\'s played.') },
  { icons: ['i_jour', 'i_nuit'], title: L('Jour, nuit, événements', 'Day, night, events'),
    text: L('Le jour et la nuit alternent à chaque tour complet : les Humains brillent le jour, les Orcs la nuit (cartes dorées).\nUn événement de bataille change les règles une manche sur trois.',
      'Day and night alternate every full turn: Humans shine by day, Orcs by night (golden cards).\nA battle event changes the rules one round in three.') },
  { icons: ['gemme_cout', 'pack_humains'], title: L('Collection', 'Collection'),
    text: L(`Gagne des gemmes à chaque partie et achète des packs à la boutique. Deck : ${CONFIG.DECK_SIZE} cartes, autant d'exemplaires d'une carte classique que tu en possèdes, 2 au plus pour une rare, 1 pour une légendaire.\nPas de limite de tours : pioche vide = ${CONFIG.FATIGUE} PV perdu par tour.`,
      `Earn gems every game and buy packs in the shop. Deck: ${CONFIG.DECK_SIZE} cards, as many copies of a Classic card as you own, 2 at most for a Rare, 1 for a Legendary.\nNo turn limit: empty deck = ${CONFIG.FATIGUE} HP lost per turn.`) },
];
export class MenuScene extends Phaser.Scene {
  constructor() { super('menu'); }

  create() {
    abandonDuel();   // retour à l'accueil : duel en préparation abandonné (l'hôte est prévenu)
    cover(this, 'fond_menu');
    this.add.rectangle(W / 2, H / 2, W, H, 0x0b0d14, 0.35).setDepth(-9);
    music.play('menu');
    // en-tête : gemmes à gauche ; profil et son à droite (grands : lisibles sur téléphone)
    const HY = LAND ? 70 : 96, hs = LAND ? 1 : 1.25;
    header(this, { height: HY * 2 });
    // gemmes et trophées côte à côte
    const stack = false, gs = hs, gy = HY;   // place libérée par le menu ☰ : côte à côte partout
    this.add.image(64 * gs, gy, 'gemme_cout').setDisplaySize(60 * gs, 62 * gs).setDepth(40);
    const gemTx = text(this, 104 * gs, gy, String(collection.gems), 40 * gs, '#d8b0ff').setOrigin(0, 0.5).setDepth(40);
    if (account.online && account.pseudo) this.trophyCounter(stack ? 64 * gs : gemTx.x + gemTx.width + 60 * hs, stack ? HY + 34 : HY, stack ? gs : hs);
    // à droite, alignés : son, aide, puis le compte (pseudo : toucher pour « Mon compte »)
    const RB = 70 * hs, GAP = 128 * hs;
    optionsButtons(this, W - RB, HY, { scale: hs, depth: 40, gap: GAP / hs });
    if (account.online && account.pseudo) {
      const right = W - RB - GAP * (LAND ? 2 : 1) - (LAND ? 78 : 86) * hs;
      // rappel sous le pseudo : adresse e-mail à ajouter (anciens comptes) ou à confirmer
      const warn = !account.email ? L('⚠ ajoute ton e-mail', '⚠ add your email') : !account.emailOk && account.mail ? L('⚠ confirme ton e-mail', '⚠ confirm your email') : '';
      const ps = text(this, right, HY - (warn ? 14 * hs : 0), `${account.pseudo} ▾`, 34 * hs, '#f0c24b').setOrigin(1, 0.5).setDepth(40);
      fit(ps, LAND ? 360 : 230, 48 * hs, 34 * hs, 16);
      const hint = warn ? text(this, right, HY + 26 * hs, warn, 20 * hs, '#ffb36b').setOrigin(1, 0.5).setDepth(40) : null;
      if (hint) fit(hint, LAND ? 360 : 230, 30 * hs, 20 * hs, 12);
      const zw = Math.max(ps.width, hint?.width ?? 0) + 30;
      const z = this.add.zone(right - zw / 2 + 15, HY, zw, HY * 1.6).setDepth(41).setInteractive({ useHandCursor: true });
      z.on('pointerup', () => openProfile(() => { if (account.email && (account.emailOk || !account.mail)) hint?.destroy(); }));
    }
    // téléphone : bouton rond « Amis » à côté de l'aide (point vert : amis en ligne ; pastille rouge : demandes reçues)
    if (!LAND && account.online && account.pseudo) {
      const fb = roundButton(this, W - RB - GAP, HY, '', () => openFriends()).setScale(hs).setDepth(40);
      fb.add(this.add.image(0, 0, this.textures.exists('i_amis') ? 'i_amis' : 'i_ami_ajout').setDisplaySize(92, 92));
      const dot = this.add.circle(30, 34, 13, 0x4a4a52).setStrokeStyle(3, 0x0b0d14);
      const reqBg = this.add.circle(34, -34, 17, 0xe0303a).setStrokeStyle(3, 0xffffff).setVisible(false);
      const reqTx = text(this, 34, -35, '', 22, '#ffffff').setVisible(false);
      fb.add([dot, reqBg, reqTx]);
      // libellé sous l'icône, posé sur le bandeau
      text(this, fb.x, HY + 70 * hs, L('Amis', 'Friends'), 24 * hs, '#f3ead8', { stroke: '#1a1208', strokeThickness: 6 }).setDepth(45);
      const upd = () => {
        if (!fb.active) return;
        const n = friendsBadge();
        dot.setFillStyle(n.online ? 0x3ee06a : 0x4a4a52);
        reqBg.setVisible(n.requests > 0); reqTx.setText(String(n.requests)).setVisible(n.requests > 0);
      };
      upd();
      const off = onFriendsChange(upd);
      this.events.once('shutdown', off);
    }
    // partie en ligne créée et en attente d'un adversaire : rappel sous l'en-tête, toucher = réafficher le code
    const pend = account.online ? pendingCode() : null;
    if (pend) {
      const by0 = HY * 2 + 50;
      const g = this.add.graphics().setDepth(41);
      const t = text(this, W / 2, by0, L(`Partie en attente · ${pend} · toucher pour l’afficher`, `Game waiting · ${pend} · tap to show`), 30 * hs, '#3b2604').setDepth(42);
      fit(t, W - 160, 50, 30 * hs, 16);
      const bw = t.width + 60, bh = t.height + 24;
      g.fillStyle(0xf0c24b, 1).fillRoundedRect(W / 2 - bw / 2, by0 - bh / 2, bw, bh, 16).lineStyle(3, 0x3b2604, 1).strokeRoundedRect(W / 2 - bw / 2, by0 - bh / 2, bw, bh, 16);
      this.tweens.add({ targets: [g, t], alpha: 0.65, duration: 800, yoyo: true, repeat: -1 });
      t.setInteractive({ useHandCursor: true }).on('pointerup', () => showWaiting(pend, (code) => this.scene.start('play', { code }), () => { g.destroy(); t.destroy(); }));
    }
    // logo, puis les grands choix
    const logo = this.add.image(W / 2, 0, 'logo').setDepth(42);
    logo.setScale((LAND ? 440 : 680) / logo.width).setAlpha(0);
    // ordinateur : dans le bandeau (au centre, libre) ; téléphone : entièrement sous le bandeau
    const ly = LAND ? 14 + logo.displayHeight / 2 : HY * 2 + 150 + logo.displayHeight / 2;   // téléphone : un peu plus bas, il respire sous le bandeau
    this.tweens.add({ targets: logo, alpha: 1, y: ly, duration: 600, ease: 'Back.out' });
    const go = (key: string, data?: object) => { sfx('click'); this.cameras.main.fadeOut(220, 5, 6, 10); this.time.delayedCall(230, () => this.scene.start(key, data)); };
    const items: [string, () => void, boolean][] = [
      [L('Jouer', 'Play'), () => go('factions', { next: 'heros' }), true],
      [L('Collection', 'Collection'), () => go('factions', { next: 'deck' }), false],
      [L('Boutique', 'Shop'), () => go('shop', { back: 'menu' }), false],
      ...(account.online && account.pseudo ? [[L('Classement', 'Ranking'), () => void openRanking(), false] as [string, () => void, boolean]] : []),
      [L('Historique', 'History'), () => this.showHistory(), false],
      [L('Règles', 'Rules'), () => openRules(), false],
    ];
    const BW = LAND ? 620 : 780, BH = LAND ? 96 : 150, step = LAND ? 108 : 180;
    const y0 = LAND ? 410 : 880 + OY * 0.6;
    if (LAND && account.online && account.pseudo) this.friendsPanel();
    // partie guidée : proposée à la première visite, puis toujours accessible par un lien sous les boutons
    const lastY = y0 + (items.length - 1) * step + (LAND ? 12 : 20);
    const tl = text(this, W / 2, lastY + (LAND ? 64 : 130), L('★ Partie guidée (tutoriel)', '★ Guided game (tutorial)'), LAND ? 26 : 34, '#d8b0ff').setInteractive({ useHandCursor: true }).setDepth(5);
    tl.on('pointerover', () => tl.setColor('#f0c24b')).on('pointerout', () => tl.setColor('#d8b0ff'));
    tl.on('pointerup', () => go('play', { tuto: true }));
    // installer le jeu comme une application (ordinateur, Android) : seulement quand le navigateur le propose
    // (événement gardé par la page, voir build-web.mjs). Gros bouton doré qui pulse : ordinateur en bas à gauche
    // (sur le décor, le panneau Amis occupe la droite), téléphone centré sous le lien du tutoriel.
    const IW = LAND ? 460 : 640, IH = LAND ? 96 : 124;
    const ix = LAND ? 40 + IW / 2 : W / 2, iy = LAND ? H - 40 - IH / 2 : Math.min(tl.y + 60 + IH / 2, H - 30 - IH / 2);
    const inst = button(this, ix, iy, IW, L('⬇ Installer le jeu', '⬇ Install the game'), () => {
      const ev = (window as unknown as { crepInstall?: { prompt(): void; userChoice: Promise<{ outcome: string }> } | null }).crepInstall;
      if (!ev) return;
      ev.prompt();
      void ev.userChoice.then((c) => { if (c.outcome === 'accepted') { (window as unknown as { crepInstall: null }).crepInstall = null; syncInstall(); } });
    }, true, IH).setDepth(6);
    const ilbl = inst.list.find((o) => o instanceof Phaser.GameObjects.Text) as Phaser.GameObjects.Text;
    fitLine(ilbl, IW - 170, ilbl.style.fontSize ? parseInt(String(ilbl.style.fontSize), 10) : 40, 18);
    // sous-titre : ce que ça apporte
    const isub = text(this, ix, iy + IH / 2 + (LAND ? 18 : 24), L('Plein écran, icône sur le bureau', 'Full screen, desktop icon'), LAND ? 20 : 26, '#d8cfbd', { stroke: '#0b0d14', strokeThickness: 5 }).setDepth(6);
    if (!LAND) isub.setText(L('Plein écran, icône sur ton téléphone', 'Full screen, icon on your phone'));
    fit(isub, IW, 40, LAND ? 20 : 26, 12);
    const pulse = this.tweens.add({ targets: inst, scale: { from: 1, to: 1.06 }, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const syncInstall = () => {
      if (!inst.active) return;
      const on = !!(window as unknown as { crepInstall?: unknown }).crepInstall;
      inst.setVisible(on); isub.setVisible(on && (LAND || iy + IH / 2 + 50 < H));
      if (on) pulse.resume(); else pulse.pause();
    };
    syncInstall();
    addEventListener('crep-install', syncInstall);
    this.events.once('shutdown', () => removeEventListener('crep-install', syncInstall));
    let seenTuto = true;
    try { seenTuto = localStorage.getItem('crepuscule.tuto') !== null; } catch { /* ignoré */ }
    if (!seenTuto) this.time.delayedCall(700, () => this.askTuto(() => go('play', { tuto: true })));
    items.forEach(([label, fn, primary], i) => {
      const b = button(this, W / 2, y0 + i * step + (i > 0 ? (LAND ? 12 : 20) : 0), primary ? BW : BW * 0.86, label, fn, primary, primary ? BH * 1.12 : BH);
      b.setAlpha(0);
      this.tweens.add({ targets: b, alpha: 1, y: { from: b.y + 40, to: b.y }, duration: 380, delay: 150 + i * 70, ease: 'Cubic.out' });
      // cadeau du jour pas encore ouvert : petit paquet qui sautille au bout du bouton Boutique
      if (label === L('Boutique', 'Shop') && dailyReady() && this.textures.exists('i_cadeau')) {
        const bw = (primary ? BW : BW * 0.86) / 2, gift = this.add.image(bw - 18, -BH * 0.42, 'i_cadeau').setDisplaySize(LAND ? 70 : 100, LAND ? 70 : 100);
        b.add(gift);
        this.tweens.add({ targets: gift, angle: { from: -10, to: 10 }, y: gift.y - 8, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      }
    });
  }

  /** Compteur de trophées : emblème du rang, coupe et nombre ; s'il a changé depuis la dernière visite (partie en
   *  ligne), le nombre défile de l'ancienne valeur à la nouvelle, avec « +28 » vert qui s'envole ou « −12 » rouge. */
  private trophyCounter(x: number, y: number, hs: number) {
    const now = account.trophies, seen = seenTrophies() ?? now, tier = tierOf(seen);
    const emb = this.add.image(x, y, `rang_${tier.id}`).setDisplaySize(62 * hs, 62 * hs).setDepth(40);
    const cup = this.add.image(x + 50 * hs, y, 'i_trophee').setDisplaySize(44 * hs, 44 * hs).setDepth(40);
    const tx = text(this, x + 78 * hs, y, String(seen), 40 * hs, '#ffe08a').setOrigin(0, 0.5).setDepth(40);
    const z = this.add.zone(x + 60 * hs, y, 170 * hs, 70 * hs).setDepth(41).setInteractive({ useHandCursor: true });
    z.on('pointerup', () => { sfx('click'); void openRanking('ligues'); });
    markTrophiesSeen(now);
    if (seen === now) return;
    const up = now > seen, d = now - seen;
    this.time.delayedCall(700, () => {
      if (!tx.active) return;
      const fly = text(this, tx.x + tx.width + 16 * hs, y, `${up ? '+' : '−'}${Math.abs(d)}`, 36 * hs, up ? '#8dff9a' : '#ff8a7a').setOrigin(0, 0.5).setDepth(42);
      this.tweens.add({ targets: fly, y: y - 60 * hs, alpha: { from: 1, to: 0 }, duration: 1600, delay: 300, ease: 'Cubic.out', onComplete: () => fly.destroy() });
      tx.setColor(up ? '#8dff9a' : '#ff8a7a');
      sfx(up ? 'chime' : 'armor');
      // le nombre défile, la coupe rebondit à chaque pas
      this.tweens.addCounter({ from: seen, to: now, duration: Math.min(1400, 300 + Math.abs(d) * 25), ease: 'Cubic.out',
        onUpdate: (tw) => { const v = Math.round(tw.getValue() ?? now); if (tx.text !== String(v)) { tx.setText(String(v)); cup.setScale(cup.scaleX); } },
        onComplete: () => {
          tx.setText(String(now));
          this.tweens.add({ targets: tx, scale: { from: 1.35, to: 1 }, duration: 380, ease: 'Back.out', onComplete: () => tx.setColor('#ffe08a') });
          const nt = tierOf(now);
          if (nt.id !== tier.id) {   // nouveau palier : l'emblème change avec un éclat
            emb.setTexture(`rang_${nt.id}`).setDisplaySize(62 * hs, 62 * hs);
            this.tweens.add({ targets: emb, scale: { from: emb.scaleX * 1.8, to: emb.scaleX }, duration: 600, ease: 'Back.out' });
            if (up) sparks(this, emb.x, emb.y, 0xffe08a, 30, 500);
          }
        } });
      this.tweens.add({ targets: cup, angle: { from: up ? -14 : 14, to: 0 }, y: { from: y - (up ? 12 : -6) * hs, to: y }, duration: 300, repeat: 3, ease: 'Sine.out' });
      if (up) sparks(this, cup.x, cup.y, 0xffd070, 18, 360);
    });
  }

  /** Première visite : propose la partie guidée (une seule fois). */
  private askTuto(start: () => void) {
    const done = () => { try { localStorage.setItem('crepuscule.tuto', '0'); } catch { /* ignoré */ } };
    this.side(false);
    const dim = this.add.rectangle(W / 2, H / 2, W, H, 0x05060a, 0.78).setDepth(60).setInteractive();
    // empilement vertical sans chevauchement : portrait rond, titre, texte, boutons
    const pw = LAND ? 780 : 960, ph = LAND ? 600 : 780, top = H / 2 - ph / 2;
    const bg = panel(this, W / 2, H / 2, pw, ph).setDepth(61);
    const ad = LAND ? 150 : 190, ay = top + 60 + ad / 2;
    const av = this.add.image(W / 2, ay, 'avatar_h_aube').setDisplaySize(ad, ad).setDepth(62);   // médaillon rond déjà bordé d'or
    const t1 = text(this, W / 2, ay + ad / 2 + (LAND ? 46 : 60), L('Première bataille ?', 'First battle?'), LAND ? 46 : 58, '#f0c24b').setDepth(62);
    const t2 = this.add.text(W / 2, t1.y + (LAND ? 44 : 56), L('Dame Aube te guide pendant une courte partie : poser, attaquer, tirer, le Rempart, les sorts, le pouvoir du héros… Trois minutes, et tu sais tout.', 'Lady Dawn walks you through a short game: playing, attacking, shooting, Bulwark, spells, the hero power… Three minutes, and you know it all.'), { fontFamily: FONT_BODY, fontStyle: '800', fontSize: LAND ? '26px' : '34px', color: '#efe8d8', align: 'center', wordWrap: { width: pw - 140 } }).setOrigin(0.5, 0).setDepth(62);
    const by = top + ph - (LAND ? 90 : 110);
    fit(t2, pw - 140, by - (LAND ? 60 : 80) - t2.y, LAND ? 26 : 34, 16);
    const close = () => { [dim, bg, av, t1, t2, ok, later].forEach((o) => o.destroy()); this.side(true); };
    const ok = button(this, W / 2 + (LAND ? 150 : 190), by, LAND ? 280 : 340, L('C’est parti', 'Let’s go'), () => { done(); close(); start(); }, true).setDepth(62);
    const later = button(this, W / 2 - (LAND ? 150 : 190), by, LAND ? 280 : 340, L('Plus tard', 'Later'), () => { done(); close(); }).setDepth(62);
  }

  /** Grand écran : panneau « Amis » permanent à droite (fenêtre HTML posée sur le jeu : ajout, demandes, défi, retrait). */
  private sideOff: (() => void) | null = null;
  private friendsPanel() {
    const PW = 560, top = 178, PH = H - top - 30, PX0 = W - PW - 28;
    const toScreen = () => {
      const r = this.game.canvas.getBoundingClientRect(), v = this.cameras.main.worldView;
      const sx = r.width / v.width, sy = r.height / v.height;
      return { left: r.left + (PX0 - v.x) * sx, top: r.top + (top - v.y) * sy, width: PW * sx, height: PH * sy };
    };
    this.sideOff = mountFriendsPanel(toScreen);
    this.events.once('shutdown', () => { this.sideOff?.(); this.sideOff = null; });
  }
  /** Le panneau HTML passe au-dessus du jeu : on le masque pendant les fenêtres du menu (historique, règles). */
  private side(on: boolean) { const el = document.getElementById('amis-side'); if (el) el.style.display = on ? '' : 'none'; }

  /** Historique : bilan et dernières parties (les plus récentes en haut). */
  private showHistory() {
    this.side(false);
    const h = history();
    const items: Phaser.GameObjects.GameObject[] = [];
    const PW = LAND ? 1200 : 980, PH = LAND ? 900 : 1400;
    const dim = this.add.rectangle(W / 2, H / 2, W, H, 0x05060a, 0.82).setDepth(50).setInteractive();
    const bg = panel(this, W / 2, H / 2, PW, PH).setDepth(51);
    const top = H / 2 - PH / 2;
    const title = text(this, W / 2, top + 80, L('Historique', 'History'), 60, '#f0c24b').setDepth(52);
    const wins = h.filter((x) => x.result === 'victoire').length, losses = h.filter((x) => x.result === 'défaite').length;
    const sum = text(this, W / 2, top + 150, h.length ? `${h.length} ${P(h.length, 'partie', 'parties', 'game', 'games')} · ${wins} ${P(wins, 'victoire', 'victoires', 'win', 'wins')} · ${losses} ${P(losses, 'défaite', 'défaites', 'loss', 'losses')}` : L('Aucune partie jouée pour l’instant.', 'No games played yet.'), 32, '#d8cfbd').setDepth(52);
    fit(sum, PW - 120, 50, 32, 16);
    items.push(dim, bg, title, sum);
    const rowH = LAND ? 64 : 84, max = Math.floor((PH - 360) / rowH);
    h.slice(0, max).forEach((g, i) => {
      const y = top + 220 + i * rowH;
      const col = g.result === 'victoire' ? '#8dff9a' : g.result === 'défaite' ? '#ff8a80' : '#d8cfbd';
      const res = text(this, W / 2 - PW / 2 + 70, y, L(g.result[0].toUpperCase() + g.result.slice(1), ({ victoire: 'Victory', défaite: 'Defeat', égalité: 'Draw' } as Record<string, string>)[g.result] ?? g.result), 30, col).setOrigin(0, 0.5).setDepth(52);
      const vs = `${FACTION[g.faction]?.name ?? g.faction} ${L('contre', 'vs')} ${FACTION[g.oppFaction]?.name ?? g.oppFaction}${g.opp ? ` (${g.opp})` : ''}`;
      const d = new Date(g.date);
      const line = text(this, W / 2 - PW / 2 + 290, y, `${vs} · ${g.turns} ${P(g.turns, 'tour', 'tours', 'turn', 'turns')} · ${d.toLocaleDateString(L('fr-FR', 'en-US'))}`, 26, '#efe8d8').setOrigin(0, 0.5).setDepth(52);
      // trophées de la partie, à droite : coupe (ou coupe renversée) et +N / −N
      const tw = g.trophies !== undefined ? 130 : 0;
      fit(line, PW - 360 - tw, rowH - 10, 26, 14);
      items.push(res, line);
      if (tw) {
        const rx = W / 2 + PW / 2 - 70, up = g.trophies! >= 0;
        const tv = text(this, rx, y, `${up ? '+' : '−'}${Math.abs(g.trophies!)}`, 30, up ? '#ffe08a' : '#ff9a8a').setOrigin(1, 0.5).setDepth(52);
        items.push(tv, this.add.image(rx - tv.width - 26, y, up ? 'i_trophee' : 'i_trophee_perdu').setDisplaySize(40, 40).setDepth(52));
      }
    });
    const shut = () => { items.forEach((o) => o.destroy()); this.side(true); };
    const close = button(this, W / 2, H / 2 + PH / 2 - 90, 380, L('Fermer', 'Close'), shut, true).setDepth(52);
    items.push(close);
    dim.on('pointerup', shut);
  }

  private rules() {
    this.side(false);
    const PW = LAND ? 1100 : 940, PH = LAND ? 720 : 1060;
    const items: Phaser.GameObjects.GameObject[] = [];
    const dim = this.add.rectangle(W / 2, H / 2, W, H, 0x05060a, 0.82).setDepth(50).setInteractive();
    const bg = panel(this, W / 2, H / 2, PW, PH).setDepth(51);
    const page = this.add.container(W / 2, H / 2).setDepth(52);
    const dots = this.add.container(W / 2, H / 2 + PH / 2 - 170).setDepth(52);
    let i = 0;
    const show = (dir: number) => {
      page.removeAll(true);
      const r = RULES[i];
      const iy = -PH / 2 + (LAND ? 150 : 200), is = LAND ? 130 : 170, step = is * 1.15;
      r.icons.forEach((k, j) => { const img = this.add.image((j - (r.icons.length - 1) / 2) * step, iy, k); const sc = is / Math.max(img.width, img.height); page.add(img.setScale(sc)); });
      page.add(text(this, 0, iy + is / 2 + 60, r.title, LAND ? 52 : 58, '#f0c24b'));
      page.add(this.add.text(0, iy + is / 2 + 120, r.text, { fontFamily: FONT_BODY, fontStyle: '800', fontSize: LAND ? '32px' : '42px', color: '#efe8d8', align: 'center', lineSpacing: 12, wordWrap: { width: PW - 140 } }).setOrigin(0.5, 0));
      page.setAlpha(0).setX(W / 2 + dir * 60);
      this.tweens.add({ targets: page, alpha: 1, x: W / 2, duration: 220, ease: 'Cubic.out' });
      dots.removeAll(true);
      RULES.forEach((_, k) => dots.add(this.add.circle((k - (RULES.length - 1) / 2) * 34, 0, k === i ? 11 : 7, k === i ? 0xf0c24b : 0x6a6458)));
      prev.setEnabled(i > 0); next.setLabel(i === RULES.length - 1 ? L('Jouer !', 'Play!') : L('Suivant', 'Next'));
    };
    const by = H / 2 + PH / 2 - 90;
    const prev = button(this, W / 2 - 230, by, 380, L('Précédent', 'Previous'), () => { if (i > 0) { i--; show(-1); } }).setDepth(52);
    const next = button(this, W / 2 + 230, by, 380, L('Suivant', 'Next'), () => { if (i < RULES.length - 1) { i++; show(1); } else closeAll(); }, true).setDepth(52);
    const x = this.add.text(W / 2 + PW / 2 - 60, H / 2 - PH / 2 + 56, '✕', { fontFamily: FONT, fontSize: '54px', color: '#efe8d8' }).setOrigin(0.5).setDepth(53).setInteractive({ useHandCursor: true });
    const closeAll = () => { items.forEach((o) => o.destroy()); this.side(true); };
    x.on('pointerup', closeAll);
    dim.on('pointerup', closeAll);
    items.push(dim, bg, page, dots, prev, next, x);
    show(0);
  }
}
