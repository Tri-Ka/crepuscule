// Fenêtres HTML posées sur le jeu : les touchers et clics qu'elles reçoivent ne doivent pas atteindre le jeu
// en dessous (Phaser écoute aussi les relâchements sur toute la page : sans ce bouclier, un clic dans une fenêtre
// déclenchait le bouton du jeu situé au même endroit).
const EVENTS = [
    'pointerdown',
    'pointerup',
    'pointermove',
    'pointercancel',
    'mousedown',
    'mouseup',
    'mousemove',
    'click',
    'wheel',
    'touchstart',
    'touchmove',
    'touchend',
    'touchcancel',
];
/** Fenêtre HTML qui couvre tout l'écran : le jeu, caché derrière, arrête de se redessiner (fluidité sur téléphone :
 *  sinon le canevas continue à 60 images/s sous la fenêtre). Compteur : plusieurs fenêtres peuvent s'empiler. */
let paused = 0;
export function pauseGame() {
    if (paused++ === 0) (globalThis as { crepuscule?: { loop: { sleep: () => void } } }).crepuscule?.loop.sleep();
}
export function resumeGame() {
    if (paused > 0 && --paused === 0)
        (globalThis as { crepuscule?: { loop: { wake: () => void } } }).crepuscule?.loop.wake();
}

export function shield(el: HTMLElement) {
    for (const ev of EVENTS) el.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
}

// TOUS les boutons HTML (fenêtres, panneaux) : mêmes effets que ceux du jeu (survol lumineux, appui enfoncé) et mêmes sons.
const BTN_CSS = `
:is(button,[role=button]:not(.row)){transition:transform .12s ease,filter .12s ease,box-shadow .12s ease}
:is(button,[role=button]:not(.row)):not(:disabled):hover{transform:translateY(-2px) scale(1.04);filter:brightness(1.18) saturate(1.1)}
:is(button,[role=button]:not(.row)):not(:disabled):active{transform:translateY(2px) scale(.95);filter:brightness(.95);transition-duration:.05s}
:is(button,[role=button]:not(.row)).x:not(:disabled):hover{color:#ff8a80!important}
:is(#compte,#profil) a:hover{filter:brightness(1.25)}
/* barres de défilement du jeu : rail de bois (defil_rail) et poignée dorée (defil_poignee), plus vive au survol */
@supports not selector(::-webkit-scrollbar){*{scrollbar-width:thin;scrollbar-color:#c9952f #2a1a0c}}
::-webkit-scrollbar{width:18px;height:18px}
::-webkit-scrollbar-track{border:solid transparent;border-width:22px 2px;border-image:url(art/defil_rail.webp) 40 0 fill / 22px 2px round}
::-webkit-scrollbar-thumb{min-height:64px;border:solid transparent;border-width:16px 0;border-image:url(art/defil_lisse.webp) 30 0 / 16px 0 stretch;
  background:url(art/defil_grip.webp) center/100% auto no-repeat,url(art/defil_milieu.webp) center/100% 100% no-repeat;background-origin:padding-box}
::-webkit-scrollbar-thumb:hover,::-webkit-scrollbar-thumb:active{border-image-source:url(art/defil_lisse_vive.webp);background-image:url(art/defil_grip_vive.webp),url(art/defil_milieu_vive.webp)}
::-webkit-scrollbar-button{display:none;width:0;height:0}
::-webkit-scrollbar-corner{background:transparent}
/* FENÊTRE COMMUNE (toutes les fenêtres HTML, même gabarit que modal() côté jeu) : voile, cadre de bois ferré
   (panneau, comme panel() : coins ferrés, bords répétés et non étirés, fond nuit), titre sur le ruban (ruban_nom) à cheval sur le
   haut du cadre, croix ronde dans le coin, contenu qui défile dans .list. Largeur : variable --cm-w. */
.cm{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;z-index:20;box-sizing:border-box;padding:calc(64px + var(--zone-haut,0px) + var(--zone-camera,0px)) 12px 14px;
  background:radial-gradient(ellipse at center,rgba(40,22,60,.55),rgba(6,7,12,.85));font-family:Nunito,system-ui,sans-serif;animation:cm-in .18s ease-out}
@keyframes cm-in{from{opacity:0}}
@keyframes cm-pop{from{transform:scale(.85) translateY(20px);opacity:0}60%{transform:scale(1.03)}}
.cm>.box{position:relative;isolation:isolate;box-sizing:border-box;width:min(var(--cm-w,520px),calc(100vw - 48px));max-height:100%;display:flex;flex-direction:column;overflow:visible;
  padding:30px 0 0;text-align:left;animation:cm-pop .32s cubic-bezier(.2,1.4,.4,1)}
/* CADRE de bois ferré (panneau, comme panel() côté jeu) et TITRE sur le ruban (ruban_nom) à cheval sur son haut :
   toutes les fenêtres (.cm>.box) et le formulaire de connexion (.cadre) */
:is(.cm>.box,.cadre){position:relative;border:44px solid transparent;border-image:url(art/panneau.webp) 90 fill round;border-radius:0;background:none;box-shadow:none;
  filter:drop-shadow(0 22px 40px rgba(0,0,0,.75));color:#efe8d8}
:is(.cm>.box,.cadre)>h2{position:absolute;left:50%;top:-74px;transform:translateX(-50%);box-sizing:border-box;width:max-content;min-width:min(260px,80%);max-width:calc(100% + 30px);height:78px;margin:0;
  display:flex;align-items:center;justify-content:center;gap:8px;padding:0 4px 10px;border:solid transparent;border-width:0 58px;border-image:url(art/ruban_nom.webp) 0 96 fill / 0 58px stretch;
  font:400 32px/1 'Lilita One',system-ui;color:#3a2412;text-shadow:0 1px 0 #ffe9b0aa;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;background:none}
.cm>.box>h2 img{width:34px;height:34px;object-fit:contain;flex:none}
.cm>.box>button.x{position:absolute!important;top:-58px!important;right:-58px!important;width:52px!important;height:52px!important;margin:0!important;padding:0!important;border:0!important;border-image:none!important;border-radius:50%!important;box-shadow:none!important;cursor:pointer!important;font-size:0!important;  background:url(art/jouer_fermer.webp) center/contain no-repeat!important;filter:drop-shadow(0 3px 3px rgba(0,0,0,.6))!important;z-index:2!important}
.cm>.box>button.fermer{flex:none!important;align-self:center!important;display:block!important;width:min(260px,80%)!important;margin:22px auto 0!important;box-sizing:border-box!important;cursor:pointer!important;background:none!important;border-radius:0!important;box-shadow:none!important;
  border:solid transparent!important;border-width:14px 26px!important;border-image:url(art/bouton_secondaire.webp) 34% 20% fill / 14px 26px!important;padding:2px 0!important;
  font:400 21px/1.1 'Lilita One',system-ui!important;color:#f3ead8!important;text-shadow:0 2px 0 rgba(0,0,0,.55)!important;filter:drop-shadow(0 4px 0 rgba(0,0,0,.45))!important}
.cm .list{flex:1 1 auto;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:4px 8px 22px 4px;-webkit-mask-image:linear-gradient(#000 calc(100% - 40px),transparent);mask-image:linear-gradient(#000 calc(100% - 40px),transparent)}
.cm h3{display:flex;align-items:center;gap:8px;font:400 20px 'Lilita One',system-ui;color:#f0c24b;margin:14px 0 6px;padding-bottom:4px;border-bottom:2px solid #3a3020;text-align:left}
:is(.cm,.forge) :is(input[type=search],input[type=text],input[type=password],input[type=email],input:not([type])){box-sizing:border-box;min-width:0;margin:0 0 8px;padding:0 8px;height:58px;outline:none;background:none;border-radius:0;
  border:16px solid transparent;border-image:url(art/jouer_ardoise.webp) 52 fill / 16px;color:#f3ead8;caret-color:#f0c24b;font:800 17px Nunito,system-ui}
:is(.cm,.forge) input::placeholder{color:#6a7186}
:is(.cm,.forge) input:focus{filter:drop-shadow(0 0 6px rgba(240,194,75,.7))}
/* BOUTONS FORGÉS (toutes les fenêtres) : d'or, ou de fer avec .alt. Seuls la croix (.x), « Fermer » (.fermer), l'œil des mots de
   passe (.eye) et les boutons nus (.nu : avatars, cartes…) y échappent. Une fenêtre n'ajuste que taille et marges. */
:is(.cm,.forge) button:not(.x,.fermer,.eye,.nu){box-sizing:border-box;cursor:pointer;background:none;border-radius:0;box-shadow:none;
  border:solid transparent;border-width:14px 26px;border-image:url(art/bouton_principal.webp) 34% 20% fill / 14px 26px;padding:2px 0;
  font:400 21px/1.1 'Lilita One',system-ui;color:#3b2604;text-shadow:0 1px 0 #ffe9a0aa;filter:drop-shadow(0 4px 0 rgba(0,0,0,.45))}
:is(.cm,.forge) button.alt:not(.x,.fermer,.eye,.nu){border-image-source:url(art/bouton_secondaire.webp);color:#f3ead8;text-shadow:0 2px 0 rgba(0,0,0,.55)}
:is(.cm,.forge) button:disabled{opacity:.45;cursor:default}
/* RANGÉE d'ardoise des listes (decks, peuples de l'adversaire…) */
.rangee{border:14px solid transparent;border-image:url(art/amis_rangee.webp) 40 fill stretch}
@media (max-width:420px){.cm{padding-top:calc(56px + var(--zone-haut,0px) + var(--zone-camera,0px))}.cm>.box>button.x{top:-50px!important;right:-44px!important}.cm>.box{border-width:30px;padding:30px 0 0}.cm>.box>h2{top:-60px;height:66px;font-size:26px;border-width:0 48px;border-image-width:0 48px}
  .cm>.box>button.x{top:-36px;right:-24px;width:44px;height:44px}}
::-webkit-scrollbar-corner{background:transparent}`;

/** À lancer une fois : style des boutons et sons (survol, appui, clic) pour toutes les fenêtres HTML. */
let cssIn = false;
/** Styles communs des fenêtres HTML (une seule fois) ; utile aussi avant le lancement du jeu (« connexion perdue »). */
export function domCss() {
    if (cssIn) return;
    cssIn = true;
    const st = document.createElement('style');
    st.textContent = BTN_CSS;
    document.head.appendChild(st);
}
export function domButtons(sfx: (name: string) => void) {
    domCss();
    const btn = (e: Event) => {
        const t = (e.target as HTMLElement | null)?.closest?.('button');
        return t && !(t as HTMLButtonElement).disabled ? t : null;
    };
    let over: Element | null = null;
    document.addEventListener(
        'pointerover',
        (e) => {
            const b = btn(e);
            if (b && b !== over && (e as PointerEvent).pointerType === 'mouse') sfx('hover');
            over = b;
        },
        true,
    );
    document.addEventListener(
        'pointerdown',
        (e) => {
            if (btn(e)) sfx('press');
        },
        true,
    );
}
