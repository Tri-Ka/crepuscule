// Journal de bataille : tout ce qui s'est passé depuis le début de la partie, pour comprendre une action.
// Fenêtre du jeu (modal() de ui.ts) qui défile ; les lignes viennent du moteur (setLogger) via PlayScene.step().
//   « §… » : séparateur de tour ; « Toi … » / « Adv. … » : qui agit ; ligne qui commence par deux espaces : conséquence.

import Phaser from 'phaser';
import { L } from '../i18n.ts';
import { FONT_BODY, LAND, modal, type ModalWin, text, W } from './ui.ts';

/** Qui agit, d'après le début de la ligne. */
const ME = /^(Toi|You)\b/,
    FOE = /^(Adv\.|Opp\.)/;

/** Taille du texte des lignes. */
const SIZE = LAND ? 26 : 34;

/**
 * Ouvre le journal, déjà défilé jusqu'aux lignes les plus récentes (en bas).
 *
 * @param s      scène de la partie
 * @param lines  lignes du moteur, dans l'ordre
 */
export function openBattleLog(s: Phaser.Scene, lines: string[]) {
    const m = modal(s, {
        w: LAND ? 1100 : W,
        h: LAND ? 960 : 1700,
        title: L('Journal de bataille', 'Battle log'),
        scroll: true,
        scrollStart: -Infinity, // en bas : le plus récent
    });
    let y = m.body.y + m.pad;
    if (!lines.length) {
        const t = text(s, m.cx, y + 60, L('Rien ne s’est encore passé.', 'Nothing has happened yet.'), SIZE, '#8a8270');
        m.add(t);
        y += 120;
    }
    for (const raw of lines) y = logLine(s, m, raw, y);
    m.setScroll(y);
}

/**
 * Une ligne du journal : séparateur de tour, action (bande verte pour toi, rouge pour l'adversaire, son auteur à
 * gauche), conséquence (en retrait) ou information.
 *
 * @param y  haut de la ligne (coordonnées du contenu)
 * @returns  le haut de la ligne suivante
 */
function logLine(s: Phaser.Scene, m: ModalWin, raw: string, y: number): number {
    const x0 = m.body.x + 10,
        w = m.body.w - 20;
    const body = (x: number, str: string, color: string, style: Phaser.Types.GameObjects.Text.TextStyle = {}) =>
        text(s, x, y + 6, str, SIZE, color, {
            fontFamily: FONT_BODY,
            fontStyle: '700',
            wordWrap: { width: x0 + w - x - 12 },
            ...style,
        })
            .setOrigin(0, 0)
            .setStroke('#000', 0);

    // séparateur de tour : titre doré entre deux filets
    if (raw.startsWith('§')) {
        const t = text(s, m.cx, y + 34, raw.slice(1), LAND ? 30 : 38, '#f0c24b');
        const g = s.add.graphics();
        const half = t.width / 2 + 20;
        g.lineStyle(3, 0x8a6a2a, 1)
            .lineBetween(x0, y + 34, m.cx - half, y + 34)
            .lineBetween(m.cx + half, y + 34, x0 + w, y + 34);
        m.add(g, t);
        return y + 72;
    }
    const t = raw.trim();
    // conséquence : en retrait, après une flèche
    if (/^\s/.test(raw)) {
        const tx = body(x0 + 60, `↳ ${t}`, '#b9b19f');
        m.add(tx);
        return y + tx.height + 10;
    }
    const who = t.match(ME) ?? t.match(FOE);
    if (!who) {
        const tx = body(x0 + 16, t, '#d9cfb8', { fontStyle: 'italic 700' });
        m.add(tx);
        return y + tx.height + 10;
    }
    // action : auteur à gauche (en couleur), texte à sa droite ; fond teinté et bande de couleur
    const mine = ME.test(t);
    const color = mine ? 0x5fc56f : 0xe0574a;
    const author = body(x0 + 22, who[0], mine ? '#8fe39b' : '#ff9a8c', { fontStyle: '900' });
    // colonne de l'auteur : assez large pour le plus long des deux (« Adv. » débordait sur le texte au téléphone)
    const col = Math.max(LAND ? 90 : 116, author.width + 16);
    const tx = body(x0 + 22 + col, t.slice(who[0].length).trim(), '#efe8d8');
    const h = Math.max(author.height, tx.height) + 12;
    const g = s.add.graphics();
    g.fillStyle(color, 0.1).fillRoundedRect(x0, y, w, h, 8).fillStyle(color, 1).fillRect(x0, y, 6, h);
    m.add(g, author, tx);
    return y + h + 6;
}
