import { L, LANG, LANGS, setLang, type Lang } from '../i18n.ts';
import { flagSvg } from './flags.ts';
import { shield } from './ui-dom.ts';
// Comptes joueurs (version en ligne, servie par server/index.mjs) : connexion (pseudo ou e-mail + mot de passe), inscription
// (pseudo, e-mail confirmé par un code à 6 chiffres, mot de passe), mot de passe oublié (code par e-mail ou question secrète),
// sauvegarde synchronisée avec le serveur. Sans serveur (artifact claude.ai, fichier local) : tout reste local.
//
// La sauvegarde = toutes les clés de jeu du localStorage (collection, decks, héros, son) ; le serveur la garde
// dans le fichier JSON du compte. Au lancement : connexion, puis la sauvegarde du compte remplace l'état local.

const TOKEN = 'crepuscule.token';
/** Date de la dernière modification de la sauvegarde (pour garder la plus récente entre appareils). */
const STAMP = 'crepuscule.maj';
const isGameKey = (k: string) => (k.startsWith('crepuscule.') && k !== TOKEN) || k.startsWith('duel-');

export const account = { online: false, pseudo: '', role: 'joueur', secret: false, trophies: 0, email: '', emailOk: false, mail: false };

/** Déclare au serveur ce qui se passe dans le navigateur (partie contre l'ordinateur, pack, revente) pour l'historique. */
export function report(type: 'game' | 'pack' | 'sell', data: Record<string, unknown>) {
  if (!account.online || !localStorage.getItem(TOKEN)) return;
  void call('event', 'POST', { type, ...data }).catch(() => undefined);
}

function snapshot(): Record<string, string> {
  const out: Record<string, string> = {};
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i)!; if (isGameKey(k)) out[k] = localStorage.getItem(k)!; }
  return out;
}
function apply(save: Record<string, string> | null) {
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i)!; if (isGameKey(k)) keys.push(k); }
  keys.forEach((k) => localStorage.removeItem(k));
  if (save) for (const [k, v] of Object.entries(save)) if (isGameKey(k) && typeof v === 'string') localStorage.setItem(k, v);
}

export async function call(path: string, method = 'GET', body?: unknown): Promise<{ ok: boolean; status: number; data: Record<string, unknown> }> {
  const token = localStorage.getItem(TOKEN);
  const r = await fetch(`api/${path}`, {
    method, headers: { 'Content-Type': 'application/json', 'X-Lang': LANG, ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let data: Record<string, unknown> = {};
  try { data = await r.json(); } catch { /* vide */ }
  return { ok: r.ok, status: r.status, data };
}

/** Au lancement : serveur présent ? session valide ? sinon formulaire. Résout une fois la sauvegarde du compte en place. */
export async function initAccount(): Promise<void> {
  if (!/^https?:$/.test(location.protocol)) return;
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 2500);
    const r = await fetch('api/ping', { signal: ctl.signal });
    clearTimeout(timer);
    if (!r.ok) return;
  } catch { return; }   // pas de serveur : jeu local (artifact)
  account.online = true;
  if (localStorage.getItem(TOKEN)) {
    const r = await call('save').catch(() => null);
    if (r?.ok) {
      takeAccount(r.data); account.trophies = Number(r.data.trophies ?? 0);
      // on garde la sauvegarde la plus récente : celle du compte (autre appareil) ou celle de ce navigateur
      const remote = (r.data.save as Record<string, string>) ?? null;
      const rt = Number(remote?.[STAMP] ?? 0), lt = Number(localStorage.getItem(STAMP) ?? 0);
      if (remote && rt > lt) apply(remote); else scheduleSync();
      return;
    }
    localStorage.removeItem(TOKEN);
  }
  await loginForm();
}

let timer: ReturnType<typeof setTimeout> | null = null;
/** À appeler après chaque écriture de sauvegarde : envoi groupé au serveur (1,5 s plus tard). */
export function scheduleSync() {
  try { localStorage.setItem(STAMP, String(Date.now())); } catch { /* ignoré */ }
  if (!account.online || !localStorage.getItem(TOKEN)) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => { timer = null; void call('save', 'PUT', { save: snapshot() }).catch(() => undefined); }, 1500);
}

export async function logout() {
  if (timer) { clearTimeout(timer); timer = null; await call('save', 'PUT', { save: snapshot() }).catch(() => undefined); }
  await call('logout', 'POST').catch(() => undefined);
  localStorage.removeItem(TOKEN);
  location.reload();
}

// ---------- formulaire : connexion, inscription, confirmation de l'adresse, mot de passe oublié ----------

type Screen = 'login' | 'register' | 'verify' | 'forgot' | 'reset' | 'question';
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const UNREACH = () => L('Serveur injoignable.', 'Can’t reach the server.');

/** Fiche du compte reçue du serveur (connexion, inscription, confirmation…). */
function takeAccount(d: Record<string, unknown>) {
  if (d.pseudo) account.pseudo = String(d.pseudo);
  if (d.role) account.role = String(d.role);
  if ('secret' in d) account.secret = !!d.secret;
  if ('email' in d) account.email = d.email ? String(d.email) : '';
  if ('emailOk' in d) account.emailOk = !!d.emailOk;
  if ('mail' in d) account.mail = !!d.mail;
}

/** Saisie du mot de passe avec un bouton « Voir ». */
const pwField = (name: string, ph: string, ac: string) =>
  `<div class="f pw"><input name="${name}" type="password" placeholder="${ph}" autocomplete="${ac}" required><button type="button" class="eye" tabindex="-1">${L('Voir', 'Show')}</button><div class="hint"></div></div>`;
const field = (name: string, ph: string, extra = '') => `<div class="f"><input name="${name}" placeholder="${ph}" ${extra}><div class="hint"></div></div>`;

function loginForm(start: Screen = 'login'): Promise<void> {
  return new Promise((resolve) => {
    const css = document.createElement('style');
    css.textContent = `
#compte{position:fixed;inset:0;z-index:10;display:flex;align-items:center;justify-content:center;gap:4vw;padding:24px;box-sizing:border-box;overflow-y:auto;
  background:#0b0d14 url(art/chargement_l.webp) center/cover;font-family:Nunito,system-ui,sans-serif}
#compte::before{content:'';position:fixed;inset:0;background:radial-gradient(ellipse at 70% 50%,rgba(8,9,14,.35),rgba(8,9,14,.82));pointer-events:none}
#compte .bienvenue,#compte form{position:relative;z-index:1;box-sizing:border-box}
#compte .bienvenue{flex:0 1 560px;min-width:0;color:#efe8d8;text-shadow:0 2px 6px #000}
#compte .bienvenue>img.logo{width:min(420px,90%,32vh);display:block;filter:drop-shadow(0 8px 14px rgba(0,0,0,.7))}
#compte .bienvenue h1{font:400 34px/1.15 'Lilita One',system-ui;color:#f0c24b;margin:6px 0 10px}
#compte .bienvenue ul{list-style:none;padding:0;margin:0 0 14px}
#compte .bienvenue li{font-weight:800;font-size:18px;margin:8px 0;display:flex;gap:10px;align-items:center}
#compte .bienvenue li img{width:34px;height:34px;object-fit:contain;flex:none}
#compte .fan{display:flex;margin:6px 0 16px;height:min(200px,22vh)}
#compte .fan img{height:100%;width:auto;min-width:0;flex:0 1 auto;aspect-ratio:2/3;object-fit:cover;object-position:50% 15%;border-radius:12px;border:3px solid #6b4a26;box-shadow:0 10px 24px rgba(0,0,0,.7);margin-left:-8%;transition:transform .2s}
#compte .fan img:first-child{margin-left:0}
#compte .fan img:nth-child(odd){transform:rotate(-5deg)} #compte .fan img:nth-child(even){transform:rotate(4deg) translateY(8px)}
#compte .fan img:hover{transform:translateY(-10px) scale(1.05);z-index:2}
#compte .regles{color:#d8b0ff;font-weight:800}
#compte form{width:min(400px,92vw);flex:none;padding:24px 28px 22px;border-radius:22px;background:rgba(20,24,34,.95);border:6px solid #6b4a26;
  box-shadow:0 0 0 3px #2a1a0c,0 0 0 6px #b98a4a,0 18px 50px rgba(0,0,0,.7);color:#efe8d8;text-align:center}
#compte h2{font:400 28px 'Lilita One',system-ui;margin:0 0 14px;color:#f0c24b;letter-spacing:.5px}
#compte input{width:100%;box-sizing:border-box;margin:0 0 12px;padding:13px 14px;border-radius:12px;border:3px solid #4a3a22;background:#0b0d14;color:#f3ead8;font:800 17px Nunito,system-ui;outline:none}
#compte input:focus{border-color:#f0c24b}
#compte input:-webkit-autofill{-webkit-box-shadow:0 0 0 40px #0b0d14 inset;-webkit-text-fill-color:#f3ead8;caret-color:#f3ead8}
#compte button{width:100%;margin-top:6px;padding:13px;border:0;border-radius:14px;font:400 21px 'Lilita One',system-ui;cursor:pointer;color:#3b2604;
  background:linear-gradient(#ffe08a,#e2a92f);box-shadow:inset 0 -4px 0 #a9701c,0 4px 0 #3b2604}
#compte button.alt{background:linear-gradient(#5a6070,#3a3f4c);color:#efe8d8;box-shadow:inset 0 -4px 0 #262a33,0 4px 0 #11141b}
#compte .err{min-height:22px;margin:4px 0 2px;color:#ff8a80;font-weight:800}
#compte .note{margin-top:10px;font-size:13px;color:#8a8270}
#compte .lost{display:block;margin-top:12px;color:#d8b0ff;font-weight:800;font-size:15px}
#compte .langs{display:flex;justify-content:center;gap:8px;margin-top:12px}
#compte .langs a{display:inline-flex;align-items:center;gap:7px;padding:5px 11px;border-radius:999px;border:1px solid rgba(185,138,74,.35);color:#9a927f;font-weight:800;font-size:13px;text-decoration:none;transition:background .15s,color .15s}
#compte .langs a:hover{color:#f3ead8;background:rgba(240,194,75,.1)}
#compte .langs a.on{color:#f0c24b;border-color:#f0c24b;background:rgba(240,194,75,.14);cursor:default}
#compte .q{margin:4px 0 12px;padding:10px;border-radius:10px;background:#0b0d14;color:#f0c24b;font-weight:800}
@media (max-width:860px){
  /* téléphone : logo et formulaire en haut, présentation dessous ; tout tient en largeur, défilement vertical seulement */
  #compte{flex-direction:column;justify-content:flex-start;align-items:center;gap:20px;padding:20px 16px 36px;overflow-x:hidden;background-image:url(art/chargement.webp)}
  #compte form{order:-1;width:100%;max-width:400px;padding:16px 18px 18px;border-width:5px}
  #compte form::before{content:'';display:block;height:96px;margin:0 auto 4px;background:url(art/logo.webp) center/contain no-repeat}
  #compte h2{font-size:24px;margin-bottom:10px}
  #compte input{padding:11px 12px;font-size:16px;margin-bottom:10px}
  #compte button{padding:11px;font-size:19px}
  #compte .bienvenue{flex:none;width:100%;max-width:400px;text-align:center;padding:16px 14px;box-sizing:border-box;border-radius:18px;background:rgba(11,13,20,.72);border:2px solid #4a3a22}
  #compte .bienvenue>img.logo{display:none}
  #compte .bienvenue h1{font-size:22px;white-space:normal;margin:0 0 10px}
  #compte .fan{justify-content:center;height:118px;margin:4px 0 12px}
  #compte .fan img{margin-left:-11%;border-width:2px;border-radius:9px}
  #compte .bienvenue ul{display:inline-block;text-align:left;margin-bottom:8px}
  #compte .bienvenue li{font-size:15px;margin:6px 0}
  #compte .bienvenue li img{width:28px;height:28px}
  #compte .bienvenue p{font-size:14px}}
#compte .f{position:relative;text-align:left;margin:0 0 10px}
#compte .f input{margin:0}
#compte .f .eye{position:absolute;right:6px;top:6px;width:auto;margin:0;padding:6px 9px;border-radius:9px;background:none;box-shadow:none;color:#9a927f;font:800 13px Nunito,system-ui}
#compte .f .eye:hover{color:#f0c24b}
#compte .f.pw input{padding-right:78px}
#compte .hint{min-height:0;font-size:13px;font-weight:800;margin:4px 2px 0;color:#9a927f}
#compte .hint:empty{display:none}
#compte .hint.ok{color:#8dff9a} #compte .hint.ko{color:#ff8a80}
#compte .f.ko input{border-color:#c4554a} #compte .f.ok input{border-color:#3f8a4b}
#compte .lead{margin:-4px 0 14px;font-weight:700;font-size:15px;color:#d8cfbd;line-height:1.4}
#compte .lead b{color:#f0c24b;word-break:break-all}
#compte input.code{text-align:center;font:400 34px/1 'Lilita One',system-ui;letter-spacing:12px;padding:12px 0 12px 12px}
#compte .sep{display:flex;align-items:center;gap:10px;margin:16px 0 8px;color:#8a8270;font-weight:800;font-size:13px}
#compte .sep:empty{gap:0}
#compte .sep::before,#compte .sep::after{content:'';flex:1;border-top:2px solid #3a3020}
#compte .links{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 16px;margin-top:12px}
#compte .links a{color:#d8b0ff;font-weight:800;font-size:14px}
#compte .ok-msg{color:#8dff9a}
`;
    document.head.appendChild(css);
    const wrap = document.createElement('div');
    wrap.id = 'compte';
    shield(wrap);
    const emb = (f: string) => `<img src="art/i_embleme_${f}.webp" alt="">`;
    wrap.innerHTML = `<div class="bienvenue">
      <img class="logo" src="art/logo.webp" alt="Crépuscule">
      <h1>${L('Six peuples. Un duel. Un Cœur à abattre.', 'Six peoples. One duel. One Heart to bring down.')}</h1>
      <div class="fan">${['humains', 'orcs', 'squelettes', 'elfes', 'nains', 'demons'].map((f) => `<img src="art/faction_${f}.webp" alt="">`).join('')}</div>
      <ul>
        <li>${emb('humains')}${L('6 factions et près de 500 cartes illustrées', '6 factions and nearly 500 illustrated cards')}</li>
        <li>${emb('orcs')}${L('Duels contre l\'ordinateur ou contre tes amis', 'Duel the Computer or your friends')}</li>
        <li>${emb('nains')}${L('Ouvre des packs et construis ton deck', 'Open packs and build your deck')}</li>
        <li>${emb('elfes')}${L('Gratuit, sans rien à installer', 'Free, nothing to install')}</li>
      </ul>
      <a class="regles" href="${L('regles.html', 'regles-en.html')}" target="_blank" rel="noopener">${L('Découvrir les règles →', 'Learn the rules →')}</a>
    </div>
    <form autocomplete="on" novalidate></form>`;
    document.body.appendChild(wrap);
    const form = wrap.querySelector('form')!;
    let login = '';   // pseudo ou adresse tapés (gardés d'un écran à l'autre)

    const finish = () => { wrap.remove(); css.remove(); resolve(); };
    /** Session ouverte (connexion, inscription, nouveau mot de passe) : la sauvegarde du compte remplace l'état local. */
    const open = (d: Record<string, unknown>) => {
      localStorage.setItem(TOKEN, String(d.token));
      takeAccount(d);
      apply((d.save as Record<string, string>) ?? null);   // nouveau compte : départ à zéro
    };
    const inp = (n: string) => form.elements.namedItem(n) as HTMLInputElement;
    const hint = (n: string, t: string, ok = false) => {
      const f = inp(n).closest('.f')!, h = f.querySelector('.hint') as HTMLElement;
      h.textContent = t; h.className = `hint ${t ? (ok ? 'ok' : 'ko') : ''}`;
      f.classList.toggle('ko', !!t && !ok); f.classList.toggle('ok', !!t && ok);
    };
    const err = (t: string, ok = false) => { const e = form.querySelector('.err') as HTMLElement; e.textContent = t; e.classList.toggle('ok-msg', ok); };
    /** Appel au serveur : affiche l'erreur (sous le bon champ si le serveur le dit), sinon rend les données. */
    const ask = async (path: string, body: unknown, method = 'POST') => {
      err('…');
      const r = await call(path, method, body).catch(() => null);
      if (!r) { err(UNREACH()); return null; }
      if (!r.ok) {
        const f = String(r.data.field ?? ''), msg = String(r.data.error ?? L('Erreur.', 'Error.'));
        if (f && form.elements.namedItem(f)) { err(''); hint(f, msg); inp(f).focus(); } else err(msg);
        return null;
      }
      err('');
      return r.data;
    };
    const langs = `<div class="langs">${LANGS.map((l) => `<a href="#" data-lang="${l.id}" lang="${l.id}"${l.id === LANG ? ' class="on" aria-current="true"' : ''}>${flagSvg(l.id, 21, 14)}${l.name}</a>`).join('')}</div>`;

    function show(sc: Screen) {
      form.onsubmit = null; form.oninput = null;
      const html: Record<Screen, string> = {
        login: `<h2>${L('Connexion', 'Log in')}</h2>
          ${field('login', L('Pseudo ou e-mail', 'Username or email'), `autocomplete="username" maxlength="120" required value="${esc(login)}"`)}
          ${pwField('mdp', L('Mot de passe', 'Password'), 'current-password')}
          <div class="err"></div>
          <button type="submit">${L('Se connecter', 'Log in')}</button>
          <div class="links"><a href="#" data-go="forgot">${L('Mot de passe oublié ?', 'Forgot your password?')}</a></div>
          <div class="sep">${L('Pas encore de compte ?', 'No account yet?')}</div>
          <button type="button" class="alt" data-go="register">${L('Créer un compte', 'Create an account')}</button>
          <div class="note">${L('Avec un compte, ta progression (gemmes, cartes, decks) est sauvegardée et tu peux jouer avec tes amis.', 'With an account, your progress (gems, cards, decks) is saved and you can play with your friends.')}</div>`,
        register: `<h2>${L('Créer un compte', 'Create an account')}</h2>
          ${field('pseudo', L('Pseudo', 'Username'), `autocomplete="username" maxlength="20" required value="${esc(login.includes('@') ? '' : login)}"`)}
          ${field('email', L('Adresse e-mail', 'Email address'), `type="email" autocomplete="email" maxlength="120" required value="${esc(login.includes('@') ? login : '')}"`)}
          ${pwField('mdp', L('Mot de passe (6 caractères min.)', 'Password (6+ characters)'), 'new-password')}
          ${pwField('mdp2', L('Mot de passe, encore', 'Password, again'), 'new-password')}
          <div class="err"></div>
          <button type="submit">${L('Créer mon compte', 'Create my account')}</button>
          <div class="note">${L('Ton adresse sert à confirmer ton compte et à retrouver ton mot de passe. Elle n’est jamais montrée aux autres joueurs.', 'Your address is used to confirm your account and recover your password. It’s never shown to other players.')}</div>
          <div class="sep">${L('Déjà un compte ?', 'Already have an account?')}</div>
          <button type="button" class="alt" data-go="login">${L('Se connecter', 'Log in')}</button>`,
        verify: `<h2>${L('Confirme ton adresse', 'Confirm your address')}</h2>
          <div class="lead">${account.mail
            ? L(`Un code à 6 chiffres vient de partir à <b>${esc(account.email)}</b>. Saisis-le ici (pense à regarder dans les indésirables).`, `A 6-digit code was just sent to <b>${esc(account.email)}</b>. Enter it here (check your spam folder too).`)
            : L(`Ton adresse <b>${esc(account.email)}</b> est enregistrée. L’envoi des e-mails n’est pas encore en place : tu pourras la confirmer plus tard depuis « Mon compte ».`, `Your address <b>${esc(account.email)}</b> is saved. Emails aren’t set up yet: you can confirm it later from “My account”.`)}</div>
          ${account.mail ? `${field('code', '••••••', 'class="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6"')}
          <div class="err"></div>
          <button type="submit">${L('Confirmer', 'Confirm')}</button>
          <div class="links"><a href="#" data-a="resend">${L('Renvoyer le code', 'Resend the code')}</a><a href="#" data-a="change">${L('Mauvaise adresse ?', 'Wrong address?')}</a></div>
          <div class="change" hidden>${field('email', L('Bonne adresse e-mail', 'Correct email address'), `type="email" autocomplete="email" maxlength="120" value="${esc(account.email)}"`)}
            <button type="button" class="alt" data-a="setemail">${L('Envoyer le code à cette adresse', 'Send the code to this address')}</button></div>` : '<div class="err"></div>'}
          <div class="sep"></div>
          <button type="button" class="alt" data-a="play">${account.mail ? L('Plus tard, jouer maintenant', 'Later, play now') : L('Jouer', 'Play')}</button>`,
        forgot: `<h2>${L('Mot de passe oublié', 'Forgot password')}</h2>
          <div class="lead">${L('Indique ton pseudo ou ton adresse e-mail : on t’envoie un code pour choisir un nouveau mot de passe.', 'Enter your username or email address: we’ll send you a code to choose a new password.')}</div>
          ${field('login', L('Pseudo ou e-mail', 'Username or email'), `autocomplete="username" maxlength="120" required value="${esc(login)}"`)}
          <div class="err"></div>
          <button type="submit">${L('Recevoir un code', 'Get a code')}</button>
          <div class="links"><a href="#" data-go="question">${L('Pas d’adresse confirmée ? Question secrète', 'No confirmed address? Security question')}</a></div>
          <div class="sep"></div>
          <button type="button" class="alt" data-go="login">${L('Retour', 'Back')}</button>`,
        reset: `<h2>${L('Nouveau mot de passe', 'New password')}</h2>
          <div class="lead">${L(`Si <b>${esc(login)}</b> a une adresse confirmée, un code à 6 chiffres vient d’y partir (pense aux indésirables).`, `If <b>${esc(login)}</b> has a confirmed address, a 6-digit code was just sent there (check your spam folder).`)}</div>
          <input type="text" name="username" autocomplete="username" value="${esc(login)}" hidden>
          ${field('code', '••••••', 'class="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6"')}
          ${pwField('mdp', L('Nouveau mot de passe', 'New password'), 'new-password')}
          <div class="err"></div>
          <button type="submit">${L('Changer et se connecter', 'Change and log in')}</button>
          <div class="links"><a href="#" data-a="again">${L('Renvoyer un code', 'Send another code')}</a></div>
          <div class="sep"></div>
          <button type="button" class="alt" data-go="login">${L('Retour', 'Back')}</button>`,
        question: `<h2>${L('Question secrète', 'Security question')}</h2>
          ${field('login', L('Pseudo', 'Username'), `autocomplete="username" maxlength="20" value="${esc(login.includes('@') ? '' : login)}"`)}
          <button type="button" data-a="ask">${L('Voir ma question secrète', 'Show my security question')}</button>
          <div class="step2" hidden><div class="q"></div>
            ${field('answer', L('Ta réponse', 'Your answer'), 'autocomplete="off"')}
            ${pwField('mdp', L('Nouveau mot de passe', 'New password'), 'new-password')}
            <button type="submit">${L('Changer et se connecter', 'Change and log in')}</button></div>
          <div class="err"></div>
          <div class="sep"></div>
          <button type="button" class="alt" data-go="forgot">${L('Retour', 'Back')}</button>`,
      };
      form.innerHTML = html[sc] + langs;
      const $ = (q: string) => form.querySelector(q) as HTMLElement | null;
      form.querySelectorAll<HTMLElement>('[data-go]').forEach((a) => a.addEventListener('click', (e) => {
        e.preventDefault();
        const l = form.elements.namedItem('login') as HTMLInputElement | null;
        if (l) login = l.value.trim();
        show(a.dataset.go as Screen);
      }));
      form.querySelectorAll<HTMLButtonElement>('.eye').forEach((b) => b.addEventListener('click', () => {
        const i = b.previousElementSibling as HTMLInputElement, vis = i.type === 'password';
        i.type = vis ? 'text' : 'password'; b.textContent = vis ? L('Cacher', 'Hide') : L('Voir', 'Show');
      }));
      form.querySelectorAll<HTMLElement>('.langs a').forEach((a) => a.addEventListener('click', (e) => {
        e.preventDefault();
        const l = a.dataset.lang as Lang;
        if (l === LANG) return;
        document.body.style.transition = 'opacity .25s'; document.body.style.opacity = '0';
        setTimeout(() => setLang(l), 260);
      }));
      // une saisie efface le message d'erreur de son champ
      form.oninput = (e) => { const t = e.target as HTMLInputElement; if (t.name && t.closest('.f.ko')) hint(t.name, ''); };
      const codeIn = form.elements.namedItem('code') as HTMLInputElement | null;
      codeIn?.addEventListener('input', () => {
        codeIn.value = codeIn.value.replace(/\D/g, '').slice(0, 6);
        if (codeIn.value.length === 6 && sc === 'verify') form.requestSubmit();
      });

      if (sc === 'login') {
        form.onsubmit = async (e) => {
          e.preventDefault();
          login = inp('login').value.trim();
          if (!login) { hint('login', L('Indique ton pseudo ou ton adresse e-mail.', 'Enter your username or email address.')); return; }
          const d = await ask('login', { pseudo: login, mdp: inp('mdp').value });
          if (d) { open(d); finish(); }
        };
      }

      if (sc === 'register') {
        // vérifications pendant la saisie : pseudo libre (dès qu'on s'arrête de taper), adresse libre (en quittant le champ)
        let tm: ReturnType<typeof setTimeout> | null = null;
        const checkPseudo = async () => {
          const v = inp('pseudo').value.trim();
          if (!v) { hint('pseudo', ''); return; }
          if (!/^[\p{L}\p{N}_-]{3,20}$/u.test(v)) { hint('pseudo', L('3 à 20 lettres, chiffres, - ou _.', '3 to 20 letters, digits, - or _.')); return; }
          const r = await call('available', 'POST', { pseudo: v }).catch(() => null);
          if (!r?.ok || inp('pseudo').value.trim() !== v) return;
          hint('pseudo', r.data.pseudo === 'taken' ? L('Ce pseudo est déjà pris.', 'That username is already taken.') : L('✓ Pseudo libre', '✓ Username available'), r.data.pseudo === 'free');
        };
        inp('pseudo').addEventListener('input', () => { if (tm) clearTimeout(tm); tm = setTimeout(() => void checkPseudo(), 450); });
        inp('email').addEventListener('blur', async () => {
          const v = inp('email').value.trim();
          if (!v) return;
          if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v)) { hint('email', L('Cette adresse e-mail n’est pas valide.', 'That email address isn’t valid.')); return; }
          const r = await call('available', 'POST', { email: v }).catch(() => null);
          if (r?.ok && r.data.email === 'taken') hint('email', L('Cette adresse a déjà un compte : connecte-toi, ou « Mot de passe oublié ».', 'That address already has an account: log in, or use “Forgot your password”.'));
        });
        inp('mdp').addEventListener('blur', () => { const n = inp('mdp').value.length; hint('mdp', n && n < 6 ? L('Au moins 6 caractères.', 'At least 6 characters.') : ''); });
        inp('mdp2').addEventListener('blur', () => { const v = inp('mdp2').value; hint('mdp2', v && v !== inp('mdp').value ? L('Les deux mots de passe sont différents.', 'The two passwords don’t match.') : ''); });
        form.onsubmit = async (e) => {
          e.preventDefault();
          const pseudo = inp('pseudo').value.trim(), email = inp('email').value.trim(), mdp = inp('mdp').value;
          if (!pseudo) { hint('pseudo', L('Choisis un pseudo.', 'Pick a username.')); inp('pseudo').focus(); return; }
          if (!email) { hint('email', L('Indique ton adresse e-mail.', 'Enter your email address.')); inp('email').focus(); return; }
          if (mdp.length < 6) { hint('mdp', L('Au moins 6 caractères.', 'At least 6 characters.')); inp('mdp').focus(); return; }
          if (inp('mdp2').value !== mdp) { hint('mdp2', L('Les deux mots de passe sont différents.', 'The two passwords don’t match.')); inp('mdp2').focus(); return; }
          const d = await ask('register', { pseudo, email, mdp });
          if (!d) return;
          open(d);
          login = pseudo;
          show('verify');
        };
      }

      if (sc === 'verify') {
        $('[data-a=play]')!.addEventListener('click', finish);
        form.onsubmit = async (e) => {
          e.preventDefault();
          if (!codeIn) return;
          if (codeIn.value.length !== 6) { hint('code', L('Le code a 6 chiffres.', 'The code has 6 digits.')); return; }
          const d = await ask('verify', { code: codeIn.value });
          if (!d) { codeIn.select(); return; }
          takeAccount(d);
          err(L('✓ Adresse confirmée !', '✓ Address confirmed!'), true);
          setTimeout(finish, 700);
        };
        $('[data-a=resend]')?.addEventListener('click', async (e) => {
          e.preventDefault();
          if (await ask('resend', {})) err(L('Nouveau code envoyé.', 'New code sent.'), true);
        });
        $('[data-a=change]')?.addEventListener('click', (e) => { e.preventDefault(); $('.change')!.hidden = false; inp('email').focus(); });
        $('[data-a=setemail]')?.addEventListener('click', async () => {
          const d = await ask('email', { email: inp('email').value.trim() });
          if (d) { takeAccount(d); show('verify'); }
        });
        codeIn?.focus();
      }

      if (sc === 'forgot') {
        form.onsubmit = async (e) => {
          e.preventDefault();
          login = inp('login').value.trim();
          if (!login) { hint('login', L('Indique ton pseudo ou ton adresse e-mail.', 'Enter your username or email address.')); return; }
          const d = await ask('forgot', { login });
          if (!d) return;
          if (!d.mail) { err(L('L’envoi des e-mails n’est pas encore en place : utilise ta question secrète.', 'Emails aren’t set up yet: use your security question.')); return; }
          show('reset');
        };
      }

      if (sc === 'reset') {
        $('[data-a=again]')!.addEventListener('click', async (e) => {
          e.preventDefault();
          if (await ask('forgot', { login })) err(L('Si le compte a une adresse confirmée, un nouveau code est parti (un par minute au plus).', 'If the account has a confirmed address, a new code was sent (one per minute at most).'), true);
        });
        form.onsubmit = async (e) => {
          e.preventDefault();
          if (codeIn!.value.length !== 6) { hint('code', L('Le code a 6 chiffres.', 'The code has 6 digits.')); return; }
          const d = await ask('reset', { login, code: codeIn!.value, mdp: inp('mdp').value });
          if (d) { open(d); finish(); }
        };
        codeIn?.focus();
      }

      if (sc === 'question') {
        $('[data-a=ask]')!.addEventListener('click', async () => {
          login = inp('login').value.trim();
          const d = await ask('question', { pseudo: login });
          if (!d) return;
          $('.q')!.textContent = String(d.question);
          $('.step2')!.hidden = false;
          inp('answer').focus();
        });
        form.onsubmit = async (e) => {
          e.preventDefault();
          if ($('.step2')!.hidden) return;
          const d = await ask('recover', { pseudo: inp('login').value.trim(), answer: inp('answer').value, mdp: inp('mdp').value });
          if (d) { open(d); finish(); }
        };
      }

      const first = form.querySelector('input:not([hidden]):not([value]), input:not([hidden])[value=""]') as HTMLInputElement | null;
      if (sc !== 'verify' && sc !== 'reset') (first ?? (form.querySelector('input') as HTMLInputElement | null))?.focus();
    }
    show(start);
  });
}

/** Écran « Confirme ton adresse » ouvert depuis le jeu (rappel de l'accueil) : même fenêtre que l'inscription. */
export function openVerify(): Promise<void> { return loginForm('verify'); }
