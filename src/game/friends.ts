// Amis (version en ligne) : présence (signe de vie toutes les 12 s), liste d'amis avec un rond vert s'ils sont en
// ligne, demandes d'ami, défi en duel ; et la fenêtre « X t'invite à un duel » quand on n'est pas en pleine partie.

import { L } from '../i18n.ts';
import { shield } from './ui-dom.ts';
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

const CSS = `
#amis{--cm-w:480px}#invit{--cm-w:440px}
.amisui.modal .box,#invit .box{text-align:center}
.amisui h3{font:400 19px 'Lilita One',system-ui;margin:14px 0 6px;color:#d8b0ff;text-align:left}
.amisui .add{display:flex;gap:8px}
.amisui .moncode{display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap;margin:0 0 10px;font:800 15px Nunito,system-ui;color:#b3ab98}
.amisui .moncode .code{font:400 22px 'Lilita One',system-ui;letter-spacing:2px;color:#f0c24b;user-select:all}
.amisui .moncode button{padding:6px 12px;font-size:15px}
.amisui input{flex:1;min-width:0;height:54px;box-sizing:border-box;padding:0 6px;outline:none;background:none;border-radius:0;border:15px solid transparent;border-image:url(art/jouer_ardoise.webp) 52 fill / 15px;color:#f3ead8;caret-color:#f0c24b;font:800 16px Nunito,system-ui}
.amisui input:focus{filter:drop-shadow(0 0 6px rgba(240,194,75,.7))}
.amisui button,#invit button{padding:10px 14px;border:0;border-radius:12px;font:400 18px 'Lilita One',system-ui;cursor:pointer;color:#3b2604;
  background:linear-gradient(#ffe08a,#e2a92f);box-shadow:inset 0 -3px 0 #a9701c,0 3px 0 #3b2604}
.amisui button.alt,#invit button.alt{background:linear-gradient(#5a6070,#3a3f4c);color:#efe8d8;box-shadow:inset 0 -3px 0 #262a33,0 3px 0 #11141b}
.amisui button:disabled{opacity:.4;cursor:default}
.amisui .list{overflow-y:auto;-webkit-overflow-scrolling:touch;text-align:left}
.amisui .row{display:flex;align-items:center;gap:10px;padding:8px 2px;border-bottom:1px solid #2a2418}
.amisui .dot{width:13px;height:13px;border-radius:50%;flex:none;background:#4a4a52;box-shadow:inset 0 0 0 2px #00000066}
.amisui .dot.on{background:#3ee06a;box-shadow:0 0 8px #3ee06a}
.amisui .dot.game{background:#f0a030;box-shadow:0 0 6px #f0a030}
.amisui .name{flex:1;min-width:0;font-weight:900;font-size:17px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.amisui .st{font-size:13px;color:#9a927f;font-weight:800}
.amisui .x{background:none!important;box-shadow:none!important;color:#9a927f!important;padding:6px!important}
.amisui .msg{min-height:20px;font-weight:800;margin:6px 0 0;font-size:15px}
.amisui .ok{color:#8dff9a} .amisui .ko{color:#ff8a80}
.amisui .empty{color:#8a8270;padding:8px 2px;font-size:15px}
#invit .who{font:400 34px 'Lilita One',system-ui;color:#efe8d8;margin:4px 0}
#invit .note{color:#b3ab98;margin-bottom:14px}
#invit .btns{display:flex;gap:10px;justify-content:center}
#amis-side{position:fixed;z-index:9;display:flex;font-family:Nunito,system-ui,sans-serif}
/* habillage du panneau (art/planches/amis-ui) : cadre de bois ferré, bandeau de titre, rangées d'ardoise, icônes */
#amis-side .box{position:relative;isolation:isolate;display:flex;flex-direction:column;border:40px solid transparent!important;border-image:url(art/panneau.webp) 90 fill round!important;background:none!important;
  box-shadow:none!important;filter:drop-shadow(0 18px 30px rgba(0,0,0,.6));padding:34px 0 0!important;color:#efe8d8;text-align:center;overflow:visible}
#amis-side .box>h2{position:absolute;left:50%;top:-66px;transform:translateX(-50%);box-sizing:border-box;width:max-content;min-width:200px;max-width:calc(100% + 30px);height:70px;margin:0!important;
  display:flex;align-items:center;justify-content:center;padding:0 4px 9px;border:solid transparent;border-width:0 52px;border-image:url(art/ruban_nom.webp) 0 96 fill / 0 52px stretch;
  font:400 28px/1 'Lilita One',system-ui!important;color:#3a2412!important;text-shadow:0 1px 0 #ffe9b0aa;white-space:nowrap;background:none}
.amisui h3{display:flex;align-items:center;gap:8px;color:#f0c24b!important;font-size:18px!important;border-bottom:2px solid #3a3020;padding-bottom:4px}
.amisui h3::before{content:'';width:26px;height:26px;flex:none;background:center/contain no-repeat}
.amisui h3.rec::before{background-image:url(art/i_ami_ajout.webp)}
.amisui h3.amis::before{background-image:url(art/i_ami_duel.webp)}
.amisui h3.env::before{background-image:url(art/i_ami_attente.webp)}
.amisui .row{border:14px solid transparent;border-image:url(art/amis_rangee.webp) 40 fill round;border-bottom:14px solid transparent!important;margin:6px 0;padding:0 4px!important;min-height:30px}
.amisui .add button{padding-left:42px!important;background:url(art/i_ami_ajout.webp) 8px center/26px no-repeat,linear-gradient(#ffe08a,#e2a92f)!important}
.amisui [data-duel]{padding-left:38px!important;background:url(art/i_ami_duel.webp) 6px center/26px no-repeat,linear-gradient(#ffe08a,#e2a92f)!important}
.amisui [data-duel]:disabled{background:url(art/i_ami_duel.webp) 6px center/26px no-repeat,linear-gradient(#5a6070,#3a3f4c)!important;color:#9a927f!important}
.amisui .st.wait::before{content:'';display:inline-block;width:16px;height:16px;vertical-align:-3px;margin-right:4px;background:url(art/i_ami_attente.webp) center/contain no-repeat}
.amisui .empty{font-style:italic}
.amisui{font-family:Nunito,system-ui,sans-serif}
#amis-side .box{width:100%;max-height:none;height:100%;box-sizing:border-box}
#amis-side .list{flex:1}
#amis-side .moncode{gap:6px;font-size:14px}
#amis-side .moncode .code{font-size:20px;letter-spacing:1px}
/* ami : une rangée cliquable, les actions se déplient dessous */
.amisui .row.ami{flex-wrap:wrap;cursor:pointer;row-gap:8px}
.amisui .row.ami:hover .name{color:#fff3c8}
.amisui .chev{flex:none;color:#f0c24b;font-size:18px;transition:transform .15s}
.amisui .row.ami.open .chev{transform:rotate(180deg)}
.amisui .acts{display:none;width:100%;gap:8px;padding:2px 0 4px}
.amisui .row.ami.open .acts{display:flex}
.amisui .acts button{flex:1;min-width:0;white-space:nowrap;font-size:17px;padding:8px 10px}
/* panneau étroit (tablette) : bouton Ajouter réduit à son icône, le champ garde la place */
#amis-side{container-type:inline-size}
@container (max-width:340px){.amisui .add button{font-size:0!important;width:52px;flex:none;padding:0!important;background-position:center,0 0!important}}
`;

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
function shell(id: string) {
    const css = document.createElement('style');
    css.textContent = CSS;
    document.head.appendChild(css);
    const wrap = document.createElement('div');
    wrap.id = id;
    document.body.appendChild(wrap);
    shield(wrap);
    return {
        wrap,
        close: () => {
            wrap.remove();
            css.remove();
        },
    };
}

/** Défie un ami : on passe par le choix de faction, de héros et de deck ; le défi part du bouton du deck. */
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

/** « X t'invite à un duel » : Accepter (avec le deck de la dernière faction jouée) ou Refuser. */
function showInvite(from: string, code: string) {
    if (document.getElementById('invit')) return;
    const { wrap, close } = shell('invit');
    wrap.className = 'cm';
    wrap.innerHTML = `<div class="box"><h2>${L('Invitation en duel', 'Duel invitation')}</h2><div class="who">${esc(from)}</div>
    <div class="note">${L('t’invite à une partie. En acceptant, tu choisis ta faction, ton héros et ton deck.', 'invites you to a game. If you accept, you’ll pick your faction, hero and deck.')}</div><div class="note msg"></div>
    <div class="btns"><button class="alt" data-a="no">${L('Refuser', 'Decline')}</button><button data-a="yes">${L('Accepter', 'Accept')}</button></div></div>`;
    const msg = wrap.querySelector('.msg') as HTMLElement;
    const expire = setTimeout(close, 110_000);
    (wrap.querySelector('[data-a=no]') as HTMLElement).addEventListener('click', () => {
        clearTimeout(expire);
        close();
        void call('decline', 'POST', { code }).catch(() => null);
    });
    (wrap.querySelector('[data-a=yes]') as HTMLElement).addEventListener('click', async () => {
        // choix de la faction, du héros et du deck, puis « Accepter » depuis l'écran du deck
        clearTimeout(expire);
        close();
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
    });
}
