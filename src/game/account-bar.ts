// Barre du compte, en haut à droite de chaque écran (ordinateur) et de l'accueil (téléphone) :
// pastille du compte (blason du rang, pseudo ▾, rappel éventuel) qui ouvre le menu du compte, et bouton rond des amis
// (chopes qui trinquent ; point vert = amis en ligne, pastille rouge = demandes reçues).

import * as Phaser from 'phaser';
import { L, P } from '../i18n.ts';
import { sfx } from './audio.ts';
import { account, logout } from './account.ts';
import { openProfile } from './profile.ts';
import { myTitle, titleText } from './challenges.ts';
import { friendsBadge, onFriendsChange } from './friends.ts';
import { openFriends } from './friends-win.ts';
import { openRanking, tierOf } from './trophies.ts';
import { collection } from './collection.ts';
import { dropMenu, fit, LAND, modal, roundButton, settingsRows, text, type MenuRow } from './ui.ts';

/** Rappel de sécurité du compte (invité, adresse à ajouter ou à confirmer), ou '' s'il n'y a rien à faire. */
function warning(): string {
    if (account.guest) return L('⚠ invité : garde ta progression', '⚠ guest: keep your progress');
    if (!account.email) return L('⚠ ajoute ton e-mail', '⚠ add your email');
    if (!account.emailOk && account.mail) return L('⚠ confirme ton e-mail', '⚠ confirm your email');
    return '';
}

/**
 * Hauteur des textes du bandeau (gemmes, trophées, pseudo) pour des boutons ronds centrés en `y` : les boutons
 * chevauchent la barre de bois, les textes sont au milieu de la bande sombre au-dessus (autant d'air en haut qu'en bas).
 */
export const textY = (y: number, sc = 1) => y - 9 * sc;

/**
 * Pose la barre du compte : bouton des amis centré en `x, y` (comme un bouton rond), pastille du compte à sa gauche.
 * `sc` : échelle (accueil plus grand), `depth` : profondeur.
 */
export function accountBar(s: Phaser.Scene, x: number, y: number, sc = 1, depth = 40) {
    accountChip(s, x - (LAND ? 78 : 86) * sc, textY(y, sc), sc, depth);
    friendsButton(s, x, y, sc, depth);
}

/** Pastille du compte, alignée à droite sur `right` : blason du rang, pseudo ▾ et rappel ; toucher = menu du compte. */
function accountChip(s: Phaser.Scene, right: number, y: number, sc: number, depth: number) {
    const warn = warning();
    const ps = text(s, right, y - (warn ? 14 * sc : 0), `${account.pseudo} ▾`, 34 * sc, '#f0c24b')
        .setOrigin(1, 0.5)
        .setDepth(depth);
    fit(ps, LAND ? 320 : 200, 48 * sc, 34 * sc, 16);
    const hint = warn
        ? text(s, right, y + 26 * sc, warn, 20 * sc, '#ffb36b')
              .setOrigin(1, 0.5)
              .setDepth(depth)
        : null;
    if (hint) fit(hint, LAND ? 320 : 200, 30 * sc, 20 * sc, 12);
    const tw = Math.max(ps.width, hint?.width ?? 0),
        ES = 64 * sc;
    const em = s.add.image(right - tw - 14 * sc - ES / 2, y, `rang_${tierOf(account.trophies).id}`).setDepth(depth);
    em.setScale(ES / em.height);
    const zw = tw + ES + 40 * sc;
    const z = s.add
        .zone(right + 12 * sc - zw / 2, y, zw, 112 * sc)
        .setDepth(depth + 1)
        .setInteractive({ useHandCursor: true });
    // survol : la pastille s'éclaire (on voit qu'elle se touche)
    z.on('pointerover', () => ps.setColor('#ffe08a'));
    z.on('pointerout', () => ps.setColor('#f0c24b'));
    let menu: { close: () => boolean } | null = null;
    z.on('pointerup', () => {
        if (menu?.close()) {
            menu = null;
            return;
        }
        sfx('click');
        menu = accountMenu(s, right - 47 * sc, y + 9 * sc, sc, z);
    });
}

/** Bouton rond des amis (chopes de bière), avec le point de présence et la pastille des demandes. */
function friendsButton(s: Phaser.Scene, x: number, y: number, sc: number, depth: number) {
    const fb = roundButton(s, x, y, '', () => openFriends(s))
        .setScale(sc)
        .setDepth(depth);
    fb.add(s.add.image(0, -2, s.textures.exists('i_chopes') ? 'i_chopes' : 'i_amis').setDisplaySize(78, 78));
    const dot = s.add.circle(30, 34, 13, 0x4a4a52).setStrokeStyle(3, 0x0b0d14);
    const reqBg = s.add.circle(34, -34, 17, 0xe0303a).setStrokeStyle(3, 0xffffff).setVisible(false);
    const reqTx = text(s, 34, -35, '', 22, '#ffffff').setVisible(false);
    fb.add([dot, reqBg, reqTx]);
    const upd = () => {
        if (!fb.active) return;
        const n = friendsBadge();
        dot.setFillStyle(n.online ? 0x3ee06a : 0x4a4a52);
        reqBg.setVisible(n.requests > 0);
        reqTx.setText(String(n.requests)).setVisible(n.requests > 0);
    };
    upd();
    const off = onFriendsChange(upd);
    s.events.once('shutdown', off);
}

/** Hauteur de l'icône des gemmes dans les bandeaux (accueil et autres écrans) : celle de la coupe des trophées. */
export const GEM_ICON = 30;

/** Icône des gemmes à la hauteur `h`, dans ses vraies proportions (l'image est plus large que haute). */
export function gemIcon(s: Phaser.Scene, x: number, y: number, h: number, depth: number) {
    const im = s.add.image(x, y, 'gemme_verte').setDepth(depth);
    return im.setScale(h / im.height);
}

/**
 * Bourse du joueur, à partir de `x` (bord gauche) : gemmes, puis coupe et trophées (toucher = classement
 * des ligues). Le nombre de gemmes suit les achats et gains faits sur l'écran. Renvoie le bord droit.
 */
export function walletBar(s: Phaser.Scene, x: number, by: number, sc = 1, depth = 40): number {
    const y = textY(by, sc);
    const gem = gemIcon(s, x, y, GEM_ICON * sc, depth);
    gem.setX(x + gem.displayWidth / 2);
    const gt = text(s, x + gem.displayWidth + 10 * sc, y, String(collection.gems), 36 * sc, '#8dff7a')
        .setOrigin(0, 0.5)
        .setDepth(depth);
    let shown = collection.gems;
    const follow = () => {
        if (collection.gems !== shown && gt.active) gt.setText(String((shown = collection.gems)));
    };
    s.events.on('update', follow);
    s.events.once('shutdown', () => s.events.off('update', follow));
    let right = gt.x + gt.width;
    if (account.online && account.pseudo) {
        const x0 = right + 30 * sc;
        // coupe et nombre seulement : le blason du rang est déjà à côté du pseudo
        const cup = s.add
            .image(x0 + 19 * sc, y, 'i_trophee')
            .setDisplaySize(38 * sc, 38 * sc)
            .setDepth(depth);
        const tx = text(s, cup.x + 24 * sc, y, String(account.trophies), 36 * sc, '#ffe08a')
            .setOrigin(0, 0.5)
            .setDepth(depth);
        right = tx.x + tx.width;
        s.add
            .zone((x0 + right) / 2, y, right - x0 + 20, 70 * sc)
            .setDepth(depth + 1)
            .setInteractive({ useHandCursor: true })
            .on('pointerup', () => {
                sfx('click');
                void openRanking('ligues');
            });
    }
    return right;
}

/** Change d'écran en fondu (comme les grands choix de l'accueil). */
function go(s: Phaser.Scene, key: string, data?: object) {
    sfx('click');
    s.cameras.main.fadeOut(220, 5, 6, 10);
    s.time.delayedCall(230, () => s.scene.start(key, data));
}

/**
 * Menu du compte, déroulé sous la pastille : profil, rappel de sécurité (invité, e-mail), « Mon compte »,
 * espace admin, réglages et lexique, déconnexion. `x, y` : comme un bouton rond (le menu s'aligne sur son bord droit).
 * Aussi ouvert par le bouton ☰ des autres écrans sur téléphone (voir optionsButtons) : le même menu partout.
 *
 * @param extra rangées propres à l'écran, posées en tête (ex. « Abandonner »)
 */
export function accountMenu(
    s: Phaser.Scene,
    x: number,
    y: number,
    sc: number,
    owner: Phaser.GameObjects.GameObject,
    extra: MenuRow[] = [],
) {
    const restart = () => s.scene.restart();
    const title = myTitle();
    const tier = tierOf(account.trophies);
    const rows: MenuRow[] = [...extra];
    if (s.scene.key !== 'profil')
        rows.push({
            img: 'nav_profil',
            label: L('Mon profil', 'My profile'),
            sub: L('Stats, médailles, trophées', 'Stats, medals, trophies'),
            fn: () => go(s, 'profil', { back: 'menu', pseudo: account.pseudo }),
        });
    // rappel de sécurité, mis en avant : c'est l'action la plus utile tant qu'elle n'est pas faite
    const safety = account.guest
        ? [L('Garder ma progression', 'Keep my progress'), L('Tu joues en invité', 'You’re playing as a guest')]
        : !account.email
          ? [L('Ajouter mon e-mail', 'Add my email'), L('Pour retrouver ton compte', 'To recover your account')]
          : !account.emailOk && account.mail
            ? [L('Confirmer mon e-mail', 'Confirm my email'), L('Code envoyé par e-mail', 'Code sent by email')]
            : null;
    if (safety)
        rows.push({ img: 'i_danger', label: safety[0], sub: safety[1], warn: true, fn: () => openProfile(restart) });
    rows.push({
        img: 'i_verrou',
        label: L('Mon compte', 'My account'),
        sub: L('E-mail, mot de passe', 'Email, password'),
        fn: () => openProfile(restart),
    });
    if (account.role === 'admin')
        rows.push({
            img: 'i_parchemin',
            label: L('Espace admin', 'Admin area'),
            fn: () => {
                location.href = 'admin.html';
            },
        });
    // réglages (fenêtre : langue, musique, bruitages, conteur…) et lexique
    const settings = settingsRows(s);
    settings[0].sep = true;
    rows.push(...settings);
    rows.push({
        img: 'i_quitter',
        label: L('Se déconnecter', 'Log out'),
        danger: true,
        sep: true,
        fn: () => confirmLogout(s),
    });
    const cups = `${account.trophies} ${P(account.trophies, 'trophée', 'trophées', 'trophy', 'trophies')}`;
    const sub = title ? `« ${titleText(title)} »` : `${tier.name} · ${cups}`;
    return dropMenu(s, x, y, sc, 50, rows, owner, { img: `rang_${tier.id}`, title: account.pseudo, sub }, 480);
}

/** Déconnexion : un invité est prévenu qu'il perdra tout (son compte ne peut pas être retrouvé). */
function confirmLogout(s: Phaser.Scene) {
    if (!account.guest) {
        void logout();
        return;
    }
    const m = modal(s, {
        w: LAND ? 820 : 960,
        h: LAND ? 520 : 640,
        depth: 60,
        title: L('Se déconnecter ?', 'Log out?'),
        buttons: [
            {
                label: L('Garder ma progression', 'Keep my progress'),
                fn: () => {
                    m.close();
                    openProfile(() => s.scene.restart());
                },
            },
            { label: L('Tout perdre', 'Lose everything'), fn: () => void logout() },
        ],
    });
    const t = text(
        s,
        m.body.x + m.body.w / 2,
        m.body.y + m.body.h / 2,
        L(
            'Tu joues en invité : ce compte ne pourra pas être retrouvé. En te déconnectant, tu perds toutes tes cartes, gemmes et trophées.',
            'You’re playing as a guest: this account can’t be recovered. If you log out, you lose all your cards, gems and trophies.',
        ),
        32,
        '#f3ead8',
        { wordWrap: { width: m.body.w - 60 }, align: 'center' },
    );
    fit(t, m.body.w - 40, m.body.h - 20, 32, 16);
    m.add(t);
}
