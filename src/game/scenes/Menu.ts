// Accueil : en-tête (gemmes, profil, son ; Règles et Lexique dans le menu), logo, vitrine du deck actif, Jouer, barre d'icônes.
import * as Phaser from 'phaser';
import { CONFIG } from '../../config.ts';
import { FACTION } from '../../factions.ts';
import { sfx } from '../audio.ts';
import { history } from '../session.ts';
import { collection, dailyReady, msToNextDaily, pendingPacks } from '../collection.ts';
import { claimQuest, msToNextWeek, quests, questsReady, questText, rerollQuest, weekly } from '../quests.ts';
import { account, logout, scheduleSync } from '../account.ts';
import { accountBar, GEM_ICON, gemIcon, textY } from '../account-bar.ts';
import { myTitle, titleText } from '../challenges.ts';
import { pendingCode, showWaiting } from '../online.ts';
import { unseenCount } from '../achievements.ts';
import { openWelcome } from '../welcome.ts';
import { abandonDuel, friendsBadge, onFriendsChange } from '../friends.ts';
import { openFriends } from '../friends-win.ts';
import { music } from '../audio.ts';
import { deckShowcase, SHOWCASE_H, SHOWCASE_W } from '../deck-showcase.ts';
import { loadActive } from '../state.ts';
import {
    BODY_STYLE,
    button,
    countBadge,
    cover,
    dropMenu,
    fit,
    fitLine,
    flyGems,
    FONT,
    GEM_RATIO,
    H,
    header,
    helpButton,
    hoverScale,
    HOVER,
    LAND,
    type MenuRow,
    modal,
    optionsButtons,
    OY,
    panel,
    roundButton,
    settingsRows,
    soundButton,
    sparks,
    text,
    texOr,
    W,
} from '../ui.ts';
import { L, P } from '../../i18n.ts';
import { markTrophiesSeen, openRanking, seenTrophies, tierOf } from '../trophies.ts';

/** Règles en pages courtes : icônes, titre, 2 ou 3 phrases. */
const RULES: { icons: string[]; title: string; text: string }[] = [
    {
        icons: ['i_lueur'],
        title: L('La Lueur', 'Glimmer'),
        text: L(
            `Chaque carte coûte de la Lueur : 1 au premier tour, +1 par tour jusqu'à ${CONFIG.MAX_MANA}.\nTout le monde pioche à chaque début de tour. Le 2e joueur reçoit +${CONFIG.SECOND_FIRST_TURN} Lueur ${CONFIG.SECOND_TURNS === 1 ? 'à son premier tour' : `à ses ${CONFIG.SECOND_TURNS} premiers tours`}.`,
            `Every card costs Glimmer: 1 on your first turn, +1 each turn up to ${CONFIG.MAX_MANA}.\nEveryone draws at the start of each turn. The second player gets +${CONFIG.SECOND_FIRST_TURN} Glimmer on their first ${CONFIG.SECOND_TURNS} turns.`,
        ),
    },
    {
        icons: ['i_rempart', 'emplacement'],
        title: L('Deux lignes', 'Two rows'),
        text: L(
            `Ton plateau a 2 lignes de ${CONFIG.ROW_SIZE} emplacements.\nLa 1re ligne protège : au corps à corps, on ne peut viser qu'elle et les créatures de 2e ligne qui n'ont personne devant elles (à découvert). Le reste de la 2e ligne n'est exposé qu'aux attaques à distance.`,
            `Your board has 2 rows of ${CONFIG.ROW_SIZE} slots.\nThe front row protects: in melee, you can only target it and back-row creatures with nobody in front of them (exposed). The rest of the back row can only be hit by ranged attacks.`,
        ),
    },
    {
        icons: ['i_melee', 'i_tir'],
        title: L('Corps à corps et tir', 'Melee and ranged'),
        text: L(
            "Corps à corps (badge orange) : vise la 1re ligne adverse et la 2e ligne à découvert ; en 2e ligne, il n'attaque que si l'emplacement devant lui est libre.\nÀ distance (badge vert : archers, mages, chamans, lanceurs) : attaque depuis n'importe quelle ligne, vise n'importe quelle créature et ne subit jamais de riposte.",
            'Melee (orange badge): targets the enemy front row and exposed back-row creatures; from the back row, it only attacks if the slot in front of it is empty.\nRanged (green badge: archers, mages, shamans, throwers): attacks from either row, targets any creature and never takes retaliation.',
        ),
    },
    {
        icons: ['i_coeur'],
        title: L('Le Cœur', 'The Heart'),
        text: L(
            `${CONFIG.HEART} PV. Le héros devient attaquable dès qu'une colonne adverse est vide sur les deux lignes (une brèche, signalée par un panneau danger) : n'importe laquelle de tes créatures peut alors le frapper. Un Rempart en 1re ligne doit être abattu d'abord.\nChaque coup retire 1 PV, quelle que soit la force. Cœur à 0 : défaite.`,
            `${CONFIG.HEART} HP. The hero can be attacked as soon as an enemy column is empty in both rows (a breach, marked by a danger sign): any of your creatures can then hit it. A Bulwark in the front row must be taken down first.\nEach hit removes 1 HP, whatever its strength. Heart at 0: defeat.`,
        ),
    },
    {
        icons: ['avatar_h_aube', 'avatar_o_grok'],
        title: L('Les héros', 'Heroes'),
        text: L(
            "Choisis un héros par camp. Son pouvoir s'utilise une fois par tour, contre de la Lueur, en touchant son portrait.",
            'Pick a hero for each side. Their power can be used once per turn, for some Glimmer, by tapping their portrait.',
        ),
    },
    {
        icons: ['i_sommeil'],
        title: L('Ton tour', 'Your turn'),
        text: L(
            `Pose des cartes, attaque avec les créatures prêtes (halo vert), déplace une créature d'une ligne à l'autre ou rappelle-la en main (${CONFIG.RECALL_COST} Lueur).\nUne créature posée ce tour-ci dort, sauf Raid.`,
            `Play cards, attack with ready creatures (green glow), move a creature from one row to the other or recall it to your hand (${CONFIG.RECALL_COST} Glimmer).\nA creature played this turn is asleep, unless it has Charge.`,
        ),
    },
    {
        icons: ['i_rempart', 'i_armure', 'i_venin', 'i_perforant', 'i_raid'],
        title: L('Mots-clés', 'Keywords'),
        text: L(
            "Rempart : à attaquer en premier. Armure : absorbe le prochain dégât. Venin : empoisonne (−1 PV par tour pendant 3 tours). Perforant : l'excédent traverse (carte derrière, puis Cœur). Raid : attaque dès sa pose.",
            "Bulwark: must be attacked first. Armor: absorbs the next damage. Venom: poisons (−1 HP per turn for 3 turns). Piercing: excess goes through (card behind, then Heart). Charge: attacks as soon as it's played.",
        ),
    },
    {
        icons: ['i_jour', 'i_nuit'],
        title: L('Jour, nuit, événements', 'Day, night, events'),
        text: L(
            'Le jour et la nuit alternent à chaque tour complet : les Humains brillent le jour, les Orcs la nuit (cartes dorées).\nUn événement de bataille change les règles une manche sur trois.',
            'Day and night alternate every full turn: Humans shine by day, Orcs by night (golden cards).\nA battle event changes the rules one round in three.',
        ),
    },
    {
        icons: ['gemme_verte', 'pack_humains'],
        title: L('Collection', 'Collection'),
        text: L(
            `Gagne des gemmes à chaque partie et achète des packs à la boutique. Deck : ${CONFIG.DECK_SIZE} cartes, autant d'exemplaires d'une carte classique que tu en possèdes, 2 au plus pour une rare, 1 pour une légendaire.\nPas de limite de tours : pioche vide = ${CONFIG.FATIGUE} PV perdu par tour.`,
            `Earn gems every game and buy packs in the shop. Deck: ${CONFIG.DECK_SIZE} cards, as many copies of a Classic card as you own, 2 at most for a Rare, 1 for a Legendary.\nNo turn limit: empty deck = ${CONFIG.FATIGUE} HP lost per turn.`,
        ),
    },
];
/** Bouton « Installer » : fenêtre d'installation du navigateur si elle est encore disponible (une seule fois par
 *  événement), sinon les instructions à la main (src/web/install.html, window.crepInstallHelp). */
type InstallWin = {
    crepInstall?: { prompt(): void; userChoice: Promise<{ outcome: string }> } | null;
    crepInstallHelp?: () => void;
};
function askInstall(after: () => void) {
    const w = window as unknown as InstallWin;
    if (w.crepInstallHelp) {
        w.crepInstallHelp();
        return;
    }
    const ev = w.crepInstall;
    if (!ev) return;
    w.crepInstall = null;
    try {
        ev.prompt();
    } catch {
        /* déjà utilisé */
    }
    void ev.userChoice.then(() => after());
}
/** Dans l'appli Android (APK) : noté par src/web/install.html au premier chargement. */
function inAndroidApp(): boolean {
    try {
        return !!sessionStorage.getItem('crep-in-app');
    } catch {
        return false;
    }
}
/** Ouvert depuis une icône de l'écran d'accueil (raccourci du navigateur, ou appli). */
function fromHomeScreen(): boolean {
    return (
        matchMedia('(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)').matches ||
        !!(navigator as unknown as { standalone?: boolean }).standalone
    );
}
/**
 * Téléphone hors appli installée : le bouton reste proposé. Sur Android, seul l'APK compte comme installé (l'ancien
 * raccourci propose de télécharger l'appli) ; sur iPhone, le raccourci de l'écran d'accueil suffit.
 */
const CAN_INSTALL_BY_HAND = /Android/i.test(navigator.userAgent)
    ? !inAndroidApp()
    : /iPhone|iPad|iPod/i.test(navigator.userAgent) && !fromHomeScreen();

/** La fenêtre d'attente d'une partie en ligne a déjà été rouverte depuis le chargement de la page (une seule fois). */
let waitingReopened = false;

/** Échelle, centre de la vitrine du deck actif et centre du bouton Jouer sur l'accueil. */
type HomeLayout = { sc: number; showY: number; py: number };

/**
 * Accueil en paysage : la vitrine juste sous le logo, Jouer dessous (vers le milieu de l'espace libre).
 *
 * @param logoBottom  bas du logo
 * @param free        hauteur libre entre le logo et le dock
 * @param PH          hauteur du bouton Jouer
 */
function homeLayoutLand(logoBottom: number, free: number, PH: number): HomeLayout {
    const sc = 1,
        showH = SHOWCASE_H * sc,
        showY = logoBottom + 16 + showH / 2;
    return { sc, showY, py: Math.max(logoBottom + free * 0.42, showY + showH / 2 + 40 + PH / 2) };
}

/**
 * Accueil en portrait (façon jeu mobile) : Jouer posé juste au-dessus de la barre du bas, sous le pouce ;
 * la vitrine, agrandie selon la place, centrée entre le logo et Jouer. Aucun grand vide en bas d'écran.
 *
 * @param logoBottom  bas du logo
 * @param barTop      haut de la barre d'icônes
 * @param PH          hauteur du bouton Jouer
 */
function homeLayoutPortrait(logoBottom: number, barTop: number, PH: number): HomeLayout {
    const py = barTop - 90 - PH / 2;
    const room = py - PH / 2 - logoBottom; // entre le logo et le haut de Jouer
    const sc = Math.max(1.2, Math.min(1.6, (room - 120) / SHOWCASE_H));
    return { sc, showY: logoBottom + room / 2, py };
}

export class MenuScene extends Phaser.Scene {
    constructor() {
        super('menu');
    }

    create() {
        abandonDuel(); // retour à l'accueil : duel en préparation abandonné (l'hôte est prévenu)
        cover(this, 'fond_menu');
        this.add.rectangle(W / 2, H / 2, W, H, 0x0b0d14, 0.35).setDepth(-9);
        music.play('menu');
        // en-tête : gemmes à gauche ; profil et son à droite (grands : lisibles sur téléphone)
        const HY = LAND ? 70 : 96,
            hs = LAND ? 1 : 1.25;
        header(this, { height: HY * 2 });
        // gemmes et trophées côte à côte
        const stack = false,
            gs = hs,
            gy = textY(HY, hs); // au milieu de la bande sombre (comme sur les autres écrans)
        this.gemIcon = gemIcon(this, 0, gy, GEM_ICON * gs, 40);
        this.gemIcon.setX(40 * gs + this.gemIcon.displayWidth / 2);
        const gemTx = text(
            this,
            40 * gs + this.gemIcon.displayWidth + 10 * gs,
            gy,
            String(collection.gems),
            36 * gs,
            '#8dff7a',
        )
            .setOrigin(0, 0.5)
            .setDepth(40);
        this.gemTx = gemTx;
        if (account.online && account.pseudo)
            this.trophyCounter(
                stack ? 64 * gs : gemTx.x + gemTx.width + 44 * hs,
                stack ? HY + 34 : gy,
                stack ? gs : hs,
            );
        // changement d'écran en fondu (en-tête et grands choix)
        const go = (key: string, data?: object) => {
            sfx('click');
            this.cameras.main.fadeOut(220, 5, 6, 10);
            this.time.delayedCall(230, () => this.scene.start(key, data));
        };
        // à droite : le menu (☰, ou le pseudo ▾ une fois connecté) et Amis
        const RB = 70 * hs;
        // connecté : langue, lexique et son passent dans le menu du compte ; seul « Amis » reste en bouton
        const signedIn = !!(account.online && account.pseudo);
        // bouton Amis (chopes de bière), au bord droit comme les autres boutons ronds
        const AX = W - RB;
        // Historique, Installer (et, via les réglages communs, Règles et Lexique) : dans le menu
        const menuRows: MenuRow[] = [
            {
                img: texOr(this, 'nav_historique', 'i_sablier'),
                label: L('Historique', 'History'),
                fn: () => this.showHistory(),
            },
        ];
        // installer l'application : seulement quand le navigateur le propose (ou à la main sur Android)
        if ((window as unknown as InstallWin).crepInstall || CAN_INSTALL_BY_HAND)
            menuRows.push({
                img: texOr(this, 'nav_installer', 'i_jouer_rejoindre'),
                label: L('Installer le jeu', 'Install the game'),
                fn: () => askInstall(() => this.scene.restart()),
            });
        if (!signedIn) optionsButtons(this, W - RB, HY, { scale: hs, depth: 40, rows: menuRows, menu: true });
        if (signedIn) accountBar(this, AX, HY, hs, 40, menuRows);
        // partie en ligne créée et en attente d'un adversaire : rappel sous l'en-tête, toucher = réafficher le code
        const pend = account.online ? pendingCode() : null;
        if (pend) {
            const by0 = HY * 2 + 50;
            const g = this.add.graphics().setDepth(41);
            const t = text(
                this,
                W / 2,
                by0,
                L(`Partie en attente · ${pend} · toucher pour l’afficher`, `Game waiting · ${pend} · tap to show`),
                30 * hs,
                '#3b2604',
            ).setDepth(42);
            fit(t, W - 160, 50, 30 * hs, 16);
            const bw = t.width + 60,
                bh = t.height + 24;
            g.fillStyle(0xf0c24b, 1)
                .fillRoundedRect(W / 2 - bw / 2, by0 - bh / 2, bw, bh, 16)
                .lineStyle(3, 0x3b2604, 1)
                .strokeRoundedRect(W / 2 - bw / 2, by0 - bh / 2, bw, bh, 16);
            this.tweens.add({ targets: [g, t], alpha: 0.65, duration: 800, yoyo: true, repeat: -1 });
            const reopen = () =>
                showWaiting(
                    pend,
                    (code) => this.scene.start('play', { code }),
                    () => {
                        g.destroy();
                        t.destroy();
                    },
                );
            t.setInteractive({ useHandCursor: true }).on('pointerup', reopen);
            // page rechargée pendant l'attente (« Nouvelle version »…) : on retrouve directement la fenêtre d'attente
            if (!waitingReopened) {
                waitingReopened = true;
                this.time.delayedCall(600, reopen);
            }
        }
        // logo, puis les grands choix
        const logo = this.add.image(W / 2, 0, 'logo').setDepth(42);
        logo.setScale((LAND ? 440 : 680) / logo.width).setAlpha(0);
        // ordinateur : dans le bandeau (au centre, libre) ; téléphone : entièrement sous le bandeau
        // téléphone : juste sous le bandeau (le héros et Jouer suivent, plus haut dans l'écran)
        const ly = LAND ? 14 + logo.displayHeight / 2 : HY * 2 + 70 + logo.displayHeight / 2;
        this.tweens.add({ targets: logo, alpha: 1, y: ly, duration: 600, ease: 'Back.out' });
        const items: [string, () => void, boolean][] = [
            [L('Jouer', 'Play'), () => go('modes'), true],
            [L('Collection', 'Collection'), () => go('factions', { next: 'deck' }), false],
            [L('Boutique', 'Shop'), () => go('shop', { back: 'menu' }), false],
            [L('Quêtes', 'Quests'), () => this.showQuests(() => this.scene.restart()), false],
            [L('Profil', 'Profile'), () => go('profil', { back: 'menu', pseudo: account.pseudo }), false],
            ...(account.online && account.pseudo
                ? [[L('Classement', 'Ranking'), () => void openRanking(), false] as [string, () => void, boolean]]
                : []),
        ];
        let seenTuto = true;
        try {
            seenTuto = localStorage.getItem('crepuscule.tuto') !== null;
        } catch {
            /* ignoré */
        }
        if (!seenTuto) this.time.delayedCall(700, () => this.askTuto(() => go('play', { tuto: true })));
        // grand bouton Jouer au centre, barre d'icônes en bas (téléphone : toute la largeur ; ordinateur : dock centré)
        this.homeMenu(go, LAND ? 250 : ly + logo.displayHeight / 2, items.slice(1));
        return;
    }

    /** Accueil : vitrine du deck actif et grand bouton Jouer au centre, barre d'icônes en bas (Collection,
     *  Boutique, Quêtes, Profil, Classement), façon jeu mobile. Téléphone : barre fixe sur toute la largeur ;
     *  ordinateur : dock centré. */
    private homeMenu(
        go: (key: string, data?: object) => void,
        logoBottom: number,
        nav: [string, () => void, boolean][],
    ) {
        const TW = LAND ? Math.min(150, 760 / nav.length) : W / nav.length,
            BAR = LAND ? 180 : 250,
            IS = LAND ? 100 : 130,
            LS = LAND ? 24 : 30;
        const x0 = LAND ? W / 2 - (TW * nav.length) / 2 : 0,
            barTop = H - BAR - (LAND ? 28 : 0);
        const bar = this.add.graphics().setDepth(30);
        if (LAND) {
            // dock : plaque sombre arrondie, liseré doré
            bar.fillStyle(0x0b0d14, 0.88).fillRoundedRect(x0 - 16, barTop, TW * nav.length + 32, BAR, 28);
            bar.lineStyle(4, 0xb98a4a, 1).strokeRoundedRect(x0 - 16, barTop, TW * nav.length + 32, BAR, 28);
        } else {
            // barre du bas : fond sombre, filet doré
            bar.fillGradientStyle(0x1a1420, 0x1a1420, 0x07080d, 0x07080d, 0.97).fillRect(0, barTop, W, BAR);
            bar.fillStyle(0xb98a4a, 1)
                .fillRect(0, barTop, W, 5)
                .fillStyle(0x3b2a14, 1)
                .fillRect(0, barTop + 5, W, 3);
        }
        const ICON: Record<string, string[]> = {
            [L('Boutique', 'Shop')]: ['nav_boutique', 'i_recompense'],
            [L('Collection', 'Collection')]: ['nav_collection', 'i_sort'],
            [L('Classement', 'Ranking')]: ['nav_classement', 'i_classement'],
            [L('Quêtes', 'Quests')]: ['nav_quetes', 'i_parchemin'],
            [L('Profil', 'Profile')]: ['nav_profil', 'i_haut_fait'],
        };
        const cw = TW,
            iy = barTop + BAR * 0.42;
        nav.forEach(([label, fn], i) => {
            const x = x0 + cw * (i + 0.5);
            if (i) bar.fillStyle(0x3b2a14, 0.8).fillRect(x0 + cw * i - 1, barTop + 30, 2, BAR - 60);
            const key = (ICON[label] ?? []).find((k) => this.textures.exists(k));
            const c = this.add.container(x, iy).setDepth(31);
            if (key) {
                const im = this.add.image(0, 0, key);
                im.setScale(Math.min(IS / im.width, (IS * 1.12) / im.height));
                c.add(im);
            }
            const lb = text(this, x, barTop + BAR - (LAND ? 32 : 46), label, LS, '#f3ead8', {
                stroke: '#0b0d14',
                strokeThickness: 6,
            }).setDepth(31);
            fit(lb, cw - 12, LS + 10, LS, 12);
            // ordinateur : l'icône grossit au survol
            // cadeau du jour pas encore ouvert : pastille qui sautille sur la Boutique
            if (label === L('Boutique', 'Shop') && dailyReady() && this.textures.exists('i_cadeau')) {
                const gift = this.add.image(46, -46, 'i_cadeau').setDisplaySize(70, 70);
                c.add(gift);
                this.tweens.add({
                    targets: gift,
                    angle: { from: -10, to: 10 },
                    y: gift.y - 8,
                    duration: 520,
                    yoyo: true,
                    repeat: -1,
                    ease: 'Sine.inOut',
                });
            }
            // quête accomplie dont la récompense attend : pastille rouge avec le nombre
            // (et sur la Boutique : packs gagnés en campagne qui attendent d'être ouverts)
            const ready =
                label === L('Quêtes', 'Quests')
                    ? questsReady()
                    : label === L('Boutique', 'Shop')
                      ? pendingPacks().length
                      : label === L('Profil', 'Profile')
                        ? unseenCount()
                        : 0;
            if (ready) {
                const dx = label === L('Boutique', 'Shop') ? -44 : 44; // Boutique : à gauche, le cadeau du jour est à droite
                const badge = countBadge(this, dx, -44, ready, 24);
                c.add(badge);
                this.tweens.add({
                    targets: badge,
                    scale: { from: 1, to: 1.15 },
                    duration: 500,
                    yoyo: true,
                    repeat: -1,
                });
            }
            const z = this.add
                .zone(x, barTop + BAR / 2, cw, BAR)
                .setDepth(32)
                .setInteractive({ useHandCursor: true });
            z.on('pointerdown', () => this.tweens.add({ targets: c, scale: 0.88, duration: 80 }));
            hoverScale(z, { target: c, when: () => LAND });
            z.on('pointerup', () => {
                this.tweens.add({ targets: c, scale: 1, duration: 100 });
                fn();
            });
            c.setScale(0.6).setAlpha(0);
            this.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 320, delay: 200 + i * 60, ease: 'Back.out' });
        });
        // Jouer : grand, au milieu de l'espace libre
        const free = barTop - logoBottom;
        const PW = LAND ? 640 : 820,
            PH = LAND ? 150 : 210;
        // le deck actif en vitrine sous le logo (toucher : « Mes decks »), Jouer dessous
        const { sc, showY, py } = LAND
            ? homeLayoutLand(logoBottom, free, PH)
            : homeLayoutPortrait(logoBottom, barTop, PH);
        const playable = loadActive();
        deckShowcase(this, W / 2, showY, sc, playable, () => {
            this.cameras.main.fadeOut(220, 5, 6, 10);
            this.time.delayedCall(230, () => this.scene.start('decks')); // « Mes decks »
        }).setDepth(20);
        const play = button(this, W / 2, py, PW, L('Jouer', 'Play'), () => go('modes'), true, PH).setDepth(20);
        if (this.textures.exists('i_combat'))
            play.add(this.add.image(-PW / 2 + PH * 0.62, -4, 'i_combat').setDisplaySize(PH * 0.72, PH * 0.72));
        this.tweens.add({
            targets: play,
            scale: { from: 1, to: 1.04 },
            duration: 900,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.inOut',
        });
    }

    /** Compteur de trophées : emblème du rang, coupe et nombre ; s'il a changé depuis la dernière visite (partie en
     *  ligne), le nombre défile de l'ancienne valeur à la nouvelle, avec « +28 » vert qui s'envole ou « −12 » rouge. */
    private trophyCounter(x: number, y: number, hs: number) {
        const now = account.trophies,
            seen = seenTrophies() ?? now,
            tier = tierOf(seen);
        const emb = this.add
            .image(x, y, `rang_${tier.id}`)
            .setDisplaySize(52 * hs, 52 * hs)
            .setDepth(40)
            .setVisible(false); // le blason du rang est déjà à côté du pseudo : gardé caché, sert de repère aux éclats
        const cup = this.add
            .image(x, y, 'i_trophee')
            .setDisplaySize(38 * hs, 38 * hs)
            .setDepth(40);
        const tx = text(this, x + 26 * hs, y, String(seen), 36 * hs, '#ffe08a')
            .setOrigin(0, 0.5)
            .setDepth(40);
        const z = this.add
            .zone(x + 30 * hs, y, 120 * hs, 70 * hs)
            .setDepth(41)
            .setInteractive({ useHandCursor: true });
        z.on('pointerup', () => {
            sfx('click');
            void openRanking('ligues');
        });
        markTrophiesSeen(now);
        if (seen === now) return;
        const up = now > seen,
            d = now - seen;
        this.time.delayedCall(700, () => {
            if (!tx.active) return;
            const fly = text(
                this,
                tx.x + tx.width + 16 * hs,
                y,
                `${up ? '+' : '−'}${Math.abs(d)}`,
                36 * hs,
                up ? '#8dff9a' : '#ff8a7a',
            )
                .setOrigin(0, 0.5)
                .setDepth(42);
            this.tweens.add({
                targets: fly,
                y: y - 60 * hs,
                alpha: { from: 1, to: 0 },
                duration: 1600,
                delay: 300,
                ease: 'Cubic.out',
                onComplete: () => fly.destroy(),
            });
            tx.setColor(up ? '#8dff9a' : '#ff8a7a');
            sfx(up ? 'chime' : 'armor');
            // le nombre défile, la coupe rebondit à chaque pas
            this.tweens.addCounter({
                from: seen,
                to: now,
                duration: Math.min(1400, 300 + Math.abs(d) * 25),
                ease: 'Cubic.out',
                onUpdate: (tw) => {
                    const v = Math.round(tw.getValue() ?? now);
                    if (tx.text !== String(v)) {
                        tx.setText(String(v));
                        cup.setScale(cup.scaleX);
                    }
                },
                onComplete: () => {
                    tx.setText(String(now));
                    this.tweens.add({
                        targets: tx,
                        scale: { from: 1.35, to: 1 },
                        duration: 380,
                        ease: 'Back.out',
                        onComplete: () => tx.setColor('#ffe08a'),
                    });
                    const nt = tierOf(now);
                    if (nt.id !== tier.id) {
                        // nouveau palier : l'emblème change avec un éclat
                        emb.setTexture(`rang_${nt.id}`).setDisplaySize(62 * hs, 62 * hs);
                        this.tweens.add({
                            targets: emb,
                            scale: { from: emb.scaleX * 1.8, to: emb.scaleX },
                            duration: 600,
                            ease: 'Back.out',
                        });
                        if (up) sparks(this, emb.x, emb.y, 0xffe08a, 30, 500);
                    }
                },
            });
            this.tweens.add({
                targets: cup,
                angle: { from: up ? -14 : 14, to: 0 },
                y: { from: y - (up ? 12 : -6) * hs, to: y },
                duration: 300,
                repeat: 3,
                ease: 'Sine.out',
            });
            if (up) sparks(this, cup.x, cup.y, 0xffd070, 18, 360);
        });
    }

    /** Première visite : la visite de bienvenue de Dame Aube (le jeu, les cartes, le deck…), qui enchaîne sur la
     *  partie guidée. Proposée une seule fois : la fermer, comme la finir, ne la fait plus revenir. */
    private askTuto(start: () => void) {
        this.openTour(start, () => {
            try {
                localStorage.setItem('crepuscule.tuto', '0');
            } catch {
                /* ignoré */
            }
            scheduleSync(); // envoyé au serveur, sinon reproposé au prochain chargement
        });
    }

    /** Visite de bienvenue (voir welcome.ts) : le panneau HTML se masque pendant qu'elle est ouverte. */
    private openTour(start: () => void, onClose?: () => void) {
        this.side(false);
        openWelcome(this, {
            onPlay: start,
            onClose: () => {
                onClose?.();
                this.side(true);
            },
        });
    }

    /** Le panneau HTML passe au-dessus du jeu : on le masque pendant les fenêtres du menu (historique, règles). */
    private gemTx: Phaser.GameObjects.Text | null = null;
    private gemIcon: Phaser.GameObjects.Image | null = null;

    /** Quêtes : onglet Jour (3 objectifs + 1 hardcore, une quête changeable par jour) et onglet Semaine (7 + 3 hardcore). */
    private questTab: 'day' | 'week' = 'day';
    private showQuests(onClose?: () => void, again = false) {
        this.side(false);
        const week = this.questTab === 'week';
        const TW = LAND ? 560 : 440,
            TH = LAND ? 96 : 100;
        const sec = Math.ceil((week ? msToNextWeek() : msToNextDaily()) / 1000),
            hh = Math.floor(sec / 3600);
        const left = week
            ? L(
                  `Nouvelles quêtes dans ${Math.floor(hh / 24)} j ${hh % 24} h`,
                  `New quests in ${Math.floor(hh / 24)}d ${hh % 24}h`,
              )
            : L(
                  `Nouvelles quêtes dans ${hh} h ${String(Math.floor(sec / 60) % 60).padStart(2, '0')}`,
                  `New quests in ${hh}h ${String(Math.floor(sec / 60) % 60).padStart(2, '0')}`,
              );
        // fenêtre commune (ui.modal) : ruban « Quêtes », temps restant, onglets Jour / Semaine, la liste, Fermer
        let rebuilding = false;
        const m = modal(this, {
            w: LAND ? 1500 : 980,
            h: LAND ? 1040 : Math.min(H - 60, 1900),
            title: L('Quêtes', 'Quests'),
            subtitle: left,
            headerH: TH + 24,
            animate: !again,
            onClose: () => {
                if (rebuilding) return;
                this.side(true);
                this.gemIcon?.setDepth(40);
                this.gemTx?.setDepth(40);
                onClose?.();
            },
        });
        const PW = m.body.w + 88;
        const items = { push: (...o: Phaser.GameObjects.GameObject[]) => m.add(...o) };
        const rebuild = () => {
            rebuilding = true;
            m.close(true);
            this.showQuests(onClose, true);
        };
        // onglets Jour / Semaine (pastille : récompenses qui attendent)
        const ready = (l: { prog: number; goal: number; claimed?: boolean }[]) =>
            l.filter((q) => q.prog >= q.goal && !q.claimed).length;
        const tabs: [typeof this.questTab, string, number][] = [
            ['day', L('Quêtes du jour', 'Daily quests'), ready(quests().list)],
            ['week', L('Quêtes de la semaine', 'Weekly quests'), ready(weekly().list)],
        ];
        tabs.forEach(([id, lab, n], k) => {
            const x = W / 2 + (k - 0.5) * (TW + 24),
                y = m.headY + TH / 2 + 4,
                on = id === this.questTab;
            // onglet actif : bouton d'or ; l'autre : bouton de fer (assets du jeu)
            const tab = button(
                this,
                x,
                y,
                TW,
                lab,
                () => {
                    if (!on) {
                        sfx('card');
                        this.questTab = id;
                        rebuild();
                    }
                },
                on,
                TH,
            );
            items.push(tab);
            // pastille dans le bouton lui-même (dessinée après lui) : toujours devant, et elle suit son grossissement au survol
            if (n) {
                tab.add(countBadge(this, TW / 2 - 26, -TH / 2 + 8, n));
            }
        });
        const d = week ? weekly() : quests(),
            rer = week ? true : quests().rerolled;
        // grille : une colonne (portrait), deux en paysage (10 quêtes, jour comme semaine)
        const cols = LAND && d.list.length > 5 ? 2 : 1,
            n = d.list.length,
            rows = Math.ceil(n / cols);
        const GAP = LAND ? 16 : 18,
            y0 = m.body.y + 6,
            avail = m.body.h - 12;
        const RH = Math.min(LAND ? 150 : 230, (avail - GAP * (rows - 1)) / rows),
            RW = (PW - 110 - (cols - 1) * 30) / cols;
        const small = RH < 170;
        d.list.forEach((q, i) => {
            const col = i % cols,
                row = Math.floor(i / cols);
            const cy = y0 + RH / 2 + row * (RH + GAP),
                x0 = W / 2 - (cols * RW + (cols - 1) * 30) / 2 + col * (RW + 30);
            const done = q.prog >= q.goal;
            const box = this.add.graphics().setDepth(52);
            box.fillStyle(done && !q.claimed ? 0x2a2410 : q.hard ? 0x2a1214 : 0x141821, 1).fillRoundedRect(
                x0,
                cy - RH / 2,
                RW,
                RH,
                20,
            );
            box.lineStyle(q.hard ? 4 : 3, done ? 0xf0c24b : q.hard ? 0xd8483a : 0x4a4436, 1).strokeRoundedRect(
                x0,
                cy - RH / 2,
                RW,
                RH,
                20,
            );
            items.push(box);
            // quête hardcore : étiquette rouge sur le bord haut
            if (q.hard) {
                const ht = text(this, 0, 0, 'HARDCORE', small ? 18 : 22, '#ffffff').setDepth(54);
                const hw = ht.width + 26,
                    hx = x0 + 30 + hw / 2,
                    hy = cy - RH / 2;
                const pill = this.add.graphics().setDepth(53);
                pill.fillStyle(0xc8321f, 1).fillRoundedRect(hx - hw / 2, hy - 15, hw, 30, 15);
                ht.setPosition(hx, hy);
                items.push(pill, ht);
            }
            // à droite : récompense (gemmes) ou bouton « Récupérer »
            const RB = LAND ? (cols > 1 ? 220 : 280) : 300,
                rx = x0 + RW - RB / 2 - 24;
            const tx = x0 + 34,
                tw = RW - RB - 80;
            const fs = small ? (LAND ? 26 : 30) : LAND ? 32 : 38;
            const label = this.add
                .text(tx, cy - RH * 0.2, questText(q), {
                    ...BODY_STYLE,
                    fontStyle: '900',
                    fontSize: `${fs}px`,
                    color: q.claimed ? '#8a8270' : '#f3ead8',
                })
                .setOrigin(0, 0.5)
                .setDepth(53);
            fit(label, tw, RH * 0.42, fs, 14);
            // barre de progression
            const by = cy + RH * 0.24,
                bw = tw,
                bh = Math.min(LAND ? 26 : 34, RH * 0.2);
            const bar = this.add.graphics().setDepth(53);
            bar.fillStyle(0x07080d, 1).fillRoundedRect(tx, by - bh / 2, bw, bh, bh / 2);
            if (q.prog > 0)
                bar.fillStyle(done ? 0x58d27a : 0xf0c24b, 1).fillRoundedRect(
                    tx,
                    by - bh / 2,
                    Math.max(bh, (bw * q.prog) / q.goal),
                    bh,
                    bh / 2,
                );
            const pt = text(
                this,
                tx + bw / 2,
                by,
                `${q.prog} / ${q.goal}`,
                Math.min(LAND ? 20 : 26, bh * 0.8),
                '#ffffff',
            ).setDepth(54);
            items.push(label, bar, pt);
            if (q.claimed) {
                items.push(
                    text(this, rx, cy, L('Reçue', 'Claimed'), small ? 30 : LAND ? 32 : 38, '#8dff9a').setDepth(53),
                );
            } else if (done) {
                const b = button(
                    this,
                    rx,
                    cy,
                    RB / 0.8,
                    `+${q.gems}`,
                    async () => {
                        b.disableInteractive(); // tout de suite : la réponse du serveur prend quelques dizaines de ms
                        const before = collection.gems,
                            got = await claimQuest(i, week);
                        if (!got || !this.scene.isActive()) return;
                        sfx('chime');
                        sfx('gemmes', 0.05);
                        sparks(this, rx, cy, 0x8dff7a, 30, 600);
                        // les gemmes s'envolent vers le compteur en haut ; il monte à chaque impact
                        const ic = this.gemIcon,
                            tx0 = this.gemTx,
                            N = 8;
                        ic?.setDepth(56);
                        tx0?.setDepth(56);
                        flyGems(
                            this,
                            rx,
                            cy,
                            ic?.x ?? 64,
                            ic?.y ?? 70,
                            N,
                            (k) => {
                                tx0?.setText(String(before + Math.round((got * (k + 1)) / N)));
                                if (ic) {
                                    this.tweens.killTweensOf(ic);
                                    const s0 = ic.getData('s0') ?? ic.scale;
                                    ic.setData('s0', s0);
                                    this.tweens.add({
                                        targets: ic,
                                        scale: { from: s0 * 1.35, to: s0 },
                                        duration: 180,
                                        ease: 'Back.out',
                                    });
                                }
                            },
                            () => {
                                tx0?.setText(String(collection.gems));
                                this.time.delayedCall(250, rebuild);
                            },
                        );
                    },
                    true,
                    Math.min(LAND ? 100 : 120, RH * 0.75),
                )
                    .setScale(0.8)
                    .setDepth(53);
                const lbl = b.list.find((o) => o instanceof Phaser.GameObjects.Text) as
                    Phaser.GameObjects.Text | undefined;
                if (lbl) {
                    const sz = lbl.displayHeight * 0.95;
                    const gm = this.add.image(0, -2, 'gemme_verte').setDisplaySize(sz, sz * GEM_RATIO);
                    b.add(gm);
                    lbl.setX(-sz * 0.62);
                    gm.setX(lbl.x + lbl.displayWidth / 2 + sz * 0.72);
                }
                this.tweens.add({
                    targets: b,
                    scale: { from: 0.8, to: 0.86 },
                    duration: 600,
                    yoyo: true,
                    repeat: -1,
                    ease: 'Sine.inOut',
                });
                items.push(b);
            } else {
                const gt = text(
                    this,
                    rx + 10,
                    cy - (q.prog === 0 && !rer ? RH * 0.16 : 0),
                    `+${q.gems}`,
                    small ? 34 : LAND ? 40 : 46,
                    '#8dff7a',
                ).setDepth(53);
                const gm = this.add
                    .image(gt.x + gt.width / 2 + 28, gt.y - 2, 'gemme_verte')
                    .setDisplaySize(44, 44 * GEM_RATIO)
                    .setDepth(53);
                gt.setX(gt.x - 22);
                gm.setX(gt.x + gt.width / 2 + 26);
                items.push(gt, gm);
                // pas encore commencée : on peut la changer (une fois par jour)
                if (q.prog === 0 && !rer) {
                    const ch = text(this, rx, cy + RH * 0.24, L('Changer', 'Swap'), LAND ? 24 : 30, '#c9b8ff')
                        .setDepth(53)
                        .setInteractive({ useHandCursor: true });
                    ch.on('pointerup', () => {
                        if (rerollQuest(i)) {
                            sfx('card');
                            rebuild();
                        }
                    });
                    items.push(ch);
                }
            }
        });
    }

    private side(on: boolean) {
        const el = document.getElementById('amis-side');
        if (el) el.style.display = on ? '' : 'none';
    }

    /** Historique : bilan et dernières parties (les plus récentes en haut). */
    private showHistory() {
        this.side(false);
        const h = history();
        const wins = h.filter((x) => x.result === 'victoire').length,
            losses = h.filter((x) => x.result === 'défaite').length;
        // fenêtre commune (ui.modal) : ruban « Historique », bilan, la liste qui défile (toutes les parties gardées), Fermer
        const m = modal(this, {
            w: LAND ? 1200 : 980,
            h: LAND ? 950 : 1450,
            title: L('Historique', 'History'),
            scroll: true,
            subtitle: h.length
                ? `${h.length} ${P(h.length, 'partie', 'parties', 'game', 'games')} · ${wins} ${P(wins, 'victoire', 'victoires', 'win', 'wins')} · ${losses} ${P(losses, 'défaite', 'défaites', 'loss', 'losses')}`
                : L('Aucune partie jouée pour l’instant.', 'No games played yet.'),
            onClose: () => this.side(true),
        });
        const B = m.body,
            rowH = LAND ? 64 : 84;
        h.forEach((g, i) => {
            const y = B.y + m.pad + rowH / 2 + i * rowH;
            const col = g.result === 'victoire' ? '#8dff9a' : g.result === 'défaite' ? '#ff8a80' : '#d8cfbd';
            const res = text(
                this,
                B.x + 20,
                y,
                L(
                    g.result[0].toUpperCase() + g.result.slice(1),
                    ({ victoire: 'Victory', défaite: 'Defeat', égalité: 'Draw' } as Record<string, string>)[g.result] ??
                        g.result,
                ),
                30,
                col,
            ).setOrigin(0, 0.5);
            fit(res, 190, rowH - 10, 30, 14);
            const vs = `${FACTION[g.faction]?.name ?? g.faction} ${L('contre', 'vs')} ${FACTION[g.oppFaction]?.name ?? g.oppFaction}${g.opp ? ` (${g.opp})` : ''}`;
            const d = new Date(g.date);
            const line = text(
                this,
                B.x + 226,
                y,
                `${vs} · ${g.turns} ${P(g.turns, 'tour', 'tours', 'turn', 'turns')} · ${d.toLocaleDateString(L('fr-FR', 'en-US'))}`,
                26,
                '#efe8d8',
            ).setOrigin(0, 0.5);
            // trophées de la partie, à droite : coupe (ou coupe renversée) et +N / −N
            const tw = g.trophies !== undefined ? 130 : 0;
            fit(line, B.w - 236 - tw, rowH - 10, 26, 14);
            m.add(res, line);
            if (tw) {
                const rx = B.x + B.w - 10,
                    up = g.trophies! >= 0;
                const tv = text(
                    this,
                    rx,
                    y,
                    `${up ? '+' : '−'}${Math.abs(g.trophies!)}`,
                    30,
                    up ? '#ffe08a' : '#ff9a8a',
                ).setOrigin(1, 0.5);
                m.add(
                    tv,
                    this.add.image(rx - tv.width - 26, y, up ? 'i_trophee' : 'i_trophee_perdu').setDisplaySize(40, 40),
                );
            }
        });
        m.setScroll(B.y + m.pad + h.length * rowH);
    }

    private rules() {
        this.side(false);
        // fenêtre commune (ui.modal) : le titre de chaque page sur le ruban, ses icônes et son texte ; Précédent / Suivant
        let i = 0;
        const m = modal(this, {
            w: LAND ? 1100 : 940,
            h: LAND ? 760 : 1100,
            title: RULES[0].title,
            buttons: [
                {
                    label: L('Précédent', 'Previous'),
                    fn: () => {
                        if (i > 0) {
                            i--;
                            show(-1);
                        }
                    },
                    w: LAND ? 320 : 260,
                },
                {
                    label: L('Suivant', 'Next'),
                    fn: () => {
                        if (i < RULES.length - 1) {
                            i++;
                            show(1);
                        } else m.close();
                    },
                    primary: true,
                    w: LAND ? 320 : 260,
                },
            ],
            onClose: () => this.side(true),
        });
        const [prev, next] = m.buttons,
            B = m.body;
        const page = m.track(this.add.container(W / 2, 0).setDepth(m.depth + 2));
        const dotY = B.y + B.h - 14;
        const dots = m.track(this.add.container(W / 2, dotY).setDepth(m.depth + 2));
        const show = (dir: number) => {
            page.removeAll(true);
            const r = RULES[i];
            if (dir) m.setTitle(r.title);
            const is = LAND ? 130 : 170,
                iy = B.y + 16 + is / 2,
                step = is * 1.15;
            r.icons.forEach((k, j) => {
                const img = this.add.image((j - (r.icons.length - 1) / 2) * step, iy, k);
                const sc = is / Math.max(img.width, img.height);
                page.add(img.setScale(sc));
            });
            const body = this.add
                .text(0, iy + is / 2 + 36, r.text, {
                    ...BODY_STYLE,
                    fontSize: LAND ? '32px' : '42px',
                    color: '#efe8d8',
                    align: 'center',
                    lineSpacing: 12,
                    wordWrap: { width: B.w - 60 },
                })
                .setOrigin(0.5, 0);
            fit(body, B.w - 60, dotY - 30 - body.y, LAND ? 32 : 42, 16);
            page.add(body);
            if (dir) {
                page.setAlpha(0).setX(W / 2 + dir * 60);
                this.tweens.add({ targets: page, alpha: 1, x: W / 2, duration: 220, ease: 'Cubic.out' });
            }
            dots.removeAll(true);
            RULES.forEach((_, k) =>
                dots.add(
                    this.add.circle(
                        (k - (RULES.length - 1) / 2) * 34,
                        0,
                        k === i ? 11 : 7,
                        k === i ? 0xf0c24b : 0x6a6458,
                    ),
                ),
            );
            prev.setEnabled(i > 0);
            next.setLabel(i === RULES.length - 1 ? L('Jouer !', 'Play!') : L('Suivant', 'Next'));
        };
        show(0);
    }
}
