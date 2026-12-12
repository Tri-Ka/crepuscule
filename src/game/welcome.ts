// Visite de bienvenue (première connexion, et bouton Tutoriel de l'accueil) : Dame Aube présente le jeu à quelqu'un
// qui n'en sait rien, du plus simple au plus précis — ce qu'est le jeu, une partie, un tour, les cartes, les peuples,
// le deck, d'où viennent les cartes, les modes — puis enchaîne sur la partie guidée (tutoriel sur le plateau).
// Textes courts : une ou deux phrases par page, l'image fait le reste.

import * as Phaser from 'phaser';
import { CONFIG } from '../config.ts';
import { FACTIONS } from '../factions.ts';
import { L } from '../i18n.ts';
import { CardView } from './card.ts';
import { PACK_PRICE, PACK_SIZE } from './collection.ts';
import { sfx } from './audio.ts';
import { loadLazy } from './lazy-art.ts';
import { fit, FONT, FONT_BODY, softShadow, H, LAND, modal, text, W, type ModalWin } from './ui.ts';

type Scene = Phaser.Scene;
/** Zone libre d'une page (coordonnées écran). */
type Box = { x: number; y: number; w: number; h: number };

/** Une page : son titre (ruban), son texte, et ce qu'elle dessine dans la zone du visuel. */
interface Page {
    title: string;
    body: string;
    draw: (s: Scene, m: ModalWin, box: Box) => void;
    /** Images chargées à la demande dont la page a besoin : chargées puis la page est redessinée. */
    needs?: () => string[];
    /** Visuel sur toute la largeur, texte dessous (sinon, sur ordinateur : visuel à gauche, texte à droite). */
    wide?: boolean;
}

/** Ce que la visite fait en sortant : lancer la partie guidée, ou simplement se fermer. */
export interface WelcomeOpts {
    /** « C'est parti » de la dernière page : la partie guidée. */
    onPlay: () => void;
    /** Fermée sans lancer la partie (Fermer, la croix, Échap). */
    onClose?: () => void;
    /** Profondeur de la fenêtre (par défaut 60, au-dessus de l'accueil). */
    depth?: number;
}

/* ------------------------------------------------------------------------------------------------------------------
 * Petites briques de dessin
 * ---------------------------------------------------------------------------------------------------------------- */

/** Image posée et mise à l'échelle pour tenir dans size × size (rien si la texture manque). */
function icon(s: Scene, m: ModalWin, key: string, x: number, y: number, size: number) {
    if (!s.textures.exists(key)) return null;
    const im = s.add.image(x, y, key);
    im.setScale(size / Math.max(im.width, im.height));
    m.add(im);
    return im;
}

/** Texte courant (Nunito gras) qui tient dans sa zone : aucune ligne ne dépasse du cadre. */
function para(
    s: Scene,
    m: ModalWin,
    x: number,
    y: number,
    str: string,
    w: number,
    h: number,
    size: number,
    center = false,
) {
    const t = s.add
        .text(x, y, str, {
            fontFamily: FONT_BODY,
            fontStyle: '800',
            fontSize: `${size}px`,
            color: '#efe8d8',
            align: center ? 'center' : 'left',
            lineSpacing: 6,
            wordWrap: { width: w },
        })
        .setOrigin(center ? 0.5 : 0, 0);
    fit(t, w, h, size, 14);
    m.add(t);
    return t;
}

/** Médaillon rond de Dame Aube, la guide de la visite. */
function guide(s: Scene, m: ModalWin, box: Box) {
    const d = Math.min(box.w, box.h) * 0.8;
    icon(s, m, 'avatar_h_aube', box.x + box.w / 2, box.y + box.h / 2, d);
}

/* ------------------------------------------------------------------------------------------------------------------
 * Visuels des pages
 * ---------------------------------------------------------------------------------------------------------------- */

/** Captures du plateau de la page des règles (art/regles/), chargées à la demande sous la clé `regles_<nom>`. */
const RULES_SHOT = 'regles_';
const shotKey = (name: string) => RULES_SHOT + name;

/** Une capture du jeu, entière (« contain ») dans la zone, posée avec une ombre douce : pas de cadre dans le cadre. */
function screenshot(name: string) {
    return (s: Scene, m: ModalWin, box: Box) => {
        const key = shotKey(name);
        if (!s.textures.exists(key)) return; // pas encore chargée : la page se redessine à l'arrivée
        // les captures larges (ordinateur) perdent leurs bords de décor : le plateau, lui, reste entier
        const tex = s.textures.get(key),
            src = tex.getSourceImage() as { width: number; height: number };
        const cut = src.width > src.height ? 0.12 : 0;
        if (!tex.has('rogne'))
            tex.add('rogne', 0, Math.round(src.width * cut), 0, Math.round(src.width * (1 - 2 * cut)), src.height);
        const im = s.add.image(box.x + box.w / 2, box.y + box.h / 2, key, 'rogne');
        im.setScale(Math.min(box.w / im.width, box.h / im.height));
        m.add(softShadow(s, im.x, im.y, im.displayWidth, im.displayHeight), im);
    };
}

/** Illustration d'un peuple (la grande bannière de l'écran Factions). */
const factionArt = (id: string) => `faction_${id}`;

/** Bannière d'un peuple recadrée « cover » dans w × h, calée sur le haut (là où sont les personnages) ; Humains un
 *  peu plus bas, comme dans l'écran Factions (le roi était coupé). Rien si l'image n'est pas encore chargée. */
function banner(s: Scene, m: ModalWin, id: string, x: number, y: number, w: number, h: number) {
    const key = factionArt(id);
    if (!s.textures.exists(key)) return;
    const tex = s.textures.get(key),
        src = tex.getSourceImage() as { width: number; height: number };
    const fname = `accueil_${Math.round(w)}x${Math.round(h)}`;
    if (!tex.has(fname)) {
        const sc = Math.max(w / src.width, h / src.height),
            cw = Math.min(src.width, w / sc),
            ch = Math.min(src.height, h / sc);
        const top = (src.height - ch) * (id === 'humains' ? 0.4 : 0.12);
        tex.add(fname, 0, Math.round((src.width - cw) / 2), Math.round(top), Math.round(cw), Math.round(ch));
    }
    m.add(s.add.image(x, y, key, fname).setDisplaySize(w, h));
}

/** Une illustration par peuple, son nom par-dessus le bas sombre de l'image (dans la police du peuple).
 *  Ordinateur : les dix côte à côte ; téléphone : deux rangées de cinq. */
function drawFactions(s: Scene, m: ModalWin, box: Box) {
    const cols = LAND ? FACTIONS.length : Math.ceil(FACTIONS.length / 2),
        rows = Math.ceil(FACTIONS.length / cols);
    const cw = box.w / cols,
        ch = box.h / rows,
        gap = LAND ? 8 : 10;
    FACTIONS.forEach((f, i) => {
        const x = box.x + cw * (i % cols) + cw / 2,
            y = box.y + ch * Math.floor(i / cols) + ch / 2;
        banner(s, m, f.id, x, y, cw - gap, ch - gap);
        const size = LAND ? 30 : 32;
        const name = s.add
            .text(x, y + ch / 2 - gap - 8, f.name, {
                fontFamily: `"${f.font}", ${FONT}`,
                fontStyle: 'bold',
                fontSize: `${size}px`,
                color: '#ffe08a', // or partout : la couleur de certains peuples (Humains) se perd sur l'image sombre
                stroke: '#1a1208',
                strokeThickness: 6,
            })
            .setOrigin(0.5, 1);
        fit(name, cw - gap - 6, 50, size, 12);
        m.add(name);
    });
}

/** Une vraie carte du jeu, et la légende de ses repères (icônes du jeu + explication). */
function drawCard(s: Scene, m: ModalWin, box: Box) {
    const cw = Math.min(box.w * (LAND ? 0.36 : 0.34), (box.h / 1.333) * 0.98);
    const card = new CardView(s, 'h_archer_novice', cw, { still: true });
    card.setPosition(box.x + cw / 2 + 6, box.y + box.h / 2);
    m.add(card);
    const legend: [string, string][] = [
        [
            'i_lueur',
            L(
                'Coût en Lueur : plus la carte est puissante, plus elle coûte.',
                'Glimmer cost: the stronger the card, the more it costs.',
            ),
        ],
        ['i_atq', L('Attaque.', 'Attack.')],
        ['i_pv', L('Points de vie.', 'Health.')],
        ['i_tir', L('Épée : corps à corps. Arc : tir.', 'Sword: melee. Bow: ranged.')],
        ['i_rempart', L('Son effet, écrit sur la carte.', 'Its effect, written on the card.')],
    ];
    const lx = box.x + cw + (LAND ? 40 : 24),
        lw = box.x + box.w - lx,
        rh = box.h / legend.length,
        is = Math.min(rh * 0.7, LAND ? 70 : 76);
    legend.forEach(([key, str], i) => {
        const y = box.y + rh * i + rh / 2;
        icon(s, m, key, lx + is / 2, y, is);
        const t = para(s, m, lx + is + 18, y, str, lw - is - 18, rh - 8, 32);
        t.setY(y - t.displayHeight / 2);
    });
}

/** Une pile de dos de cartes et un paquet : le deck et la collection. */
function drawDeck(s: Scene, m: ModalWin, box: Box) {
    const cx = box.x + box.w / 2,
        cy = box.y + box.h / 2,
        cw = Math.min(box.w * 0.36, (box.h / 1.333) * 0.95);
    // éventail de trois cartes du même peuple (un deck = un seul peuple)
    ['h_fantassin', 'h_archer_novice', 'h_s_javelot'].forEach((id, i) => {
        const v = new CardView(s, id, cw, { still: true });
        v.setPosition(cx + (i - 1) * cw * 0.62, cy + Math.abs(i - 1) * 18).setAngle((i - 1) * 9);
        m.add(v);
    });
}

/** Le tas de gemmes, un paquet du marchand et le paquet mystère. */
function drawShop(s: Scene, m: ModalWin, box: Box) {
    const cy = box.y + box.h / 2,
        sz = Math.min(box.w / 3, box.h * 0.95);
    icon(s, m, 'gemmes_tas', box.x + box.w * 0.17, cy, sz * 0.9);
    icon(s, m, 'pack_humains', box.x + box.w * 0.52, cy, sz);
    icon(s, m, 'pack_mystere', box.x + box.w * 0.83, cy, sz);
}

/** Les quatre modes de jeu, avec leur image et leur nom. */
function drawModes(s: Scene, m: ModalWin, box: Box) {
    const modes: [string, string][] = [
        ['mode_solo', L('Solo', 'Solo')],
        ['mode_campagne', L('Campagnes', 'Campaigns')],
        ['mode_defi', L('Défis', 'Challenges')],
        ['mode_multi', L('Multijoueur', 'Multiplayer')],
    ];
    const cols = LAND ? 4 : 2,
        rows = 4 / cols,
        cw = box.w / cols,
        ch = box.h / rows;
    modes.forEach(([key, lab], i) => {
        const x = box.x + cw * (i % cols) + cw / 2,
            y = box.y + ch * Math.floor(i / cols);
        const im = icon(s, m, key, x, y + (ch - 56) / 2, Math.min(cw - 20, ch - 60));
        if (im) {
            // l'image du mode est rognée en vignette carrée pour rester dans sa case
            const side = Math.min(im.width, im.height);
            im.setCrop((im.width - side) / 2, (im.height - side) / 2, side, side);
            im.setScale(Math.min(cw - 20, ch - 60) / side);
        }
        const t = text(s, x, y + ch - 26, lab, LAND ? 32 : 34, '#ffe08a');
        fit(t, cw - 10, 44, LAND ? 32 : 34, 14);
        m.add(t);
    });
}

/* ------------------------------------------------------------------------------------------------------------------
 * Les pages (textes écrits à la main, FR / EN)
 * ---------------------------------------------------------------------------------------------------------------- */

function pages(): Page[] {
    // captures du mode d'affichage du joueur : paysage sur ordinateur, portrait sur téléphone
    const board = LAND ? 'plateau' : 'plateau-mobile',
        attack = LAND ? 'attaque' : 'attaque-mobile';
    return [
        {
            title: L('Bienvenue à Crépuscule', 'Welcome to Crépuscule'),
            body: L(
                'Je suis Dame Aube. Crépuscule est un jeu de cartes en duel : deux héros s’affrontent, chacun avec son paquet de cartes.',
                'I am Lady Dawn. Crépuscule is a dueling card game: two heroes clash, each with their own pack of cards.',
            ),
            draw: guide,
        },
        {
            title: L('Une partie', 'A game'),
            body: L(
                `Chacun pose ses guerriers sur le plateau : ils combattent ceux d’en face. Le premier qui détruit le Cœur adverse (${CONFIG.HEART} PV) gagne.`,
                `Each player puts warriors on the board, and they fight the ones across. The first to destroy the enemy Heart (${CONFIG.HEART} HP) wins.`,
            ),
            draw: screenshot(board),
            needs: () => [shotKey(board)],
            wide: true,
        },
        {
            title: L('Ton tour', 'Your turn'),
            body: L(
                'Tu pioches une carte. Tu poses des cartes en payant leur coût en Lueur (+1 par tour). Tes guerriers attaquent. Puis : Fin du tour.',
                'You draw a card. You play cards by paying their Glimmer cost (+1 per turn). Your warriors attack. Then: End turn.',
            ),
            draw: screenshot(attack),
            needs: () => [shotKey(attack)],
            wide: true,
        },
        {
            title: L('Les cartes', 'The cards'),
            body: L(
                'Une carte, c’est un guerrier à poser sur le plateau, ou un sort qui agit tout de suite.',
                'A card is either a warrior you place on the board, or a spell that takes effect at once.',
            ),
            draw: drawCard,
            wide: true,
        },
        {
            title: L('Peuples et héros', 'Peoples and heroes'),
            body: L(
                `Chaque carte appartient à l’un des ${FACTIONS.length} peuples. Avant la bataille, choisis ton peuple et l’un de ses héros.`,
                `Every card belongs to one of the ${FACTIONS.length} peoples. Before battle, pick your people and one of its heroes.`,
            ),
            draw: drawFactions,
            needs: () => FACTIONS.map((f) => factionArt(f.id)),
            wide: true,
        },
        {
            title: L('Ton deck', 'Your deck'),
            body: L(
                `Ton deck, ce sont les ${CONFIG.DECK_SIZE} cartes d’un peuple que tu emmènes au combat. Un deck est déjà prêt pour chaque peuple : change-le dans Collection.`,
                `Your deck is the ${CONFIG.DECK_SIZE} cards of one people you take into battle. A deck is ready for every people: change it in Collection.`,
            ),
            draw: drawDeck,
        },
        {
            title: L('Gagner des cartes', 'Earning cards'),
            body: L(
                `Tes victoires et tes quêtes rapportent des gemmes. À la Boutique, ${PACK_PRICE} gemmes = un paquet de ${PACK_SIZE} nouvelles cartes.`,
                `Your victories and quests earn gems. In the Shop, ${PACK_PRICE} gems = a pack of ${PACK_SIZE} new cards.`,
            ),
            draw: drawShop,
        },
        {
            title: L('Où combattre', 'Where to fight'),
            body: L(
                'Solo, Campagnes, Défis ou Multijoueur : tout part du bouton Jouer.',
                'Solo, Campaigns, Challenges or Multiplayer: it all starts from the Play button.',
            ),
            draw: drawModes,
            wide: true,
        },
        {
            title: L('À toi de jouer', 'Your turn to play'),
            body: L(
                'Place à la pratique : une courte partie guidée, et tu sais tout.',
                'Now for practice: a short guided game, and you’ll know it all.',
            ),
            draw: guide,
        },
    ];
}

/* ------------------------------------------------------------------------------------------------------------------
 * La fenêtre
 * ---------------------------------------------------------------------------------------------------------------- */

/** Charge les images manquantes (téléphone) puis appelle `done` ; rien à faire si elles sont toutes là. */
function whenLoaded(s: Scene, keys: string[], done: () => void) {
    const miss = keys.filter((k) => !s.textures.exists(k));
    if (!miss.length) return;
    if (s.load.isLoading()) {
        s.load.once('complete', done); // déjà en route (page tournée pendant le chargement) : on attend la fin
        return;
    }
    const v = (globalThis as { CREP_V?: string }).CREP_V;
    s.load.setPath('');
    // captures des règles : toujours à la demande (jamais chargées au démarrage) ; le reste : chargement de l'écran
    for (const k of miss.filter((k) => k.startsWith(RULES_SHOT)))
        s.load.image(k, `art/regles/${k.slice(RULES_SHOT.length)}.webp${v ? `?v=${v}` : ''}`);
    loadLazy(
        s,
        miss.filter((k) => !k.startsWith(RULES_SHOT)),
    );
    if (!s.load.list.size) return; // rien à charger (images absentes du jeu) : la page reste telle quelle
    s.load.once('complete', done);
    s.load.start();
}

/** Points de pagination (touchables : aller directement à une page). */
function drawDots(s: Scene, m: ModalWin, y: number, n: number, cur: number, go: (i: number) => void) {
    const gap = 44;
    for (let i = 0; i < n; i++) {
        const x = W / 2 + (i - (n - 1) / 2) * gap;
        const on = i === cur;
        const dot = s.add
            .circle(x, y, on ? 13 : 9, on ? 0xffe08a : 0x6b5a3a)
            .setStrokeStyle(3, 0x2a1a0c)
            .setInteractive({ useHandCursor: true });
        dot.input!.hitArea = new Phaser.Geom.Circle(dot.radius, dot.radius, 22); // grande zone : facile au doigt
        dot.on('pointerup', () => i !== cur && go(i));
        m.add(dot);
    }
}

/** Ouvre la visite de bienvenue à la page `start`. Changer de page reconstruit la fenêtre à l'identique, sans animation. */
export function openWelcome(s: Scene, o: WelcomeOpts, start = 0, again = false) {
    const all = pages();
    const i = Math.max(0, Math.min(all.length - 1, start));
    const p = all[i],
        last = i === all.length - 1;
    let turning = false; // la fenêtre est refermée pour changer de page : ce n'est pas une sortie
    const go = (k: number) => {
        sfx('card');
        turning = true;
        m.close(true);
        openWelcome(s, o, k, true);
    };
    const BW = LAND ? 280 : 300;
    const m = modal(s, {
        w: LAND ? 1500 : 980,
        h: LAND ? 1000 : Math.min(H - 60, 1760),
        depth: o.depth ?? 60,
        veilAlpha: 0.82,
        veilClose: false,
        animate: !again,
        title: p.title,
        subtitle: L(`${i + 1} / ${all.length}`, `${i + 1} / ${all.length}`),
        buttons: [
            ...(i > 0 ? [{ label: L('Précédent', 'Back'), fn: () => go(i - 1), w: BW }] : []),
            last
                ? {
                      label: L('C’est parti', 'Let’s go'),
                      fn: () => {
                          turning = true;
                          m.close();
                          o.onPlay();
                      },
                      primary: true,
                      w: BW,
                  }
                : { label: L('Suivant', 'Next'), fn: () => go(i + 1), primary: true, w: BW },
        ],
        onClose: () => {
            if (!turning) o.onClose?.();
        },
    });
    // corps : visuel puis texte (ordinateur : côte à côte ; téléphone : l'un sous l'autre), points de pagination en bas
    const b = m.body,
        DOTS = 50;
    const inner = { x: b.x + 10, y: b.y + 10, w: b.w - 20, h: b.h - DOTS - 20 };
    const wide = !!p.wide;
    let vis: Box, txt: Box;
    if (LAND && !wide) {
        vis = { x: inner.x, y: inner.y, w: inner.w * 0.38, h: inner.h };
        txt = { x: inner.x + inner.w * 0.42, y: inner.y, w: inner.w * 0.58, h: inner.h };
    } else {
        const vh = inner.h * (LAND ? 0.76 : 0.66);
        vis = { x: inner.x, y: inner.y, w: inner.w, h: vh };
        txt = { x: inner.x, y: inner.y + vh + 24, w: inner.w, h: inner.h - vh - 24 };
    }
    p.draw(s, m, vis);
    // images de toute la visite chargées dès l'ouverture (les pages suivantes s'affichent sans attendre) ; la page
    // courante n'est redessinée que s'il lui en manquait
    const missing = (p.needs?.() ?? []).some((k) => !s.textures.exists(k));
    whenLoaded(
        s,
        all.flatMap((q) => q.needs?.() ?? []),
        () => {
            if (!missing || m.closed || turning) return;
            turning = true;
            m.close(true);
            openWelcome(s, o, i, true);
        },
    );
    const big = LAND && !wide;
    const t = para(s, m, txt.x + txt.w / 2, txt.y, p.body, txt.w, txt.h, big ? 40 : LAND ? 34 : 38, true);
    if (big) t.setY(txt.y + (txt.h - t.displayHeight) / 2); // à côté du visuel : centré en hauteur
    drawDots(s, m, b.y + b.h - DOTS / 2, all.length, i, go);
    return m;
}
