// Son du jeu : enregistrements libres (CC0, voir art/son/CREDITS.md), servis depuis art/son/.
//   sfx(nom)            — bruitage court (WAV décodés en Web Audio, quelques variantes tirées au hasard)
//   music.play(piste)   — musique en flux (élément <audio>), fondu enchaîné : menu, bataille (2 morceaux en alternance), victoire
// Le navigateur n'autorise le son qu'après un premier geste : unlockAudio() est branché sur chaque toucher.

import { scheduleSync } from './account.ts';

const BASE = 'art/son/';
/** Numéro de version du site : un son modifié n'est jamais resservi depuis le cache. */
const VQ = typeof window !== 'undefined' && (window as unknown as { CREP_V?: string }).CREP_V ? `?v=${(window as unknown as { CREP_V: string }).CREP_V}` : '';
const KEY = 'crepuscule.son';
/** Son : 'on' (tout), 'sfx' (bruitages seuls, musique coupée), 'off' (rien). */
export type SoundMode = 'on' | 'sfx' | 'off';
const readMode = (): SoundMode => { try { const v = localStorage.getItem(KEY); return v === 'off' || v === 'sfx' ? v : 'on'; } catch { return 'on'; } };
let mode: SoundMode = readMode();
let enabled = mode !== 'off', musicEnabled = mode === 'on';   // bruitages / musique
export const soundOn = () => enabled;
export const soundMode = () => mode;
/** Relit la préférence (après chargement de la sauvegarde d'un compte). */
export function reloadSoundPref() { mode = readMode(); enabled = mode !== 'off'; musicEnabled = mode === 'on'; }

// ---------- bruitages ----------

const NAMES = ['click', 'tic', 'nope', 'card', 'draw', 'place', 'turn', 'swing', 'swing2', 'hit', 'hit2', 'hit3', 'poison', 'heart', 'death',
  'heal', 'bless', 'buff', 'chime', 'armor', 'rage', 'lose', 'huee', 'dechirure', 'gemme', 'gemmes', 'splat', 'applaudissements', 'pack', 'arrow', 'arrow_sec', 'arrow_h1', 'arrow_h2', 'arrow_h3', 'arrow_h4', 'arrow_m1', 'arrow_m2', 'arrow_m3', 'nuit', 'magic', 'magic2',
  'page', 'page2', 'page3', 'astre',   // page tournée (narration), carillon à vent (passage Jour / Nuit)
  // un son par événement (enregistrements CC0, voir art/son/CREDITS.md)
  'death2', 'death3', 'thud', 'canon', 'poing', 'medaille', 'glace',
  'evt_brouillard', 'evt_cieux', 'evt_brulee', 'evt_aube', 'evt_marche', 'evt_convoi', 'evt_charge', 'evt_eclipse'];
/** Variantes : un nom joue l'une de ses prises au hasard (moins répétitif). */
/** Sons de révélation (CC0, OpenGameArt : voir art/son/CREDITS.md), en mp3. */
const MP3 = ['fanfare_legendaire', 'eclat_rare'];
const VARIANTS: Record<string, string[]> = { n1: ['chime'], n2: ['chime'], n3: ['chime'], n4: ['chime'], n5: ['chime'], n6: ['chime'], halo: ['bless'], eclat: ['magic'], hover: ['tic'], hover_carte: ['draw'], press: ['click'], swing: ['swing', 'swing2'], hit: ['hit', 'hit2', 'hit3'], arrow: ['arrow', 'arrow_h1', 'arrow_h2', 'arrow_h3', 'arrow_h4'], arrow_humain: ['arrow', 'arrow_h1', 'arrow_h2', 'arrow_h3', 'arrow_h4'], arrow_monstre: ['arrow_m1', 'arrow_m2', 'arrow_m3'], arrow_coeur: ['heart'], death: ['death', 'death2', 'death3'], magic: ['magic', 'magic2'], page: ['page', 'page2', 'page3'], astre_nuit: ['nuit'],
  evt_e_brouillard: ['evt_brouillard'], evt_e_pluie_fleches: ['evt_cieux'], evt_e_terre_brulee: ['evt_brulee'], evt_e_aube: ['evt_aube'],
  evt_e_marche_noir: ['evt_marche'], evt_e_convoi: ['evt_convoi'], evt_e_charge: ['evt_charge'], evt_e_eclipse: ['evt_eclipse'] };
/** Volume des bruitages. Tous les fichiers sont nivelés à la même sonie (−16 LUFS en pointe, voir art/son/CREDITS.md) :
 *  un seul volume, discret (ce sont des bruits de jeu, pas de quoi couvrir la musique). Seuls le survol et l'appui,
 *  très fréquents, sont plus bas. */
const SFX_VOL = 0.32;
// sons courts d'interface (sélection, clic) : leur attaque sèche sonne plus fort que leur loudness mesurée, on les baisse
const VOL: Record<string, number> = { hover: 0.1, hover_carte: 0.1, press: 0.15, card: 0.2, click: 0.2, nope: 0.25 };

/** Hauteur fixée (1 = d'origine). */
const RATE: Record<string, number> = { huee: 1, dechirure: 1, applaudissements: 1, astre: 1, evt_e_brouillard: 1, evt_e_pluie_fleches: 1, evt_e_terre_brulee: 1, evt_e_aube: 1, evt_e_marche_noir: 1, evt_e_convoi: 1, evt_e_charge: 1, evt_e_eclipse: 1, astre_nuit: 1, fanfare_legendaire: 1, eclat_rare: 1, n1: 1, n2: 1.25, n3: 1.5, n4: 2, n5: 2.5, n6: 3, halo: 0.9, eclat: 1.1, hover: 1.5, press: 1.7, click: 1.2 };

let ctx: AudioContext | null = null;
let bus: GainNode;
const raw: Record<string, Promise<ArrayBuffer>> = {};
const buffers: Record<string, AudioBuffer> = {};

// téléchargement dès le chargement de la page (léger : ~1 Mo), décodage aussitôt (contexte créé au chargement, voir plus bas)
if (typeof window !== 'undefined') for (const n of [...NAMES, ...MP3]) raw[n] = fetch(`${BASE}${n}.mp3${VQ}`).then((r) => r.arrayBuffer()).catch(() => new ArrayBuffer(0));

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
// contexte créé dès le chargement (il reste « suspendu », muet, jusqu'au premier geste) : les sons sont décodés tout de
// suite, et prêts dès le premier toucher (sinon la main distribuée juste après le premier clic restait muette)
if (typeof window !== 'undefined') initCtx();

const last: Record<string, number> = {};
const IMPACTS = ['hit', 'poing', 'arrow', 'arrow_humain', 'arrow_monstre', 'arrow_coeur', 'magic', 'heart'];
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
  g.gain.value = VOL[name] ?? SFX_VOL;
  src.connect(g).connect(bus);
  src.start(now + delay);
}

/** Bruitage associé à une image d'effet (voir ui.fx). */
export const FX_SOUND: Record<string, string> = {
  fx_entaille: 'hit', fx_poison: 'splat', fx_explosion: 'heart', fx_soin: 'heal', fx_renfort: 'buff',
  fx_armure: 'armor', fx_lumiere: 'chime', fx_poussiere: 'place', fx_impact: 'hit',
};

// ---------- musique ----------

type Track = 'menu' | 'battle' | 'victory' | 'defeat';
/** Plusieurs morceaux par ambiance : enchaînés dans un ordre mélangé, sans répéter le même deux fois de suite. */
const FILES: Record<Track, string[]> = {
  // bande-son originale (générée avec Suno) : menus doux (taverne, château, forêt…) ; bataille orchestrale rythmée
  menu: ['musique_menu1', 'musique_menu2', 'musique_menu3', 'musique_menu4', 'musique_menu5'],
  battle: ['musique_bataille1', 'musique_bataille2', 'musique_bataille3', 'musique_bataille4', 'musique_bataille5'],
  victory: ['musique_victoire'],
  defeat: ['musique_defaite'],
};
const shuffled = (l: string[]) => l.map((x) => [Math.random(), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
let order: string[] = [];
/** Musique de fond bien en retrait, encore plus basse pendant les combats (les bruitages priment). */
const MUSIC_VOL = 0.1, MUSIC_VOL_COMBAT = 0.035;
/** Jingles de fin (victoire / défaite) : courts, ils doivent s'entendre par-dessus les bruitages. */
const JINGLE_VOL = 0.4;
const musicVol = () => (wanted === 'battle' ? MUSIC_VOL_COMBAT : wanted === 'victory' || wanted === 'defeat' ? JINGLE_VOL : MUSIC_VOL);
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
  if (!wanted || !musicEnabled) return;
  const list = order.length ? order : FILES[wanted];
  const a = new Audio(`${BASE}${list[idx % list.length]}.mp3${VQ}`);
  a.preload = 'auto';
  a.loop = list.length === 1 && wanted !== 'victory' && wanted !== 'defeat';
  a.volume = 0;
  a.onended = () => {
    if (el !== a) return;
    el = null;
    // jingle de fin : joué une fois, puis plus rien (sinon le prochain toucher, via unlockAudio, le relançait)
    if (wanted === 'victory' || wanted === 'defeat') { wanted = null; return; }
    idx++; startTrack();
  };
  el = a;
  void a.play().then(() => fade(a, musicVol(), wanted === 'victory' || wanted === 'defeat' ? 150 : 1500)).catch(() => { /* pas encore de geste : réessayé au prochain toucher */ });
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
  if (musicEnabled && wanted && (!el || el.paused)) { if (el) { void el.play().then(() => fade(el!, musicVol(), 1200)).catch(() => undefined); } else startTrack(); }
}

/** Bouton son : tout → musique coupée (bruitages gardés) → tout coupé → tout. Renvoie le nouveau réglage. */
export function cycleSound(): SoundMode {
  mode = mode === 'on' ? 'sfx' : mode === 'sfx' ? 'off' : 'on';
  enabled = mode !== 'off'; musicEnabled = mode === 'on';
  try { localStorage.setItem(KEY, mode); } catch { /* ignoré */ }
  scheduleSync();
  initCtx();
  if (ctx) bus.gain.setTargetAtTime(enabled ? 0.9 : 0, ctx.currentTime, 0.05);
  if (musicEnabled) unlockAudio(); else stopCurrent(300);
  return mode;
}

// Écran éteint, app réduite ou onglet caché : on coupe la musique et les bruitages ; au retour, on reprend.
if (typeof document !== 'undefined') {
  const onHide = () => {
    if (document.hidden) {
      el?.pause();
      if (ctx && ctx.state === 'running') void ctx.suspend();
    } else {
      if (ctx && ctx.state === 'suspended') void ctx.resume();
      if (musicEnabled && wanted) { if (el) void el.play().catch(() => undefined); else startTrack(); }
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
