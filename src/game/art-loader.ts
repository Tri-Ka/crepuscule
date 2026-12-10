// Illustrations des cartes chargées à la demande : le jeu démarre sans attendre les ~900 images de cartes.
// Une scène invisible et permanente (« artloader ») télécharge d'abord les images demandées par l'écran (cartes
// affichées), puis, en tâche de fond, toutes les autres (la faction du joueur d'abord).
// Version artifact (CREP_BUNDLE) : les images arrivent groupées par faction dans le préchargement, rien à faire ici.
import { customArtPath, isCreatedCard } from '../cards/overrides.ts';
import { hasArt } from './art-missing.ts';
import * as Phaser from 'phaser';
import { LIGHT } from './ui.ts';

const waiting = new Map<string, (() => void)[]>();
const urgent: string[] = [];
const later: string[] = [];
let loader: Phaser.Scene | null = null;
let running = false;
let inflight: string[] = []; // lot en cours de téléchargement
const BATCH = 24;

export const artReady = (s: Phaser.Scene, id: string) => s.textures.exists(id);

/** Appelle `cb` dès que l'illustration `id` est disponible (tout de suite si elle l'est déjà). */
export function needArt(s: Phaser.Scene, id: string, cb: () => void) {
    if (s.textures.exists(id)) {
        cb();
        return;
    }
    const l = waiting.get(id);
    if (l) l.push(cb);
    else waiting.set(id, [cb]);
    if (!urgent.includes(id)) urgent.push(id);
    pump();
}

/** Met des illustrations en file d'attente de fond (sans priorité). */
export function prefetchArt(ids: string[]) {
    for (const id of ids) if (!later.includes(id)) later.push(id);
    pump();
}

function pump() {
    const s = loader;
    if (!s) return;
    // filet de sécurité : scène arrêtée (son chargement en cours est perdu) → on la relance, elle reprend la file
    if (s.sys.settings.status >= Phaser.Scenes.SHUTDOWN) {
        running = false;
        loader = null;
        urgent.unshift(...inflight.filter((id) => waiting.has(id)));
        later.unshift(...inflight.filter((id) => !waiting.has(id)));
        inflight = [];
        s.game.scene.run('artloader');
        return;
    }
    if (running) return;
    const take: string[] = [];
    while (take.length < BATCH && (urgent.length || later.length)) {
        const id = (urgent.length ? urgent.shift() : later.shift())!;
        if (!s.textures.exists(id) && !take.includes(id)) take.push(id);
    }
    if (!take.length) return;
    running = true;
    inflight = take;
    const v = (globalThis as { CREP_V?: string }).CREP_V;
    // téléphone, tablette : illustrations réduites (dist/art/m/, 512 px), bien plus légères en mémoire graphique
    for (const id of take) {
        // illustration remplacée dans l'espace admin : servie depuis art/custom/ (src/cards/overrides.ts)
        const custom = customArtPath(id, LIGHT);
        if (custom) s.load.image(id, custom);
        // carte créée dans l'admin sans illustration envoyée : rien à charger (le jeu montre son repli)
        else if (hasArt(id) && !isCreatedCard(id)) s.load.image(id, `${LIGHT ? 'm/' : ''}${id}.webp${v ? `?v=${v}` : ''}`);
    }
    s.load.start();
}

function done(id: string) {
    const cbs = waiting.get(id);
    waiting.delete(id);
    for (const cb of cbs ?? []) {
        try {
            cb();
        } catch {
            /* carte détruite entre-temps */
        }
    }
}

export class ArtLoader extends Phaser.Scene {
    constructor() {
        super({ key: 'artloader', active: false });
    }
    create() {
        loader = this;
        this.load.setPath('art/');
        this.load.on('filecomplete', (key: string) => done(key));
        this.load.on('loaderror', (f: { key: string }) => done(f.key)); // image manquante : la carte garde son fond
        this.load.on('complete', () => {
            running = false;
            pump();
        });
        pump();
    }
}
