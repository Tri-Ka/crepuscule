import { L, LANG, LANGS, setLang, type Lang } from '../i18n.ts';
import { flagSvg } from './flags.ts';
import { domCss, shield } from './ui-dom.ts';
import { visualFile } from '../visuals.ts';
// Comptes joueurs (version en ligne, servie par server/index.mjs) : connexion (pseudo ou e-mail + mot de passe), inscription
// (pseudo, e-mail confirmé par un code à 6 chiffres, mot de passe), mot de passe oublié (code par e-mail ou question secrète),
// sauvegarde synchronisée avec le serveur. Sans serveur (artifact claude.ai, fichier local) : tout reste local.
//
// La sauvegarde = toutes les clés de jeu du localStorage (collection, decks, héros, son) ; le serveur la garde
// dans le fichier JSON du compte. LA SAUVEGARDE DU SERVEUR EST LA SEULE QUI COMPTE :
// - au lancement (et à la connexion), elle remplace toujours l'état local (jamais l'inverse) ;
// - chaque envoi porte la version de départ (`ver`) : le serveur refuse (409) un envoi parti d'une version dépassée
//   (autre onglet, autre appareil, ancien client) : ce jeu-là recharge alors tout seul la sauvegarde du serveur ;
// - le pouls (20 s) compare aussi les versions : joué ailleurs entre-temps, le jeu recharge la sauvegarde à jour ;
// - envoi refusé, serveur injoignable ou session expirée : le jeu se coupe (« connexion perdue ») et ne repart qu'en
//   rechargeant la sauvegarde du serveur. Rien n'est gardé « en local » pour plus tard.

const TOKEN = 'crepuscule.token';
/** Date de la dernière modification de la sauvegarde (pour garder la plus récente entre appareils). */
const STAMP = 'crepuscule.maj';
const isGameKey = (k: string) => (k.startsWith('crepuscule.') && k !== TOKEN) || k.startsWith('duel-');

export const account = {
    online: false,
    pseudo: '',
    role: 'joueur',
    secret: false,
    trophies: 0,
    email: '',
    emailOk: false,
    mail: false,
    /** Compte invité : seulement un pseudo, retrouvé par la session de ce navigateur (perdu à la déconnexion). */
    guest: false,
};

/** Joue-t-on sur un compte en ligne ? Alors le serveur décide de l'économie (gemmes, cartes, packs). */
export const onServer = () => account.online && !!localStorage.getItem(TOKEN);

/**
 * Opération d'économie demandée au serveur (achat, revente, récompense) : rend sa réponse, ou null s'il refuse
 * (pas assez de gemmes, déjà reçue…). Réseau coupé : 3 essais, puis « connexion perdue » comme pour la sauvegarde.
 */
export async function economyCall(path: string, body: unknown = {}): Promise<Record<string, unknown> | null> {
    for (let tries = 0; ; tries++) {
        const r = await call(path, 'POST', body).catch(() => null);
        if (r?.ok) return r.data;
        if (r && r.status === 401) {
            lost('session');
            return null;
        }
        if (r && r.status < 500) return null;
        if (tries >= 2) {
            lost('network');
            return null;
        }
        await new Promise((ok) => setTimeout(ok, 1000 * 2 ** tries));
    }
}

/** Déclare au serveur ce qui se passe dans le navigateur (partie contre l'ordinateur, pack, revente) pour l'historique. */
export function report(type: 'game' | 'pack' | 'sell' | 'quest' | 'gift' | 'badge', data: Record<string, unknown>) {
    if (!account.online || !localStorage.getItem(TOKEN)) return;
    void call('event', 'POST', { type, ...data }).catch(() => undefined);
}

function snapshot(): Record<string, string> {
    const out: Record<string, string> = {};
    for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i)!;
        if (isGameKey(k)) out[k] = localStorage.getItem(k)!;
    }
    return out;
}
/** Version de la sauvegarde du serveur sur laquelle repose l'état local. */
let ver = 0;
/** Sauvegarde du compte en place : les envois au serveur sont permis (pas avant : rien d'écrit au démarrage ne part). */
let ready = false;
function apply(save: Record<string, string> | null) {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i)!;
        if (isGameKey(k)) keys.push(k);
    }
    keys.forEach((k) => localStorage.removeItem(k));
    if (save)
        for (const [k, v] of Object.entries(save))
            if (isGameKey(k) && typeof v === 'string') localStorage.setItem(k, v);
}

export async function call(
    path: string,
    method = 'GET',
    body?: unknown,
): Promise<{ ok: boolean; status: number; data: Record<string, unknown> }> {
    const token = localStorage.getItem(TOKEN);
    const r = await fetch(`api/${path}`, {
        method,
        headers: {
            'Content-Type': 'application/json',
            'X-Lang': LANG,
            'X-Tz': String(new Date().getTimezoneOffset()),
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
    });
    let data: Record<string, unknown> = {};
    try {
        data = await r.json();
    } catch {
        /* vide */
    }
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
        if (!r.ok) throw new Error('ping');
    } catch {
        // pas de serveur : jeu local (artifact) ; mais un compte connecté sur ce navigateur ne joue jamais hors ligne
        if (localStorage.getItem(TOKEN)) {
            lost('network');
            await new Promise(() => undefined);
        }
        return;
    }
    account.online = true;
    if (localStorage.getItem(TOKEN)) {
        const r = await call('save').catch(() => null);
        if (r?.ok) {
            takeAccount(r.data);
            account.trophies = Number(r.data.trophies ?? 0);
            // la sauvegarde du compte remplace toujours celle de ce navigateur
            apply((r.data.save as Record<string, string>) ?? null);
            ver = Number(r.data.ver ?? 0);
            ready = true;
            watchServer();
            return;
        }
        if (!r || r.status >= 500) {
            lost('network');
            await new Promise(() => undefined);
        } // serveur en panne : pas de jeu hors ligne
        localStorage.removeItem(TOKEN);
    }
    await loginForm();
}

let timer: ReturnType<typeof setTimeout> | null = null;
let sending: Promise<void> | null = null,
    again = false,
    dead = false;
/** À appeler après chaque écriture de sauvegarde : envoi groupé au serveur (1,5 s plus tard), un seul à la fois. */
export function scheduleSync() {
    try {
        localStorage.setItem(STAMP, String(Date.now()));
    } catch {
        /* ignoré */
    }
    if (!account.online || !ready || dead || !localStorage.getItem(TOKEN)) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
        timer = null;
        void push();
    }, 1500);
}
/** Envoie l'état local au serveur. Réseau coupé : 3 essais (2, 4, 8 s) puis « connexion perdue ». Refus : connexion perdue. */
async function push(): Promise<void> {
    if (sending) {
        again = true;
        return sending;
    }
    sending = (async () => {
        for (let tries = 0; ; tries++) {
            const r = await call('save', 'PUT', { save: snapshot(), ver }).catch(() => null);
            if (r?.ok) {
                ver = Number(r.data.ver ?? ver + 1);
                return;
            }
            if (r && r.status === 409) return stale();
            if (r && r.status === 401) return lost('session');
            if (r && r.status < 500) return lost('network');
            if (tries >= 3) return lost('network');
            await new Promise((ok) => setTimeout(ok, 2000 * 2 ** tries));
        }
    })();
    try {
        await sending;
    } finally {
        sending = null;
    }
    if (again && !dead) {
        again = false;
        return push();
    }
}
/**
 * Envoie tout de suite ce qui attend (envoi groupé en attente, ou envoi en cours) et attend la réponse du serveur.
 * À appeler avant un rechargement voulu (« Nouvelle version », rotation de l'écran) : sinon la nouvelle page peut lire
 * la sauvegarde du serveur avant que la dernière écriture y soit arrivée — une partie en ligne en cours y manquait,
 * et elle n'était pas reprise.
 */
export async function flushSave(): Promise<void> {
    if (!ready || dead) return;
    if (timer) {
        clearTimeout(timer);
        timer = null;
        again = !!sending; // un envoi est déjà parti : on en relance un juste après lui, avec le dernier état
        await push();
    } else if (sending) await sending;
}
/** Recharge la page une fois la sauvegarde arrivée au serveur (au plus 4 s d'attente). */
export function reloadAfterSave() {
    const wait = new Promise((ok) => setTimeout(ok, 4000));
    void Promise.race([flushSave(), wait]).finally(() => location.reload());
}
// le bouton « Nouvelle version » (script hors du jeu, build-web.mjs) passe par ici
if (typeof window !== 'undefined') (window as { crepReload?: () => void }).crepReload = reloadAfterSave;

// onglet fermé ou quitté pendant l'attente de l'envoi groupé : on l'envoie tout de suite (la requête survit à la page).
// Pas de page côté Node : le serveur importe les règles de récompense (campagne, défis, histoires) qui passent par ce module.
if (typeof addEventListener === 'function')
    addEventListener('pagehide', () => {
        if (!timer || !ready || dead) return;
        clearTimeout(timer);
        timer = null;
        const token = localStorage.getItem(TOKEN);
        void fetch('api/save', {
            method: 'PUT',
            keepalive: true,
            headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
            body: JSON.stringify({ save: snapshot(), ver }),
        }).catch(() => undefined);
    });
/** Pouls (toutes les 20 s, et dès que l'onglet redevient visible) : le serveur répond-il, et la sauvegarde a-t-elle
 *  changé ailleurs ? Deux silences de suite : connexion perdue. Version plus récente : on la recharge. */
function watchServer() {
    let miss = 0,
        next: ReturnType<typeof setTimeout> | null = null;
    const beat = async () => {
        if (next) {
            clearTimeout(next);
            next = null;
        }
        if (dead) return;
        const r = await call('ver').catch(() => null);
        if (r?.status === 401) return lost('session');
        // seule une vraie panne compte : pas de réponse (réseau coupé) ou erreur du serveur (5xx). Une réponse 4xx
        // (route inconnue d'un serveur pas encore redémarré, par exemple) prouve que le serveur répond.
        miss = !r || r.status >= 500 ? miss + 1 : 0;
        if (miss >= 2) return lost('network');
        if (r?.ok && Number(r.data.ver) > ver && !sending && !timer) return stale();
        next = setTimeout(beat, document.hidden ? 60_000 : 20_000);
    };
    next = setTimeout(beat, 20_000);
    window.addEventListener('online', () => void beat());
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) void beat();
    });
}
/** La sauvegarde du serveur est plus récente que celle de ce jeu (joué ailleurs entre-temps) : on la recharge tout
 *  seul (la page repart sur la sauvegarde du serveur), en attendant la fin d'une bataille en cours. */
function stale() {
    if (dead) return;
    dead = true;
    if (timer) {
        clearTimeout(timer);
        timer = null;
    }
    const go = () => {
        const g = (globalThis as { crepuscule?: { scene: { isActive: (k: string) => boolean } } }).crepuscule;
        if (g?.scene.isActive('play')) setTimeout(go, 2000);
        else location.reload();
    };
    go();
}
/** Connexion au serveur perdue (ou sauvegarde changée ailleurs) : le jeu s'arrête, seul choix : recharger depuis le serveur. */
function lost(why: 'network' | 'session') {
    if (dead) return;
    dead = true;
    if (timer) {
        clearTimeout(timer);
        timer = null;
    }
    (globalThis as { crepuscule?: { loop: { sleep: () => void } } }).crepuscule?.loop.sleep();
    const text =
        why === 'session'
            ? L(
                  'Ta session a expiré. Reconnecte-toi pour continuer.',
                  'Your session has expired. Log in again to continue.',
              )
            : L(
                  'Le serveur ne répond plus. Ta progression est enregistrée sur le serveur : reconnecte-toi dès que la connexion revient.',
                  'The server is not responding. Your progress is stored on the server: log in again once the connection is back.',
              );
    domCss();
    const wrap = document.createElement('div');
    wrap.id = 'perdu';
    wrap.className = 'cm';
    wrap.style.zIndex = '99';
    wrap.innerHTML = `<div class="box" style="--cm-w:470px;text-align:center"><h2>${L('Connexion perdue', 'Connection lost')}</h2>
    <div style="padding:8px 14px 4px;font:800 17px/1.4 Nunito,system-ui">${text}</div>
    <button class="fermer" data-a="reload">${L('Se reconnecter', 'Reconnect')}</button></div>`;
    document.body.appendChild(wrap);
    shield(wrap);
    (wrap.querySelector('[data-a=reload]') as HTMLElement).addEventListener('click', () => location.reload());
}

/**
 * Compte supprimé : plus rien à envoyer au serveur ; le jeu oublie la session et la sauvegarde de ce navigateur,
 * puis recharge (écran de connexion).
 */
export function forgetAccount() {
    if (timer) {
        clearTimeout(timer);
        timer = null;
    }
    dead = true;
    Object.keys(localStorage)
        .filter((key) => key === TOKEN || isGameKey(key))
        .forEach((key) => localStorage.removeItem(key));
    location.reload();
}

export async function logout() {
    if (timer) {
        clearTimeout(timer);
        timer = null;
    }
    if (ready && !dead) await push();
    await call('logout', 'POST').catch(() => undefined);
    localStorage.removeItem(TOKEN);
    location.reload();
}

// ---------- formulaire : connexion, inscription, confirmation de l'adresse, mot de passe oublié ----------

type Screen = 'login' | 'register' | 'guest' | 'verify' | 'forgot' | 'reset' | 'question';
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const UNREACH = () => L('Serveur injoignable.', 'Can’t reach the server.');

/** Fiche du compte reçue du serveur (connexion, inscription, confirmation…). */
export function takeAccount(d: Record<string, unknown>) {
    if (d.pseudo) account.pseudo = String(d.pseudo);
    if (d.role) account.role = String(d.role);
    if ('secret' in d) account.secret = !!d.secret;
    if ('email' in d) account.email = d.email ? String(d.email) : '';
    if ('emailOk' in d) account.emailOk = !!d.emailOk;
    if ('mail' in d) account.mail = !!d.mail;
    if ('guest' in d) account.guest = !!d.guest;
}

/** 50 noms de héros pour les pseudos d'invités (16 caractères au plus : 20 une fois le nombre ajouté). */
const GUEST_NAMES = {
    fr: [
        'Chevalier',
        'Rôdeur',
        'Paladin',
        'Druide',
        'Barde',
        'Archer',
        'Sorcier',
        'Écuyer',
        'Nécromant',
        'Berserker',
        'Mage',
        'Corsaire',
        'Templier',
        'Voyageur',
        'Forgeron',
        'Alchimiste',
        'Arbalétrier',
        'Mercenaire',
        'Gladiateur',
        'Chaman',
        'Moine',
        'Pèlerin',
        'Ménestrel',
        'Fauconnier',
        'Sentinelle',
        'Gardien',
        'Éclaireur',
        'Lancier',
        'Brigand',
        'Pillard',
        'Conquérant',
        'Seigneur',
        'Baron',
        'Héraut',
        'Oracle',
        'Prophète',
        'Enchanteur',
        'Invocateur',
        'Envoûteur',
        'Chasseur',
        'Traqueur',
        'Vagabond',
        'Aventurier',
        'Champion',
        'Croisé',
        'Spadassin',
        'Hallebardier',
        'Sapeur',
        'Ermite',
        'Vétéran',
    ],
    en: [
        'Knight',
        'Ranger',
        'Paladin',
        'Druid',
        'Bard',
        'Archer',
        'Wizard',
        'Squire',
        'Necromancer',
        'Berserker',
        'Mage',
        'Corsair',
        'Templar',
        'Wanderer',
        'Blacksmith',
        'Alchemist',
        'Crossbowman',
        'Mercenary',
        'Gladiator',
        'Shaman',
        'Monk',
        'Pilgrim',
        'Minstrel',
        'Falconer',
        'Sentinel',
        'Warden',
        'Scout',
        'Lancer',
        'Brigand',
        'Raider',
        'Conqueror',
        'Warlord',
        'Baron',
        'Herald',
        'Oracle',
        'Prophet',
        'Enchanter',
        'Summoner',
        'Hexer',
        'Hunter',
        'Tracker',
        'Vagabond',
        'Adventurer',
        'Champion',
        'Crusader',
        'Swordsman',
        'Halberdier',
        'Sapper',
        'Hermit',
        'Veteran',
    ],
};

/** Pseudo d'invité au hasard : un nom de héros suivi d'un nombre (« Rôdeur4821 »), jamais le même nom que `current`. */
function randomPseudo(current = ''): string {
    const names = GUEST_NAMES[LANG].filter((name) => !current.startsWith(name));
    const name = names[Math.floor(Math.random() * names.length)];
    return `${name}${1000 + Math.floor(Math.random() * 9000)}`;
}

/** Saisie du mot de passe avec un bouton « Voir ». */
const pwField = (name: string, ph: string, ac: string) =>
    `<div class="f pw"><input name="${name}" type="password" placeholder="${ph}" autocomplete="${ac}" required><button type="button" class="eye" tabindex="-1">${L('Voir', 'Show')}</button><div class="hint"></div></div>`;
const field = (name: string, ph: string, extra = '') =>
    `<div class="f"><input name="${name}" placeholder="${ph}" ${extra}><div class="hint"></div></div>`;

function loginForm(start: Screen = 'login'): Promise<void> {
    return new Promise((resolve) => {
        const css = document.createElement('style');
        css.textContent = `
#compte{position:fixed;inset:0;z-index:10;display:flex;align-items:center;justify-content:space-between;gap:2vw;padding:24px 3vw;box-sizing:border-box;overflow-y:auto;
  background:#0b0d14 url(art/${visualFile('connexion_l')}) center/cover;font-family:Nunito,system-ui,sans-serif}
/* jaquette : le face-à-face orc / humain reste net au centre, les côtés (présentation, formulaire) sont assombris */
#compte::before{content:'';position:fixed;inset:0;background:radial-gradient(ellipse 34% 60% at 50% 45%,rgba(8,9,14,0),rgba(8,9,14,.2) 60%,rgba(8,9,14,.78));pointer-events:none}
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
#compte .regles{display:inline-block;padding:8px 16px;border-radius:999px;border:1px solid rgba(216,176,255,.45);background:rgba(8,9,14,.45);
  color:#d8b0ff;font-weight:800;font-size:14px;text-decoration:none}
#compte .regles:hover{background:rgba(216,176,255,.14)}
/* cadre de bois ferré du jeu (panneau, comme les fenêtres .cm), titre posé sur le ruban (ruban_nom) */
#compte form{width:min(440px,94vw);flex:none;margin-top:44px;padding:34px 6px 4px;border:44px solid transparent;border-image:url(art/panneau.webp) 90 fill round;
  filter:drop-shadow(0 22px 40px rgba(0,0,0,.75));color:#efe8d8;text-align:center}
#compte h2{position:absolute;left:50%;top:-74px;transform:translateX(-50%);box-sizing:border-box;width:max-content;min-width:min(260px,80%);max-width:calc(100% + 30px);height:78px;margin:0;
  display:flex;align-items:center;justify-content:center;padding:0 4px 10px;border:solid transparent;border-width:0 58px;border-image:url(art/ruban_nom.webp) 0 96 fill / 0 58px stretch;
  font:400 30px/1 'Lilita One',system-ui;color:#3a2412;text-shadow:0 1px 0 #ffe9b0aa;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
/* champs sur l'ardoise du jeu (jouer_ardoise), comme la recherche des fenêtres */
#compte input{width:100%;box-sizing:border-box;margin:0 0 12px;padding:0 8px;height:60px;border:16px solid transparent;border-image:url(art/jouer_ardoise.webp) 52 fill / 16px;border-radius:0;
  background:none;color:#f3ead8;caret-color:#f0c24b;font:800 17px Nunito,system-ui;outline:none}
#compte input::placeholder{color:#6a7186}
#compte input:focus{filter:drop-shadow(0 0 6px rgba(240,194,75,.7))}
#compte input:-webkit-autofill{-webkit-box-shadow:0 0 0 40px #12151d inset;-webkit-text-fill-color:#f3ead8;caret-color:#f3ead8}
/* boutons forgés du jeu : principal (or) et secondaire (.alt) */
#compte button:not(.eye){display:block;width:100%;margin:8px 0 0;box-sizing:border-box;cursor:pointer;background:none;border-radius:0;box-shadow:none;
  border:solid transparent;border-width:16px 26px;border-image:url(art/bouton_principal.webp) 34% 20% fill / 16px 26px;padding:2px 0;
  font:400 21px/1.1 'Lilita One',system-ui;color:#3b2604;text-shadow:0 1px 0 #ffe9a0aa;filter:drop-shadow(0 4px 0 rgba(0,0,0,.45))}
#compte button.alt{border-image-source:url(art/bouton_secondaire.webp);color:#f3ead8;text-shadow:0 2px 0 rgba(0,0,0,.55)}
#compte .err{min-height:22px;margin:4px 0 2px;color:#ff8a80;font-weight:800}
#compte .note{margin-top:10px;font-size:13px;color:#8a8270}
#compte .lost{display:block;margin-top:12px;color:#d8b0ff;font-weight:800;font-size:15px}
#compte .langs{display:flex;justify-content:center;gap:8px;margin-top:12px}
#compte .langs a{display:inline-flex;align-items:center;gap:7px;padding:5px 11px;border-radius:999px;border:1px solid rgba(185,138,74,.35);color:#9a927f;font-weight:800;font-size:13px;text-decoration:none;transition:background .15s,color .15s}
#compte .langs a:hover{color:#f3ead8;background:rgba(240,194,75,.1)}
#compte .langs a.on{color:#f0c24b;border-color:#f0c24b;background:rgba(240,194,75,.14);cursor:default}
#compte .q{margin:4px 0 12px;padding:4px 8px;border:14px solid transparent;border-image:url(art/jouer_ardoise.webp) 52 fill / 14px;color:#f0c24b;font-weight:800}
/* paysage, façon page d'accueil de jeu : la jaquette occupe tout l'écran ; logo, accroche et atouts sobres posés en bas
   à gauche sur un dégradé ; pas d'éventail de cartes (la jaquette fait déjà l'image) */
@media (min-width:861px){
  #compte{align-items:flex-end;padding-bottom:5vh}
  #compte::before{background:linear-gradient(to top,rgba(8,9,14,.92),rgba(8,9,14,.55) 26%,rgba(8,9,14,0) 52%),
    linear-gradient(to right,rgba(8,9,14,.45),rgba(8,9,14,0) 30%,rgba(8,9,14,0) 68%,rgba(8,9,14,.5))}
  #compte form{align-self:center}
  #compte .bienvenue{flex:0 1 520px}
  #compte .bienvenue>img.logo{width:min(300px,70%,26vh);margin-bottom:6px}
  #compte .bienvenue h1{font-size:clamp(26px,2.4vw,38px);margin:0 0 16px;text-shadow:0 3px 12px #000}
  #compte .fan{display:none}
  #compte .bienvenue ul{display:grid;grid-template-columns:1fr 1fr;gap:10px 22px;margin:0 0 18px}
  #compte .bienvenue li{margin:0;font-size:14px;font-weight:700;line-height:1.3;color:#d8cfbd}
  #compte .bienvenue li img{width:26px;height:26px}
}
@media (max-width:860px){
  /* téléphone : logo et formulaire en haut, présentation dessous ; tout tient en largeur, défilement vertical seulement */
  #compte{flex-direction:column;justify-content:flex-start;align-items:center;gap:20px;padding:20px 10px 36px;overflow-x:hidden;
    background:#0b0d14 url(art/${visualFile('connexion_l')}) 50% 0/auto min(46vh,380px) no-repeat}
  /* la jaquette en bandeau (recadrée sur le face-à-face), fondue dans le noir juste au-dessus du formulaire */
  #compte::before{background:linear-gradient(to bottom,rgba(11,13,20,0) calc(min(46vh,380px) - 150px),#0b0d14 min(46vh,380px))}
  #compte form{order:-1;width:100%;max-width:420px;margin-top:calc(min(46vh,380px) - 40px);border-width:30px;padding:30px 4px 2px}
  /* logo au-dessus du ruban du titre, sous les visages */
  #compte form::before{content:'';position:absolute;left:0;right:0;top:-150px;height:84px;background:url(art/${visualFile('logo')}) center/contain no-repeat;
    filter:drop-shadow(0 4px 10px #000)}
  #compte h2{top:-60px;height:66px;font-size:24px;border-width:0 48px;border-image-width:0 48px}
  #compte input{height:56px;font-size:15px;margin-bottom:10px}
  /* champs plus larges sur petit écran : le texte indicatif ne doit pas passer sous « Voir » */
  #compte form{border-width:24px;padding-left:0;padding-right:0}
  #compte form .f.pw input{padding-right:56px}
  #compte form .f .eye{right:8px;padding:5px 7px;font-size:12px}
  #compte button:not(.eye){font-size:19px}
  /* présentation sobre sous le formulaire, comme en paysage : pas de cadre ni d'éventail de cartes */
  #compte .bienvenue{flex:none;width:100%;max-width:420px;text-align:center;padding:4px 6px 0}
  #compte .bienvenue>img.logo{display:none}
  #compte .bienvenue h1{font-size:22px;white-space:normal;margin:0 0 14px}
  #compte .fan{display:none}
  #compte .bienvenue ul{display:grid;grid-template-columns:1fr 1fr;gap:10px 14px;text-align:left;margin:0 0 16px}
  #compte .bienvenue li{margin:0;font-size:13px;font-weight:700;line-height:1.3;color:#d8cfbd}
  #compte .bienvenue li img{width:24px;height:24px}
  #compte .bienvenue p{font-size:14px}}
#compte .f{position:relative;text-align:left;margin:0 0 10px}
#compte .f input{margin:0}
#compte .f .eye{position:absolute;right:10px;top:13px;width:auto;margin:0;padding:6px 9px;border-radius:9px;background:none;box-shadow:none;color:#9a927f;font:800 13px Nunito,system-ui}
#compte .f .eye:hover{color:#f0c24b}
#compte .f.pw input{padding-right:66px}
#compte .hint{min-height:0;font-size:13px;font-weight:800;margin:4px 2px 0;color:#9a927f}
#compte .hint:empty{display:none}
#compte .hint.ok{color:#8dff9a} #compte .hint.ko{color:#ff8a80}
#compte .f.ko input{filter:drop-shadow(0 0 5px rgba(255,110,90,.8))} #compte .f.ok input{filter:drop-shadow(0 0 5px rgba(110,230,130,.7))}
#compte .lead{margin:-4px 0 14px;font-weight:700;font-size:15px;color:#d8cfbd;line-height:1.4}
#compte .lead b{color:#f0c24b;word-break:break-all}
#compte input.code{height:68px;text-align:center;font:400 34px/1 'Lilita One',system-ui;letter-spacing:12px;padding:0 0 0 12px}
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
        const emb = (f: string) => `<img src="art/${visualFile(`i_embleme_${f}`)}" alt="">`;
        wrap.innerHTML = `<div class="bienvenue">
      <img class="logo" src="art/${visualFile('logo')}" alt="Crépuscule">
      <h1>${L('Des peuples en guerre. Un duel. Un Cœur à abattre.', 'Peoples at war. One duel. One Heart to bring down.')}</h1>
      <div class="fan">${['humains', 'orcs', 'squelettes', 'elfes', 'nains', 'demons'].map((f) => `<img src="art/faction_${f}.webp" alt="">`).join('')}</div>
      <ul>
        <li>${emb('humains')}${L('De nombreux peuples et des centaines de cartes illustrées', 'Many peoples and hundreds of illustrated cards')}</li>
        <li>${emb('orcs')}${L("Duels contre l'ordinateur ou contre tes amis", 'Duel the Computer or your friends')}</li>
        <li>${emb('nains')}${L('Ouvre des packs et construis ton deck', 'Open packs and build your deck')}</li>
        <li>${emb('elfes')}${L('Gratuit, sans rien à installer', 'Free, nothing to install')}</li>
      </ul>
      <a class="regles" href="${L('regles.html', 'regles-en.html')}" target="_blank" rel="noopener">${L('Découvrir les règles →', 'Learn the rules →')}</a>
    </div>
    <form autocomplete="on" novalidate></form>`;
        document.body.appendChild(wrap);
        const form = wrap.querySelector('form')!;
        let login = ''; // pseudo ou adresse tapés (gardés d'un écran à l'autre)

        const finish = () => {
            wrap.remove();
            css.remove();
            resolve();
        };
        /** Session ouverte (connexion, inscription, nouveau mot de passe) : la sauvegarde du compte remplace l'état local. */
        const open = (d: Record<string, unknown>) => {
            localStorage.setItem(TOKEN, String(d.token));
            takeAccount(d);
            account.trophies = Number(d.trophies ?? 0);
            apply((d.save as Record<string, string>) ?? null); // nouveau compte : départ à zéro
            ver = Number(d.ver ?? 0);
            ready = true;
            watchServer();
        };
        const inp = (n: string) => form.elements.namedItem(n) as HTMLInputElement;
        const hint = (n: string, t: string, ok = false) => {
            const f = inp(n).closest('.f')!,
                h = f.querySelector('.hint') as HTMLElement;
            h.textContent = t;
            h.className = `hint ${t ? (ok ? 'ok' : 'ko') : ''}`;
            f.classList.toggle('ko', !!t && !ok);
            f.classList.toggle('ok', !!t && ok);
        };
        const err = (t: string, ok = false) => {
            const e = form.querySelector('.err') as HTMLElement;
            e.textContent = t;
            e.classList.toggle('ok-msg', ok);
        };
        /** Appel au serveur : affiche l'erreur (sous le bon champ si le serveur le dit), sinon rend les données. */
        const ask = async (path: string, body: unknown, method = 'POST') => {
            err('…');
            const r = await call(path, method, body).catch(() => null);
            if (!r) {
                err(UNREACH());
                return null;
            }
            if (!r.ok) {
                const f = String(r.data.field ?? ''),
                    msg = String(r.data.error ?? L('Erreur.', 'Error.'));
                if (f && form.elements.namedItem(f)) {
                    err('');
                    hint(f, msg);
                    inp(f).focus();
                } else err(msg);
                return null;
            }
            err('');
            return r.data;
        };
        /** Pendant la saisie du pseudo (inscription, invité) : format, puis libre ou pris, dès qu'on s'arrête de taper. */
        const watchPseudo = () => {
            let tm: ReturnType<typeof setTimeout> | null = null;
            const check = async () => {
                const v = inp('pseudo').value.trim();
                if (!v) {
                    hint('pseudo', '');
                    return;
                }
                if (!/^[\p{L}\p{N}_-]{3,20}$/u.test(v)) {
                    hint('pseudo', L('3 à 20 lettres, chiffres, - ou _.', '3 to 20 letters, digits, - or _.'));
                    return;
                }
                const r = await call('available', 'POST', { pseudo: v }).catch(() => null);
                if (!r?.ok || inp('pseudo').value.trim() !== v) return;
                hint(
                    'pseudo',
                    r.data.pseudo === 'taken'
                        ? L('Ce pseudo est déjà pris.', 'That username is already taken.')
                        : L('✓ Pseudo libre', '✓ Username available'),
                    r.data.pseudo === 'free',
                );
            };
            inp('pseudo').addEventListener('input', () => {
                if (tm) clearTimeout(tm);
                tm = setTimeout(() => void check(), 450);
            });
        };
        /** Tire un pseudo au hasard, libre sur le serveur (quelques essais), et le met dans le champ. */
        const suggestPseudo = async () => {
            for (let attempt = 0; attempt < 5; attempt++) {
                const pseudo = randomPseudo(inp('pseudo').value);
                const r = await call('available', 'POST', { pseudo }).catch(() => null);
                if (!form.elements.namedItem('pseudo')) return; // écran quitté entre-temps
                if (r?.ok && r.data.pseudo !== 'free') continue;
                inp('pseudo').value = pseudo;
                hint('pseudo', r?.ok ? L('✓ Pseudo libre', '✓ Username available') : '', true);
                return;
            }
        };
        const langs = `<div class="langs">${LANGS.map((l) => `<a href="#" data-lang="${l.id}" lang="${l.id}"${l.id === LANG ? ' class="on" aria-current="true"' : ''}>${flagSvg(l.id, 21, 14)}${l.name}</a>`).join('')}</div>`;

        function show(sc: Screen) {
            form.onsubmit = null;
            form.oninput = null;
            const html: Record<Screen, string> = {
                login: `<h2>${L('Connexion', 'Log in')}</h2>
          ${field('login', L('Pseudo ou e-mail', 'Username or email'), `autocomplete="username" maxlength="120" required value="${esc(login)}"`)}
          ${pwField('mdp', L('Mot de passe', 'Password'), 'current-password')}
          <div class="err"></div>
          <button type="submit">${L('Se connecter', 'Log in')}</button>
          <div class="links"><a href="#" data-go="forgot">${L('Mot de passe oublié ?', 'Forgot your password?')}</a></div>
          <div class="sep">${L('Pas encore de compte ?', 'No account yet?')}</div>
          <button type="button" class="alt" data-go="register">${L('Créer un compte', 'Create an account')}</button>
          <button type="button" class="alt" data-go="guest">${L('Jouer en invité', 'Play as a guest')}</button>
          <div class="note">${L('Avec un compte, ta progression (gemmes, cartes, decks) est sauvegardée et tu peux jouer avec tes amis.', 'With an account, your progress (gems, cards, decks) is saved and you can play with your friends.')}</div>`,
                register: `<h2>${L('Créer un compte', 'Create an account')}</h2>
          ${field('pseudo', L('Pseudo', 'Username'), `autocomplete="username" maxlength="20" required value="${esc(login.includes('@') ? '' : login)}"`)}
          ${field('email', L('Adresse e-mail', 'Email address'), `type="email" autocomplete="email" maxlength="120" required value="${esc(login.includes('@') ? login : '')}"`)}
          ${pwField('mdp', L('Mot de passe (6 car. min.)', 'Password (6+ characters)'), 'new-password')}
          ${pwField('mdp2', L('Mot de passe, encore', 'Password, again'), 'new-password')}
          <div class="err"></div>
          <button type="submit">${L('Créer mon compte', 'Create my account')}</button>
          <div class="note">${L('Ton adresse sert à confirmer ton compte et à retrouver ton mot de passe. Elle n’est jamais montrée aux autres joueurs.', 'Your address is used to confirm your account and recover your password. It’s never shown to other players.')}</div>
          <div class="sep">${L('Déjà un compte ?', 'Already have an account?')}</div>
          <button type="button" class="alt" data-go="login">${L('Se connecter', 'Log in')}</button>`,
                guest: `<h2>${L('Jouer en invité', 'Play as a guest')}</h2>
          <div class="lead">${L('Juste un pseudo, sans e-mail ni mot de passe. Ta progression reste sur ce navigateur : ajoute une adresse plus tard depuis « Mon compte » pour la garder partout.', 'Just a username, no email or password. Your progress stays on this browser: add an address later from “My account” to keep it everywhere.')}</div>
          ${field('pseudo', L('Pseudo', 'Username'), `autocomplete="off" maxlength="20" required value="${esc(login.includes('@') ? '' : login)}"`)}
          <div class="links"><a href="#" data-a="reroll">${L('🎲 Un autre pseudo', '🎲 Another username')}</a></div>
          <div class="err"></div>
          <button type="submit">${L('Jouer', 'Play')}</button>
          <div class="sep"></div>
          <button type="button" class="alt" data-go="login">${L('Retour', 'Back')}</button>`,
                verify: `<h2>${L('Confirme ton adresse', 'Confirm your address')}</h2>
          <div class="lead">${
              account.mail
                  ? L(
                        `Un code à 6 chiffres vient de partir à <b>${esc(account.email)}</b>. Saisis-le ici (pense à regarder dans les indésirables).`,
                        `A 6-digit code was just sent to <b>${esc(account.email)}</b>. Enter it here (check your spam folder too).`,
                    )
                  : L(
                        `Ton adresse <b>${esc(account.email)}</b> est enregistrée. L’envoi des e-mails n’est pas encore en place : tu pourras la confirmer plus tard depuis « Mon compte ».`,
                        `Your address <b>${esc(account.email)}</b> is saved. Emails aren’t set up yet: you can confirm it later from “My account”.`,
                    )
          }</div>
          ${
              account.mail
                  ? `${field('code', '••••••', 'class="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6"')}
          <div class="err"></div>
          <button type="submit">${L('Confirmer', 'Confirm')}</button>
          <div class="links"><a href="#" data-a="resend">${L('Renvoyer le code', 'Resend the code')}</a><a href="#" data-a="change">${L('Mauvaise adresse ?', 'Wrong address?')}</a></div>
          <div class="change" hidden>${field('email', L('Bonne adresse e-mail', 'Correct email address'), `type="email" autocomplete="email" maxlength="120" value="${esc(account.email)}"`)}
            <button type="button" class="alt" data-a="setemail">${L('Envoyer le code à cette adresse', 'Send the code to this address')}</button></div>`
                  : '<div class="err"></div>'
          }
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
            form.querySelectorAll<HTMLElement>('[data-go]').forEach((a) =>
                a.addEventListener('click', (e) => {
                    e.preventDefault();
                    const l = form.elements.namedItem('login') as HTMLInputElement | null;
                    if (l) login = l.value.trim();
                    show(a.dataset.go as Screen);
                }),
            );
            form.querySelectorAll<HTMLButtonElement>('.eye').forEach((b) =>
                b.addEventListener('click', () => {
                    const i = b.previousElementSibling as HTMLInputElement,
                        vis = i.type === 'password';
                    i.type = vis ? 'text' : 'password';
                    b.textContent = vis ? L('Cacher', 'Hide') : L('Voir', 'Show');
                }),
            );
            form.querySelectorAll<HTMLElement>('.langs a').forEach((a) =>
                a.addEventListener('click', (e) => {
                    e.preventDefault();
                    const l = a.dataset.lang as Lang;
                    if (l === LANG) return;
                    document.body.style.transition = 'opacity .25s';
                    document.body.style.opacity = '0';
                    setTimeout(() => setLang(l), 260);
                }),
            );
            // une saisie efface le message d'erreur de son champ
            form.oninput = (e) => {
                const t = e.target as HTMLInputElement;
                if (t.name && t.closest('.f.ko')) hint(t.name, '');
            };
            const codeIn = form.elements.namedItem('code') as HTMLInputElement | null;
            codeIn?.addEventListener('input', () => {
                codeIn.value = codeIn.value.replace(/\D/g, '').slice(0, 6);
                if (codeIn.value.length === 6 && sc === 'verify') form.requestSubmit();
            });

            if (sc === 'login') {
                form.onsubmit = async (e) => {
                    e.preventDefault();
                    login = inp('login').value.trim();
                    if (!login) {
                        hint(
                            'login',
                            L('Indique ton pseudo ou ton adresse e-mail.', 'Enter your username or email address.'),
                        );
                        return;
                    }
                    const d = await ask('login', { pseudo: login, mdp: inp('mdp').value });
                    if (d) {
                        open(d);
                        finish();
                    }
                };
            }

            if (sc === 'register' || sc === 'guest') watchPseudo();

            if (sc === 'guest') {
                // pseudo tiré au hasard (sauf si le joueur en avait déjà tapé un), relançable avec le dé
                if (!inp('pseudo').value) void suggestPseudo();
                $('[data-a=reroll]')!.addEventListener('click', (e) => {
                    e.preventDefault();
                    void suggestPseudo();
                });
                inp('pseudo').focus();
                form.onsubmit = async (e) => {
                    e.preventDefault();
                    const pseudo = inp('pseudo').value.trim();
                    if (!pseudo) {
                        hint('pseudo', L('Choisis un pseudo.', 'Pick a username.'));
                        inp('pseudo').focus();
                        return;
                    }
                    const d = await ask('guest', { pseudo });
                    if (d) {
                        open(d);
                        finish();
                    }
                };
            }

            if (sc === 'register') {
                // vérification pendant la saisie : adresse libre (en quittant le champ)
                inp('email').addEventListener('blur', async () => {
                    const v = inp('email').value.trim();
                    if (!v) return;
                    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v)) {
                        hint('email', L('Cette adresse e-mail n’est pas valide.', 'That email address isn’t valid.'));
                        return;
                    }
                    const r = await call('available', 'POST', { email: v }).catch(() => null);
                    if (r?.ok && r.data.email === 'taken')
                        hint(
                            'email',
                            L(
                                'Cette adresse a déjà un compte : connecte-toi, ou « Mot de passe oublié ».',
                                'That address already has an account: log in, or use “Forgot your password”.',
                            ),
                        );
                });
                inp('mdp').addEventListener('blur', () => {
                    const n = inp('mdp').value.length;
                    hint('mdp', n && n < 6 ? L('Au moins 6 caractères.', 'At least 6 characters.') : '');
                });
                inp('mdp2').addEventListener('blur', () => {
                    const v = inp('mdp2').value;
                    hint(
                        'mdp2',
                        v && v !== inp('mdp').value
                            ? L('Les deux mots de passe sont différents.', 'The two passwords don’t match.')
                            : '',
                    );
                });
                form.onsubmit = async (e) => {
                    e.preventDefault();
                    const pseudo = inp('pseudo').value.trim(),
                        email = inp('email').value.trim(),
                        mdp = inp('mdp').value;
                    if (!pseudo) {
                        hint('pseudo', L('Choisis un pseudo.', 'Pick a username.'));
                        inp('pseudo').focus();
                        return;
                    }
                    if (!email) {
                        hint('email', L('Indique ton adresse e-mail.', 'Enter your email address.'));
                        inp('email').focus();
                        return;
                    }
                    if (mdp.length < 6) {
                        hint('mdp', L('Au moins 6 caractères.', 'At least 6 characters.'));
                        inp('mdp').focus();
                        return;
                    }
                    if (inp('mdp2').value !== mdp) {
                        hint('mdp2', L('Les deux mots de passe sont différents.', 'The two passwords don’t match.'));
                        inp('mdp2').focus();
                        return;
                    }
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
                    if (codeIn.value.length !== 6) {
                        hint('code', L('Le code a 6 chiffres.', 'The code has 6 digits.'));
                        return;
                    }
                    const d = await ask('verify', { code: codeIn.value });
                    if (!d) {
                        codeIn.select();
                        return;
                    }
                    takeAccount(d);
                    err(L('✓ Adresse confirmée !', '✓ Address confirmed!'), true);
                    setTimeout(finish, 700);
                };
                $('[data-a=resend]')?.addEventListener('click', async (e) => {
                    e.preventDefault();
                    if (await ask('resend', {})) err(L('Nouveau code envoyé.', 'New code sent.'), true);
                });
                $('[data-a=change]')?.addEventListener('click', (e) => {
                    e.preventDefault();
                    $('.change')!.hidden = false;
                    inp('email').focus();
                });
                $('[data-a=setemail]')?.addEventListener('click', async () => {
                    const d = await ask('email', { email: inp('email').value.trim() });
                    if (d) {
                        takeAccount(d);
                        show('verify');
                    }
                });
                codeIn?.focus();
            }

            if (sc === 'forgot') {
                form.onsubmit = async (e) => {
                    e.preventDefault();
                    login = inp('login').value.trim();
                    if (!login) {
                        hint(
                            'login',
                            L('Indique ton pseudo ou ton adresse e-mail.', 'Enter your username or email address.'),
                        );
                        return;
                    }
                    const d = await ask('forgot', { login });
                    if (!d) return;
                    if (!d.mail) {
                        err(
                            L(
                                'L’envoi des e-mails n’est pas encore en place : utilise ta question secrète.',
                                'Emails aren’t set up yet: use your security question.',
                            ),
                        );
                        return;
                    }
                    show('reset');
                };
            }

            if (sc === 'reset') {
                $('[data-a=again]')!.addEventListener('click', async (e) => {
                    e.preventDefault();
                    if (await ask('forgot', { login }))
                        err(
                            L(
                                'Si le compte a une adresse confirmée, un nouveau code est parti (un par minute au plus).',
                                'If the account has a confirmed address, a new code was sent (one per minute at most).',
                            ),
                            true,
                        );
                });
                form.onsubmit = async (e) => {
                    e.preventDefault();
                    if (codeIn!.value.length !== 6) {
                        hint('code', L('Le code a 6 chiffres.', 'The code has 6 digits.'));
                        return;
                    }
                    const d = await ask('reset', { login, code: codeIn!.value, mdp: inp('mdp').value });
                    if (d) {
                        open(d);
                        finish();
                    }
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
                    const d = await ask('recover', {
                        pseudo: inp('login').value.trim(),
                        answer: inp('answer').value,
                        mdp: inp('mdp').value,
                    });
                    if (d) {
                        open(d);
                        finish();
                    }
                };
            }

            const first = form.querySelector(
                'input:not([hidden]):not([value]), input:not([hidden])[value=""]',
            ) as HTMLInputElement | null;
            if (sc !== 'verify' && sc !== 'reset')
                (first ?? (form.querySelector('input') as HTMLInputElement | null))?.focus();
        }
        show(start);
    });
}

/** Écran « Confirme ton adresse » ouvert depuis le jeu (rappel de l'accueil) : même fenêtre que l'inscription. */
export function openVerify(): Promise<void> {
    return loginForm('verify');
}
