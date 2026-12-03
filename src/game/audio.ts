// Son du jeu : enregistrements libres (CC0, voir art/son/CREDITS.md), servis depuis art/son/.
//   sfx(nom)            — bruitage court (WAV décodés en Web Audio, quelques variantes tirées au hasard)
//   music.play(piste)   — musique en flux (élément <audio>), fondu enchaîné : menu, bataille (2 morceaux en alternance), victoire
// Le navigateur n'autorise le son qu'après un premier geste : unlockAudio() est branché sur chaque toucher.

import { scheduleSync } from './account.ts';

const BASE = 'art/son/';
const KEY = 'crepuscule.son';
let enabled = (() => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } })();
export const soundOn = () => enabled;
/** Relit la préférence (après chargement de la sauvegarde d'un compte). */
export function reloadSoundPref() { try { enabled = localStorage.getItem(KEY) !== 'off'; } catch { /* ignoré */ } }

// ---------- bruitages ----------

const NAMES = ['click', 'nope', 'card', 'draw', 'place', 'turn', 'swing', 'swing2', 'hit', 'hit2', 'hit3', 'poison', 'heart', 'death',
  'heal', 'bless', 'buff', 'chime', 'armor', 'rage', 'lose', 'gong', 'pack', 'arrow', 'arrow2', 'magic', 'magic2'];
/** Variantes : un nom joue l'une de ses prises au hasard (moins répétitif). */
/** Sons de révélation (CC0, OpenGameArt : voir art/son/CREDITS.md), en mp3. */
const MP3 = ['fanfare_legendaire', 'eclat_rare'];
const VARIANTS: Record<string, string[]> = { n1: ['chime'], n2: ['chime'], n3: ['chime'], n4: ['chime'], n5: ['chime'], n6: ['chime'], boom: ['gong'], halo: ['bless'], eclat: ['magic'], hover: ['draw'], press: ['click'], swing: ['swing', 'swing2'], hit: ['hit', 'hit2', 'hit3'], arrow: ['arrow', 'arrow2'], magic: ['magic', 'magic2'] };
/** Volume de chaque bruitage (les prises sont normalisées). */
const VOL: Record<string, number> = { fanfare_legendaire: 0.8, eclat_rare: 0.7, n1: 0.5, n2: 0.5, n3: 0.5, n4: 0.55, n5: 0.55, n6: 0.6, boom: 0.75, halo: 0.6, eclat: 0.5, hover: 0.12, press: 0.16, click: 0.4, nope: 0.4, card: 0.55, draw: 0.5, place: 0.7, turn: 0.45, swing: 0.5, hit: 0.6, poison: 0.55,
  heart: 0.8, death: 0.5, pack: 0.7, arrow: 0.75, magic: 0.55, heal: 0.5, bless: 0.65, buff: 0.4, chime: 0.4, armor: 0.35, rage: 0.75, lose: 0.6, gong: 0.55 };

/** Hauteur fixée (1 = d'origine) : la cloche d'événement, jouée plus grave, sonne comme un gong. */
const RATE: Record<string, number> = { fanfare_legendaire: 1, eclat_rare: 1, n1: 1, n2: 1.25, n3: 1.5, n4: 2, n5: 2.5, n6: 3, boom: 0.42, halo: 0.9, eclat: 1.1, gong: 0.55, hover: 1.5, press: 1.7, click: 1.2 };

let ctx: AudioContext | null = null;
let bus: GainNode;
const raw: Record<string, Promise<ArrayBuffer>> = {};
const buffers: Record<string, AudioBuffer> = {};

// téléchargement dès le chargement de la page (léger : ~670 Ko), décodage une fois le contexte créé
if (typeof window !== 'undefined') for (const n of [...NAMES, ...MP3]) raw[n] = fetch(`${BASE}${n}.${MP3.includes(n) ? 'mp3' : 'wav'}`).then((r) => r.arrayBuffer()).catch(() => new ArrayBuffer(0));

function initCtx() {
  if (ctx) return;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  bus = ctx.createGain();
  bus.gain.value = enabled ? 0.9 : 0;
  bus.connect(ctx.destination);
  for (const n of [...NAMES, ...MP3]) void raw[n].then((b) => (b.byteLength ? ctx!.decodeAudioData(b.slice(0)) : null)).then((buf) => { if (buf) buffers[n] = buf; }).catch(() => undefined);
}

const last: Record<string, number> = {};
const IMPACTS = ['hit', 'arrow', 'magic', 'heart'];
export function sfx(name: string, delay = 0) {
  if (!enabled || !ctx || ctx.state !== 'running') return;
  const takes = VARIANTS[name] ?? [name];
  const take = takes[Math.floor(Math.random() * takes.length)];
  const buf = buffers[take];
  if (!buf) return;
  const now = ctx.currentTime;
  if (!delay && last[name] !== undefined && now - last[name] < 0.06) return;   // pas de doublons empilés
  // un seul son d'impact à la fois : le choc d'épée de l'effet de dégâts ne recouvre pas la flèche ou le sort
  if (!delay && IMPACTS.includes(name) && IMPACTS.some((k) => last[k] !== undefined && now - last[k] < 0.15)) return;
  last[name] = now;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = RATE[name] ?? 0.94 + Math.random() * 0.12;   // légère variation de hauteur (sauf hauteur fixée)
  const g = ctx.createGain();
  g.gain.value = VOL[name] ?? 0.5;
  src.connect(g).connect(bus);
  src.start(now + delay);
}

/** Bruitage associé à une image d'effet (voir ui.fx). */
export const FX_SOUND: Record<string, string> = {
  fx_entaille: 'hit', fx_poison: 'poison', fx_explosion: 'heart', fx_soin: 'heal', fx_renfort: 'buff',
  fx_armure: 'armor', fx_lumiere: 'chime', fx_poussiere: 'place', fx_impact: 'death',
};

// ---------- musique ----------

type Track = 'menu' | 'battle' | 'victory' | 'defeat';
/** Plusieurs morceaux par ambiance : enchaînés dans un ordre mélangé, sans répéter le même deux fois de suite. */
const FILES: Record<Track, string[]> = {
  // menus : morceaux doux (marché, taverne, campagne) ; bataille : orchestre rythmé, percussions, chœurs
  menu: ['musique_menu', 'musique_menu2', 'musique_menu3', 'musique_menu4', 'musique_menu5', 'musique_menu6', 'musique_menu7', 'musique_menu8', 'musique_menu9', 'musique_menu10'],
  battle: ['musique_bataille', 'musique_bataille2', 'musique_bataille4', 'musique_bataille5', 'musique_bataille6', 'musique_bataille7', 'musique_bataille8'],
  victory: ['musique_victoire'],
  defeat: ['musique_defaite'],
};
const shuffled = (l: string[]) => l.map((x) => [Math.random(), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
let order: string[] = [];
const MUSIC_VOL = 0.4;
let wanted: Track | null = null;
let el: HTMLAudioElement | null = null;
let idx = 0;

function fade(a: HTMLAudioElement, to: number, ms: number, done?: () => void) {
  const from = a.volume, t0 = performance.now();
  const step = () => {
    const k = Math.min(1, (performance.now() - t0) / ms);
    a.volume = Math.max(0, Math.min(1, from + (to - from) * k));
    if (k < 1) requestAnimationFrame(step); else done?.();
  };
  requestAnimationFrame(step);
}

function startTrack() {
  if (!wanted || !enabled) return;
  const list = order.length ? order : FILES[wanted];
  const a = new Audio(`${BASE}${list[idx % list.length]}.mp3`);
  a.preload = 'auto';
  a.loop = list.length === 1 && wanted !== 'victory' && wanted !== 'defeat';
  a.volume = 0;
  a.onended = () => { if (el === a && wanted !== 'victory' && wanted !== 'defeat') { idx++; el = null; startTrack(); } };
  el = a;
  void a.play().then(() => fade(a, MUSIC_VOL, 1500)).catch(() => { /* pas encore de geste : réessayé au prochain toucher */ });
}

function stopCurrent(ms = 900) {
  const a = el;
  el = null;
  if (a) fade(a, 0, ms, () => a.pause());
}

export const music = {
  play(t: Track) {
    if (wanted === t && el) return;
    wanted = t; idx = 0; order = shuffled(FILES[t]);
    stopCurrent();
    startTrack();
  },
  stop() { wanted = null; stopCurrent(); },
  /** Compatibilité : la musique enregistrée ne change pas entre le jour et la nuit. */
  setNight(_night: boolean) { /* rien */ },
};

/** À appeler sur un geste de l'utilisateur : crée / réveille le contexte audio et relance la musique bloquée. */
export function unlockAudio() {
  initCtx();
  if (ctx && ctx.state === 'suspended') void ctx.resume();
  if (enabled && wanted && (!el || el.paused)) { if (el) { void el.play().then(() => fade(el!, MUSIC_VOL, 1200)).catch(() => undefined); } else startTrack(); }
}

export function toggleSound(): boolean {
  enabled = !enabled;
  try { localStorage.setItem(KEY, enabled ? 'on' : 'off'); } catch { /* ignoré */ }
  scheduleSync();
  initCtx();
  if (ctx) bus.gain.setTargetAtTime(enabled ? 0.9 : 0, ctx.currentTime, 0.05);
  if (enabled) unlockAudio(); else stopCurrent(300);
  return enabled;
}

// Écran éteint, app réduite ou onglet caché : on coupe la musique et les bruitages ; au retour, on reprend.
if (typeof document !== 'undefined') {
  const onHide = () => {
    if (document.hidden) {
      el?.pause();
      if (ctx && ctx.state === 'running') void ctx.suspend();
    } else {
      if (ctx && ctx.state === 'suspended') void ctx.resume();
      if (enabled && wanted) { if (el) void el.play().catch(() => undefined); else startTrack(); }
    }
  };
  document.addEventListener('visibilitychange', onHide);
  window.addEventListener('pagehide', () => { el?.pause(); if (ctx && ctx.state === 'running') void ctx.suspend(); });
}

/** Révélation d'une carte de pack : sort magique (rare), fanfare de trompettes (légendaire). */
export function revealSound(rarity: 'commune' | 'rare' | 'legendaire') {
  if (rarity === 'commune') { sfx('place'); return; }
  if (rarity === 'rare') { sfx('eclat_rare'); return; }
  sfx('eclat_rare'); sfx('fanfare_legendaire', 0.12);
}
