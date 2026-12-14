// Multijoueur : créer une partie en ligne (code à donner), la rejoindre avec un code, inviter un ami ; puis l'attente
// de l'adversaire. Fenêtres du jeu (modal() de ui.ts), comme toutes les fenêtres ; seul le champ du code est en HTML.
import Phaser from 'phaser';
import { L } from '../i18n.ts';
import { account, call, scheduleSync } from './account.ts';
import { button, choiceButton, fit, fitLine, LAND, modal, type ModalWin, text, textField, topScene, W } from './ui.ts';

const PENDING = 'crepuscule.attente';
/** Partie créée en attente d'un adversaire (code), rappelée dans le menu si on ferme la fenêtre. */
export const pendingCode = () => {
    try {
        return localStorage.getItem(PENDING);
    } catch {
        return null;
    }
};
export const setPending = (c: string | null) => {
    try {
        if (c) localStorage.setItem(PENDING, c);
        else localStorage.removeItem(PENDING);
    } catch {
        /* ignoré */
    }
    // envoyé au serveur : sinon, après un rechargement (« Nouvelle version »…), la sauvegarde du serveur remplaçait
    // l'état local et la partie en attente était oubliée
    scheduleSync();
};

/** Annule la partie en attente (côté serveur) et oublie le code. */
export async function cancelPending() {
    const code = pendingCode();
    setPending(null);
    if (code) await call(`room/cancel?code=${code}`, 'POST').catch(() => null);
}

/** Fenêtre d'information (titre, texte, « Fermer ») : invitation refusée, partie introuvable… */
function notice(s: Phaser.Scene, title: string, message: string) {
    const m = modal(s, { w: LAND ? 820 : W, h: LAND ? 440 : 640, title, depth: 110 });
    const t = text(s, m.body.x + m.body.w / 2, m.body.y + m.body.h / 2, message, LAND ? 32 : 44, '#f3ead8', {
        align: 'center',
        wordWrap: { width: m.body.w - 60 },
    });
    fit(t, m.body.w - 40, m.body.h - 20, LAND ? 32 : 44, 18);
    m.add(t);
}

/**
 * Fenêtre « en attente » : le code à donner (ou l'ami invité) et l'état de l'invitation, suivi auprès du serveur.
 * « Fermer » garde la partie (rappel sur l'accueil) ; « Annuler » la supprime.
 *
 * @param code    code de la partie
 * @param online  lance la partie quand l'adversaire est là
 * @param onEnd   la partie n'attend plus (annulée, refusée, disparue)
 * @param to      pseudo de l'ami invité (invitation) ; absent : partie créée avec un code
 */
export function showWaiting(code: string, online: (code: string) => void, onEnd?: () => void, to?: string) {
    const s = topScene();
    const m = modal(s, {
        w: LAND ? 900 : W,
        h: LAND ? 700 : 1100,
        depth: 100,
        title: to ? L('Invitation envoyée', 'Invitation sent') : L('Partie créée', 'Game created'),
        footer: L('Fermer : la partie reste en attente.', 'Close: the game stays open.'),
        buttons: [
            {
                label: to ? L('Annuler l’invitation', 'Cancel invitation') : L('Annuler la partie', 'Cancel game'),
                fn: () => {
                    m.close();
                    onEnd?.();
                    void cancelPending();
                },
            },
        ],
    });
    const cx = m.body.x + m.body.w / 2,
        y0 = m.body.y;
    const big = LAND ? 1 : 1.3;
    const line = (y: number, t: string, size: number, color = '#b3ab98') => {
        const o = text(s, cx, y, t, Math.round(size * big), color, {
            align: 'center',
            wordWrap: { width: m.body.w - 40 },
        });
        fit(o, m.body.w - 40, Math.round(size * big * 2.6), Math.round(size * big), 14);
        m.add(o);
        return o;
    };
    line(
        y0 + 50 * big,
        to
            ? L('En attente de la réponse de', 'Waiting for a reply from')
            : L('Donne ce code à ton adversaire :', 'Give this code to your opponent:'),
        30,
    );
    const codeTx = line(y0 + 150 * big, to ?? code, to ? 60 : 90, '#f0c24b');
    codeTx.setStroke('#3b2604', 8);
    fitLine(codeTx, m.body.w - 40, Math.round((to ? 60 : 90) * big), 24);
    const status = line(
        y0 + 260 * big,
        to
            ? L('L’invitation expire au bout de 2 minutes.', 'The invitation expires after 2 minutes.')
            : L('En attente de son arrivée…', 'Waiting for them to arrive…'),
        28,
    );
    void pollRoom(s, m, code, online, onEnd, to, status);
}

/** Suit la partie auprès du serveur tant que la fenêtre d'attente est ouverte (adversaire arrivé, refus, disparition). */
async function pollRoom(
    s: Phaser.Scene,
    m: ModalWin,
    code: string,
    online: (code: string) => void,
    onEnd: (() => void) | undefined,
    to: string | undefined,
    status: Phaser.GameObjects.Text,
) {
    const who = to || L('Ton ami', 'Your friend');
    while (!m.closed) {
        const r = await call(`room/state?code=${code}&v=0`).catch(() => null);
        if (m.closed) return;
        if (r?.ok && (r.data.status === 'playing' || r.data.status === 'mulligan')) {
            setPending(null);
            m.close(true);
            online(code);
            return;
        }
        // invitation : l'ami a accepté et choisit son armée
        if (to && r?.ok && status.active) {
            status
                .setText(
                    r.data.preparing
                        ? L(`✔ ${who} a accepté et prépare son armée…`, `✔ ${who} accepted and is preparing an army…`)
                        : L('L’invitation expire au bout de 2 minutes.', 'The invitation expires after 2 minutes.'),
                )
                .setColor(r.data.preparing ? '#8dff9a' : '#b3ab98');
        }
        const gone = r && !r.ok && r.status === 404;
        if ((r?.ok && r.data.status === 'declined') || gone) {
            setPending(null);
            onEnd?.();
            m.close(true);
            if (gone)
                notice(
                    s,
                    L('Partie introuvable', 'Game not found'),
                    L(
                        'Cette partie n’existe plus. Crée-en une nouvelle.',
                        'This game no longer exists. Create a new one.',
                    ),
                );
            else
                notice(
                    s,
                    L('Invitation refusée', 'Invitation declined'),
                    L(`${who} ne peut pas jouer pour l’instant.`, `${who} can’t play right now.`),
                );
            return;
        }
        if (!r?.ok) await new Promise((res) => setTimeout(res, 2000));
    }
}

/**
 * Choix du multijoueur : contre l'ordinateur (si `bot`), inviter un ami, créer une partie, rejoindre avec un code.
 *
 * @param deck    deck joué
 * @param hero    héros joué
 * @param bot     partie contre l'ordinateur (null : multijoueur seulement)
 * @param online  lance une partie en ligne prête
 * @param invite  ouvre la liste d'amis (bouton « Inviter un ami »)
 */
export function openPlayMenu(
    deck: string[],
    hero: string,
    bot: (() => void) | null,
    online: (code: string) => void,
    invite?: () => void,
) {
    // pas de serveur (artifact) : contre l'ordinateur directement
    if (!account.online) {
        bot?.();
        return;
    }
    const s = topScene();
    const n = (bot ? 1 : 0) + (invite ? 1 : 0) + 1;
    const m = modal(s, {
        w: LAND ? 900 : W,
        h: Math.min(LAND ? 980 : 1700, (LAND ? 470 : 640) + n * (LAND ? 200 : 250)),
        title: bot ? L('Jouer', 'Play') : L('Multijoueur', 'Multiplayer'),
    });
    const cx = m.body.x + m.body.w / 2,
        bw = m.body.w - 20,
        step = LAND ? 200 : 250;
    let y = m.body.y + (LAND ? 100 : 125);
    const pick = (fn: () => void) => () => {
        m.close();
        fn();
    };
    if (bot) {
        m.add(
            choiceButton(
                s,
                cx,
                y,
                bw,
                'i_jouer_bot',
                L("Contre l'ordinateur", 'Vs. the Computer'),
                L('Partie immédiate, sans attendre', 'Instant game, no waiting'),
                pick(bot),
            ),
        );
        y += step;
    }
    if (invite) {
        m.add(
            choiceButton(
                s,
                cx,
                y,
                bw,
                'i_amis',
                L('Inviter un ami', 'Invite a friend'),
                L('Choisis-le dans ta liste d’amis', 'Pick them from your friends list'),
                pick(invite),
            ),
        );
        y += step;
    }
    const err = text(s, cx, 0, '', LAND ? 28 : 34, '#ff8a80');
    const create = async () => {
        err.setText('…');
        const r = await call('room/create', 'POST', { deck, hero }).catch(() => null);
        if (!r?.ok) {
            err.setText(String(r?.data.error ?? L('Serveur injoignable.', 'Can’t reach the server.')));
            return;
        }
        const code = String(r.data.code);
        setPending(code);
        m.close(true);
        showWaiting(code, online);
    };
    m.add(
        choiceButton(
            s,
            cx,
            y,
            bw,
            'i_jouer_creer',
            L('Créer une partie', 'Create a game'),
            L('Tu reçois un code à donner à ton ami', 'You get a code to give your friend'),
            () => void create(),
        ),
    );
    y += step * 0.5 + (LAND ? 70 : 90);
    joinRow(s, m, cx, y, bw, err, deck, hero, online);
    err.setY(y + (LAND ? 80 : 110));
    m.add(err);
}

/**
 * Rangée « rejoindre » : champ du code (5 lettres) et bouton à clé.
 *
 * @param err  texte d'erreur sous la rangée
 */
function joinRow(
    s: Phaser.Scene,
    m: ModalWin,
    cx: number,
    y: number,
    bw: number,
    err: Phaser.GameObjects.Text,
    deck: string[],
    hero: string,
    online: (code: string) => void,
) {
    const keyW = LAND ? 200 : 300,
        fh = LAND ? 96 : 132,
        gap = 20,
        fw = bw - keyW - gap;
    const field = textField(
        s,
        cx - bw / 2 + fw / 2,
        y,
        fw,
        fh,
        { placeholder: 'CODE', size: LAND ? 52 : 64, max: 5, depth: m.depth + 4 },
        () => m.closed,
    );
    m.track(field.bg);
    field.el.style.letterSpacing = '0.3em';
    field.el.setAttribute('autocapitalize', 'characters');
    field.el.addEventListener('input', () => {
        field.el.value = field.el.value.toUpperCase();
    });
    const join = async () => {
        err.setText('…');
        const r = await call('room/join', 'POST', { code: field.el.value.trim().toUpperCase(), deck, hero }).catch(
            () => null,
        );
        if (!r) {
            err.setText(L('Serveur injoignable.', 'Can’t reach the server.'));
            return;
        }
        if (!r.ok) {
            err.setText(String(r.data.error ?? L('Erreur.', 'Error.')));
            return;
        }
        m.close(true);
        online(String(r.data.code));
    };
    field.el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') void join();
    });
    const key = button(s, cx + bw / 2 - keyW / 2, y, keyW, '', () => void join(), false, fh);
    if (s.textures.exists('i_jouer_rejoindre'))
        key.add(s.add.image(0, 0, 'i_jouer_rejoindre').setDisplaySize(fh * 0.6, fh * 0.6));
    m.add(key);
}
