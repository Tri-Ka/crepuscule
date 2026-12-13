// Solo : choix de l'adversaire avant la partie — au hasard, ou une faction et l'un de ses trois héros.
// Fenêtre HTML aux couleurs du jeu (même cadre que « Jouer »).
import { L } from '../i18n.ts';
import { FACTIONS } from '../factions.ts';
import { heroArtFile, hasRoundAvatar, PLAYABLE_HEROES_OF } from '../heroes.ts';
import { heroUnlocked } from './faction-stories.ts';
import { shield } from './ui-dom.ts';

const CSS = `
#adv .box{text-align:center}
#adv{--cm-w:640px}
/* « au hasard » : bouton forgé d'or commun (ui-dom.ts), avec son icône */
#adv .rand{flex:none;display:flex;align-items:center;justify-content:center;gap:10px;margin:0 0 8px;border-width:16px 26px;border-image-width:16px 26px;font-size:24px}
#adv .rand:hover{filter:drop-shadow(0 4px 0 rgba(0,0,0,.45)) brightness(1.08)}
#adv .rand img{width:30px;height:30px;object-fit:contain}
/* liste défilante : une rangée d'ardoise par faction */
#adv .list{overflow-y:auto;padding:2px 4px;margin:0 -4px;-webkit-overflow-scrolling:touch;min-height:0}
#adv .fac{display:flex;align-items:center;gap:8px;margin:4px 0;padding:0 4px 0 8px}
#adv .fac b{flex:0 0 108px;text-align:left;font:400 21px 'Lilita One',system-ui;text-shadow:0 2px 0 rgba(0,0,0,.6);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#adv .hs{display:flex;gap:6px;flex:1;min-width:0}
#adv .h{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:2px;padding:4px 2px;border:2px solid transparent;border-radius:12px;background:none;cursor:pointer;color:#f3ead8;font:400 14px/1.15 'Lilita One',system-ui;text-shadow:0 2px 0 rgba(0,0,0,.6)}
#adv .h:hover{border-color:#f0c24b;background:rgba(240,194,75,.1)}
#adv .h:hover img{transform:scale(1.08)}
#adv .h img{width:60px;height:60px;object-fit:contain;transition:transform .12s}
/* avatar carré (héros sans avatar rond dessiné) : découpé en cercle et cerclé d'or, comme en jeu (src/game/avatar.ts) */
#adv .h img.avatar-carre{object-fit:cover;object-position:top;border-radius:50%;border:3px solid #b98a4a;box-sizing:border-box}
#adv .h span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
@media (max-width:520px){
  #adv .rand{font-size:20px;border-width:12px 18px;border-image-width:12px 18px}
  #adv .fac{flex-direction:column;align-items:stretch;gap:2px;padding:0 2px}#adv .fac b{flex:none;text-align:center;font-size:19px}#adv .h img{width:54px;height:54px}#adv .h{font-size:13px}#adv .h span{white-space:normal;overflow-wrap:anywhere;line-height:1.05}}`;

/** Balise <img> de l'avatar rond d'un héros (même règle que heroAvatar en jeu). */
function avatarImg(id: string): string {
    const cls = hasRoundAvatar(id) ? '' : ' class="avatar-carre"';

    return `<img src="art/${heroArtFile(id, 'avatar')}.webp" alt=""${cls}>`;
}

/** Ouvre le choix ; `pick(hero)` : héros adverse choisi, ou null pour « au hasard ». */
export function chooseOpponent(pick: (hero: string | null) => void) {
    const css = document.createElement('style');
    css.textContent = CSS;
    document.head.appendChild(css);
    const wrap = document.createElement('div');
    wrap.id = 'adv';
    wrap.className = 'cm';
    document.body.appendChild(wrap);
    shield(wrap);
    const close = () => {
        wrap.remove();
        css.remove();
        document.removeEventListener('keydown', esc);
    };
    const esc = (e: KeyboardEvent) => {
        if (e.key === 'Escape') close();
    };
    document.addEventListener('keydown', esc);
    wrap.innerHTML = `<div class="box"><h2>${L('Ton adversaire', 'Your opponent')}</h2><button class="x" aria-label="${L('Fermer', 'Close')}"></button>
    <button class="rand" data-h=""><img src="art/i_combat.webp" alt="">${L('Adversaire au hasard', 'Random opponent')}</button>
    <div class="list">${FACTIONS.map(
        (f) =>
            `<div class="fac rangee"><b style="color:${f.color};font-family:'${f.font}','Lilita One',system-ui">${f.name}</b><div class="hs">${PLAYABLE_HEROES_OF(
                f.id,
            )
                .filter(heroUnlocked)
                .map(
                    (h) =>
                        `<button class="h nu" data-h="${h.id}" title="${h.name} · ${h.power.name}">${avatarImg(h.id)}<span>${h.name}</span></button>`,
                )
                .join('')}</div></div>`,
    ).join('')}</div><button class="fermer" data-a="close2">${L('Fermer', 'Close')}</button></div>`;
    wrap.addEventListener('click', (e) => {
        if (e.target === wrap) close();
    });
    wrap.querySelectorAll('.x, [data-a=close2]').forEach((b) => b.addEventListener('click', close));
    wrap.querySelectorAll<HTMLElement>('[data-h]').forEach((b) =>
        b.addEventListener('click', () => {
            close();
            pick(b.dataset.h || null);
        }),
    );
}
