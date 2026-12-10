// « Mon compte » (ouvert en touchant son pseudo dans l'accueil) : adresse e-mail (ajouter, confirmer par code, changer),
// changer de mot de passe, question secrète (secours des anciens comptes sans e-mail), déconnexion.
// (L'espace admin est dans le menu du compte, sous le pseudo de l'accueil.)
// Fenêtre HTML aux couleurs du jeu (champs de saisie natifs : clavier du téléphone, gestionnaire de mots de passe).

import { L } from '../i18n.ts';
import { shield } from './ui-dom.ts';
import { account, call, forgetAccount, logout, takeAccount } from './account.ts';
import { tierOf } from './trophies.ts';

const QUESTIONS = [
    L('Le nom de mon premier animal ?', 'The name of my first pet?'),
    L('Ma ville de naissance ?', 'The city where I was born?'),
    L('Le prénom de mon meilleur ami d’enfance ?', 'The first name of my childhood best friend?'),
    L('Mon plat préféré ?', 'My favorite dish?'),
    L('Le nom de mon école primaire ?', 'The name of my elementary school?'),
];

const CSS = `
#profil .box{text-align:center}
#profil{--cm-w:460px}
#profil h3{font:400 21px 'Lilita One',system-ui;margin:18px 0 8px;color:#f0c24b;text-align:left}
#profil .who{display:flex;align-items:center;justify-content:center;gap:10px;font:400 26px 'Lilita One',system-ui;color:#f0c24b;margin:4px 0 12px;text-shadow:0 2px 0 #000}
#profil .who img{width:46px;height:46px;object-fit:contain}
#profil input,#profil select{width:100%;box-sizing:border-box;margin:0 0 10px;padding:12px 13px;border-radius:12px;border:3px solid #4a3a22;background:#0b0d14;color:#f3ead8;font:800 16px Nunito,system-ui;outline:none}
#profil input:focus,#profil select:focus{border-color:#f0c24b}
#profil button:not(.x){display:block;width:100%;margin:8px 0;box-sizing:border-box;cursor:pointer;background:none;border-radius:0;box-shadow:none;
  border:solid transparent;border-width:14px 26px;border-image:url(art/bouton_principal.webp) 34% 20% fill / 14px 26px;padding:2px 0;
  font:400 20px/1.1 'Lilita One',system-ui;color:#3b2604;text-shadow:0 1px 0 #ffe9a0aa;filter:drop-shadow(0 4px 0 rgba(0,0,0,.45))}
#profil button.alt{border-image-source:url(art/bouton_secondaire.webp);color:#f3ead8;text-shadow:0 2px 0 rgba(0,0,0,.55)}
#profil .msg{min-height:20px;font-weight:800;margin:2px 0 6px}
/* message vide : il ne prend pas de place (sinon un trou sous les champs, et le bas de la fenêtre déborde) */
#profil .msg:empty{min-height:0;margin:0}
/* pied fixe sous la liste qui défile : « Se déconnecter » (et l'espace admin) toujours entiers, jamais coupés */
#profil .pied{flex:none;padding:8px 8px 0 4px;border-top:2px solid #3a3020;margin-top:4px}
#profil .pied button:not(.x){margin:4px 0}
#profil .ok{color:#8dff9a} #profil .ko{color:#ff8a80}
#profil .cur{font-size:14px;color:#b3ab98;text-align:left;margin:-2px 0 8px}
#profil hr{border:0;border-top:2px solid #3a3020;margin:16px 0 8px}
#profil details{margin:10px 0;border-radius:14px;background:#1a1f2c;border:2px solid #3a3020;text-align:left;transition:border-color .15s}
#profil details:hover,#profil details[open]{border-color:#7a5a2e}
#profil summary{list-style:none;cursor:pointer;padding:10px 14px;font:400 20px 'Lilita One',system-ui;color:#f3ead8;display:flex;align-items:center;gap:10px}
#profil summary::before{content:'';flex:none;width:34px;height:34px;background:center/contain no-repeat}
#profil [data-s=mail] summary::before{background-image:url(art/i_parchemin.webp)}
#profil [data-s=pw] summary::before{background-image:url(art/i_verrou.webp)}
#profil [data-s=q] summary::before{background-image:url(art/i_titre.webp)}
#profil [data-s=guest] summary::before{background-image:url(art/i_danger.webp)}
#profil [data-s=delete] summary::before{background-image:url(art/i_mort.webp)}
#profil [data-s=delete] summary{color:#ff9a8f}
#profil details[open] summary{color:#f0c24b}
#profil summary::-webkit-details-marker{display:none}
#profil summary::after{content:'▸';margin-left:auto;color:#9a927f;transition:transform .15s}
#profil details[open] summary::after{transform:rotate(90deg)}
#profil summary .good{font:800 12px Nunito,system-ui;color:#0f2a14;background:#8dff9a;border-radius:8px;padding:2px 7px}
#profil input.code{text-align:center;font:400 30px/1 'Lilita One',system-ui;letter-spacing:10px}
#profil .lnk{display:block;margin:6px 0 2px;color:#f0c24b;font-weight:800;font-size:14px;text-align:center}
#profil .cur b{color:#f0c24b;word-break:break-all}
#profil summary .warn{font:800 12px Nunito,system-ui;color:#3b2604;background:#ffb36b;border-radius:8px;padding:2px 7px}
#profil details form,#profil details .cur{padding:0 14px}
#profil details form{padding-bottom:12px}
#profil input:-webkit-autofill{-webkit-box-shadow:0 0 0 40px #0b0d14 inset;-webkit-text-fill-color:#f3ead8;caret-color:#f3ead8}
@media (max-width:600px){#profil summary{font-size:18px}#profil button:not(.x){font-size:18px}}`;

/** Bloc « Adresse e-mail » : état, code de confirmation, ajout ou changement d'adresse. */
function mailSection(open = false) {
    const st = !account.email ? 'none' : account.emailOk ? 'ok' : 'wait';
    const badge =
        st === 'ok'
            ? `<span class="good">${L('confirmée', 'confirmed')}</span>`
            : st === 'wait'
              ? account.mail
                  ? `<span class="warn">${L('à confirmer', 'to confirm')}</span>`
                  : ''
              : `<span class="warn">${L('à ajouter', 'to add')}</span>`;
    const cur =
        st === 'none'
            ? L(
                  'Aucune adresse : ajoute-la pour pouvoir retrouver ton compte si tu oublies ton mot de passe.',
                  'No address yet: add one so you can recover your account if you forget your password.',
              )
            : st === 'ok'
              ? L(
                    `<b>${esc(account.email)}</b> : confirmée. Elle sert à retrouver ton mot de passe.`,
                    `<b>${esc(account.email)}</b>: confirmed. It’s used to recover your password.`,
                )
              : account.mail
                ? L(
                      `Un code à 6 chiffres a été envoyé à <b>${esc(account.email)}</b> (pense aux indésirables).`,
                      `A 6-digit code was sent to <b>${esc(account.email)}</b> (check your spam folder).`,
                  )
                : L(
                      `<b>${esc(account.email)}</b> : enregistrée. Tu pourras la confirmer quand l’envoi des e-mails sera en place.`,
                      `<b>${esc(account.email)}</b>: saved. You’ll be able to confirm it once emails are set up.`,
                  );
    const code =
        st === 'wait' && account.mail
            ? `<form data-f="code" autocomplete="off">
      <input name="code" class="code" placeholder="••••••" inputmode="numeric" autocomplete="one-time-code" maxlength="6">
      <div class="msg"></div><button type="submit">${L('Confirmer l’adresse', 'Confirm address')}</button>
      <a href="#" class="lnk" data-a="resend">${L('Renvoyer le code', 'Resend the code')}</a></form>`
            : '';
    const change = `<form data-f="mail" autocomplete="on">
      <input name="email" type="email" autocomplete="email" maxlength="120" placeholder="${st === 'none' ? L('Ton adresse e-mail', 'Your email address') : L('Nouvelle adresse e-mail', 'New email address')}">
      ${st === 'ok' ? `<input name="mdp" type="password" placeholder="${L('Ton mot de passe, pour confirmer', 'Your password, to confirm')}" autocomplete="current-password">` : ''}
      <div class="msg"></div><button type="submit"${st === 'none' ? '' : ' class="alt"'}>${st === 'none' ? L('Ajouter l’adresse', 'Add address') : L('Changer d’adresse', 'Change address')}</button></form>`;
    return `<details data-s="mail"${open || (st !== 'ok' && (st === 'none' || account.mail)) ? ' open' : ''}><summary>${L('Adresse e-mail', 'Email address')} ${badge}</summary>
    <div class="cur">${cur}</div>${code}${change}</details>`;
}

/**
 * Bloc « Garder ma progression » d'un compte invité : adresse e-mail et mot de passe, le pseudo et la sauvegarde
 * restent les mêmes.
 */
function guestSection() {
    return `<details data-s="guest" open><summary>${L('Garder ma progression', 'Keep my progress')} <span class="warn">${L('invité', 'guest')}</span></summary>
    <div class="cur">${L('Tu joues en invité : ta progression n’existe que sur ce navigateur. Ajoute une adresse et un mot de passe pour la retrouver partout (rien n’est perdu).', 'You’re playing as a guest: your progress only lives on this browser. Add an address and a password to get it back anywhere (nothing is lost).')}</div>
    <form data-f="upgrade" autocomplete="on">
      <input type="text" name="username" autocomplete="username" value="${esc(account.pseudo)}" hidden>
      <input name="email" type="email" autocomplete="email" maxlength="120" placeholder="${L('Ton adresse e-mail', 'Your email address')}">
      <input name="mdp" type="password" placeholder="${L('Mot de passe (6 caractères min.)', 'Password (6 characters min.)')}" autocomplete="new-password">
      <input name="mdp2" type="password" placeholder="${L('Mot de passe, encore', 'Password, again')}" autocomplete="new-password">
      <div class="msg"></div><button type="submit">${L('Créer mon compte', 'Create my account')}</button>
    </form></details>`;
}

/**
 * Bloc « Supprimer mon compte », replié : avertissement, puis mot de passe (ou pseudo à retaper pour un invité).
 */
function deleteSection() {
    const proof = account.guest
        ? `<input name="pseudo" autocomplete="off" maxlength="20" placeholder="${L(`Retape ton pseudo : ${esc(account.pseudo)}`, `Type your username: ${esc(account.pseudo)}`)}">`
        : `<input type="text" name="username" autocomplete="username" value="${esc(account.pseudo)}" hidden>
      <input name="mdp" type="password" placeholder="${L('Ton mot de passe, pour confirmer', 'Your password, to confirm')}" autocomplete="current-password">`;
    return `<details data-s="delete"><summary>${L('Supprimer mon compte', 'Delete my account')}</summary>
    <div class="cur">${L('Ton compte et toute ta progression (cartes, decks, gemmes, trophées, amis) seront effacés <strong>définitivement</strong>. Rien ne pourra être récupéré.', 'Your account and all your progress (cards, decks, gems, trophies, friends) will be erased <strong>for good</strong>. Nothing can be recovered.')}</div>
    <form data-f="delete" autocomplete="off">
      ${proof}
      <div class="msg"></div><button type="submit" class="alt">${L('Supprimer définitivement', 'Delete for good')}</button>
    </form></details>`;
}

/** Blocs d'un compte complet : adresse e-mail, mot de passe, question secrète. */
function accountSections() {
    return `${mailSection()}
    <details data-s="pw"><summary>${L('Changer de mot de passe', 'Change password')}</summary>
    <form data-f="pw" autocomplete="on">
      <input type="text" name="username" autocomplete="username" value="${esc(account.pseudo)}" hidden>
      <input name="old" type="password" placeholder="${L('Mot de passe actuel', 'Current password')}" autocomplete="current-password">
      <input name="mdp" type="password" placeholder="${L('Nouveau mot de passe (6 caractères min.)', 'New password (6 characters min.)')}" autocomplete="new-password">
      <input name="mdp2" type="password" placeholder="${L('Nouveau mot de passe, encore', 'New password, again')}" autocomplete="new-password">
      <div class="msg"></div><button type="submit">${L('Changer le mot de passe', 'Change password')}</button>
    </form></details>
    <details data-s="q"${account.emailOk && !account.secret ? ' hidden' : ''}${!account.secret && !account.email ? ' open' : ''}><summary>${L('Question secrète', 'Security question')}${account.secret || account.email ? '' : ` <span class="warn">${L('à choisir', 'not set')}</span>`}</summary>
    <div class="cur">${account.secret ? L('Déjà définie : tu peux la changer.', 'Already set: you can change it.') : L('Pas encore définie : sans elle, un mot de passe oublié ne peut pas être récupéré.', 'Not set yet: without it, a forgotten password can’t be recovered.')}</div>
    <form data-f="q" autocomplete="off">
      <select name="question">${QUESTIONS.map((q) => `<option>${esc(q)}</option>`).join('')}<option value="">${L('Autre question…', 'Another question…')}</option></select>
      <input name="custom" placeholder="${L('Ta question', 'Your question')}" maxlength="120" hidden>
      <input name="answer" placeholder="${L('Ta réponse (majuscules et accents ignorés)', 'Your answer (case and accents ignored)')}" maxlength="100" autocomplete="off" data-lpignore="true" data-1p-ignore>
      <input name="mdp" type="password" placeholder="${L('Ton mot de passe, pour confirmer', 'Your password, to confirm')}" autocomplete="current-password">
      <div class="msg"></div><button type="submit">${L('Enregistrer la question', 'Save question')}</button>
    </form></details>`;
}

/**
 * Bouton « Se déconnecter ». Un invité est d'abord prévenu qu'il perdra tout : il faut toucher une seconde fois.
 */
function bindLogout(wrap: HTMLElement) {
    const button = wrap.querySelector('[data-a=logout]') as HTMLElement;
    const warning = wrap.querySelector('[data-a=leave-warn]') as HTMLElement;
    let warned = !account.guest;
    button.addEventListener('click', () => {
        if (warned) {
            void logout();
            return;
        }
        warned = true;
        warning.hidden = false;
        button.textContent = L('Me déconnecter quand même', 'Log out anyway');
    });
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Ouvre « Mon compte ». `onChange` : appelé quand l'adresse ou la question secrète change (pour mettre à jour le rappel). */
export function openProfile(onChange?: () => void) {
    if (document.getElementById('profil')) return;
    const css = document.createElement('style');
    css.textContent = CSS;
    document.head.appendChild(css);
    const wrap = document.createElement('div');
    wrap.id = 'profil';
    wrap.className = 'cm';
    const sections = (account.guest ? guestSection() : accountSections()) + deleteSection();
    wrap.innerHTML = `<div class="box"><h2>${L('Mon compte', 'My account')}</h2><button class="x" data-a="close" aria-label="${L('Fermer', 'Close')}"></button><div class="list"><div class="who"><img src="art/rang_${tierOf(account.trophies).id}.webp" alt="">${esc(account.pseudo)}</div>
    ${sections}</div>
    <div class="pied">
    <div class="msg ko" data-a="leave-warn" hidden>${L('Un compte invité ne peut pas être retrouvé : en te déconnectant, tu perds toute ta progression.', 'A guest account can’t be recovered: if you log out, you lose all your progress.')}</div>
    <button class="alt" data-a="logout">${L('Se déconnecter', 'Log out')}</button></div></div>`;
    document.body.appendChild(wrap);
    const close = () => {
        wrap.remove();
        css.remove();
    };
    wrap.addEventListener('pointerdown', (e) => {
        if (e.target === wrap) close();
    });
    shield(wrap);
    wrap.querySelectorAll('[data-a^=close]').forEach((b) => b.addEventListener('click', close));
    bindLogout(wrap);

    const form = (k: string) => wrap.querySelector(`[data-f=${k}]`) as HTMLFormElement;
    const field = (f: HTMLFormElement, n: string) => f.elements.namedItem(n) as HTMLInputElement;
    const say = (f: HTMLFormElement, t: string, ok = false) => {
        const m = f.querySelector('.msg') as HTMLElement;
        m.textContent = t;
        m.className = `msg ${ok ? 'ok' : 'ko'}`;
    };

    bindDelete();
    if (account.guest) {
        bindUpgrade();
        return;
    }

    /** Suppression du compte : une fois faite, le jeu oublie la session et revient à l'écran de connexion. */
    function bindDelete() {
        const d = form('delete');
        d.addEventListener('submit', async (e) => {
            e.preventDefault();
            say(d, '…', true);
            const proof = account.guest ? { pseudo: field(d, 'pseudo').value.trim() } : { mdp: field(d, 'mdp').value };
            const r = await call('unregister', 'POST', proof).catch(() => null);
            if (!r) {
                say(d, L('Serveur injoignable.', 'Can’t reach the server.'));
                return;
            }
            if (!r.ok) {
                say(d, String(r.data.error ?? L('Erreur.', 'Error.')));
                return;
            }
            forgetAccount();
        });
    }

    /** L'invité ajoute adresse et mot de passe : la fenêtre se rouvre en compte complet (adresse à confirmer). */
    function bindUpgrade() {
        const u = form('upgrade');
        u.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (field(u, 'mdp').value !== field(u, 'mdp2').value) {
                say(u, L('Les deux mots de passe sont différents.', 'The two passwords don’t match.'));
                return;
            }
            say(u, '…', true);
            const r = await call('upgrade', 'POST', {
                email: field(u, 'email').value.trim(),
                mdp: field(u, 'mdp').value,
            }).catch(() => null);
            if (!r) {
                say(u, L('Serveur injoignable.', 'Can’t reach the server.'));
                return;
            }
            if (!r.ok) {
                say(u, String(r.data.error ?? L('Erreur.', 'Error.')));
                return;
            }
            takeAccount(r.data);
            onChange?.();
            close();
            openProfile(onChange);
        });
    }

    bindMail();
    function bindMail() {
        const box = wrap.querySelector('[data-s=mail]') as HTMLElement;
        const redraw = () => {
            box.outerHTML = mailSection(true);
            bindMail();
            onChange?.();
        };
        const c = wrap.querySelector('[data-f=code]') as HTMLFormElement | null;
        if (c) {
            const ci = field(c, 'code');
            ci.addEventListener('input', () => {
                ci.value = ci.value.replace(/\D/g, '').slice(0, 6);
                if (ci.value.length === 6) c.requestSubmit();
            });
            c.addEventListener('submit', async (e) => {
                e.preventDefault();
                say(c, '…', true);
                const r = await call('verify', 'POST', { code: ci.value }).catch(() => null);
                if (!r) {
                    say(c, L('Serveur injoignable.', 'Can’t reach the server.'));
                    return;
                }
                if (!r.ok) {
                    say(c, String(r.data.error ?? L('Erreur.', 'Error.')));
                    ci.select();
                    return;
                }
                account.emailOk = !!r.data.emailOk;
                redraw();
            });
            (c.querySelector('[data-a=resend]') as HTMLElement).addEventListener('click', async (e) => {
                e.preventDefault();
                say(c, '…', true);
                const r = await call('resend', 'POST', {}).catch(() => null);
                if (!r) {
                    say(c, L('Serveur injoignable.', 'Can’t reach the server.'));
                    return;
                }
                say(
                    c,
                    r.ok ? L('Nouveau code envoyé.', 'New code sent.') : String(r.data.error ?? L('Erreur.', 'Error.')),
                    r.ok,
                );
            });
        }
        const m = form('mail');
        m.addEventListener('submit', async (e) => {
            e.preventDefault();
            say(m, '…', true);
            const mdp = m.elements.namedItem('mdp') as HTMLInputElement | null;
            const r = await call('email', 'POST', {
                email: field(m, 'email').value.trim(),
                ...(mdp ? { mdp: mdp.value } : {}),
            }).catch(() => null);
            if (!r) {
                say(m, L('Serveur injoignable.', 'Can’t reach the server.'));
                return;
            }
            if (!r.ok) {
                say(m, String(r.data.error ?? L('Erreur.', 'Error.')));
                return;
            }
            account.email = String(r.data.email ?? '');
            account.emailOk = !!r.data.emailOk;
            redraw();
        });
    }

    const pw = form('pw');
    pw.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (field(pw, 'mdp').value !== field(pw, 'mdp2').value) {
            say(pw, L('Les deux nouveaux mots de passe sont différents.', 'The two new passwords don’t match.'));
            return;
        }
        say(pw, '…', true);
        const r = await call('password', 'POST', { old: field(pw, 'old').value, mdp: field(pw, 'mdp').value }).catch(
            () => null,
        );
        if (!r) {
            say(pw, L('Serveur injoignable.', 'Can’t reach the server.'));
            return;
        }
        if (!r.ok) {
            say(pw, String(r.data.error ?? L('Erreur.', 'Error.')));
            return;
        }
        pw.reset();
        field(pw, 'username').value = account.pseudo;
        say(
            pw,
            L(
                'Mot de passe changé. Tes autres appareils sont déconnectés.',
                'Password changed. Your other devices have been logged out.',
            ),
            true,
        );
    });

    const q = form('q');
    const sel = q.elements.namedItem('question') as HTMLSelectElement;
    sel.addEventListener('change', () => {
        field(q, 'custom').hidden = sel.value !== '';
    });
    q.addEventListener('submit', async (e) => {
        e.preventDefault();
        const question = sel.value || field(q, 'custom').value.trim();
        say(q, '…', true);
        const r = await call('secret', 'POST', {
            question,
            answer: field(q, 'answer').value,
            mdp: field(q, 'mdp').value,
        }).catch(() => null);
        if (!r) {
            say(q, L('Serveur injoignable.', 'Can’t reach the server.'));
            return;
        }
        if (!r.ok) {
            say(q, String(r.data.error ?? L('Erreur.', 'Error.')));
            return;
        }
        account.secret = true;
        onChange?.();
        field(q, 'answer').value = '';
        field(q, 'mdp').value = '';
        (wrap.querySelector('.cur') as HTMLElement).textContent = L(
            'Déjà définie : tu peux la changer.',
            'Already set: you can change it.',
        );
        say(q, L('Question secrète enregistrée.', 'Security question saved.'), true);
    });
}
