// Accueil : en-tête (gemmes, profil, son), logo, grands choix (Jouer, Collection, Boutique, Historique, Règles).
import * as Phaser from 'phaser';
import { CONFIG } from '../../config.ts';
import { FACTION } from '../../factions.ts';
import { sfx } from '../audio.ts';
import { history } from '../session.ts';
import { collection, dailyReady, msToNextDaily, pendingPacks } from '../collection.ts';
import { claimQuest, msToNextWeek, quests, questsReady, questText, rerollQuest, weekly } from '../quests.ts';
import { account, scheduleSync } from '../account.ts';
import { pendingCode, showWaiting } from '../online.ts';
import { unseenCount } from '../achievements.ts';
import { openRules } from '../regles.ts';
import { abandonDuel, friendsBadge, onFriendsChange } from '../friends.ts';
import { openFriends } from '../friends-win.ts';
import { music } from '../audio.ts';
import {
    button,
    cover,
    fit,
    fitLine,
    flyGems,
    FONT,
    FONT_BODY,
    H,
    header,
    helpButton,
    LAND,
    modal,
    optionsButtons,
    OY,
    roundButton,
    soundButton,
    sparks,
    text,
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
            gy = HY; // place libérée par le menu ☰ : côte à côte partout
        this.gemIcon = this.add
            .image(64 * gs, gy, 'gemme_verte')
            .setDisplaySize(60 * gs, 62 * gs)
            .setDepth(40);
        const gemTx = text(this, 104 * gs, gy, String(collection.gems), 40 * gs, '#8dff7a')
            .setOrigin(0, 0.5)
            .setDepth(40);
        this.gemTx = gemTx;
        if (account.online && account.pseudo)
            this.trophyCounter(
                stack ? 64 * gs : gemTx.x + gemTx.width + 60 * hs,
                stack ? HY + 34 : HY,
                stack ? gs : hs,
            );
        // à droite, alignés : son, aide, puis le compte (pseudo : toucher pour « Mon compte »)
        const RB = 70 * hs,
            GAP = 128 * hs;
        optionsButtons(this, W - RB, HY, { scale: hs, depth: 40, gap: GAP / hs });
        if (account.online && account.pseudo) {
            const right = W - RB - GAP * (LAND ? 3 : 1) - (LAND ? 78 : 86) * hs; // ordinateur : drapeau, aide, son, puis Amis
            // rappel sous le pseudo : invité à sauvegarder, adresse e-mail à ajouter (anciens comptes) ou à confirmer
            const warn = account.guest
                ? L('⚠ invité : garde ta progression', '⚠ guest: keep your progress')
                : !account.email
                ? L('⚠ ajoute ton e-mail', '⚠ add your email')
                : !account.emailOk && account.mail
                  ? L('⚠ confirme ton e-mail', '⚠ confirm your email')
                  : '';
            const ps = text(this, right, HY - (warn ? 14 * hs : 0), `${account.pseudo} ▾`, 34 * hs, '#f0c24b')
                .setOrigin(1, 0.5)
                .setDepth(40);
            fit(ps, LAND ? 360 : 230, 48 * hs, 34 * hs, 16);
            const hint = warn
                ? text(this, right, HY + 26 * hs, warn, 20 * hs, '#ffb36b')
                      .setOrigin(1, 0.5)
                      .setDepth(40)
                : null;
            if (hint) fit(hint, LAND ? 360 : 230, 30 * hs, 20 * hs, 12);
            const zw = Math.max(ps.width, hint?.width ?? 0) + 30;
            const z = this.add
                .zone(right - zw / 2 + 15, HY, zw, HY * 1.6)
                .setDepth(41)
                .setInteractive({ useHandCursor: true });
            z.on('pointerup', () => go('profil', { back: 'menu', pseudo: account.pseudo })); // profil (hauts faits) ; « Mon compte » s'ouvre depuis le profil
        }
        // bouton rond « Amis » à côté des options (point vert : amis en ligne ; pastille rouge : demandes reçues)
        if (account.online && account.pseudo) {
            const fb = roundButton(this, W - RB - GAP * (LAND ? 3 : 1), HY, '', () => openFriends(this))
                .setScale(hs)
                .setDepth(40);
            fb.add(
                this.add.image(0, 0, this.textures.exists('i_amis') ? 'i_amis' : 'i_ami_ajout').setDisplaySize(92, 92),
            );
            const dot = this.add.circle(30, 34, 13, 0x4a4a52).setStrokeStyle(3, 0x0b0d14);
            const reqBg = this.add.circle(34, -34, 17, 0xe0303a).setStrokeStyle(3, 0xffffff).setVisible(false);
            const reqTx = text(this, 34, -35, '', 22, '#ffffff').setVisible(false);
            fb.add([dot, reqBg, reqTx]);
            // libellé sous l'icône, posé sur le bandeau
            text(this, fb.x, HY + 70 * hs, L('Amis', 'Friends'), 24 * hs, '#f3ead8', {
                stroke: '#1a1208',
                strokeThickness: 6,
            }).setDepth(45);
            const upd = () => {
                if (!fb.active) return;
                const n = friendsBadge();
                dot.setFillStyle(n.online ? 0x3ee06a : 0x4a4a52);
                reqBg.setVisible(n.requests > 0);
                reqTx.setText(String(n.requests)).setVisible(n.requests > 0);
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
        const ly = LAND ? 14 + logo.displayHeight / 2 : HY * 2 + 280 + logo.displayHeight / 2; // téléphone : un peu plus bas, il respire sous le bandeau
        this.tweens.add({ targets: logo, alpha: 1, y: ly, duration: 600, ease: 'Back.out' });
        const go = (key: string, data?: object) => {
            sfx('click');
            this.cameras.main.fadeOut(220, 5, 6, 10);
            this.time.delayedCall(230, () => this.scene.start(key, data));
        };
        const items: [string, () => void, boolean][] = [
            [L('Jouer', 'Play'), () => go('modes'), true],
            [L('Collection', 'Collection'), () => go('factions', { next: 'deck' }), false],
            [L('Boutique', 'Shop'), () => go('shop', { back: 'menu' }), false],
            [L('Quêtes', 'Quests'), () => this.showQuests(() => this.scene.restart()), false],
            [L('Profil', 'Profile'), () => go('profil', { back: 'menu', pseudo: account.pseudo }), false],
            ...(account.online && account.pseudo
                ? [[L('Classement', 'Ranking'), () => void openRanking(), false] as [string, () => void, boolean]]
                : []),
            [L('Historique', 'History'), () => this.showHistory(), false],
            [L('Règles', 'Rules'), () => openRules(), false],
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

    /** Accueil : grand bouton Jouer au centre, tutoriel et installation dessous, barre d'icônes en bas (Collection,
     *  Boutique, Classement, Historique, Règles), façon jeu mobile. Téléphone : barre fixe sur toute la largeur ;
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
            [L('Historique', 'History')]: ['nav_historique', 'i_sablier'],
            [L('Règles', 'Rules')]: ['nav_regles', 'i_parchemin'],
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
                const dot = this.add.circle(dx, -44, 24, 0xd83a2a).setStrokeStyle(4, 0xffe9a0);
                c.add([dot, text(this, dx, -46, String(ready), 28, '#ffffff')]);
                this.tweens.add({ targets: dot, scale: { from: 1, to: 1.15 }, duration: 500, yoyo: true, repeat: -1 });
            }
            const z = this.add
                .zone(x, barTop + BAR / 2, cw, BAR)
                .setDepth(32)
                .setInteractive({ useHandCursor: true });
            z.on('pointerdown', () => this.tweens.add({ targets: c, scale: 0.88, duration: 80 }));
            z.on('pointerover', () => {
                if (LAND) this.tweens.add({ targets: c, scale: 1.12, duration: 100 });
            });
            z.on('pointerout', () => this.tweens.add({ targets: c, scale: 1, duration: 100 }));
            z.on('pointerup', () => {
                this.tweens.add({ targets: c, scale: 1, duration: 100 });
                fn();
            });
            c.setScale(0.6).setAlpha(0);
            this.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 320, delay: 200 + i * 60, ease: 'Back.out' });
        });
        // Jouer : grand, au milieu de l'espace libre
        const free = barTop - logoBottom;
        const py = logoBottom + free * 0.42;
        const PW = LAND ? 640 : 820,
            PH = LAND ? 150 : 210;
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
        // dessous : tutoriel (et installer, quand le navigateur le propose), côte à côte
        const RW = LAND ? 300 : 380,
            RH = LAND ? 90 : 110,
            ry = py + PH / 2 + 40 + RH / 2;
        const tuto = button(
            this,
            W / 2,
            ry,
            RW,
            L('Tutoriel', 'Tutorial'),
            () => go('play', { tuto: true }),
            false,
            RH,
        ).setDepth(20);
        const tk = ['nav_tutoriel', 'i_chronique'].find((k) => this.textures.exists(k));
        if (tk) tuto.add(this.add.image(-RW / 2 + 20, -6, tk).setDisplaySize(RH, RH));
        const inst = button(this, W / 2, ry, RW, L('Installer', 'Install'), () => askInstall(sync), false, RH).setDepth(
            20,
        );
        // icône : smartphone et flèche dorée, de la même famille que la chouette du tutoriel (repli : flèche dessinée)
        if (this.textures.exists('nav_installer')) {
            const im = this.add.image(-RW / 2 + 20, -6, 'nav_installer');
            im.setScale((RH * 0.92) / Math.max(im.width, im.height));
            inst.add(im);
        } else {
            const ic = this.add.graphics(),
                ax = -RW / 2 + 20,
                s0 = RH / 110;
            ic.fillStyle(0xf0c24b, 1)
                .fillRect(ax - 8 * s0, -34 * s0, 16 * s0, 30 * s0)
                .fillTriangle(ax - 24 * s0, -6 * s0, ax + 24 * s0, -6 * s0, ax, 18 * s0);
            inst.add(ic);
        }
        const sync = () => {
            if (!inst.active) return;
            const on = !!(window as unknown as InstallWin).crepInstall || CAN_INSTALL_BY_HAND;
            inst.setVisible(on).setX(W / 2 + RW / 2 + 15);
            tuto.setX(on ? W / 2 - RW / 2 - 15 : W / 2);
        };
        sync();
        addEventListener('crep-install', sync);
        this.events.once('shutdown', () => removeEventListener('crep-install', sync));
    }

    /** Compteur de trophées : emblème du rang, coupe et nombre ; s'il a changé depuis la dernière visite (partie en
     *  ligne), le nombre défile de l'ancienne valeur à la nouvelle, avec « +28 » vert qui s'envole ou « −12 » rouge. */
    private trophyCounter(x: number, y: number, hs: number) {
        const now = account.trophies,
            seen = seenTrophies() ?? now,
            tier = tierOf(seen);
        const emb = this.add
            .image(x, y, `rang_${tier.id}`)
            .setDisplaySize(62 * hs, 62 * hs)
            .setDepth(40);
        const cup = this.add
            .image(x + 50 * hs, y, 'i_trophee')
            .setDisplaySize(44 * hs, 44 * hs)
            .setDepth(40);
        const tx = text(this, x + 78 * hs, y, String(seen), 40 * hs, '#ffe08a')
            .setOrigin(0, 0.5)
            .setDepth(40);
        const z = this.add
            .zone(x + 60 * hs, y, 170 * hs, 70 * hs)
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

    /** Première visite : propose la partie guidée (une seule fois). */
    private askTuto(start: () => void) {
        const done = () => {
            try {
                localStorage.setItem('crepuscule.tuto', '0');
            } catch {
                /* ignoré */
            }
            scheduleSync(); // envoyé au serveur, sinon reproposé au prochain chargement
        };
        this.side(false);
        // fenêtre commune (ui.modal) : titre sur le ruban, portrait rond de Dame Aube, texte, Fermer (= plus tard) / C'est parti
        const m = modal(this, {
            w: LAND ? 780 : 960,
            h: LAND ? 640 : 800,
            depth: 60,
            veilAlpha: 0.78,
            veilClose: false,
            title: L('Première bataille ?', 'First battle?'),
            buttons: [
                {
                    label: L('C’est parti', 'Let’s go'),
                    fn: () => {
                        m.close();
                        start();
                    },
                    primary: true,
                    w: LAND ? 280 : 340,
                },
            ],
            onClose: () => {
                done();
                this.side(true);
            }, // Fermer, la croix ou Échap : la proposition ne revient pas
        });
        const ad = LAND ? 150 : 190,
            ay = m.body.y + 10 + ad / 2;
        const av = this.add.image(W / 2, ay, 'avatar_h_aube').setDisplaySize(ad, ad); // médaillon rond déjà bordé d'or
        const t2 = this.add
            .text(
                W / 2,
                ay + ad / 2 + 26,
                L(
                    'Dame Aube te guide pendant une courte partie : poser, attaquer, tirer, le Rempart, les sorts, le pouvoir du héros… Trois minutes, et tu sais tout.',
                    'Lady Dawn walks you through a short game: playing, attacking, shooting, Bulwark, spells, the hero power… Three minutes, and you know it all.',
                ),
                {
                    fontFamily: FONT_BODY,
                    fontStyle: '800',
                    fontSize: LAND ? '26px' : '34px',
                    color: '#efe8d8',
                    align: 'center',
                    wordWrap: { width: m.body.w - 60 },
                },
            )
            .setOrigin(0.5, 0);
        fit(t2, m.body.w - 60, m.body.y + m.body.h - t2.y, LAND ? 26 : 34, 16);
        m.add(av, t2);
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
                const bx = TW / 2 - 26,
                    by = -TH / 2 + 8;
                tab.add([
                    this.add.circle(bx, by, 22, 0xe0402a).setStrokeStyle(3, 0x2a0d08),
                    text(this, bx, by, String(n), 26, '#ffffff'),
                ]);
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
                    fontFamily: FONT_BODY,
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
                    const gm = this.add.image(0, -2, 'gemme_verte').setDisplaySize(sz, sz * 1.03);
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
                    .setDisplaySize(44, 45)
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
                    fontFamily: FONT_BODY,
                    fontStyle: '800',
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
