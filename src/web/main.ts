// Interface web : menu → construction du deck → partie contre le bot.
// Vanilla TypeScript, aucune bibliothèque : le moteur de src/engine.ts tourne tel quel dans le navigateur.

import { lookaheadAgent } from '../agents.ts';
import { CONFIG } from '../config.ts';
import { CARD_BY_ID, CARDS_OF } from '../cards/index.ts';
import { applyAction, attackTargets, isDay, isReady, legalActions, mulberry32, newGame, setLogger, statsOf } from '../engine.ts';
import { isValidDeck, randomDeck } from '../sim.ts';
import type { Action, Card, Creature, Faction, GameState } from '../types.ts';
import { FRAMES } from './frames.ts';

type Side = 0 | 1;
const FR: Record<Faction, string> = { humains: 'Humains', orcs: 'Orcs' };
const KW_NAME: Record<string, string> = { raid: 'Raid', venin: 'Venin', perforant: 'Perforant', armure: 'Armure', rempart: 'Rempart' };
// Images : dist/art/ (copiées par build-web.mjs depuis art/web/). Icônes i_<nom>.webp, illustrations <id de carte>.webp,
// cadres et éléments d'interface (cadre_*, gemme_cout…), effets fx_*.
const ico = (name: string, label = '', cls = '') =>
  `<img class="ico ${cls}" src="art/i_${name}.webp" alt="${label}"${label ? ` title="${label}"` : ''} draggable="false">`;
const pic = (id: string, cls = '') => `<img class="pic ${cls}" src="art/${id}.webp" alt="" loading="lazy" draggable="false">`;
const KW_ICON: Record<string, string> = Object.fromEntries(Object.entries(KW_NAME).map(([k, n]) => [k, ico(k, n)]));

/** État d'une créature au rendu précédent (pour animer ce qui a changé). */
interface Snap { side: Side; cardId: string; atk: number; max: number; left: number; armor: boolean }

interface App {
  screen: 'menu' | 'deck' | 'game';
  faction: Faction;
  deck: string[];
  g: GameState | null;
  me: Side;
  oppFaction: Faction;
  selHand: number | null;   // carte de la main sélectionnée (phase de placement)
  selAtt: number | null;    // attaquant sélectionné (phase d'attaque)
  info: string | null;      // id de la carte affichée dans le panneau
  log: string[];
  lastMsg: string;
  rng: () => number;
  seen: Set<number>;                                  // uid de créatures déjà affichées
  fresh: Set<number>;                                 // uid apparues depuis le dernier rendu
  prev: Map<number, Snap>;                            // uid → état au dernier rendu
  prevHeart: [number, number] | null;
  prevHand: [number, number];                         // taille des mains au dernier rendu (animation de pioche)
  prevDay: boolean | null;
  discard: [string[], string[]];                      // défausse affichée (créatures mortes, sorts lancés) — interface seulement
  hitFx: string;                                      // effet du prochain coup (entaille, poison…)
}
const app: App = {
  screen: 'menu', faction: 'humains', deck: [], g: null, me: 0, oppFaction: 'orcs',
  selHand: null, selAtt: null, info: null, log: [], lastMsg: '', rng: mulberry32((Date.now() ^ 0x5bd1e995) >>> 0),
  seen: new Set(), fresh: new Set(), prev: new Map(), prevHeart: null, prevHand: [0, 0], prevDay: null,
  discard: [[], []], hitFx: 'fx_impact',
};
const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

const root = document.getElementById('app')!;
const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]!));
/** Pseudo-hasard stable (même désordre d'un rendu à l'autre pour les tas de cartes). */
const jitter = (n: number) => { let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b) >>> 0; x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35) >>> 0; x ^= x >>> 16; return x / 4294967296 - 0.5; };

// ---------- sauvegarde du deck (facultative) ----------
const key = (f: Faction) => `duel-deck-${f}`;
/** Identifiants de cartes renommés : les decks déjà sauvegardés restent valides. */
const RENAMED: Record<string, string> = { h_s_rempart: 'h_s_cotte' };
function loadDeck(f: Faction): string[] {
  try {
    const d = (JSON.parse(localStorage.getItem(key(f)) ?? '[]') as string[]).map((id) => RENAMED[id] ?? id);
    return d.filter((id) => CARD_BY_ID[id]?.faction === f && CARD_BY_ID[id].collectible);
  } catch { return []; }
}
function saveDeck() {
  try { localStorage.setItem(key(app.faction), JSON.stringify(app.deck)); } catch { /* ignoré */ }
}

// ---------- carte dessinée (cadre + illustration + gemme + badges) ----------
interface FaceOpts { compact?: boolean; atk?: number; hp?: number; dmg?: boolean; kw?: string }
const frameOf = (c: Card, compact: boolean) => `cadre_${c.faction === 'humains' ? 'h' : 'o'}_${compact ? 'plateau' : c.kind === 'spell' ? 'sort' : 'creature'}`;

function cardFace(id: string, o: FaceOpts = {}) {
  const c = CARD_BY_ID[id];
  const frame = frameOf(c, !!o.compact);
  const w = FRAMES[frame]?.win ?? { left: 8, top: 7, width: 84, height: o.compact ? 76 : 46 };
  return `<div class="card ${o.compact ? 'compact' : 'full'} ${c.kind} ${c.faction}">
    <img class="art" src="art/${c.id}.webp" alt="" draggable="false" style="left:${w.left}%;top:${w.top}%;width:${w.width}%;height:${w.height}%">
    <img class="frame" src="art/${frame}.webp" alt="" draggable="false">
    ${!o.compact && c.collectible ? `<span class="gem">${c.cost}</span>` : ''}
    <span class="name">${esc(c.name)}</span>
    ${o.compact ? '' : `<span class="txt">${esc(c.text || (c.kind === 'creature' ? 'Aucun effet.' : ''))}</span>`}
    ${o.kw ? `<span class="kws">${o.kw}</span>` : ''}
    ${c.kind === 'creature' ? `<span class="badge atk">${o.atk ?? c.atk}</span><span class="badge hp ${o.dmg ? 'dmg' : ''}">${o.hp ?? c.hp}</span>` : ''}
  </div>`;
}

// ---------- rendu : menu et deck ----------
const stat = (c: Card) => (c.kind === 'creature' ? `<span class="ab"><span class="a">${c.atk}</span>/<span class="h">${c.hp}</span></span>` : `<span class="t">${ico('sort')}Sort</span>`);

function menuHTML() {
  return `<h1 class="title"><img class="logo" src="art/logo.webp" alt="Crépuscule"></h1>
  <div class="mute small center">Lueur, placement puis attaque · Cœur ${CONFIG.HEART} PV · plateau de ${CONFIG.BOARD_SIZE} · deck de ${CONFIG.DECK_SIZE} cartes</div>
  <h2>Choisis ta faction</h2>
  <button class="faction humains" data-act="faction" data-f="humains"><img class="emb" src="art/i_embleme_humains.webp" alt=""><b>Humains</b><br><span class="mute">Voisinage, Rempart, Armure, soins, renforts invoqués.</span></button>
  <button class="faction orcs" data-act="faction" data-f="orcs"><img class="emb" src="art/i_embleme_orcs.webp" alt=""><b>Orcs</b><br><span class="mute">Raid, Venin, Perforant, dégâts directs au Cœur, force qui croît avec les morts.</span></button>
  <details class="info"><summary>Règles en bref</summary>
  <p><b>Lueur ${ico('lueur')} :</b> 1 au premier tour, +1 par tour jusqu'à ${CONFIG.MAX_MANA}. Chaque carte coûte de la Lueur.</p>
  <p><b>Phase de placement :</b> tu poses des cartes tant que tu as de la Lueur. Tu choisis où placer chaque créature dans la rangée : ses voisins comptent pour certains bonus.</p>
  <p><b>Phase d'attaque :</b> tu choisis une de tes créatures prêtes, puis sa cible (une créature adverse ou le Cœur). Chaque créature attaque une fois par tour. Une créature posée ce tour-ci n'attaque pas, sauf <b>Raid</b>. Les dégâts se lisent ${ico('atq')} attaque / ${ico('pv')} points de vie.</p>
  <p><b>Rempart ${ico('rempart')} :</b> tant que l'adversaire a une créature avec Rempart, tu dois l'attaquer en premier.</p>
  <p><b>Raid ${ico('raid')} :</b> attaque dès son arrivée. <b>Armure ${ico('armure')} :</b> absorbe entièrement le prochain dégât subi.</p>
  <p><b>Jour ${ico('jour')} / Nuit ${ico('nuit')} :</b> la phase change à chaque tour complet, pour les deux joueurs. Certaines cartes gagnent un bonus de jour (surtout les Humains) ou de nuit (surtout les Orcs) : les cartes en surbrillance dorée en profitent.</p>
  <p>Les dégâts restent sur les créatures. ${ico('coeur')} Cœur à 0 = défaite. Après ${CONFIG.MAX_TURNS_EACH} tours chacun, le plus de PV gagne.</p></details>`;
}

function deckHTML() {
  const cards = CARDS_OF[app.faction].slice().sort((a, b) => a.cost - b.cost || a.kind.localeCompare(b.kind));
  const ok = isValidDeck({ faction: app.faction, cards: app.deck });
  const rows = cards.map((c) => {
    const on = app.deck.includes(c.id);
    return `<div class="crow ${on ? 'on' : ''}" data-act="toggle" data-id="${c.id}">
      <div class="v">${c.cost}</div>${pic(c.id, 'thumb')}
      <div class="grow"><b>${esc(c.name)}</b> ${stat(c)}<div class="t">${esc(c.text || (c.kind === 'creature' ? 'Aucun effet.' : ''))}</div></div>
      <div class="chk">${on ? '✓' : ''}</div></div>`;
  }).join('');
  const avg = app.deck.length ? (app.deck.reduce((t, id) => t + CARD_BY_ID[id].cost, 0) / app.deck.length).toFixed(1) : '–';
  return `<div class="bar"><div class="row"><button class="round" data-act="menu">←</button><b class="grow">Deck ${FR[app.faction]}</b>
    <span class="pill ${app.deck.length === CONFIG.DECK_SIZE ? 'ok' : 'bad'}">${app.deck.length}/${CONFIG.DECK_SIZE}</span>
    <span class="pill">coût moy. ${avg}</span></div>
    <div class="row wrap" style="margin-top:6px"><button data-act="random">Aléatoire</button><button data-act="clear">Vider</button>
    <button class="primary grow" data-act="start" ${ok ? '' : 'disabled'}>Jouer</button></div></div>
    <div class="mute small" style="margin:6px 2px">Touche une carte pour l'ajouter ou la retirer. Le chiffre rond est le coût en Lueur ${ico('lueur')}. 1 exemplaire max de chaque carte.</div>${rows}`;
}

// ---------- rendu : partie ----------
function kwIcons(def: Card, armor: boolean) {
  return def.keywords.filter((k) => k !== 'armure').map((k) => KW_ICON[k]).join('') + (armor ? KW_ICON.armure : '');
}

/** Le joueur peut-il cibler cette créature avec la carte / l'attaque en cours ? */
function targetableCreature(g: GameState, side: Side, idx: number): boolean {
  if (g.active !== app.me || g.winner !== null) return false;
  if (g.phase === 'place' && app.selHand !== null) {
    const c = CARD_BY_ID[g.players[app.me].hand[app.selHand]];
    if (!c || c.kind !== 'spell' || c.target === 'none') return false;
    return side === (c.target === 'enemy' ? ((1 - app.me) as Side) : app.me);
  }
  if (g.phase === 'attack' && app.selAtt !== null && side !== app.me) return attackTargets(g).includes(idx);
  return false;
}

function creatureHTML(g: GameState, side: Side, idx: number, c: Creature) {
  const def = CARD_BY_ID[c.cardId];
  const s = statsOf(g, side, c);
  const left = s.hp - c.damage;
  const mine = side === app.me;
  const canAct = mine && g.active === app.me && g.phase === 'attack' && isReady(g, c, side);
  const tgt = targetableCreature(g, side, idx);
  const sleeping = !c.attacked && !isReady(g, c, side) && c.summonedTurn === g.turn;
  const boost = def.scaling.some((x) => (x.when.c === 'day' && isDay(g)) || (x.when.c === 'night' && !isDay(g)));
  const cls = ['cr', def.faction, app.fresh.has(c.uid) ? 'enter' : '', boost ? 'boost' : '', tgt ? 'tgt' : '', canAct ? 'ready' : '', mine && g.phase === 'attack' && c.attacked ? 'done' : '',
    mine && app.selAtt === idx ? 'sel' : ''].filter(Boolean).join(' ');
  const kw = kwIcons(def, c.armor) + (sleeping ? ico('sommeil', 'Pas encore prête') : '');
  return `<div class="${cls}" data-act="cr" data-side="${side}" data-idx="${idx}" data-uid="${c.uid}">
    ${cardFace(def.id, { compact: true, atk: s.atk, hp: left, dmg: c.damage > 0, kw })}</div>`;
}

function boardHTML(g: GameState, side: Side) {
  const p = g.players[side];
  const mine = side === app.me;
  const selCard = app.selHand !== null && mine && g.phase === 'place' && g.active === app.me ? CARD_BY_ID[p.hand[app.selHand]] : null;
  const insert = !!selCard && selCard.kind === 'creature' && p.board.length < CONFIG.BOARD_SIZE;
  const zone = (pos: number) => (insert ? `<div class="ins" data-act="pos" data-pos="${pos}"><span>+</span></div>` : '');
  let html = zone(0);
  p.board.forEach((c, i) => { html += creatureHTML(g, side, i, c) + zone(i + 1); });
  for (let i = p.board.length; i < CONFIG.BOARD_SIZE; i++) html += '<div class="slot"></div>';
  return `<div class="board ${mine ? 'me' : 'opp'} ${insert ? 'inserting' : ''}">${html}</div>`;
}

/** Tas de cartes : pioche (dos de cartes) ou défausse (faces visibles), empilés en désordre. */
function pileHTML(side: Side, kind: 'deck' | 'discard') {
  const g = app.g!;
  let html = '';
  if (kind === 'deck') {
    const n = g.players[side].deck.length;
    for (let i = 0; i < Math.min(n, 12); i++) {
      const s = side * 1000 + i * 7;
      html += `<img class="pc" src="art/dos_carte.webp" alt="" draggable="false" style="transform:translate(${(jitter(s + 1) * 6).toFixed(1)}px,${(-i * 1.3 + jitter(s + 2) * 3).toFixed(1)}px) rotate(${(jitter(s + 3) * 24).toFixed(1)}deg)">`;
    }
    return `<div class="pile deck" data-pile="deck-${side}" title="Pioche : ${n} cartes">${html || '<div class="pile-empty"></div>'}<span class="pn">${n}</span></div>`;
  }
  const ids = app.discard[side];
  const from = Math.max(0, ids.length - 9);
  ids.slice(from).forEach((id, j) => {
    const s = side * 5000 + (from + j) * 13;
    html += `<div class="pc face" style="transform:translate(${(jitter(s + 1) * 18).toFixed(1)}px,${(jitter(s + 2) * 12).toFixed(1)}px) rotate(${(jitter(s + 3) * 56).toFixed(1)}deg)">${cardFace(id, { compact: true })}</div>`;
  });
  return `<div class="pile discard" data-pile="discard-${side}" title="Défausse : ${ids.length} cartes">${html || '<div class="pile-empty">défausse</div>'}${ids.length ? `<span class="pn">${ids.length}</span>` : ''}</div>`;
}

/** Main de l'adversaire : éventail de dos de cartes. */
function oppHandHTML(n: number) {
  let html = '';
  for (let i = 0; i < n; i++) html += `<img class="ob" src="art/dos_carte.webp" alt="" draggable="false" style="transform:rotate(${((i - (n - 1) / 2) * 9).toFixed(1)}deg)">`;
  return `<div class="ohand" title="Main adverse : ${n} cartes">${html}</div>`;
}

function playerBarHTML(g: GameState, side: Side) {
  const p = g.players[side];
  const mine = side === app.me;
  const canHit = !mine && g.active === app.me && g.phase === 'attack' && app.selAtt !== null && attackTargets(g).includes('heart');
  const mana = ico('lueur').repeat(p.mana) + ico('lueur', '', 'off').repeat(Math.max(0, p.maxMana - p.mana));
  return `<div class="pbar ${mine ? 'me' : 'opp'} ${canHit ? 'tgt' : ''}" data-side="${side}" ${canHit ? 'data-act="heart"' : ''}>
    ${pileHTML(side, 'discard')}
    <div class="pmid">
      <div class="who">${mine ? 'Toi' : 'Adversaire'} <img class="emb-s" src="art/i_embleme_${mine ? app.faction : app.oppFaction}.webp" alt=""></div>
      <div class="heart ${p.heart <= 8 ? 'low' : ''}">${ico('coeur', 'Cœur', 'big')}<span>${Math.max(0, p.heart)}</span></div>
      <div class="mana">${mana || ico('lueur', '', 'off')}<span class="mute">${p.mana}/${p.maxMana}</span></div>
    </div>
    ${mine ? '' : oppHandHTML(p.hand.length)}
    ${pileHTML(side, 'deck')}</div>`;
}

function hint(g: GameState): string {
  if (g.winner !== null) return '';
  if (g.active !== app.me) return app.lastMsg || "Tour de l'adversaire…";
  if (g.phase === 'place') {
    if (app.selHand === null) return `Placement : choisis une carte (Lueur ${g.players[app.me].mana}).`;
    const c = CARD_BY_ID[g.players[app.me].hand[app.selHand]];
    if (c.kind === 'creature') return 'Touche + pour choisir sa position dans la rangée.';
    if (c.target === 'none') return 'Touche « Lancer le sort ».';
    return c.target === 'enemy' ? 'Touche une créature ennemie en surbrillance.' : 'Touche une de tes créatures en surbrillance.';
  }
  const ready = g.players[app.me].board.some((c) => isReady(g, c));
  if (app.selAtt === null) return ready ? 'Attaque : touche une de tes créatures prêtes (halo vert).' : 'Plus aucune créature prête. Termine ton tour.';
  const t = attackTargets(g);
  return t.includes('heart') ? 'Touche une cible : créature ennemie ou Cœur adverse.' : `Rempart ! Tu dois attaquer une créature ${ico('rempart')}.`;
}

function cardInfoHTML(id: string | null) {
  if (!id) return '<span class="mute">Touche une carte pour voir ses détails.</span>';
  const c = CARD_BY_ID[id];
  const tags = c.tags.length ? ` <span class="mute">(${c.tags.join(', ')})</span>` : '';
  const inv = c.collectible ? '' : ' <span class="pill">invoquée</span>';
  const kws = c.keywords.length ? `<div class="kwl">${c.keywords.map((k) => KW_ICON[k] + ' ' + KW_NAME[k]).join(' · ')}</div>` : '';
  return `<div class="big">${cardFace(c.id)}</div><div class="desc"><b>${esc(c.name)}</b>${tags}${inv}${kws}<div>${esc(c.text || (c.kind === 'creature' ? 'Aucun effet.' : ''))}</div></div>`;
}

function gameHTML() {
  const g = app.g!;
  const me = g.players[app.me];
  const myTurn = g.active === app.me && g.winner === null;
  const place = g.phase === 'place';
  const hand = me.hand.map((id, i) => {
    const c = CARD_BY_ID[id];
    const playable = myTurn && place && c.cost <= me.mana && (c.kind === 'spell' ? legalActions(g).some((a) => a.type === 'play' && me.hand[a.handIdx] === id) : me.board.length < CONFIG.BOARD_SIZE);
    return `<div class="hc ${c.faction} ${app.selHand === i ? 'sel' : ''} ${playable ? 'ok' : 'off'}" data-act="hand" data-i="${i}" style="--i:${i}">${cardFace(id)}</div>`;
  }).join('');
  const sel = app.selHand !== null ? CARD_BY_ID[me.hand[app.selHand]] : null;
  const actions = myTurn ? [
    place && sel && sel.kind === 'spell' && sel.target === 'none' ? '<button class="primary" data-act="cast">Lancer le sort</button>' : '',
    place && app.selHand !== null ? '<button data-act="cancel">Annuler</button>' : '',
    !place && app.selAtt !== null ? '<button data-act="cancel">Annuler</button>' : '',
    place ? '<button class="primary" data-act="endPlace">Fin du placement → Attaque</button>' : '<button class="primary" data-act="endTurn">Fin du tour</button>',
  ].join('') : '';
  let over = '';
  if (g.winner !== null) {
    const won = g.winner === app.me;
    const title = g.winner === 'draw' ? 'Égalité' : won ? 'Victoire !' : 'Défaite';
    over = `<div class="over"><div class="box"><h2>${title}</h2><div class="mute">${g.endReason === 'cœur' ? 'Cœur détruit' : g.endReason} · tour ${Math.ceil(g.turn / 2)}</div>
      <div class="row" style="margin-top:14px;justify-content:center"><button class="primary" data-act="again">Rejouer</button><button data-act="menu">Menu</button></div></div></div>`;
  }
  const opp = (1 - app.me) as Side;
  return `<div class="row top"><button class="round" data-act="menu">←</button><b class="grow">Tour ${Math.floor(g.turn / 2) + 1}/${CONFIG.MAX_TURNS_EACH}</b>
    <span class="phase ${isDay(g) ? 'day' : 'night'}">${isDay(g) ? ico('jour') + ' Jour' : ico('nuit') + ' Nuit'}</span>
    <span class="pill ${myTurn ? 'ok' : ''}">${myTurn ? (place ? 'Placement' : 'Attaque') : 'Adversaire'}</span></div>
    ${playerBarHTML(g, opp)}${boardHTML(g, opp)}
    <div class="mid"><span>${hint(g)}</span></div>
    ${boardHTML(g, app.me)}${playerBarHTML(g, app.me)}
    <div class="row wrap actions">${actions}</div>
    <div class="hand" style="--n:${me.hand.length}">${hand}</div>
    <div class="info">${cardInfoHTML(app.info)}</div>
    <details class="journal"><summary class="mute small">Journal</summary><div class="log">${app.log.slice(-60).map(esc).join('<br>')}</div></details>${over}`;
}

// ---------- animations ----------
interface Box { left: number; top: number; width: number }
const CARD_RATIO = 4 / 3;
const boxOf = (el: Element | null): DOMRect | null => (el ? el.getBoundingClientRect() : null);
/** Rectangle de carte (largeur w) centré sur un élément quelconque. */
const cardBoxAt = (r: DOMRect, w: number): Box => ({ left: r.left + r.width / 2 - w / 2, top: r.top + r.height / 2 - (w * CARD_RATIO) / 2, width: w });
const showcase = (): Box => { const w = Math.min(170, window.innerWidth * 0.44); return { left: window.innerWidth / 2 - w / 2, top: window.innerHeight * 0.42 - (w * CARD_RATIO) / 2, width: w }; };

function spawnFloat(el: Element | null, text: string, cls: string) {
  if (!el || reduced) return;
  const r = el.getBoundingClientRect();
  const d = document.createElement('div');
  d.className = 'float ' + cls;
  d.textContent = text;
  d.style.left = r.left + r.width / 2 + 'px';
  d.style.top = r.top + r.height / 3 + 'px';
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 1000);
}

/** Effet visuel (sprite fx_*) centré sur un rectangle. */
function fx(name: string, r: DOMRect | null, scale = 1.25, delay = 0) {
  if (!r || reduced) return;
  const s = Math.max(r.width, r.height * 0.8) * scale;
  const img = document.createElement('img');
  img.className = 'fx';
  img.src = `art/${name}.webp`;
  img.alt = '';
  Object.assign(img.style, { left: r.left + r.width / 2 - s / 2 + 'px', top: r.top + r.height / 2 - s / 2 + 'px', width: s + 'px', height: s + 'px', animationDelay: delay + 'ms' });
  document.body.appendChild(img);
  setTimeout(() => img.remove(), 900 + delay);
}

function shake(px = 4) {
  if (reduced) return;
  root.animate([{ transform: 'none' }, { transform: `translate(${px}px,${-px / 2}px)` }, { transform: `translate(${-px}px,${px / 2}px)` }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
}

/** Carte volante (recto / verso) posée au-dessus de la page. */
function flyer(frontHTML: string, faceDown: boolean, at: Box): HTMLElement {
  const d = document.createElement('div');
  d.className = 'fly';
  d.innerHTML = `<div class="flip ${faceDown ? 'down' : ''}"><div class="face front">${frontHTML}</div><div class="face rear"><img src="art/dos_carte.webp" alt=""></div></div>`;
  Object.assign(d.style, { left: at.left + 'px', top: at.top + 'px', width: at.width + 'px' });
  document.body.appendChild(d);
  return d;
}

async function glide(el: HTMLElement, to: Box, ms: number, rot = 0, opacity = 1) {
  const from = { left: el.style.left, top: el.style.top, width: el.style.width, transform: el.style.transform || 'rotate(0deg)', opacity: el.style.opacity || '1' };
  const end = { left: to.left + 'px', top: to.top + 'px', width: to.width + 'px', transform: `rotate(${rot}deg)`, opacity: String(opacity) };
  const a = el.animate([from, end], { duration: ms, easing: 'cubic-bezier(.25,.8,.25,1)', fill: 'forwards' });
  await a.finished;
  Object.assign(el.style, end);
  a.cancel();
}

async function flipUp(el: HTMLElement) {
  el.querySelector('.flip')?.classList.remove('down');
  await sleep(380);
}

/** Remplace les tas de cartes sans tout redessiner (après une carte arrivée en défausse). */
function refreshPiles() {
  if (!app.g) return;
  root.querySelectorAll<HTMLElement>('[data-pile]').forEach((el) => {
    const [kind, s] = el.dataset.pile!.split('-');
    el.outerHTML = pileHTML(Number(s) as Side, kind as 'deck' | 'discard');
  });
}

/** Envoie une carte (déjà volante ou recréée à `from`) sur la défausse de `side`. */
async function toDiscard(side: Side, cardId: string, fly: HTMLElement | null, from?: DOMRect) {
  const target = boxOf(root.querySelector(`[data-pile="discard-${side}"]`));
  if (!reduced && target && (fly || from)) {
    const el = fly ?? flyer(cardFace(cardId, { compact: true }), false, { left: from!.left, top: from!.top, width: from!.width });
    await glide(el, cardBoxAt(target, target.width * 0.78), 380, jitter(app.discard[side].length * 31 + side) * 56, 0.95);
    el.remove();
  } else fly?.remove();
  app.discard[side].push(cardId);
  refreshPiles();
}

/** Pioche : chaque nouvelle carte part du tas, se retourne (côté joueur) et rejoint la main. */
async function animateDraws(side: Side, from: number, to: number) {
  const deck = boxOf(root.querySelector(`[data-pile="deck-${side}"]`));
  if (!deck || reduced) return;
  const jobs: Promise<void>[] = [];
  for (let k = from; k < to; k++) {
    const delay = (k - from) * 150;
    if (side === app.me) {
      const slot = root.querySelector<HTMLElement>(`.hc[data-i="${k}"]`);
      const r = boxOf(slot);
      if (!slot || !r) continue;
      slot.style.visibility = 'hidden';
      jobs.push((async () => {
        await sleep(delay);
        const f = flyer(cardFace(app.g!.players[side].hand[k]), true, cardBoxAt(deck, deck.width));
        await glide(f, { left: r.left, top: r.top - 30, width: r.width }, 420);
        await flipUp(f);
        slot.style.visibility = '';
        f.remove();
      })());
    } else {
      const hand = boxOf(root.querySelector('.ohand'));
      if (!hand) continue;
      jobs.push((async () => {
        await sleep(delay);
        const f = flyer('', true, cardBoxAt(deck, deck.width));
        await glide(f, cardBoxAt(hand, 26), 420, jitter(k) * 30, 0.6);
        f.remove();
      })());
    }
  }
  await Promise.all(jobs);
}

/** Effets d'une carte jouée, calculés avant l'action (les cibles peuvent mourir). */
function playFx(side: Side, card: Card, target?: { idx: number }): [string, DOMRect | null][] {
  const foe = (1 - side) as Side;
  const out: [string, DOMRect | null][] = [];
  const crs = (s: Side) => [...root.querySelectorAll(`.cr[data-side="${s}"]`)].map(boxOf);
  const tgt = target ? boxOf(root.querySelector(`.cr[data-side="${card.target === 'enemy' ? foe : side}"][data-idx="${target.idx}"]`)) : null;
  const heart = (s: Side) => boxOf(root.querySelector(`.pbar[data-side="${s}"] .heart`));
  for (const e of card.onPlay) {
    switch (e.t) {
      case 'hitTarget': out.push(['fx_entaille', tgt]); break;
      case 'killTargetIfHpLE': out.push([card.faction === 'humains' ? 'fx_lumiere' : 'fx_poison', tgt]); break;
      case 'buffTarget': out.push(['fx_renfort', tgt]); break;
      case 'healTarget': out.push(['fx_soin', tgt]); break;
      case 'armorTarget': out.push(['fx_armure', tgt]); break;
      case 'buffAllies': crs(side).forEach((r) => out.push(['fx_renfort', r])); break;
      case 'hitAllEnemies': crs(foe).forEach((r) => out.push(['fx_explosion', r])); break;
      case 'hurtHeart': out.push(['fx_explosion', heart(foe)]); break;
      case 'healHeart': out.push(['fx_soin', heart(side)]); break;
      default: break;
    }
  }
  return out;
}

/** Bannière temporaire. `html` : texte fixe du jeu (icônes comprises), jamais de saisie utilisateur. */
function toast(html: string) {
  if (reduced) return;
  const d = document.createElement('div');
  d.className = 'toast';
  d.innerHTML = `<span>${html}</span>`;
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 1600);
}

/** Redessine l'écran et anime ce qui a changé depuis le rendu précédent. La promesse se résout à la fin des animations. */
function render(): Promise<void> {
  const y = window.scrollY;
  const g = app.g;
  const inGame = app.screen === 'game' && !!g;

  // avant : position des créatures affichées (elles partiront vers la défausse si elles meurent)
  const old = new Map<number, DOMRect>();
  if (inGame) root.querySelectorAll<HTMLElement>('.cr[data-uid]').forEach((el) => old.set(Number(el.dataset.uid), el.getBoundingClientRect()));

  // état actuel
  const cur = new Map<number, Snap>();
  if (inGame) g!.players.forEach((p, side) => p.board.forEach((c) => {
    const s = statsOf(g!, side as Side, c);
    cur.set(c.uid, { side: side as Side, cardId: c.cardId, atk: s.atk, max: s.hp, left: s.hp - c.damage, armor: c.armor });
  }));
  app.fresh = new Set([...cur.keys()].filter((u) => !app.seen.has(u)));

  root.innerHTML = app.screen === 'menu' ? menuHTML() : app.screen === 'deck' ? deckHTML() : gameHTML();
  document.body.className = inGame ? (isDay(g!) ? 'day' : 'night') : 'menu';
  window.scrollTo(0, y);
  if (!inGame) { app.prev = new Map(); app.prevHeart = null; app.prevDay = null; app.prevHand = [0, 0]; return Promise.resolve(); }

  const jobs: Promise<void>[] = [];
  const day = isDay(g!);
  const phaseFlipped = app.prevDay !== null && app.prevDay !== day;
  if (phaseFlipped) root.querySelector('.phase')?.classList.add('flip');

  // créatures mortes : impact puis envol vers la défausse
  for (const [uid, snap] of app.prev) {
    if (cur.has(uid)) continue;
    const r = old.get(uid);
    if (!r || reduced) { app.discard[snap.side].push(snap.cardId); continue; }
    fx('fx_impact', r, 1.1);
    const f = flyer(cardFace(snap.cardId, { compact: true, atk: snap.atk, hp: 0, dmg: true }), false, { left: r.left, top: r.top, width: r.width });
    f.classList.add('dying');
    jobs.push(sleep(420).then(() => toDiscard(snap.side, snap.cardId, f)));
  }
  if (reduced) refreshPiles();

  // dégâts, soins, renforts, armure
  for (const [uid, s] of cur) {
    const before = app.prev.get(uid);
    if (!before) continue;
    const el = root.querySelector<HTMLElement>(`.cr[data-uid="${uid}"]`);
    const r = boxOf(el);
    if (s.left < before.left) {
      spawnFloat(el, String(s.left - before.left), 'dmg');
      el?.classList.add('hit');
      fx(app.hitFx, r, 1.05);
    } else if (s.left > before.left && s.max === before.max) {
      spawnFloat(el, '+' + (s.left - before.left), 'heal');
      fx('fx_soin', r);
    }
    if (!phaseFlipped && (s.atk > before.atk || s.max > before.max)) { fx('fx_renfort', r, 1.1, 80); el?.classList.add('buffed'); }
    if (s.armor && !before.armor) fx('fx_armure', r, 1.05);
  }
  app.hitFx = 'fx_impact';

  // Cœurs
  const hearts: [number, number] = [g!.players[0].heart, g!.players[1].heart];
  if (app.prevHeart) {
    ([0, 1] as Side[]).forEach((s) => {
      const d = hearts[s] - app.prevHeart![s];
      if (d === 0) return;
      const el = root.querySelector<HTMLElement>(`.pbar[data-side="${s}"] .heart`);
      spawnFloat(el, (d > 0 ? '+' : '') + d, d > 0 ? 'heal' : 'dmg');
      if (d < 0) { el?.classList.add('hit'); fx('fx_explosion', boxOf(el), 1.6); shake(d <= -4 ? 6 : 3); } else fx('fx_soin', boxOf(el), 1.6);
    });
  }

  // pioches
  ([0, 1] as Side[]).forEach((s) => {
    const n = g!.players[s].hand.length;
    if (n > app.prevHand[s]) jobs.push(animateDraws(s, app.prevHand[s], n));
  });

  cur.forEach((_, u) => app.seen.add(u));
  app.prev = cur;
  app.prevHeart = hearts;
  app.prevHand = [g!.players[0].hand.length, g!.players[1].hand.length];
  app.prevDay = day;
  return Promise.all(jobs).then(() => undefined);
}

// ---------- déroulement de la partie ----------
const who = (msg: string) => msg.replace(/J([12])/g, (_, n) => (Number(n) - 1 === app.me ? 'Toi' : 'Adv.'));

/** Applique une action, journalise ce qui s'est passé, retourne le texte produit. */
function step(action: Action): string {
  const g = app.g!;
  const lines: string[] = [];
  setLogger((m) => lines.push(who(m)));
  applyAction(g, action);
  setLogger(null);
  if (action.type === 'endTurn' && g.winner === null) lines.push(g.active === app.me ? '— À toi de jouer —' : "— Tour de l'adversaire —");
  app.log.push(...lines);
  app.selHand = null;
  app.selAtt = null;
  return lines.filter((l) => !l.startsWith('—')).join(' · ');
}

let busy = false;
let botRunning = false;

/** Carte jouée : elle part de la main (ou de la main adverse, face cachée), se montre au centre, puis va sur le plateau ou agit et file en défausse. */
async function performPlay(action: Extract<Action, { type: 'play' }>, isBot: boolean) {
  const g = app.g!;
  const side = g.active;
  const mine = side === app.me;
  const id = g.players[side].hand[action.handIdx];
  const card = CARD_BY_ID[id];
  const boardBefore = g.players[side].board.length;
  let f: HTMLElement | null = null;
  let effects: [string, DOMRect | null][] = [];
  if (!reduced) {
    const src = mine ? root.querySelector<HTMLElement>(`.hc[data-i="${action.handIdx}"]`) : root.querySelector<HTMLElement>('.ohand');
    const r = boxOf(src);
    if (r) {
      if (mine) src!.style.visibility = 'hidden';
      f = flyer(cardFace(id), !mine, mine ? { left: r.left, top: r.top, width: r.width } : cardBoxAt(r, 30));
      await glide(f, showcase(), 340);
      if (!mine) await flipUp(f);
      await sleep(mine ? 160 : 650);
    }
    if (card.kind === 'spell') effects = playFx(side, card, action.target);
  }
  const msg = step(action);
  app.lastMsg = isBot ? msg || app.lastMsg : '';

  if (card.kind === 'creature') {
    const done = render();
    const idx = Math.min(action.pos, boardBefore);
    const dest = root.querySelector<HTMLElement>(`.cr[data-side="${side}"][data-idx="${idx}"]`);
    if (f && dest) {
      dest.style.visibility = 'hidden';
      const r = dest.getBoundingClientRect();
      await glide(f, { left: r.left, top: r.top - 6, width: r.width }, 300);
      f.remove();
      dest.style.visibility = '';
      dest.classList.remove('enter');
      dest.classList.add('slam');
      fx('fx_poussiere', new DOMRect(r.left, r.bottom - r.height * 0.35, r.width, r.height * 0.5), 1.5);
      shake(3);
      // effets d'entrée visibles (dégâts de zone, Cœur) une fois la carte posée
      for (const [n, rr] of playFx(side, card).filter(([n]) => n !== 'fx_renfort')) fx(n, rr, 1.2, 120);
    } else f?.remove();
    await done;
  } else {
    const done = render();
    for (const [n, r] of effects) fx(n, r, 1.3);
    await sleep(f ? 550 : 0);
    await Promise.all([done, toDiscard(side, id, f)]);
  }
}

/** Joue une action (avec l'élan d'attaque si c'est une attaque), met à jour l'écran et annonce les changements de tour. */
async function perform(action: Action, isBot: boolean) {
  const g = app.g!;
  const side = g.active;
  if (action.type === 'play') { await performPlay(action, isBot); return; }
  if (action.type === 'attack') {
    const attacker = g.players[side].board[action.attacker];
    app.hitFx = attacker && CARD_BY_ID[attacker.cardId].keywords.includes('venin') ? 'fx_poison' : 'fx_entaille';
    if (!reduced) {
      const att = root.querySelector<HTMLElement>(`.cr[data-side="${side}"][data-idx="${action.attacker}"]`);
      const tgt = action.target === 'heart'
        ? root.querySelector<HTMLElement>(`.pbar[data-side="${1 - side}"] .heart`)
        : root.querySelector<HTMLElement>(`.cr[data-side="${1 - side}"][data-idx="${action.target}"]`);
      if (att && tgt) {
        const a = att.getBoundingClientRect(), t = tgt.getBoundingClientRect();
        att.style.setProperty('--dx', `${(t.left + t.width / 2 - (a.left + a.width / 2)) * 0.75}px`);
        att.style.setProperty('--dy', `${(t.top + t.height / 2 - (a.top + a.height / 2)) * 0.75}px`);
        att.classList.add('lunge');
        await sleep(200);
      }
    }
  }
  const msg = step(action);
  app.lastMsg = isBot ? msg || app.lastMsg : '';
  const done = render();
  if (action.type === 'endTurn' && g.winner === null) {
    toast(`${isDay(g) ? ico('jour') + ' Jour' : ico('nuit') + ' Nuit'} · ${g.active === app.me ? 'À toi de jouer !' : "Tour de l'adversaire"}`);
  }
  await done;
}

async function botLoop() {
  const g = app.g!;
  if (botRunning) return;
  botRunning = true;
  try {
    while (app.g === g && app.screen === 'game' && g.winner === null && g.active !== app.me) {
      const a = lookaheadAgent(g, app.rng);
      await sleep(a.type === 'endPlace' || a.type === 'endTurn' ? 350 : 600);
      if (app.g !== g || app.screen !== 'game') break;
      busy = true;
      await perform(a, true);
      busy = false;
    }
  } finally {
    busy = false;
    botRunning = false;
  }
}

function play(action: Action) {
  if (busy) return;
  busy = true;
  void perform(action, false).then(() => {
    busy = false;
    void botLoop();
  });
}

function startGame() {
  app.oppFaction = app.faction === 'humains' ? 'orcs' : 'humains';
  const oppDeck = randomDeck(app.oppFaction, app.rng).cards;
  app.me = app.rng() < 0.5 ? 0 : 1;
  app.g = newGame(app.me === 0 ? app.deck : oppDeck, app.me === 0 ? oppDeck : app.deck, app.rng);
  app.log = [app.me === 0 ? 'Tu commences.' : "L'adversaire commence."];
  app.selHand = null;
  app.selAtt = null;
  app.info = null;
  app.lastMsg = '';
  app.seen = new Set();
  app.prev = new Map();
  app.prevHeart = null;
  app.prevHand = [0, 0];      // la main de départ est distribuée depuis la pioche
  app.prevDay = null;
  app.discard = [[], []];
  app.screen = 'game';
  busy = true;
  const dealt = render();
  toast(`${ico('jour')} Jour · ${app.me === 0 ? 'Tu commences !' : "L'adversaire commence"}`);
  void dealt.then(() => { busy = false; void botLoop(); });
}

// ---------- interactions ----------
root.addEventListener('click', (ev) => {
  const el = (ev.target as HTMLElement).closest('[data-act]') as HTMLElement | null;
  if (!el || busy) return;
  const d = el.dataset;
  const g = app.g;
  switch (d.act) {
    case 'faction':
      app.faction = d.f as Faction;
      app.deck = loadDeck(app.faction);
      if (!isValidDeck({ faction: app.faction, cards: app.deck })) app.deck = randomDeck(app.faction, app.rng).cards;
      app.screen = 'deck';
      break;
    case 'toggle': {
      const id = d.id!;
      app.deck = app.deck.includes(id) ? app.deck.filter((x) => x !== id) : [...app.deck, id];
      saveDeck();
      break;
    }
    case 'random': app.deck = randomDeck(app.faction, app.rng).cards; saveDeck(); break;
    case 'clear': app.deck = []; saveDeck(); break;
    case 'start': case 'again': startGame(); return;
    case 'menu': app.screen = 'menu'; app.g = null; break;
    case 'hand': {
      if (!g) return;
      const i = Number(d.i);
      const c = CARD_BY_ID[g.players[app.me].hand[i]];
      app.info = c.id;
      const can = g.active === app.me && g.winner === null && g.phase === 'place' && c.cost <= g.players[app.me].mana;
      app.selAtt = null;
      app.selHand = can ? (app.selHand === i ? null : i) : null;
      break;
    }
    case 'cancel': app.selHand = null; app.selAtt = null; break;
    case 'pos':
      if (!g || app.selHand === null) return;
      play({ type: 'play', handIdx: app.selHand, pos: Number(d.pos) });
      return;
    case 'cast':
      if (!g || app.selHand === null) return;
      play({ type: 'play', handIdx: app.selHand, pos: 0 });
      return;
    case 'endPlace': play({ type: 'endPlace' }); return;
    case 'endTurn': play({ type: 'endTurn' }); return;
    case 'heart':
      if (!g || app.selAtt === null) return;
      play({ type: 'attack', attacker: app.selAtt, target: 'heart' });
      return;
    case 'cr': {
      if (!g) return;
      const side = Number(d.side) as Side, idx = Number(d.idx);
      const c = g.players[side].board[idx];
      if (c) app.info = c.cardId;
      if (g.active === app.me && g.winner === null) {
        if (g.phase === 'place' && app.selHand !== null && targetableCreature(g, side, idx)) {
          play({ type: 'play', handIdx: app.selHand, pos: 0, target: { idx } });
          return;
        }
        if (g.phase === 'attack') {
          if (side === app.me && c && isReady(g, c)) app.selAtt = app.selAtt === idx ? null : idx;
          else if (side !== app.me && app.selAtt !== null && targetableCreature(g, side, idx)) {
            play({ type: 'attack', attacker: app.selAtt, target: idx });
            return;
          }
        }
      }
      break;
    }
  }
  void render();
});

void render();
