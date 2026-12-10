// Son du jeu : enregistrements libres (CC0, voir art/son/CREDITS.md), servis depuis art/son/.
//   sfx(nom)            — bruitage court (WAV décodés en Web Audio, quelques variantes tirées au hasard)
//   music.play(piste)   — musique en flux (élément <audio>), fondu enchaîné : menu, bataille (2 morceaux en alternance), victoire
// Le navigateur n'autorise le son qu'après un premier geste : unlockAudio() est branché sur chaque toucher.

import { scheduleSync } from './account.ts';

const BASE = 'art/son/';
/** Numéro de version du site : un son modifié n'est jamais resservi depuis le cache. */
const VQ =
    typeof window !== 'undefined' && (window as unknown as { CREP_V?: string }).CREP_V
        ? `?v=${(window as unknown as { CREP_V: string }).CREP_V}`
        : '';
const KEY = 'crepuscule.son';
/** Son : 'on' (tout), 'sfx' (bruitages seuls, musique coupée), 'music' (musique seule), 'off' (rien). */
export type SoundMode = 'on' | 'sfx' | 'music' | 'off';
const readMode = (): SoundMode => {
    try {
        const v = localStorage.getItem(KEY);
        return v === 'off' || v === 'sfx' || v === 'music' ? v : 'on';
    } catch {
        return 'on';
    }
};
let mode: SoundMode = readMode();
/** Bruitages permis par ce réglage. */
const sfxOf = (m: SoundMode) => m === 'on' || m === 'sfx';
/** Musique permise par ce réglage. */
const musicOf = (m: SoundMode) => m === 'on' || m === 'music';
let enabled = sfxOf(mode),
    musicEnabled = musicOf(mode); // bruitages / musique
export const soundOn = () => enabled;
export const musicOn = () => musicEnabled;
export const soundMode = () => mode;
/** Le navigateur a déjà autorisé le son (geste fait, ou lecture automatique permise pour ce site). */
export const audioReady = () => !!ctx && ctx.state === 'running';
/** Relit la préférence (après chargement de la sauvegarde d'un compte). */
export function reloadSoundPref() {
    mode = readMode();
    enabled = sfxOf(mode);
    musicEnabled = musicOf(mode);
}

// ---------- bruitages ----------

const NAMES = [
    'aie_h1',
    'aie_h2',
    'aie_h3',
    'aie_h4',
    'aie_h5',
    'aie_m1',
    'aie_m2',
    'aie_m3',
    'poule_1',
    'poule_2',
    'pose_1',
    'pose_2',
    'click',
    'tic',
    'nope',
    'card',
    'draw',
    'place',
    'turn',
    'swing',
    'hit',
    'hit2',
    'hit3',
    'hit4',
    'hit5',
    'poison',
    'heart',
    'death',
    'heal',
    'bless',
    'buff',
    'chime',
    'armor',
    'rage',
    'lose',
    'huee',
    'dechirure',
    'paquet_plastique',
    'gemme',
    'gemmes',
    'splat',
    'applaudissements',
    'pack',
    'arrow',
    'arrow_sec',
    'arrow_h1',
    'arrow_h2',
    'arrow_h3',
    'arrow_h4',
    'arrow_m1',
    'arrow_m2',
    'arrow_m3',
    'nuit',
    'magic',
    'magic2',
    'page',
    'page2',
    'page3',
    'astre', // page tournée (narration), carillon à vent (passage Jour / Nuit)
    // un son par événement (enregistrements CC0, voir art/son/CREDITS.md)
    'death2',
    'death3',
    'thud',
    'marque_piege', // piège posé sur un emplacement
    'marque_benediction', // bénédiction posée sur un emplacement
    'marque_poison_1', // piège de poison posé (deux prises)
    'marque_poison_2',
    'marque_malediction', // malus (−ATQ / −PV) posé
    'marque_epee_1', // bénédiction d'Armure ou d'ATQ : épée tirée du fourreau (trois prises)
    'marque_epee_2',
    'marque_epee_3',
    'marque_pv', // bénédiction de PV seuls posée
    'marque_sommeil', // piège de sommeil posé
    'canon',
    'poing',
    'medaille',
    'glace',
    'bete_chien_1',
    'bete_chien_2',
    'bete_chien_3',
    'bete_chien_4',
    'bete_loup',
    'bete_ours',
    'bete_sanglier',
    'bete_fauve',
    'bete_cerf',
    'bete_rapace',
    'bete_corbeau',
    'bete_dragon_1',
    'bete_dragon_2',
    'bete_dragon_3',
    'bete_serpent',
    'bete_perroquet',
    'bete_singe',
    'bete_chat',
    'bete_hibou',
    'bete_rat',
    'bete_cheval',
    'bete_chevre',
    'bete_grenouille',
    'bete_insecte',
    'bete_mouette', // cris de bêtes (BigSoundBank, CC0)
    'cri_d2_1',
    'cri_d2_2',
    'cri_d2_3',
    'cri_petit_1',
    'cri_petit_2',
    'cri_petit_3',
    'cri_petit_4',
    'chair_1',
    'chair_2',
    'mort_humain_1',
    'coup_armure_1',
    'tir_fleche_1',
    'tir_fleche_2',
    'coup_sanglant_1',
    'hache_corps_1',
    'rot_1',
    'rot_2', // cris ; lame qui s'enfonce dans la chair de guerre (« À l'entrée »)
    'feu_lancer',
    'feu_1',
    'feu_2',
    'glace_lancer',
    'glace_1',
    'glace_2',
    'foudre_lancer',
    'foudre_1',
    'arcane_lancer',
    'arcane_1',
    'arcane_2',
    'sacre_lancer',
    'sacre_1',
    'sacre_2',
    'ombre_lancer',
    'ombre_1',
    'nature_lancer',
    'nature_1',
    'coeur_brise_3',
    'coeur_eclat_1',
    'armure_casse_1', // sorts par élément (lancer / impact)
    'evt_brouillard',
    'evt_cieux',
    'evt_brulee',
    'evt_aube',
    'evt_marche',
    'evt_convoi',
    'evt_charge',
    'evt_eclipse',
];
/** Variantes : un nom joue l'une de ses prises au hasard (moins répétitif). */
/** Sons de révélation (CC0, OpenGameArt : voir art/son/CREDITS.md), en mp3. */
const MP3 = ['fanfare_legendaire', 'eclat_rare'];
const VARIANTS: Record<string, string[]> = {
    bete_dragon: ['bete_dragon_1', 'bete_dragon_2', 'bete_dragon_3'],
    bete_chien: ['bete_chien_1', 'bete_chien_2', 'bete_chien_3', 'bete_chien_4'],
    aie_humain: ['aie_h1', 'aie_h2', 'aie_h3', 'aie_h4', 'aie_h5'],
    aie_monstre: ['aie_m1', 'aie_m2', 'aie_m3'],
    poule: ['poule_1', 'poule_2'],
    verre: ['coeur_brise_3'],
    pose: ['pose_1', 'pose_2'],
    coeur_eclat: ['coeur_eclat_1'],
    armure_casse: ['armure_casse_1'],
    sort_feu: ['feu_1', 'feu_2'],
    sort_glace: ['glace_1', 'glace_2'],
    sort_foudre: ['foudre_1'],
    sort_arcane: ['arcane_1', 'arcane_2'],
    sort_sacre: ['sacre_1', 'sacre_2'],
    sort_ombre: ['ombre_1'],
    sort_nature: ['nature_1'],
    cri: ['cri_d2_1', 'cri_d2_2', 'cri_d2_3'],
    chair: ['chair_1', 'chair_2'],
    mort_humain: ['mort_humain_1'],
    coup_armure: ['coup_armure_1'],
    tir_fleche: ['tir_fleche_1', 'tir_fleche_2'],
    coup_sanglant: ['coup_sanglant_1'],
    hache_corps: ['hache_corps_1'],
    rot: ['rot_1', 'rot_2'],
    cri_petit: ['cri_petit_1', 'cri_petit_2', 'cri_petit_3', 'cri_petit_4'],
    n1: ['chime'],
    n2: ['chime'],
    n3: ['chime'],
    n4: ['chime'],
    n5: ['chime'],
    n6: ['chime'],
    halo: ['bless'],
    // emplacement marqué, à la pose (enregistrements, voir art/son/CREDITS.md)
    marque_piege: ['marque_piege'],
    marque_benediction: ['marque_benediction'],
    marque_poison: ['marque_poison_1', 'marque_poison_2'],
    marque_malediction: ['marque_malediction'],
    marque_epee: ['marque_epee_1', 'marque_epee_2', 'marque_epee_3'],
    marque_pv: ['marque_pv'],
    marque_sommeil: ['marque_sommeil'],
    eclat: ['magic'],
    hover: ['tic'],
    hover_carte: ['draw'],
    press: ['click'],
    hit: ['hit', 'hit2', 'hit3', 'hit4', 'hit5'],
    arrow: ['arrow', 'arrow_h1', 'arrow_h2', 'arrow_h3', 'arrow_h4'],
    arrow_humain: ['arrow', 'arrow_h1', 'arrow_h2', 'arrow_h3', 'arrow_h4'],
    arrow_monstre: ['arrow_m1', 'arrow_m2', 'arrow_m3'],
    arrow_coeur: ['coeur_brise_3'],
    heart: ['coeur_brise_3'],
    death: ['death', 'death2', 'death3'],
    magic: ['magic', 'magic2'],
    page: ['page', 'page2', 'page3'],
    astre_nuit: ['nuit'],
    evt_e_brouillard: ['evt_brouillard'],
    evt_e_pluie_fleches: ['evt_cieux'],
    evt_e_terre_brulee: ['evt_brulee'],
    evt_e_aube: ['evt_aube'],
    evt_e_marche_noir: ['evt_marche'],
    evt_e_convoi: ['evt_convoi'],
    evt_e_charge: ['evt_charge'],
    evt_e_eclipse: ['evt_eclipse'],
};
/** Volume des bruitages. Tous les fichiers sont nivelés à la même sonie (−16 LUFS en pointe, voir art/son/CREDITS.md) :
 *  un seul volume, discret (ce sont des bruits de jeu, pas de quoi couvrir la musique). Seuls le survol et l'appui,
 *  très fréquents, sont plus bas. */
const SFX_VOL = 0.32;
// sons courts d'interface (sélection, clic) : leur attaque sèche sonne plus fort que leur loudness mesurée, on les baisse
const VOL: Record<string, number> = { hover: 0.1, hover_carte: 0.1, press: 0.15, card: 0.2, click: 0.2, nope: 0.25 };

/** Hauteur fixée (1 = d'origine). */
const RATE: Record<string, number> = {
    poule: 1,
    verre: 1,
    pose: 1,
    coeur_eclat: 1,
    buff: 1,
    heart: 1,
    arrow_coeur: 1,
    cri: 1,
    rot: 1,
    cri_petit: 1,
    huee: 1,
    dechirure: 1,
    applaudissements: 1,
    astre: 1,
    evt_e_brouillard: 1,
    evt_e_pluie_fleches: 1,
    evt_e_terre_brulee: 1,
    evt_e_aube: 1,
    evt_e_marche_noir: 1,
    evt_e_convoi: 1,
    evt_e_charge: 1,
    evt_e_eclipse: 1,
    astre_nuit: 1,
    fanfare_legendaire: 1,
    eclat_rare: 1,
    n1: 1,
    n2: 1.25,
    n3: 1.5,
    n4: 2,
    n5: 2.5,
    n6: 3,
    halo: 0.9,
    eclat: 1.1,
    hover: 1.5,
    press: 1.7,
    click: 1.2,
};

let ctx: AudioContext | null = null;
let bus: GainNode;
const raw: Record<string, Promise<ArrayBuffer>> = {};
const buffers: Record<string, AudioBuffer> = {};

// téléchargement dès le chargement de la page (léger : ~1 Mo), décodage aussitôt (contexte créé au chargement, voir plus bas)
if (typeof window !== 'undefined')
    for (const n of [...NAMES, ...MP3])
        raw[n] = fetch(`${BASE}${n}.mp3${VQ}`)
            .then((r) => r.arrayBuffer())
            .catch(() => new ArrayBuffer(0));

function initCtx() {
    if (ctx) return;
    const AC =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    bus = ctx.createGain();
    bus.gain.value = enabled ? 0.9 : 0;
    bus.connect(ctx.destination);
    for (const n of [...NAMES, ...MP3])
        void raw[n]
            .then((b) => (b.byteLength ? ctx!.decodeAudioData(b.slice(0)) : null))
            .then((buf) => {
                if (buf) buffers[n] = buf;
            })
            .catch(() => undefined);
}
// contexte créé dès le chargement (il reste « suspendu », muet, jusqu'au premier geste) : les sons sont décodés tout de
// suite, et prêts dès le premier toucher (sinon la main distribuée juste après le premier clic restait muette)
if (typeof window !== 'undefined') initCtx();

const last: Record<string, number> = {};
const IMPACTS = [
    'sort_feu',
    'sort_glace',
    'sort_foudre',
    'sort_arcane',
    'sort_sacre',
    'sort_ombre',
    'sort_nature',
    'hit',
    'chair',
    'coup_armure',
    'coup_sanglant',
    'hache_corps',
    'poing',
    'arrow',
    'arrow_humain',
    'arrow_monstre',
    'arrow_coeur',
    'magic',
    'heart',
];
export function sfx(name: string, delay = 0) {
    if (!enabled || !ctx || ctx.state !== 'running') return;
    const takes = VARIANTS[name] ?? [name];
    const take = takes[Math.floor(Math.random() * takes.length)];
    const buf = buffers[take];
    if (!buf) return;
    const now = ctx.currentTime;
    if (!delay && last[name] !== undefined && now - last[name] < 0.06) return; // pas de doublons empilés
    // un seul son d'impact à la fois : le choc d'épée de l'effet de dégâts ne recouvre pas la flèche ou le sort
    // le Cœur de cristal touché sonne toujours le verre (même après un coup d'épée), sauf si une flèche vient de le faire
    if (name === 'verre' && ['heart', 'arrow_coeur'].some((k) => last[k] !== undefined && now - last[k] < 0.5)) return;
    if (!delay && IMPACTS.includes(name) && IMPACTS.some((k) => last[k] !== undefined && now - last[k] < 0.15)) return;
    last[name] = now;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = RATE[name] ?? 0.94 + Math.random() * 0.12; // légère variation de hauteur (sauf hauteur fixée)
    const g = ctx.createGain();
    g.gain.value = VOL[name] ?? SFX_VOL;
    src.connect(g).connect(bus);
    src.start(now + delay);
}

/** Cri de douleur d'une créature qui perd des PV (voix humaine ou de monstre), juste après le choc.
 *  Muet si une flèche vient déjà de faire crier la cible, et un seul cri à la fois quand plusieurs créatures sont touchées. */
export function ouch(kind: 'humain' | 'monstre') {
    if (!enabled || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (
        ['arrow_humain', 'arrow_monstre', 'aie'].some(
            (k) => last[k] !== undefined && now - last[k] < (k === 'aie' ? 0.18 : 0.6),
        )
    )
        return;
    last.aie = now;
    sfx(`aie_${kind}`, 0.07);
}

/** Bruitage associé à une image d'effet (voir ui.fx). */
export const FX_SOUND: Record<string, string> = {
    fx_entaille: 'hit',
    fx_epee: 'hit',
    fx_poing: 'poing',
    fx_sang: 'coup_sanglant',
    fx_metal: 'coup_armure',
    fx_hache: 'hache_corps',
    fx_masse: 'poing', // tout coup contondant (masse, marteau, grimoire, poing de pierre) sonne comme un coup de poing
    fx_lance: 'chair',
    fx_morsure: 'chair',
    fx_critique: 'coup_sanglant',
    fx_poison: 'splat',
    fx_explosion: 'heart',
    fx_soin: 'heal',
    fx_renfort: 'buff',
    fx_armure: 'armor',
    fx_lumiere: 'chime',
    fx_poussiere: 'place',
    fx_impact: 'hit',
};

// ---------- musique ----------

type Track = 'menu' | 'battle' | 'boss' | 'victory' | 'bossVictory' | 'defeat';
/** Plusieurs morceaux par ambiance : enchaînés dans un ordre mélangé, sans répéter le même deux fois de suite. */
const FILES: Record<Track, string[]> = {
    // choix de l'auteur (page d'écoute du 6 déc. 2026) : menus Suno 3-4 + anciens morceaux libres (RandomMind, Joth, marcelofg55, Matthew Pablo)
    menu: [
        'musique_menu3',
        'musique_menu4',
        'musique_menu6',
        'musique_menu7',
        'musique_menu8',
        'musique_menu9',
        'musique_menu10',
        'musique_menu11',
        'musique_menu12',
        'musique_menu13',
        'musique_menu14',
        'musique_menu15',
        'musique_menu16',
        'musique_menu17',
        'musique_menu18',
        'musique_menu19',
    ],
    battle: [
        'musique_bataille5',
        'musique_bataille6',
        'musique_bataille7',
        'musique_bataille8',
        'musique_bataille9',
        'musique_bataille10',
        'musique_bataille11',
    ],
    // boss de campagne et défis seulement
    boss: ['musique_bataille1', 'musique_bataille2', 'musique_bataille3', 'musique_bataille4', 'musique_boss5'],
    victory: ['musique_victoire'],
    bossVictory: ['musique_victoire_boss'],
    defeat: ['musique_defaite'],
};
/** Jingles de fin : joués une fois, plus fort. */
const jingle = (t: Track | null) => t === 'victory' || t === 'bossVictory' || t === 'defeat';
const shuffled = (l: string[]) =>
    l
        .map((x) => [Math.random(), x] as const)
        .sort((a, b) => a[0] - b[0])
        .map((x) => x[1]);
let order: string[] = [];
/** Musique de fond bien en retrait, un peu plus basse pendant les combats (les bruitages priment). */
const MUSIC_VOL = 0.1,
    MUSIC_VOL_COMBAT = 0.06;
/** Jingles de fin (victoire / défaite) : courts, ils doivent s'entendre par-dessus les bruitages. */
const JINGLE_VOL = 0.4;
const musicVol = () =>
    wanted === 'battle' || wanted === 'boss' ? MUSIC_VOL_COMBAT : jingle(wanted) ? JINGLE_VOL : MUSIC_VOL;
let wanted: Track | null = null;
let el: HTMLAudioElement | null = null;
let idx = 0;
let resumeAt = 0;
let inBackground = typeof document !== 'undefined' && document.hidden;
const fading = new Set<HTMLAudioElement>();

function releaseTrack(a: HTMLAudioElement) {
    fading.delete(a);
    a.onended = null;
    a.pause();
    a.removeAttribute('src');
    a.load();
}

function fade(a: HTMLAudioElement, to: number, ms: number, done?: () => void) {
    const from = a.volume,
        t0 = performance.now();
    const step = () => {
        if (!a.hasAttribute('src')) return;
        const k = Math.min(1, (performance.now() - t0) / ms);
        a.volume = Math.max(0, Math.min(1, from + (to - from) * k));
        if (k < 1) requestAnimationFrame(step);
        else done?.();
    };
    requestAnimationFrame(step);
}

function startTrack() {
    if (!wanted || !musicEnabled || inBackground) return;
    const list = order.length ? order : FILES[wanted];
    const a = new Audio(`${BASE}${list[idx % list.length]}.mp3${VQ}`);
    a.preload = 'auto';
    a.loop = list.length === 1 && !jingle(wanted);
    a.volume = 0;
    if (resumeAt > 0) a.currentTime = resumeAt;
    a.onended = () => {
        if (el !== a) return;
        el = null;
        resumeAt = 0;
        releaseTrack(a);
        // jingle de fin : joué une fois, puis plus rien (sinon le prochain toucher, via unlockAudio, le relançait)
        if (jingle(wanted)) {
            wanted = null;
            return;
        }
        idx++;
        startTrack();
    };
    el = a;
    void a
        .play()
        .then(() => {
            if (el === a) fade(a, musicVol(), jingle(wanted) ? 150 : 1500);
        })
        .catch(() => {
            /* pas encore de geste : réessayé au prochain toucher */
        });
}

function stopCurrent(ms = 900) {
    const a = el;
    el = null;
    if (a) {
        fading.add(a);
        fade(a, 0, ms, () => releaseTrack(a));
    }
}

export const music = {
    play(t: Track) {
        if (wanted === t && (el || inBackground)) return;
        wanted = t;
        idx = 0;
        resumeAt = 0;
        order = shuffled(FILES[t]);
        stopCurrent();
        startTrack();
    },
    stop() {
        wanted = null;
        resumeAt = 0;
        stopCurrent();
    },
    /** Compatibilité : la musique enregistrée ne change pas entre le jour et la nuit. */
    setNight(_night: boolean) {
        /* rien */
    },
};

/** À appeler sur un geste de l'utilisateur : crée / réveille le contexte audio et relance la musique bloquée. */
export function unlockAudio() {
    if (inBackground) return;
    initCtx();
    if (ctx && ctx.state === 'suspended') void ctx.resume();
    if (musicEnabled && wanted && (!el || el.paused)) {
        const a = el;
        if (a)
            void a
                .play()
                .then(() => {
                    if (el === a) fade(a, musicVol(), 1200);
                })
                .catch(() => undefined);
        else startTrack();
    }
}

/** Bouton son : tout → musique coupée (bruitages gardés) → tout coupé → tout. Renvoie le nouveau réglage. */
export function cycleSound(): SoundMode {
    return setSoundMode(mode === 'on' ? 'sfx' : mode === 'sfx' || mode === 'music' ? 'off' : 'on');
}

/** Bruitages et musique réglés séparément (fenêtre Réglages). */
export function setSound(sfxOn: boolean, musicOnToo: boolean): SoundMode {
    return setSoundMode(sfxOn ? (musicOnToo ? 'on' : 'sfx') : musicOnToo ? 'music' : 'off');
}

/** Choisit le réglage du son, l'enregistre et l'applique tout de suite. Renvoie le réglage. */
export function setSoundMode(m: SoundMode): SoundMode {
    mode = m;
    enabled = sfxOf(mode);
    musicEnabled = musicOf(mode);
    try {
        localStorage.setItem(KEY, mode);
    } catch {
        /* ignoré */
    }
    scheduleSync();
    initCtx();
    if (ctx) bus.gain.setTargetAtTime(enabled ? 0.9 : 0, ctx.currentTime, 0.05);
    if (musicEnabled) unlockAudio();
    else stopCurrent(300);
    return mode;
}

// Libère le lecteur en arrière-plan pour que le navigateur puisse retirer ses commandes multimédias.
if (typeof document !== 'undefined') {
    const suspend = () => {
        if (inBackground) return;
        inBackground = true;
        if (el) {
            resumeAt = el.currentTime;
            releaseTrack(el);
            el = null;
        }
        fading.forEach(releaseTrack);
        if (navigator.mediaSession) navigator.mediaSession.playbackState = 'none';
        if (ctx && ctx.state === 'running') void ctx.suspend();
    };
    const resume = () => {
        if (!inBackground || document.hidden) return;
        inBackground = false;
        if (ctx && ctx.state === 'suspended') void ctx.resume();
        startTrack();
    };
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) suspend();
        else resume();
    });
    window.addEventListener('pagehide', suspend);
    window.addEventListener('pageshow', resume);
}

/** Révélation d'une carte de pack : sort magique (rare), fanfare de trompettes (légendaire). */
export function revealSound(rarity: 'commune' | 'rare' | 'legendaire') {
    if (rarity === 'commune') {
        sfx('place');
        return;
    }
    if (rarity === 'rare') {
        sfx('eclat_rare');
        return;
    }
    sfx('eclat_rare');
    sfx('fanfare_legendaire', 0.12);
}
