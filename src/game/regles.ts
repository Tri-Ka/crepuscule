// Page de règles illustrée (dist/regles.html) ouverte par-dessus le jeu, dans une fenêtre intégrée.
import { EN, L } from '../i18n.ts';
import { shield } from './ui-dom.ts';

/** Ouvre les règles par-dessus le jeu (sans quitter ni recharger) ; la page reste aussi accessible seule à /regles. */
export function openRules() {
    if (document.getElementById('regles')) return;
    const wrap = document.createElement('div');
    wrap.id = 'regles';
    Object.assign(wrap.style, { position: 'fixed', inset: '0', zIndex: '30', background: '#0b0d14' });
    shield(wrap);
    const frame = document.createElement('iframe');
    const v = (globalThis as { CREP_V?: string }).CREP_V;
    const page = EN ? 'regles-en.html' : 'regles.html';
    frame.src = v ? `${page}?v=${v}` : page; // jamais une ancienne version en cache
    frame.title = L('Règles du jeu', 'Game rules');
    Object.assign(frame.style, { width: '100%', height: '100%', border: '0', display: 'block' });
    wrap.appendChild(frame);
    document.body.appendChild(wrap);
    const close = () => {
        wrap.remove();
        window.removeEventListener('message', onMsg);
        window.removeEventListener('keydown', onKey);
    };
    const onMsg = (e: MessageEvent) => {
        if (e.data === 'fermer-regles') close();
    };
    const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') close();
    };
    window.addEventListener('message', onMsg);
    window.addEventListener('keydown', onKey);
}
