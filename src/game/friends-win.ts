// Fenêtre « Amis » dessinée dans le jeu (même cadre, ruban, boutons et polices que Quêtes ou Classement), sur
// ordinateur comme sur téléphone : ton code d'ami (Copier), ajout par code, demandes reçues, liste des amis
// (rond vert = en ligne, orange = en partie) avec Défier / Profil / Retirer, demandes envoyées.

import Phaser from 'phaser';
import { L } from '../i18n.ts';
import { sfx } from './audio.ts';
import { challenge, friendAct, friendsData, onFriendsChange, refreshFriends } from './friends.ts';
import { openPlayerProfile } from './profile-link.ts';
import { BODY_STYLE, button, type Button, COARSE, fit, LAND, modal, type ModalWin, text, W } from './ui.ts';

let current: ModalWin | null = null;

/** Ouvre la fenêtre Amis dans la scène `s` (une seule à la fois). */
export function openFriends(s: Phaser.Scene) {
    if (current && !current.closed) return;
    sfx('click');
    const HEAD = LAND ? 250 : 470; // téléphone : de l'air entre les trois lignes (code, ajout, message)
    let msg = '',
        msgOk = false,
        confirmRem: string | null = null;
    const m = modal(s, {
        w: LAND ? 1240 : 1010,
        h: LAND ? 1040 : 1700,
        title: L('Amis', 'Friends'),
        headerH: HEAD,
        scroll: true,
        depth: 70,
        onClose: () => cleanup(),
    });
    current = m;
    /** Retire ce qui vit hors de la scène (champ HTML, écoute, boucle d'affichage). Aussi quand la scène s'arrête
     *  sans fermer la fenêtre : accepter un duel change de scène, et le champ restait affiché par-dessus. */
    let cleaned = false;
    function cleanup() {
        if (cleaned) return;
        cleaned = true;
        off();
        cancelAnimationFrame(raf);
        input.remove();
        current = null;
    }
    s.events.once(Phaser.Scenes.Events.SHUTDOWN, cleanup);
    const D = m.depth,
        cx = m.cx,
        bw = m.body.w;
    const x0 = m.body.x,
        x1 = m.body.x + bw;
    // marges égales à gauche et à droite : le bois du cadre fait ~42 px, puis 40 px de vide avant le contenu
    const hx0 = x0 - 44 + 82,
        hx1 = 2 * cx - hx0;

    // ---------- en-tête fixe : ton code, ajout par code, message ----------
    const y1 = m.headY + (LAND ? 44 : 70);
    const codeLbl = text(s, 0, y1, L('Ton code d’ami :', 'Your friend code:'), LAND ? 34 : 40, '#b3ab98')
        .setOrigin(0, 0.5)
        .setDepth(D + 4);
    const codeTx = text(s, 0, y1, friendsData().code ?? '…', LAND ? 50 : 58, '#f0c24b', {
        stroke: '#2a1a06',
        strokeThickness: 6,
    })
        .setOrigin(0, 0.5)
        .setDepth(D + 4);
    const copyW = LAND ? 220 : 240;
    const copy = button(
        s,
        0,
        y1,
        copyW,
        L('Copier', 'Copy'),
        () => {
            const c = friendsData().code;
            if (!c) return;
            navigator.clipboard?.writeText(c).then(
                () => say(L('Code copié : envoie-le à ton ami.', 'Code copied: send it to your friend.'), true),
                () => say(L(`Ton code : ${c}`, `Your code: ${c}`), true),
            );
        },
        false,
        96,
    )
        .setScale(0.8)
        .setDepth(D + 4);
    // ordinateur : « Ton code d'ami : CODE [Copier] » sur une ligne ; téléphone : le libellé au-dessus, centré,
    // puis le code et « Copier » sur la ligne suivante (une seule ligne déborderait)
    const codeY = LAND ? y1 : y1 + 84;
    const layCode = () => {
        const gap = 22;
        let x: number;
        if (LAND) {
            const tw = codeLbl.displayWidth + gap + codeTx.displayWidth + gap * 1.5 + copyW * 0.8;
            x = cx - tw / 2;
            codeLbl.setX(x);
            x += codeLbl.displayWidth + gap;
        } else {
            codeLbl.setOrigin(0.5, 0.5).setX(cx);
            x = cx - (codeTx.displayWidth + gap * 1.5 + copyW * 0.8) / 2;
        }
        codeTx.setPosition(x, codeY);
        x += codeTx.displayWidth + gap * 1.5;
        copy.setPosition(x + (copyW * 0.8) / 2, codeY);
    };
    layCode(); // placés avant d'entrer avec la fenêtre (l'animation part de leur position)
    m.track(codeLbl);
    m.track(codeTx);
    m.track(copy);
    // champ « Code d'ami » (HTML posé sur le jeu, comme la recherche de la collection) + bouton Ajouter
    const y2 = codeY + (LAND ? 100 : 140),
        ih = LAND ? 74 : 88,
        addW = LAND ? 260 : 280;
    const ix0 = hx0,
        ix1 = hx1 - addW * 0.85 - 24;
    // repère invisible qui suit l'animation de la fenêtre : le champ HTML (sur l'ardoise du jeu) n'apparaît qu'une fois entrée
    const fieldBg = m.track(s.add.rectangle(cx, y2, 2, 2, 0, 0).setDepth(D + 3));
    const submit = () => {
        const c = input.value.trim().toUpperCase();
        if (!c) {
            input.focus();
            return;
        }
        input.value = '';
        void act('add', '', c);
    };
    m.track(
        button(s, hx1 - (addW * 0.85) / 2, y2, addW, L('Ajouter', 'Add'), submit, true, 100)
            .setScale(0.85)
            .setDepth(D + 4),
    );
    const msgTx = m.track(text(s, cx, y2 + ih / 2 + (LAND ? 30 : 36), '', LAND ? 26 : 30, '#8dff9a').setDepth(D + 4));
    function say(t: string, ok = false) {
        msg = t;
        msgOk = ok;
        if (!msgTx.active) return;
        msgTx.setText(t).setColor(ok ? '#8dff9a' : '#ff8a7a');
        fit(msgTx, hx1 - hx0, LAND ? 40 : 46, LAND ? 26 : 30, 14);
    }
    const input = document.createElement('input');
    input.maxLength = 8;
    input.spellcheck = false;
    input.autocomplete = 'off';
    input.setAttribute('autocapitalize', 'characters');
    // téléphone : texte d'attente court (le champ est étroit)
    input.placeholder = LAND ? L('Code d’ami (ex. K7QM2)', 'Friend code (e.g. K7QM2)') : L('Code d’ami', 'Friend code');
    input.setAttribute('aria-label', L('Code d’ami', 'Friend code'));
    document.body.appendChild(input);
    input.addEventListener('input', () => {
        input.value = input.value.toUpperCase();
    });
    input.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.key === 'Enter') submit();
        if (e.key === 'Escape') {
            input.blur();
            m.close();
        }
    });
    let raf = 0;
    const place = () => {
        if (cleaned) return;
        const r = s.game.canvas.getBoundingClientRect(),
            v = s.cameras.main.worldView,
            k = r.width / v.width,
            edge = 22 * k;
        Object.assign(input.style, {
            position: 'fixed',
            zIndex: '5',
            boxSizing: 'border-box',
            left: `${r.left + (ix0 - v.x) * k}px`,
            top: `${r.top + (y2 - ih / 2 - v.y) * k}px`,
            width: `${(ix1 - ix0) * k}px`,
            height: `${ih * k}px`,
            padding: `0 ${8 * k}px`,
            outline: 'none',
            background: 'none',
            borderRadius: '0',
            // ardoise du jeu, comme les autres champs de saisie
            border: `${edge}px solid transparent`,
            borderImage: `url(art/jouer_ardoise.webp) 52 fill / ${edge}px`,
            color: '#f3ead8',
            caretColor: '#f0c24b',
            letterSpacing: `${2 * k}px`,
            font: `400 ${Math.round((LAND ? 34 : 40) * k)}px "Lilita One", system-ui, sans-serif`,
            // visible quand la fenêtre est entrée (animation) et tant qu'elle est ouverte
            visibility: m.closed || fieldBg.alpha < 0.95 ? 'hidden' : '',
        });
        raf = requestAnimationFrame(place);
    };
    place();

    // ---------- liste qui défile ----------
    const act = async (action: string, pseudo: string, code = '') => {
        const r = await friendAct(action, pseudo, code);
        if (r) say(r.text, r.ok);
    };
    const RH = LAND ? 118 : 140,
        NAME = LAND ? 38 : 44;
    const ok = (fn: () => void) => () => {
        if (!m.moved()) fn();
    }; // un glisser dans la liste n'est pas un toucher
    // narrow : la liste dépasse, la barre de défilement prend la droite (la liste s'arrête avant elle)
    const draw = (narrow = false): void => {
        if (m.closed) return;
        const lx0 = hx0,
            lx1 = narrow ? x1 : hx1,
            lc = (lx0 + lx1) / 2,
            lw = lx1 - lx0;
        const { friends, incoming, outgoing } = friendsData();
        const code = friendsData().code ?? '…';
        if (codeTx.text !== code) {
            codeTx.setText(code);
            s.tweens.killTweensOf([codeLbl, codeTx, copy]);
            codeLbl.setAlpha(1).setScale(1);
            codeTx.setAlpha(1).setScale(1);
            copy.setAlpha(1).setScale(0.8);
            layCode();
            codeLbl.setY(y1);
            codeTx.setY(y1);
            copy.setY(y1);
        }
        m.content.removeAll(true);
        let y = m.body.y + m.pad;
        const head = (label: string, color: string) => {
            const t = text(s, lx0, y + 22, label, LAND ? 32 : 38, color).setOrigin(0, 0.5);
            fit(t, lw, 50, LAND ? 32 : 38, 16);
            m.add(t);
            y += 72; // titre de section aéré : la rangée suivante ne le touche pas
        };
        /** Rangée : plaque de pierre bleue (amis_rangee), rond d'état, pseudo et ligne d'état, puis des boutons à droite. */
        const row = (
            name: string,
            status: string,
            dot: number | null,
            statusColor: string,
            btns: { label: string; fn: () => void; primary?: boolean; on?: boolean }[],
        ) => {
            // souris : tout sur une ligne ; au doigt (téléphone, tablette même couchée) : pseudo et état en haut,
            // boutons plus grands en dessous, faciles à toucher
            const two = !LAND || COARSE,
                rh = two ? 230 : RH,
                top = y,
                cy = y + rh / 2;
            const plate = s.textures.exists('amis_rangee')
                ? s.add.nineslice(lc, cy, 'amis_rangee', undefined, lw, rh, 60, 60, 36, 36)
                : s.add.rectangle(lc, cy, lw, rh, 0x1a2436);
            m.add(plate);
            const ly = two ? top + 62 : cy; // ligne du pseudo
            let tx = lx0 + 36;
            if (dot !== null) {
                m.add(s.add.circle(tx + 4, ly, two ? 17 : 15, dot).setStrokeStyle(4, 0x0b0d14));
                tx += two ? 46 : 40;
            }
            // boutons d'abord, à leur vraie largeur (sur téléphone, button() impose une largeur minimale : espacés
            // d'après la largeur demandée, « Défier / Profil / Retirer » se chevauchaient), puis réduits ensemble si
            // la place manque ; le pseudo et l'état prennent ce qui reste à gauche
            const BW = two ? 250 : 210,
                BS = two ? 0.94 : 0.8,
                gap = 14;
            const by = two ? top + rh - 72 : cy;
            const made = btns.map((b) => {
                const bt: Button = button(s, 0, by, BW, b.label, ok(b.fn), !!b.primary, 100);
                if (b.on === false) bt.setEnabled(false);
                return bt;
            });
            const natural = made.reduce((t, b) => t + b.width, 0) + gap * Math.max(0, made.length - 1);
            const avail = two ? lw - 72 : Math.min(lw * 0.55, natural * BS);
            const k = natural > 0 ? Math.min(BS, avail / natural) : BS;
            let bx = lx1 - 36;
            for (const bt of [...made].reverse()) {
                bt.setScale(k);
                bx -= (bt.width * k) / 2;
                bt.setX(bx);
                bx -= (bt.width * k) / 2 + gap;
            }
            const bwid = lx1 - 36 - bx; // largeur occupée par les boutons, écart compris
            const room = lx1 - 36 - (two ? 0 : bwid + 10) - tx;
            const nm = text(s, tx, ly - (status && !two ? 18 : 0), name, two ? 48 : NAME, '#f3ead8').setOrigin(0, 0.5);
            fit(nm, two ? room * 0.62 : room, NAME * 1.3, two ? 48 : NAME, 22);
            m.add(nm);
            if (status) {
                const sx = two ? tx + nm.displayWidth + 24 : tx,
                    sy = two ? ly + 4 : cy + 24;
                const st = s.add
                    .text(sx, sy, status, {
                        ...BODY_STYLE,
                        fontSize: `${two ? 30 : 24}px`,
                        color: statusColor,
                    })
                    .setOrigin(0, 0.5);
                // une ligne (ordinateur, tablette couchée) : l'état s'arrête avant les boutons
                fit(st, two ? lx1 - 36 - sx : tx + room - sx, 40, two ? 30 : 24, 14);
                m.add(st);
            }
            for (const bt of made) m.add(bt);
            y += rh + 22;
        };
        if (incoming.length) {
            head(L(`Demandes reçues (${incoming.length})`, `Requests received (${incoming.length})`), '#ffb36b');
            for (const p of incoming)
                row(p, L('veut devenir ton ami', 'wants to be your friend'), null, '#b3ab98', [
                    { label: L('Accepter', 'Accept'), fn: () => void act('accept', p), primary: true },
                    { label: L('Refuser', 'Decline'), fn: () => void act('refuse', p) },
                ]);
            y += 16;
        }
        const on = friends.filter((f) => f.online).length;
        head(
            L(`Mes amis (${friends.length}) · ${on} en ligne`, `My friends (${friends.length}) · ${on} online`),
            '#d8b0ff',
        );
        if (!friends.length) {
            const t = s.add
                .text(
                    lc,
                    y + 10,
                    L(
                        'Aucun ami pour l’instant : donne ton code à un joueur, ou entre le sien ci-dessus.',
                        'No friends yet: give your code to a player, or enter theirs above.',
                    ),
                    {
                        ...BODY_STYLE,
                        fontStyle: 'italic 700',
                        fontSize: `${LAND ? 28 : 32}px`,
                        color: '#9a927f',
                        align: 'center',
                        wordWrap: { width: lw - 80 },
                    },
                )
                .setOrigin(0.5);
            t.setOrigin(0.5, 0); // sous le titre « Mes amis », sans le chevaucher
            fit(t, lw - 60, 150, LAND ? 28 : 32, 14);
            m.add(t);
            y += t.height + 40;
        }
        // en ligne d'abord, puis en partie, puis hors ligne
        const rank = (f: { online: boolean; inGame: boolean }) => (f.online && !f.inGame ? 0 : f.inGame ? 1 : 2);
        for (const f of [...friends].sort((a, b) => rank(a) - rank(b) || a.pseudo.localeCompare(b.pseudo))) {
            const sure = confirmRem === f.pseudo;
            row(
                f.pseudo,
                f.inGame
                    ? L('en partie', 'in a game')
                    : f.online
                      ? L('en ligne', 'online')
                      : L('hors ligne', 'offline'),
                f.inGame ? 0xf0a030 : f.online ? 0x3ee06a : 0x4a4a52,
                f.inGame ? '#f0b060' : f.online ? '#8dff9a' : '#8a8270',
                [
                    {
                        label: L('Défier', 'Challenge'),
                        fn: () => {
                            m.close(true);
                            challenge(f.pseudo, say);
                        },
                        primary: true,
                        on: f.online && !f.inGame,
                    },
                    {
                        label: L('Profil', 'Profile'),
                        fn: () => {
                            m.close(true);
                            openPlayerProfile(f.pseudo);
                        },
                    },
                    // retirer : un second toucher confirme
                    {
                        label: sure ? L('Sûr ?', 'Sure?') : L('Retirer', 'Remove'),
                        fn: () => {
                            if (sure) {
                                confirmRem = null;
                                void act('remove', f.pseudo);
                            } else {
                                confirmRem = f.pseudo;
                                draw();
                            }
                        },
                    },
                ],
            );
        }
        if (outgoing.length) {
            y += 16;
            head(L(`Demandes envoyées (${outgoing.length})`, `Requests sent (${outgoing.length})`), '#9fc8ff');
            for (const p of outgoing)
                row(p, L('en attente de réponse', 'waiting for a reply'), null, '#b3ab98', [
                    { label: L('Annuler', 'Cancel'), fn: () => void act('remove', p) },
                ]);
        }
        if (!narrow && y + m.pad > m.body.y + m.body.h) return draw(true);
        m.setScroll(y);
        if (msg) say(msg, msgOk);
    };
    const off = onFriendsChange(() => draw());
    draw();
    void refreshFriends();
    void W;
}
