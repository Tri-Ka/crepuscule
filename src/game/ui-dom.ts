// Fenêtres HTML posées sur le jeu : les touchers et clics qu'elles reçoivent ne doivent pas atteindre le jeu
// en dessous (Phaser écoute aussi les relâchements sur toute la page : sans ce bouclier, un clic dans une fenêtre
// déclenchait le bouton du jeu situé au même endroit).
const EVENTS = ['pointerdown', 'pointerup', 'pointermove', 'pointercancel', 'mousedown', 'mouseup', 'mousemove', 'click', 'wheel', 'touchstart', 'touchmove', 'touchend', 'touchcancel'];
export function shield(el: HTMLElement) {
  for (const ev of EVENTS) el.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
}

// TOUS les boutons HTML (fenêtres, panneaux) : mêmes effets que ceux du jeu (survol lumineux, appui enfoncé) et mêmes sons.
const BTN_CSS = `
:is(button,[role=button]:not(.row)){transition:transform .12s ease,filter .12s ease,box-shadow .12s ease}
:is(button,[role=button]:not(.row)):not(:disabled):hover{transform:translateY(-2px) scale(1.04);filter:brightness(1.18) saturate(1.1)}
:is(button,[role=button]:not(.row)):not(:disabled):active{transform:translateY(2px) scale(.95);filter:brightness(.95);transition-duration:.05s}
:is(button,[role=button]:not(.row)).x:not(:disabled):hover{color:#ff8a80!important}
:is(#amis,#amis-side,#compte,#profil) a:hover{filter:brightness(1.25)}
/* barres de défilement aux couleurs du jeu : rail sombre, curseur doré arrondi, sans flèches */
@supports not selector(::-webkit-scrollbar){*{scrollbar-width:thin;scrollbar-color:#c9952f #0d1018}}
::-webkit-scrollbar{width:10px;height:10px}
::-webkit-scrollbar-track{background:#0d1018;border-radius:10px;box-shadow:inset 0 0 0 1px #3a2c18}
::-webkit-scrollbar-thumb{background:linear-gradient(90deg,#ffe08a,#c9952f 55%,#8a5e1a);border-radius:10px;border:2px solid #0d1018}
::-webkit-scrollbar-thumb:hover{background:linear-gradient(90deg,#fff0b0,#e2a92f 55%,#a9701c)}
::-webkit-scrollbar-button{display:none;width:0;height:0}
::-webkit-scrollbar-corner{background:transparent}`;

/** À lancer une fois : style des boutons et sons (survol, appui, clic) pour toutes les fenêtres HTML. */
export function domButtons(sfx: (name: string) => void) {
  const st = document.createElement('style'); st.textContent = BTN_CSS; document.head.appendChild(st);
  const btn = (e: Event) => { const t = (e.target as HTMLElement | null)?.closest?.('button'); return t && !(t as HTMLButtonElement).disabled ? t : null; };
  let over: Element | null = null;
  document.addEventListener('pointerover', (e) => { const b = btn(e); if (b && b !== over && (e as PointerEvent).pointerType === 'mouse') sfx('hover'); over = b; }, true);
  document.addEventListener('pointerdown', (e) => { if (btn(e)) sfx('press'); }, true);
}
