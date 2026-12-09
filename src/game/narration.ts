// Voix du conteur : lit à voix haute les passages du chroniqueur (prologue, récits de chapitre, scènes, épilogue).
// Les enregistrements sont dans art/narration/<langue>/<clé>.mp3, la clé étant l'empreinte du texte
// (src/game/narration-key.ts) ; art/narration/liste.json dit lesquels existent, pour ne jamais demander un
// fichier absent. Un passage sans enregistrement s'affiche simplement sans voix.
//
//   narrate(scene, [texte1, texte2])  — lit les passages à la suite (coupe la lecture en cours)
//   stopNarration()                   — coupe la voix (fondu court)
//   narratorOn() / toggleNarrator()   — réglage du joueur, gardé dans sa sauvegarde
import type * as Phaser from 'phaser';
import { scheduleSync } from './account.ts';
import { soundOn } from './audio.ts';
import { narrationKey, sentences } from './narration-key.ts';
import { LANG } from '../i18n.ts';

const BASE = 'art/narration/';
const KEY = 'crepuscule.conteur';
/** Volume de la voix : nettement au-dessus de la musique (0,1) pour qu'on comprenne chaque mot. */
const VOLUME = 0.9;

/** Numéro de version du site : un enregistrement refait n'est jamais resservi depuis le cache. */
const VQ =
    typeof window !== 'undefined' && (window as unknown as { CREP_V?: string }).CREP_V
        ? `?v=${(window as unknown as { CREP_V: string }).CREP_V}`
        : '';

// ---------- réglage du joueur ----------

/** Le conteur parle (réglage du joueur, activé par défaut). */
export function narratorOn(): boolean {
    try {
        return localStorage.getItem(KEY) !== 'off';
    } catch {
        return true;
    }
}

/** Active ou coupe le conteur ; renvoie le nouveau réglage. */
export function toggleNarrator(): boolean {
    const on = !narratorOn();

    try {
        localStorage.setItem(KEY, on ? 'on' : 'off');
    } catch {
        /* stockage bloqué : le réglage vaut pour la session */
    }

    scheduleSync();
    if (!on) stopNarration();

    return on;
}

// ---------- enregistrements disponibles ----------

let available: Promise<Set<string>> | null = null;

/** Clés enregistrées dans la langue du jeu (liste chargée une seule fois). */
function availableKeys(): Promise<Set<string>> {
    available ??= fetch(`${BASE}liste.json${VQ}`)
        .then((r) => (r.ok ? r.json() : {}))
        .then((list: Record<string, string[]>) => new Set(list[LANG] ?? []))
        .catch(() => new Set<string>());

    return available;
}

// ---------- lecture ----------

let current: HTMLAudioElement | null = null;
/** Passages de la lecture en cours (pour ne pas la recommencer s'ils sont redemandés). */
let playing = '';
/** Numéro de la lecture demandée : une demande plus récente annule les précédentes. */
let ticket = 0;

/** Arrête et libère un lecteur. */
function release(a: HTMLAudioElement) {
    a.onended = null;
    a.onerror = null;
    a.pause();
    a.removeAttribute('src');
    a.load();
}

/** Baisse le volume d'un lecteur jusqu'au silence, puis le libère. */
function fadeOut(a: HTMLAudioElement, ms = 250) {
    const from = a.volume,
        t0 = performance.now();

    const step = () => {
        const k = Math.min(1, (performance.now() - t0) / ms);
        a.volume = from * (1 - k);
        if (k < 1) requestAnimationFrame(step);
        else release(a);
    };

    requestAnimationFrame(step);
}

/** Coupe la voix du conteur. */
export function stopNarration() {
    ticket++;
    if (current) fadeOut(current);
    current = null;
}

/**
 * Lit les passages à la suite, dans la langue du jeu. Coupe la lecture en cours ; s'arrête d'elle-même
 * quand la scène se ferme.
 * @param scene La scène qui affiche les passages.
 * @param texts Les textes exacts affichés (les passages sans enregistrement sont sautés).
 */
export function narrate(scene: Phaser.Scene, texts: string[]) {
    // mêmes passages déjà en cours (téléphone : l'image puis le texte d'une même étape) : la lecture continue
    const wanted = texts.join('\n');
    if (current && wanted === playing) return;
    stopNarration();
    playing = wanted;
    if (!narratorOn() || !soundOn() || !texts.length) return;

    const mine = ticket;
    scene.events.once('shutdown', () => {
        if (ticket === mine) stopNarration();
    });

    void availableKeys().then((keys) => {
        playQueue(
            texts.flatMap((t) => recordingsOf(t, keys)),
            mine,
        );
    });
}

/**
 * Enregistrements d'un passage : le passage entier s'il existe ; sinon un découpage en morceaux de phrases
 * consécutives qui ont chacun le leur (textes variables : « …sont libres. » puis « Mais au loin, 7 fils… », ou une
 * présentation fixe suivie d'une phrase qui dépend de la progression) ; sinon rien.
 */
function recordingsOf(text: string, keys: Set<string>): string[] {
    const whole = narrationKey(text);
    if (keys.has(whole)) return [whole];

    // best[i] : découpage des i premières phrases en morceaux enregistrés (le moins de morceaux possible)
    const parts = sentences(text),
        best: (string[] | null)[] = [[], ...parts.map(() => null)];
    for (let end = 1; end <= parts.length; end++)
        for (let start = 0; start < end; start++) {
            const key = narrationKey(parts.slice(start, end).join(' ')),
                before = best[start];
            if (before && keys.has(key) && (!best[end] || before.length + 1 < best[end]!.length))
                best[end] = [...before, key];
        }

    return best[parts.length] ?? [];
}

/** Joue les enregistrements un à un, tant qu'aucune autre lecture n'a été demandée. */
function playQueue(queue: string[], mine: number) {
    if (ticket !== mine || !queue.length) return;

    const a = new Audio(`${BASE}${LANG}/${queue[0]}.mp3${VQ}`);
    a.volume = VOLUME;
    a.onended = a.onerror = () => {
        release(a);
        if (current === a) current = null;
        playQueue(queue.slice(1), mine);
    };

    current = a;
    void a.play().catch(() => {
        /* son pas encore autorisé par le navigateur : ce passage reste muet */
    });
}

// L'onglet passe en arrière-plan : le conteur se tait (il ne reprend pas au milieu d'une phrase).
if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) stopNarration();
    });
}
