// Journal de bataille : tout ce qui s'est passé depuis le début de la partie, pour comprendre une action.
// Fenêtre HTML (défilement natif, texte net) ; les lignes viennent du moteur (setLogger) via PlayScene.step().
//   « §… » : séparateur de tour ; « Toi … » / « Adv. … » : qui agit ; ligne qui commence par deux espaces : conséquence.

import { L } from '../i18n.ts';
import { shield } from './ui-dom.ts';

const CSS = `
#journal{--cm-w:620px}
#journal .box{height:min(760px,100%)}
#journal .list{flex:1;min-height:0;overflow-y:auto;padding:4px 10px 4px 4px;font:700 16px/1.35 Nunito,system-ui}
#journal .tour{display:flex;align-items:center;gap:10px;margin:12px 0 6px;font:400 19px 'Lilita One',system-ui;color:#f0c24b}
#journal .tour::before,#journal .tour::after{content:'';flex:1;height:2px;background:linear-gradient(90deg,transparent,#8a6a2a,transparent)}
#journal .l{padding:3px 8px;border-left:4px solid transparent;border-radius:4px;margin:2px 0}
#journal .moi{border-left-color:#5fc56f;background:rgba(95,197,111,.08)}
#journal .adv{border-left-color:#e0574a;background:rgba(224,87,74,.08)}
#journal .moi b{color:#8fe39b}
#journal .adv b{color:#ff9a8c}
#journal .sub{padding-left:26px;color:#b9b19f;font-weight:600}
#journal .sub::before{content:'↳ ';color:#7d745f}
#journal .info{color:#d9cfb8;font-style:italic}
#journal .vide{text-align:center;color:#8a8270;margin-top:30px}
`;

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Ouvre le journal (les lignes les plus récentes en bas, déjà affichées). */
export function openBattleLog(lines: string[]) {
    if (document.getElementById('journal')) return;
    const css = document.createElement('style');
    css.textContent = CSS;
    document.head.appendChild(css);
    const wrap = document.createElement('div');
    wrap.id = 'journal';
    wrap.className = 'cm';
    document.body.appendChild(wrap);
    shield(wrap);
    const close = () => {
        if (!wrap.isConnected) return;
        wrap.remove();
        css.remove();
        window.removeEventListener('keydown', onKey);
    };
    const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    wrap.addEventListener('pointerdown', (e) => {
        if (e.target === wrap) close();
    });
    const me = /^(Toi|You)\b/,
        foe = /^(Adv\.|Opp\.)/;
    const html = lines
        .map((raw) => {
            if (raw.startsWith('§')) return `<div class="tour">${esc(raw.slice(1))}</div>`;
            const sub = /^\s/.test(raw),
                t = raw.trim();
            if (sub) return `<div class="l sub">${esc(t)}</div>`;
            const m = t.match(me) ?? t.match(foe);
            if (m)
                return `<div class="l ${me.test(t) ? 'moi' : 'adv'}"><b>${esc(m[0])}</b>${esc(t.slice(m[0].length))}</div>`;
            return `<div class="l info">${esc(t)}</div>`;
        })
        .join('');
    wrap.innerHTML = `<div class="box"><h2><img src="art/i_parchemin.webp" alt="">${L('Journal de bataille', 'Battle log')}</h2><button class="x" data-a="close" aria-label="${L('Fermer', 'Close')}"></button>
    <div class="list">${html || `<div class="vide">${L('Rien ne s’est encore passé.', 'Nothing has happened yet.')}</div>`}</div>
    <button class="fermer" data-a="close2">${L('Fermer', 'Close')}</button></div>`;
    wrap.querySelectorAll('[data-a^=close]').forEach((b) => b.addEventListener('click', close));
    const list = wrap.querySelector('.list') as HTMLElement;
    list.scrollTop = list.scrollHeight;
}
