// Trophées et classement (parties en ligne) : paliers de rang, valeur « déjà vue » pour animer le compteur de
// l'accueil, et fenêtre « Classement » (top 100, ta place, progression vers le palier suivant).
import { account, call } from './account.ts';
import { pauseGame, resumeGame, shield } from './ui-dom.ts';
import { openPlayerProfile } from './profile-link.ts';
import { L, P } from '../i18n.ts';

export interface Tier {
    id: string;
    name: string;
    min: number;
    color: string;
}
/** Paliers : emblème art/web/rang_<id>.webp. */
export const TIERS: Tier[] = [
    { id: 'bronze', name: 'Bronze', min: 0, color: '#d98a4e' },
    { id: 'argent', name: L('Argent', 'Silver'), min: 200, color: '#cfd6e0' },
    { id: 'or', name: L('Or', 'Gold'), min: 500, color: '#f0c24b' },
    { id: 'platine', name: L('Platine', 'Platinum'), min: 900, color: '#a8e0f0' },
    { id: 'diamant', name: L('Diamant', 'Diamond'), min: 1400, color: '#6cc8ff' },
    { id: 'legende', name: L('Légende', 'Legend'), min: 2000, color: '#d8a0ff' },
];
export const tierOf = (n: number) => [...TIERS].reverse().find((t) => n >= t.min) ?? TIERS[0];
export const nextTier = (n: number) => TIERS.find((t) => t.min > n) ?? null;

const SEEN = 'crepuscule.trophees.vus';
/** Dernière valeur montrée à l'accueil (pour animer la différence). */
export const seenTrophies = () => {
    const v = localStorage.getItem(SEEN);
    return v === null ? null : Number(v);
};
export const markTrophiesSeen = (n: number) => {
    try {
        localStorage.setItem(SEEN, String(n));
    } catch {
        /* ignoré */
    }
};

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

const CSS = `
#classement{--cm-w:560px}
#classement .moi{display:flex;align-items:center;gap:14px;padding:12px;border-radius:16px;background:linear-gradient(#232a3a,#1a1f2c);border:2px solid #6b4a26;margin-bottom:10px}
#classement .moi img{width:84px;height:84px;flex:none}
#classement .moi .t{flex:1;min-width:0}
#classement .rang{font:400 26px 'Lilita One',system-ui}
#classement .tr{display:flex;align-items:center;gap:6px;font:400 22px 'Lilita One',system-ui;color:#ffe08a}
#classement .tr img{width:26px;height:26px}
#classement .pos{font:800 15px Nunito,system-ui;color:#b3ab98;margin-top:2px}
#classement .barre{height:12px;border-radius:8px;background:#0b0d14;border:2px solid #4a3a22;margin-top:8px;overflow:hidden}
#classement .barre i{display:block;height:100%;background:linear-gradient(90deg,#ffe08a,#e2a92f);border-radius:6px}
#classement .suiv{font:800 13px Nunito,system-ui;color:#9a927f;margin-top:4px}
#classement .list{overflow-y:auto;-webkit-overflow-scrolling:touch;flex:1;min-height:120px}
#classement .row{display:flex;align-items:center;gap:10px;padding:7px 10px;border-bottom:1px solid #2a2418;font-weight:900}
#classement .row.me{background:#3a2c12;border-radius:10px;border-bottom-color:transparent}
#classement .row[data-prof]{cursor:pointer}#classement .row[data-prof]:hover{background:#2a2418;border-radius:10px}
#classement .row .n{width:38px;text-align:right;font:400 20px 'Lilita One',system-ui;color:#b3ab98;flex:none}
#classement .row.top1 .n{color:#ffd700}#classement .row.top2 .n{color:#d8dde6}#classement .row.top3 .n{color:#d98a4e}
#classement .row img.e{width:34px;height:34px;flex:none}
#classement .row .p{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:17px}
#classement .row .v{display:flex;align-items:center;gap:4px;font:400 19px 'Lilita One',system-ui;color:#ffe08a}
#classement .row .v img{width:22px;height:22px}
.onglets{display:flex;gap:8px;margin-bottom:8px}
#classement .onglets button{flex:1;padding:8px;border:0;border-radius:12px;font:400 19px 'Lilita One',system-ui;cursor:pointer;color:#b3ab98;background:#1f2533;box-shadow:inset 0 -3px 0 #11141b}
#classement .onglets button.on{color:#3b2604;background:linear-gradient(#ffe08a,#e2a92f);box-shadow:inset 0 -3px 0 #a9701c}
#classement .moi img{cursor:pointer}
#classement .ligue{display:flex;align-items:center;gap:12px;padding:8px 10px;margin:4px 0;border-radius:14px;background:#1a1f2c;border:2px solid #2a2418}
#classement .ligue img{width:60px;height:60px;flex:none}
#classement .ligue .lt{flex:1;min-width:0}
#classement .ligue .ln{font:400 24px 'Lilita One',system-ui;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
#classement .ligue .ici{font:800 12px Nunito,system-ui;color:#3b2604;background:#f0c24b;border-radius:8px;padding:2px 7px}
#classement .ligue .ls{font:800 14px Nunito,system-ui;color:#9a927f}
#classement .ligue .v{display:flex;align-items:center;gap:4px;font:400 22px 'Lilita One',system-ui;color:#ffe08a}
#classement .ligue .v img{width:24px;height:24px;filter:none}
#classement .ligue.cur{border-color:#f0c24b;background:linear-gradient(#3a2c12,#2a2010);box-shadow:0 0 14px #f0c24b55}
#classement .ligue.lock img{opacity:.4}
#classement .ligue.lock .ln{opacity:.6}
#classement .vide,#classement .note{color:#9a927f;font-style:italic;text-align:center;padding:10px;font-size:14px}
`;

/** Fenêtre « Classement ». */
export async function openRanking(startTab?: 'joueurs' | 'ligues') {
    if (document.getElementById('classement')) return;
    const css = document.createElement('style');
    css.textContent = CSS;
    document.head.appendChild(css);
    const wrap = document.createElement('div');
    wrap.id = 'classement';
    wrap.className = 'cm';
    document.body.appendChild(wrap);
    shield(wrap);
    pauseGame();
    const close = () => {
        if (!wrap.isConnected) return;
        wrap.remove();
        css.remove();
        window.removeEventListener('keydown', onKey);
        resumeGame();
    };
    const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    wrap.addEventListener('pointerdown', (e) => {
        if (e.target === wrap) close();
    });
    wrap.innerHTML = `<div class="box"><h2><img src="art/i_classement.webp" alt="">${L('Classement', 'Leaderboard')}</h2><button class="x" data-a="close" aria-label="${L('Fermer', 'Close')}"></button><div class="corps"><div class="vide">${L('Chargement…', 'Loading…')}</div></div>
    <button class="fermer" data-a="close2">${L('Fermer', 'Close')}</button></div>`;
    wrap.querySelectorAll('[data-a^=close]').forEach((b) => b.addEventListener('click', close));
    const body = wrap.querySelector('.corps') as HTMLElement;
    body.style.cssText = 'display:flex;flex-direction:column;min-height:0;flex:1';
    const r = await call('ranking').catch(() => null);
    if (!r?.ok) {
        body.innerHTML = `<div class="vide">${L('Classement indisponible (serveur injoignable).', 'Leaderboard unavailable (can’t reach the server).')}</div>`;
        return;
    }
    const top = (r.data.top as { pseudo: string; trophies: number }[]) ?? [],
        me = r.data.me as { trophies: number; rank: number | null; best: number };
    account.trophies = me.trophies;
    const t = tierOf(me.trophies),
        nx = nextTier(me.trophies);
    const pct = nx ? Math.round(((me.trophies - t.min) / (nx.min - t.min)) * 100) : 100;
    const tr = (n: number) => `<span class="tr"><img src="art/i_trophee.webp" alt="">${n}</span>`;
    body.innerHTML = `<div class="moi"><img src="art/rang_${t.id}.webp" alt=""><div class="t">
      <div class="rang" style="color:${t.color}">${t.name}</div>${tr(me.trophies)}
      <div class="pos">${me.rank ? L(`${me.rank}<sup>${me.rank === 1 ? 'er' : 'e'}</sup> sur ${Number(r.data.total)} joueurs classés`, `#${me.rank} of ${Number(r.data.total)} ranked players`) : L('Pas encore classé : gagne une partie', 'Not ranked yet: win a game')} · ${L('record', 'best')} ${me.best}</div>
      <div class="barre"><i style="width:${pct}%"></i></div>
      <div class="suiv">${nx ? L(`Encore ${nx.min - me.trophies} trophées pour ${nx.name}`, `${nx.min - me.trophies} more ${P(nx.min - me.trophies, '', '', 'trophy', 'trophies')} to reach ${nx.name}`) : L('Ligue la plus haute atteinte', 'Top league reached')}</div></div></div>
    <div class="onglets"><button data-o="joueurs" class="on">${L('Joueurs', 'Players')}</button><button data-o="ligues">${L('Ligues', 'Leagues')}</button></div>
    <div class="list" data-p="joueurs">${
        top.length
            ? top
                  .map(
                      (
                          x,
                          i,
                      ) => `<div class="row ${x.pseudo === account.pseudo ? 'me' : ''} ${i < 3 ? `top${i + 1}` : ''}" data-prof="${esc(x.pseudo)}" role="button" tabindex="0" title="${L(`Voir le profil de ${esc(x.pseudo)}`, `See ${esc(x.pseudo)}’s profile`)}">
      <span class="n">${i + 1}</span><img class="e" src="art/rang_${tierOf(x.trophies).id}.webp" alt=""><span class="p">${esc(x.pseudo)}</span>
      <span class="v"><img src="art/i_trophee.webp" alt="">${x.trophies}</span></div>`,
                  )
                  .join('')
            : `<div class="vide">${L('Personne n’est encore classé.', 'Nobody is ranked yet.')}</div>`
    }</div>
    <div class="list" data-p="ligues" hidden>${[...TIERS]
        .reverse()
        .map((x) => {
            const cur = x.id === t.id,
                got = me.trophies >= x.min,
                nb = top.filter((p) => tierOf(p.trophies).id === x.id).length;
            return `<div class="ligue ${cur ? 'cur' : ''} ${got ? '' : 'lock'}"><img src="art/rang_${x.id}.webp" alt="">
        <div class="lt"><div class="ln" style="color:${x.color}">${x.name}</div>
        <div class="ls">${nb} ${P(nb, 'joueur', 'joueurs', 'player', 'players')}${!got ? ` · ${L('encore', 'needs')} ${x.min - me.trophies}` : ''}</div></div>
        <span class="v"><img src="art/i_trophee.webp" alt="">${x.min}${x.min ? '+' : ''}</span></div>`;
        })
        .join('')}</div>
    <div class="note">${L('En ligne contre un joueur : environ +30 par victoire, −8 par défaite. Contre l’ordinateur : +5 et −1 (50 trophées par jour au plus). Sous 100 trophées, une défaite ne coûte rien.', 'Online vs. a player: about +30 per win, −8 per loss. Vs. the Computer: +5 and −1 (50 trophies a day at most). Under 100 trophies, a loss costs nothing.')}</div>`;
    // onglets Joueurs / Ligues ; toucher son emblème ouvre les ligues
    const show = (o: string) => {
        body.querySelectorAll<HTMLElement>('[data-o]').forEach((b) => b.classList.toggle('on', b.dataset.o === o));
        body.querySelectorAll<HTMLElement>('[data-p]').forEach((l) => {
            l.hidden = l.dataset.p !== o;
        });
    };
    body.querySelectorAll<HTMLElement>('[data-o]').forEach((b) =>
        b.addEventListener('click', () => show(b.dataset.o!)),
    );
    (body.querySelector('.moi img') as HTMLElement).addEventListener('click', () => show('ligues'));
    // toucher un joueur : son profil (hauts faits, trophées)
    body.querySelectorAll<HTMLElement>('[data-prof]').forEach((r) =>
        r.addEventListener('click', () => {
            close();
            openPlayerProfile(r.dataset.prof!);
        }),
    );
    if (startTab) show(startTab);
}
