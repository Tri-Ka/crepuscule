// « Mes decks » : plusieurs decks nommés par faction (voir state.ts). Ouvert en touchant le nom du deck dans l'écran
// de deck. Choisir, créer, dupliquer, renommer, supprimer. Fenêtre HTML (saisie du nom au clavier) aux couleurs du jeu.

import { CONFIG } from '../config.ts';
import { L, P } from '../i18n.ts';
import { addDeck, DECK_NAME_MAX, deleteDeck, deckPlayable, FR, loadBook, MAX_DECKS, renameDeck, selectDeck, state } from './state.ts';
import { shield } from './ui-dom.ts';

const CSS = `
#decks{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;z-index:20;background:radial-gradient(ellipse at center,rgba(40,22,60,.55),rgba(6,7,12,.85));
  font-family:Nunito,system-ui,sans-serif;animation:decks-in .18s ease-out}
@keyframes decks-in{from{opacity:0}}
@keyframes decks-pop{from{transform:scale(.85) translateY(20px);opacity:0}60%{transform:scale(1.03)}}
/* même habillage que « Jouer » et « Amis » : cadre de bois ferré, fond d'ardoise nuit, bandeau de parchemin pour le titre */
#decks .box{position:relative;isolation:isolate;box-sizing:border-box;width:min(520px,calc(100vw - 24px));max-height:calc(100vh - 70px);display:flex;flex-direction:column;
  border:34px solid transparent;border-image:url(art/amis_cadre.webp) 105 fill stretch;padding:34px 12px 10px;margin-top:40px;
  filter:drop-shadow(0 22px 40px rgba(0,0,0,.75));color:#efe8d8;animation:decks-pop .32s cubic-bezier(.2,1.4,.4,1)}
#decks .box::before{content:'';position:absolute;inset:-8px;z-index:-1;border-radius:8px;
  background:radial-gradient(ellipse at 50% 0%,rgba(150,90,200,.22),transparent 60%),radial-gradient(ellipse at 50% 100%,rgba(240,170,60,.10),transparent 55%),#141926}
#decks h2{position:absolute;left:50%;top:-58px;transform:translateX(-50%);box-sizing:border-box;width:max-content;min-width:min(300px,78%);max-width:calc(100% + 40px);margin:0;padding:15px 46px 19px;
  background:url(art/amis_bandeau.webp) center/100% 100% no-repeat;font:400 30px/1 'Lilita One',system-ui;color:#4a2a08;text-shadow:0 1px 0 #ffe9b0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
/* fermer : bouton rond de fer à croix, dans le coin du cadre */
#decks button.x{position:absolute;top:-50px;right:-50px;width:52px;height:52px;margin:0;padding:0;border:0;cursor:pointer;
  background:url(art/jouer_fermer.webp) center/contain no-repeat;filter:drop-shadow(0 3px 3px rgba(0,0,0,.6))}
/* liste : une rangée d'ardoise par deck ; le deck courant brille d'or */
#decks .list{overflow-y:auto;padding:2px 4px;margin:0 -4px;-webkit-overflow-scrolling:touch}
#decks .row{display:flex;align-items:center;gap:10px;min-height:44px;margin:6px 0;padding:0 6px 0 14px;cursor:pointer;
  border:14px solid transparent;border-image:url(art/amis_rangee.webp) 40 fill stretch;filter:brightness(.82)}
#decks .row:hover{filter:brightness(1)}
#decks .row.cur{filter:brightness(1.08) drop-shadow(0 0 7px rgba(240,194,75,.9));cursor:default}
#decks .name{flex:1;min-width:0;font:400 22px 'Lilita One',system-ui;color:#f3ead8;text-shadow:0 2px 0 rgba(0,0,0,.6);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#decks .row.cur .name{color:#f0c24b}
/* nombre de cartes sur une étiquette de cuir, comme le compteur de l'écran de deck */
#decks .n{flex:none;min-width:58px;box-sizing:border-box;text-align:center;padding:0 4px;font:400 17px/1 'Lilita One',system-ui;color:#f6e7cc;
  border:10px solid transparent;border-width:10px 16px;border-image:url(art/etiquette.webp) 40% 25% fill / 10px 16px}
#decks .n.ok{color:#8dff9a}
/* saisie du nom sur une plaque d'ardoise */
#decks input{flex:1;min-width:0;box-sizing:border-box;height:52px;margin:-8px 0;padding:0 4px;outline:none;background:none;
  border:14px solid transparent;border-image:url(art/jouer_ardoise.webp) 52 fill / 14px;color:#f3ead8;caret-color:#f0c24b;font:400 21px 'Lilita One',system-ui}
#decks input:focus{filter:drop-shadow(0 0 6px rgba(240,194,75,.7))}
#decks .lim{color:#b3ab98;font-size:14px;text-align:center;margin:4px 0 0}
/* boutons forgés : plaque de fer (secondaire) et d'or (principal), comme dans le jeu */
#decks .acts{display:flex;flex-wrap:wrap;gap:2px 8px;margin-top:8px}
#decks .acts button{flex:1 1 40%;min-width:0;margin:4px 0;box-sizing:border-box;cursor:pointer;background:none;
  border:solid transparent;border-width:14px 22px;border-image:url(art/bouton_secondaire.webp) 34% 20% fill / 14px 22px;padding:2px 0;
  font:400 19px/1.1 'Lilita One',system-ui;color:#f3ead8;text-shadow:0 2px 0 rgba(0,0,0,.55);filter:drop-shadow(0 4px 0 rgba(0,0,0,.45));white-space:nowrap}
#decks .acts button.danger{color:#ff9a8a}
#decks .acts button.danger.sure{color:#fff;filter:drop-shadow(0 4px 0 rgba(0,0,0,.45)) drop-shadow(0 0 8px rgba(255,80,60,.9)) sepia(.4) hue-rotate(-30deg) saturate(2)}
#decks .acts button.main{flex-basis:100%;border-image-source:url(art/bouton_principal.webp);border-width:16px 26px;border-image-width:16px 26px;font-size:24px;color:#3b2604;text-shadow:0 1px 0 #ffe9a0aa}
#decks .acts button:disabled{opacity:.45;cursor:default}
@media (max-width:420px){#decks .box{border-width:26px;padding:30px 6px 4px}#decks h2{top:-50px;font-size:25px;padding:13px 38px 17px}
  #decks button.x{top:-36px;right:-24px;width:44px;height:44px}#decks .acts button{font-size:16px;border-width:12px 14px;border-image-width:12px 14px}#decks .name{font-size:19px}}`;

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Ouvre la liste des decks de la faction choisie. `onChange` est appelé à la fermeture si le deck courant ou un nom a changé. */
export function openDecks(onChange: () => void) {
  if (document.getElementById('decks')) return;
  const css = document.createElement('style'); css.textContent = CSS; document.head.appendChild(css);
  const wrap = document.createElement('div'); wrap.id = 'decks';
  document.body.appendChild(wrap);
  shield(wrap);
  let changed = false, editing = -1, sure = false;

  const draw = () => {
    const b = loadBook(state.faction);
    const rows = b.list.map((d, i) => {
      const n = d.cards.length, ok = deckPlayable(state.faction, d.cards);
      const name = i === editing
        ? `<input maxlength="${DECK_NAME_MAX}" value="${esc(d.name)}" aria-label="${L('Nom du deck', 'Deck name')}">`
        : `<span class="name">${esc(d.name)}</span>`;
      return `<div class="row${i === b.cur ? ' cur' : ''}" data-i="${i}" role="button">${name}<span class="n${ok ? ' ok' : ''}">${n}/${CONFIG.DECK_SIZE}</span></div>`;
    }).join('');
    const full = b.list.length >= MAX_DECKS;
    wrap.innerHTML = `<div class="box"><h2>${L(`Mes decks · ${esc(FR[state.faction])}`, `My ${esc(FR[state.faction])} decks`)}</h2><button class="x" aria-label="${L('Fermer', 'Close')}"></button>
      <div class="list">${rows}</div>
      <div class="acts">
        <button data-a="new" ${full ? 'disabled' : ''}>${L('+ Nouveau', '+ New')}</button>
        <button data-a="copy" ${full ? 'disabled' : ''}>${L('Dupliquer', 'Duplicate')}</button>
        <button data-a="rename">${L('Renommer', 'Rename')}</button>
        <button data-a="del" class="danger${sure ? ' sure' : ''}" ${b.list.length <= 1 ? 'disabled' : ''}>${sure ? L('Confirmer ?', 'Sure?') : L('Supprimer', 'Delete')}</button>
        <button data-a="ok" class="main">${L('Utiliser ce deck', 'Use this deck')}</button>
      </div></div>`;
    if (full) wrap.querySelector('.acts')!.insertAdjacentHTML('beforebegin', `<div class="lim">${L(`${MAX_DECKS} decks au plus par faction.`, `Up to ${MAX_DECKS} decks per faction.`)}</div>`);
    const input = wrap.querySelector('input');
    if (input) {
      input.focus(); input.select();
      const done = (save: boolean) => { if (editing < 0) return; if (save) { renameDeck(editing, input.value); changed = true; } editing = -1; draw(); };
      input.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') done(true); if (e.key === 'Escape') done(false); });
      input.addEventListener('blur', () => done(true));
    }
  };

  const close = () => { wrap.remove(); css.remove(); window.removeEventListener('keydown', onKey); if (changed) onChange(); };
  const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && editing < 0) close(); };
  window.addEventListener('keydown', onKey);

  wrap.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    if (t === wrap || t.closest('.x')) { close(); return; }
    if (t.closest('input')) return;
    const a = (t.closest('[data-a]') as HTMLElement | null)?.dataset.a;
    const b = loadBook(state.faction);
    if (a !== 'del') sure = false;
    if (a === 'new') { if (addDeck(false)) { changed = true; editing = loadBook(state.faction).cur; } }
    else if (a === 'copy') { if (addDeck(true)) { changed = true; editing = loadBook(state.faction).cur; } }
    else if (a === 'rename') editing = b.cur;
    else if (a === 'del') { if (sure) { deleteDeck(b.cur); changed = true; sure = false; } else sure = true; }
    else if (a === 'ok') { close(); return; }
    else {
      const row = t.closest('.row') as HTMLElement | null;
      if (row) { const i = Number(row.dataset.i); if (i !== b.cur) { selectDeck(i); changed = true; } }
    }
    draw();
  });
  draw();
}

/** Libellé court du nombre de decks (pour l'écran de deck). */
export const decksCount = () => { const n = loadBook(state.faction).list.length; return `${n} ${P(n, 'deck', 'decks', 'deck', 'decks')}`; };
