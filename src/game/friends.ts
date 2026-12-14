// Amis (version en ligne) : présence (signe de vie toutes les 12 s), liste d'amis avec un rond vert s'ils sont en
// ligne, demandes d'ami, défi en duel ; et la fenêtre « X t'invite à un duel » quand on n'est pas en pleine partie.

import { L } from '../i18n.ts';
import { fit, fitLine, LAND, modal, type ModalWin, text, topScene, W } from './ui.ts';
import { account, call } from './account.ts';
import { setPending, showWaiting } from './online.ts';
import { state } from './state.ts';

export interface Friend {
    pseudo: string;
    online: boolean;
    inGame: boolean;
}
interface Data {
    code?: string;
    friends: Friend[];
    incoming: string[];
    outgoing: string[];
    invites: { from: string; code: string }[];
}

let data: Data = { friends: [], incoming: [], outgoing: [], invites: [] };
let inGame = () => false;
let startOnline: (code: string) => void = () => undefined;
/** Ouvre le choix de faction (puis héros, puis deck) dans le jeu. */
let openArmy: () => void = () => undefined;
const listeners = new Set<() => void>();
const seen = new Set<string>(); // invitations déjà montrées
let timer: ReturnType<typeof setTimeout> | null = null;

/** Nombre d'amis en ligne et de demandes reçues (pastille du bouton Amis). */
/** Liste courante (amis, demandes) pour l'affichage. */
export const friendsData = () => data;
export const friendsBadge = () => ({
    online: data.friends.filter((f) => f.online).length,
    requests: data.incoming.length,
});
export const onFriendsChange = (f: () => void) => {
    listeners.add(f);
    return () => listeners.delete(f);
};

let polling = false;
async function poll() {
    if (timer) {
        clearTimeout(timer);
        timer = null;
    }
    if (polling) return; // déjà en cours (retour sur l'onglet pendant une requête) : une seule chaîne de signes de vie
    polling = true;
    // le prochain signe de vie est programmé quoi qu'il arrive : une erreur d'affichage ne doit jamais couper les amis
    // (sinon plus aucune invitation jusqu'au rechargement de la page)
    try {
        // réseau mobile qui décroche : une requête sans réponse ne doit pas bloquer les suivantes
        const r = await Promise.race([
            call('friends', 'POST', { where: inGame() ? 'game' : 'menu' }).catch(() => null),
            new Promise<null>((ok) => setTimeout(() => ok(null), 15_000)),
        ]);
        if (r?.ok) {
            data = r.data as unknown as Data;
            // essai de l'affichage en local (localhost/?amisdemo) : quelques amis et demandes fictifs
            if (location.hostname === 'localhost' && location.search.includes('amisdemo'))
                data = {
                    ...data,
                    friends: [
                        { pseudo: 'Brunnar', online: true, inGame: false },
                        { pseudo: 'LaMouetteDesMersDuSud', online: true, inGame: true },
                        { pseudo: 'Osric', online: false, inGame: false },
                    ],
                    incoming: ['Pic'],
                    outgoing: ['Vorlag'],
                };
            listeners.forEach((f) => {
                try {
                    f();
                } catch (e) {
                    console.warn('[amis]', e);
                }
            });
            // une invitation n'est « vue » qu'une fois réellement affichée (une autre fenêtre d'invitation ouverte : au tour suivant)
            if (!inGame() && !document.getElementById('invit'))
                for (const i of data.invites)
                    if (!seen.has(i.code)) {
                        seen.add(i.code);
                        showInvite(i.from, i.code);
                        break;
                    }
        }
    } catch (e) {
        console.warn('[amis]', e);
    }
    polling = false;
    timer = setTimeout(() => void poll(), document.hidden ? 30_000 : 12_000);
}

/** À lancer une fois connecté. `isInGame` : on est en pleine partie (pas d'invitation affichée) ; `start(code)` lance la partie. */
export function startFriends(
    isInGame: () => boolean,
    start: (code: string) => void,
    army: () => void = () => undefined,
) {
    openArmy = army;
    if (!account.online || !account.pseudo) return;
    inGame = isInGame;
    startOnline = start;
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) void poll();
    });
    void poll();
}

// ---------- fenêtres ----------

/** Défie un ami : le défi part tout de suite avec le deck actif (son éditeur s'ouvre s'il n'est pas jouable). */
export function challenge(
    pseudo: string,
    _say: (t: string, ok?: boolean) => void,
    closeList: () => void = () => undefined,
) {
    state.duel = { to: pseudo };
    state.mode = 'multi';
    state.campaign = '';
    closeList();
    openArmy();
}

/** Duel en préparation abandonné (retour à l'accueil) : une invitation acceptée devient refusée, l'hôte est prévenu. */
export function abandonDuel() {
    const d = state.duel;
    state.duel = null;
    if (d?.code) void call('decline', 'POST', { code: d.code }).catch(() => null);
}

/** Envoie le défi ou accepte l'invitation en préparation, avec le deck et le héros choisis. Renvoie un message d'erreur, ou null. */
export async function sendDuel(deck: string[], hero: string): Promise<string | null> {
    const d = state.duel;
    if (!d) return L('Aucun duel en préparation.', 'No duel being set up.');
    if (d.to) {
        const r = await call('invite', 'POST', { pseudo: d.to, deck, hero }).catch(() => null);
        if (!r) return L('Serveur injoignable.', 'Can’t reach the server.');
        if (!r.ok) return String(r.data.error ?? L('Erreur.', 'Error.'));
        const code = String(r.data.code);
        state.duel = null;
        setPending(code);
        showWaiting(code, startOnline, undefined, d.to);
        return null;
    }
    const r = await call('room/join', 'POST', { code: d.code, deck, hero }).catch(() => null);
    if (!r?.ok) return String(r?.data.error ?? L('Serveur injoignable.', 'Can’t reach the server.'));
    state.duel = null;
    startOnline(d.code!);
    return null;
}

/** Relance tout de suite la lecture des amis (après une action). */
export const refreshFriends = () => poll();

/** Action sur un ami (add par code, accept, refuse, remove) ; renvoie le message à afficher. */
export async function friendAct(
    action: string,
    pseudo: string,
    code = '',
): Promise<{ text: string; ok: boolean } | null> {
    const r = await call('friend', 'POST', action === 'add' ? { action, code } : { action, pseudo }).catch(() => null);
    if (!r) return { text: L('Serveur injoignable.', 'Can’t reach the server.'), ok: false };
    if (!r.ok) return { text: String(r.data.error ?? L('Erreur.', 'Error.')), ok: false };
    const who = String(r.data.pseudo ?? pseudo);
    await poll();
    if (action === 'add')
        return {
            text:
                r.data.state === 'ami'
                    ? L(`${who} est maintenant ton ami.`, `${who} is now your friend.`)
                    : L(`Demande envoyée à ${who}.`, `Request sent to ${who}.`),
            ok: true,
        };
    return null;
}

/** Invitation reçue en cours d'affichage (une seule à la fois). */
let invite: ModalWin | null = null;

/**
 * « X t'invite à un duel » (fenêtre du jeu) : Accepter (avec le deck actif) ou Refuser. Sans réponse, elle se
 * referme quand l'invitation expire ; toucher à côté ne la refuse pas.
 */
function showInvite(from: string, code: string) {
    if (invite && !invite.closed) return;
    const s = topScene();
    let answered = false;
    const decline = () => {
        if (answered) return;
        answered = true;
        void call('decline', 'POST', { code }).catch(() => null);
    };
    const m = modal(s, {
        w: LAND ? 860 : W,
        h: LAND ? 560 : 820,
        title: L('Invitation en duel', 'Duel invitation'),
        depth: 130,
        veilClose: false,
        closeLabel: L('Refuser', 'Decline'),
        onClose: decline, // croix, Échap ou « Refuser »
        buttons: [{ label: L('Accepter', 'Accept'), primary: true, fn: () => accept() }],
    });
    invite = m;
    const who = text(s, m.cx, m.body.y + (LAND ? 70 : 100), from, LAND ? 60 : 76, '#efe8d8');
    fitLine(who, m.body.w - 40, LAND ? 60 : 76, 28);
    const note = text(
        s,
        m.cx,
        who.y + (LAND ? 100 : 140),
        L(
            't’invite à une partie. En acceptant, tu joues avec ton deck actif.',
            'invites you to a game. If you accept, you’ll play your active deck.',
        ),
        LAND ? 30 : 40,
        '#b3ab98',
        { align: 'center', wordWrap: { width: m.body.w - 40 } },
    );
    fit(note, m.body.w - 40, LAND ? 110 : 160, LAND ? 30 : 40, 16);
    m.add(who, note);
    const expire = setTimeout(() => {
        answered = true; // expirée : rien à refuser
        m.close();
    }, 110_000);
    const accept = () => {
        // acceptation envoyée tout de suite avec le deck actif
        answered = true;
        clearTimeout(expire);
        m.close();
        state.duel = { code, from };
        state.mode = 'multi';
        state.campaign = '';
        void call('room/prepare', 'POST', { code }).catch(() => null);
        // signe de vie tant que le choix dure : l'invitation reste valable et l'hôte voit « a accepté, choisit son armée »
        const beat = setInterval(() => {
            if (state.duel?.code !== code) {
                clearInterval(beat);
                return;
            }
            void call('room/prepare', 'POST', { code }).catch(() => null);
        }, 15_000);
        openArmy();
    };
}
