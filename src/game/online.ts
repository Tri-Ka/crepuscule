import { L } from '../i18n.ts';
import { shield } from './ui-dom.ts';
// Choix « Jouer » : contre l'ordinateur, créer une partie en ligne (code à donner) ou rejoindre avec un code.
// Fenêtre HTML (champ de saisie du code) aux couleurs du jeu. Version en ligne seulement (compte connecté).

import { account, call, scheduleSync } from './account.ts';

const CSS = `
#jouer .box{text-align:center}
#jouer{--cm-w:470px}
@keyframes jouer-in{from{opacity:0}}
@keyframes jouer-pop{from{transform:scale(.85) translateY(20px);opacity:0}60%{transform:scale(1.03)}}
/* cadre de bois ferré (art/planches/amis-ui), fond d'ardoise nuit, bandeau de parchemin pour le titre */
/* boutons forgés : plaque d'or (principal) et de fer (secondaire), comme dans le jeu */
#jouer button{display:block;width:100%;margin:8px 0;box-sizing:border-box;cursor:pointer;background:none;
  border:solid transparent;border-width:14px 26px;border-image:url(art/bouton_principal.webp) 34% 20% fill / 14px 26px;padding:2px 0;
  font:400 22px/1.1 'Lilita One',system-ui;color:#3b2604;text-shadow:0 1px 0 #ffe9a0aa;filter:drop-shadow(0 4px 0 rgba(0,0,0,.45))}
#jouer button.alt{border-image-source:url(art/bouton_secondaire.webp);color:#f3ead8;text-shadow:0 2px 0 rgba(0,0,0,.55)}
/* gros choix avec icône et sous-titre */
#jouer button.big{display:flex;align-items:center;gap:12px;text-align:left;padding:6px 0;border-width:18px 30px 18px 22px;border-image-width:18px 30px 18px 22px}
#jouer .ic{flex:none;width:54px;height:54px;margin:-10px 0;background:center/contain no-repeat;filter:drop-shadow(0 3px 2px rgba(0,0,0,.45))}
#jouer .ic.bot{background-image:url(art/i_jouer_bot.webp)}
#jouer .ic.creer{background-image:url(art/i_jouer_creer.webp)}
#jouer .ic.cle{background-image:url(art/i_jouer_rejoindre.webp)}
#jouer .ic.ami{background-image:url(art/i_amis.webp)}
#jouer button.big span{display:flex;flex-direction:column;min-width:0}
#jouer button.big b{font-weight:400;font-size:24px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#jouer button.big small{font:800 13px/1.2 Nunito,system-ui,sans-serif;color:#6a4310;text-shadow:none;margin-top:2px}
/* séparateur « en ligne » : libellé sur une barre de laiton à gemme */
#jouer .sep{margin:16px 0 4px;color:#f0c24b;font:400 17px/1 'Lilita One',system-ui;letter-spacing:.5px;white-space:nowrap;text-shadow:0 2px 0 rgba(0,0,0,.6)}
#jouer .sep::after{content:'';display:block;height:26px;margin:2px 6% 0;background:url(art/jouer_separateur.webp) center/100% 100% no-repeat}
/* saisie du code sur une plaque d'ardoise + bouton clé */
#jouer .join{display:flex;align-items:stretch;gap:8px;margin:8px 0 0}
#jouer input{flex:1;min-width:0;width:100%;box-sizing:border-box;margin:0;padding:0 6px;height:64px;outline:none;background:none;
  border:16px solid transparent;border-image:url(art/jouer_ardoise.webp) 52 fill / 16px;color:#f3ead8;caret-color:#f0c24b;
  font:400 30px 'Lilita One',system-ui;letter-spacing:6px;text-indent:6px;text-align:center;text-transform:uppercase;text-shadow:0 0 12px rgba(240,194,75,.35)}
#jouer input::placeholder{color:#5c6378;letter-spacing:6px}
#jouer input:focus{filter:drop-shadow(0 0 6px rgba(240,194,75,.7))}
#jouer .join button{width:auto;flex:none;margin:0;display:flex;align-items:center;gap:4px;border-width:14px 18px 14px 12px;border-image-width:14px 18px 14px 12px;font-size:20px}
#jouer .join .ic{width:36px;height:36px;margin:-8px 0}
#jouer .code{white-space:nowrap;overflow:hidden;box-sizing:border-box;font:400 64px 'Lilita One',system-ui;letter-spacing:10px;color:#f0c24b;margin:4px 0;user-select:all;text-shadow:0 0 18px rgba(240,194,75,.45),0 3px 0 #3b2604;
  border:16px solid transparent;border-image:url(art/jouer_ardoise.webp) 52 fill / 16px;padding:0;line-height:1.1}
#jouer .note{font-size:15px;color:#b3ab98;margin:8px 0}
#jouer .err{min-height:22px;margin:6px 0 2px;color:#ff8a80;font-weight:800}
#jouer .err:empty{min-height:0;margin:0}
/* fermer : bouton rond de fer à croix, dans le coin du cadre */
@media (max-width:420px){
  #jouer button.big b{font-size:21px}#jouer .ic{width:46px;height:46px}
  #jouer .join button span{display:none}}`;

/** Réduit la police d'un texte sur une ligne jusqu'à ce qu'il tienne dans sa zone (pseudo long, titre long). */
function fitText(el: HTMLElement | null, min = 14) {
    if (!el) return;
    let size = parseFloat(getComputedStyle(el).fontSize);
    while (el.scrollWidth > el.clientWidth + 1 && size > min) {
        size -= 1;
        el.style.fontSize = `${size}px`;
    }
}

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

/** Fenêtre « en attente » : code à donner ; « Fermer » garde la partie (rappel dans le menu), « Annuler la partie » la supprime. */
export function showWaiting(code: string, online: (code: string) => void, onEnd?: () => void, to?: string) {
    const css = document.createElement('style');
    css.textContent = CSS;
    document.head.appendChild(css);
    const wrap = document.createElement('div');
    wrap.id = 'jouer';
    wrap.className = 'cm';
    document.body.appendChild(wrap);
    shield(wrap);
    let closed = false;
    const close = () => {
        closed = true;
        wrap.remove();
        css.remove();
    };
    const who = to ? to.replace(/[&<>"]/g, '') : '';
    const head = to
        ? `<h2>${L('Invitation envoyée', 'Invitation sent')}</h2><div class="note">${L('En attente de la réponse de', 'Waiting for a reply from')}</div><div class="code" style="font-size:40px;letter-spacing:1px">${who}</div><div class="note etat">${L('L’invitation expire au bout de 2 minutes.', 'The invitation expires after 2 minutes.')}</div>`
        : `<h2>${L('Partie créée', 'Game created')}</h2><div class="note">${L('Donne ce code à ton adversaire :', 'Give this code to your opponent:')}</div><div class="code">${code}</div><div class="note">${L('En attente de son arrivée…', 'Waiting for them to arrive…')}</div>`;
    wrap.innerHTML = `<div class="box"><button class="x" data-a="close" aria-label="${L('Fermer (la partie reste en attente)', 'Close (the game stays open)')}" title="${L('Fermer : la partie reste en attente', 'Close: the game stays open')}"></button>${head}
    <button class="alt" data-a="cancel">${to ? L('Annuler l’invitation', 'Cancel the invitation') : L('Annuler la partie', 'Cancel the game')}</button>
    <button class="alt fermer" data-a="close2">${L('Fermer (la partie reste en attente)', 'Close (the game stays open)')}</button></div>`;
    fitText(wrap.querySelector('.code'));
    fitText(wrap.querySelector('h2'));
    wrap.querySelectorAll('[data-a^=close]').forEach((b) => b.addEventListener('click', close));
    (wrap.querySelector('[data-a=cancel]') as HTMLElement).addEventListener('click', () => {
        close();
        onEnd?.();
        void cancelPending();
    });
    void (async () => {
        while (!closed) {
            const s = await call(`room/state?code=${code}&v=0`).catch(() => null);
            if (closed) return;
            if (s?.ok && (s.data.status === 'playing' || s.data.status === 'mulligan')) {
                setPending(null);
                close();
                online(code);
                return;
            }
            // suivi : l'ami a accepté et choisit son armée
            const etat = wrap.querySelector('.etat') as HTMLElement | null;
            if (etat && s?.ok)
                etat.innerHTML = s.data.preparing
                    ? L(
                          `<b style="color:#8dff9a">✔ ${who || 'Ton ami'} a accepté</b> et choisit sa faction, son héros et son deck…`,
                          `<b style="color:#8dff9a">✔ ${who || 'Your friend'} accepted</b> and is picking a faction, hero and deck…`,
                      )
                    : L('L’invitation expire au bout de 2 minutes.', 'The invitation expires after 2 minutes.');
            if (s?.ok && s.data.status === 'declined') {
                // invitation refusée
                setPending(null);
                onEnd?.();
                closed = true;
                wrap.innerHTML = `<div class="box"><h2>${L('Invitation refusée', 'Invitation declined')}</h2><div class="note">${L(`${who || 'Ton ami'} ne peut pas jouer pour l’instant.`, `${who || 'Your friend'} can’t play right now.`)}</div><button class="alt">${L('Fermer', 'Close')}</button></div>`;
                fitText(wrap.querySelector('h2'));
                (wrap.querySelector('button') as HTMLElement).addEventListener('click', () => {
                    wrap.remove();
                    css.remove();
                });
                return;
            }
            if (s && !s.ok && s.status === 404) {
                // partie disparue (annulée ailleurs, serveur redémarré…)
                setPending(null);
                onEnd?.();
                closed = true;
                wrap.innerHTML = `<div class="box"><h2>${L('Partie introuvable', 'Game not found')}</h2><div class="note">${L('Cette partie n’existe plus. Crée-en une nouvelle.', 'This game no longer exists. Create a new one.')}</div><button class="alt">${L('Fermer', 'Close')}</button></div>`;
                fitText(wrap.querySelector('h2'));
                (wrap.querySelector('button') as HTMLElement).addEventListener('click', () => {
                    wrap.remove();
                    css.remove();
                });
                return;
            }
            if (!s?.ok) await new Promise((res) => setTimeout(res, 2000));
        }
    })();
}

/** Ouvre le choix ; `bot()` lance une partie contre l'ordinateur, `online(code)` une partie en ligne prête. */
/** `bot` null : multijoueur seulement (pas de partie contre l'ordinateur) ; `invite` : bouton « Inviter un ami ». */
export function openPlayMenu(
    deck: string[],
    hero: string,
    bot: (() => void) | null,
    online: (code: string) => void,
    invite?: () => void,
) {
    if (!account.online) {
        bot?.();
        return;
    } // pas de serveur (artifact) : contre l'ordinateur directement
    const css = document.createElement('style');
    css.textContent = CSS;
    document.head.appendChild(css);
    const wrap = document.createElement('div');
    wrap.id = 'jouer';
    wrap.className = 'cm';
    document.body.appendChild(wrap);
    shield(wrap);
    let cancelled = false;
    const esc = (e: KeyboardEvent) => {
        if (e.key === 'Escape') close();
    };
    const close = () => {
        cancelled = true;
        wrap.remove();
        css.remove();
        document.removeEventListener('keydown', esc);
    };
    document.addEventListener('keydown', esc);
    wrap.addEventListener('click', (e) => {
        if (e.target === wrap) close();
    });
    const box = (html: string) => {
        wrap.innerHTML = `<div class="box">${html}</div>`;
        fitText(wrap.querySelector('h2'));
        return wrap.querySelector('.box') as HTMLElement;
    };
    const on = (sel: string, fn: () => void) => (wrap.querySelector(sel) as HTMLElement).addEventListener('click', fn);

    const home = () => {
        box(`<button class="x" data-a="close" aria-label="${L('Fermer', 'Close')}" title="${L('Fermer', 'Close')}"></button>
      <h2>${bot ? L('Jouer', 'Play') : L('Multijoueur', 'Multiplayer')}</h2>
      ${
          bot
              ? `<button class="big" data-a="bot"><i class="ic bot"></i><span><b>${L("Contre l'ordinateur", 'Vs. the Computer')}</b><small>${L('Partie immédiate, sans attendre', 'Instant game, no waiting')}</small></span></button>
      <div class="sep">${L('En ligne, contre un ami', 'Online, vs. a friend')}</div>`
              : ''
      }
      ${invite ? `<button class="big" data-a="invite"><i class="ic ami"></i><span><b>${L('Inviter un ami', 'Invite a friend')}</b><small>${L('Choisis-le dans ta liste d’amis', 'Pick them from your friends list')}</small></span></button>` : ''}
      <button class="big" data-a="create"><i class="ic creer"></i><span><b>${L('Créer une partie', 'Create a game')}</b><small>${L('Tu reçois un code à donner à ton ami', 'You get a code to give your friend')}</small></span></button>
      <div class="join"><input maxlength="5" placeholder="CODE" autocomplete="off" spellcheck="false" aria-label="${L('Code de la partie', 'Game code')}">
        <button class="alt" data-a="join" title="${L('Rejoindre avec ce code', 'Join with this code')}"><i class="ic cle"></i><span>${L('Rejoindre', 'Join')}</span></button></div>
      <div class="err"></div>
      <button class="alt fermer" data-a="close2">${L('Fermer', 'Close')}</button>`);
        if (bot)
            on('[data-a=bot]', () => {
                close();
                bot();
            });
        if (invite)
            on('[data-a=invite]', () => {
                close();
                invite();
            });
        on('[data-a=close]', close);
        on('[data-a=close2]', close);
        on('[data-a=create]', () => void create());
        const input = wrap.querySelector('input') as HTMLInputElement;
        const join = async () => {
            const err = wrap.querySelector('.err') as HTMLElement;
            err.textContent = '…';
            const r = await call('room/join', 'POST', { code: input.value.trim().toUpperCase(), deck, hero }).catch(
                () => null,
            );
            if (!r) {
                err.textContent = L('Serveur injoignable.', 'Can’t reach the server.');
                return;
            }
            if (!r.ok) {
                err.textContent = String(r.data.error ?? L('Erreur.', 'Error.'));
                return;
            }
            close();
            online(String(r.data.code));
        };
        on('[data-a=join]', () => void join());
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') void join();
        });
    };

    const create = async () => {
        const r = await call('room/create', 'POST', { deck, hero }).catch(() => null);
        if (!r?.ok) {
            home();
            (wrap.querySelector('.err') as HTMLElement).textContent = String(
                r?.data.error ?? L('Serveur injoignable.', 'Can’t reach the server.'),
            );
            return;
        }
        const code = String(r.data.code);
        setPending(code);
        close();
        showWaiting(code, online);
    };

    home();
}
