// Trophées et classement (parties en ligne) : paliers de rang, valeur « déjà vue » pour animer le compteur de
// l'accueil, et fenêtre « Classement » (top 100, ta place, progression vers le palier suivant).
import { account, call } from './account.ts';
import Phaser from 'phaser';
import { openPlayerProfile } from './profile-link.ts';
import { L, P } from '../i18n.ts';
import { button, fitLine, FONT_BODY, LAND, modal, type ModalWin, text, topScene, W } from './ui.ts';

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

/** Réponse du serveur pour le classement. */
interface Ranking {
    top: { pseudo: string; trophies: number }[];
    me: { trophies: number; rank: number | null; best: number };
    total: number;
}

/** Hauteur d'une rangée de joueur / de ligue. */
const ROW = LAND ? 84 : 110,
    LEAGUE = LAND ? 120 : 150;

/** Fenêtre « Classement » (fenêtre du jeu) : ton rang en tête, puis les onglets Joueurs (top 100) et Ligues. */
let open: ModalWin | null = null;
export async function openRanking(startTab: 'joueurs' | 'ligues' = 'joueurs') {
    if (open && !open.closed) return;
    const s = topScene();
    const headH = LAND ? 330 : 430;
    const m = modal(s, {
        w: LAND ? 1100 : W,
        h: LAND ? 980 : 1700,
        title: L('Classement', 'Leaderboard'),
        headerH: headH,
        scroll: true,
        footer: L(
            'En ligne : +30 par victoire, −8 par défaite · Ordinateur : +5 et −1',
            'Online: +30 per win, −8 per loss · Computer: +5 and −1',
        ),
    });
    open = m;
    const wait = text(s, m.cx, m.body.y + 80, L('Chargement…', 'Loading…'), LAND ? 30 : 38, '#9a927f');
    m.add(wait);
    const r = await call('ranking').catch(() => null);
    if (m.closed) return;
    if (!r?.ok) {
        wait.setText(
            L('Classement indisponible (serveur injoignable).', 'Leaderboard unavailable (can’t reach the server).'),
        );
        return;
    }
    wait.destroy();
    const data: Ranking = {
        top: (r.data.top as Ranking['top']) ?? [],
        me: r.data.me as Ranking['me'],
        total: Number(r.data.total),
    };
    account.trophies = data.me.trophies;
    myRank(s, m, data, headH);
    let tab = startTab;
    let tabs: Phaser.GameObjects.Container[] = [];
    // onglets : l'onglet choisi en bouton d'or, l'autre en fer (refaits à chaque changement)
    const drawTabs = () => {
        tabs.forEach((b) => b.destroy());
        const y = m.headY + headH - (LAND ? 50 : 66),
            w = Math.min(LAND ? 320 : 420, (m.body.w - 20) / 2);
        tabs = (['joueurs', 'ligues'] as const).map((id, i) => {
            const label = id === 'joueurs' ? L('Joueurs', 'Players') : L('Ligues', 'Leagues');
            const x = m.cx + (i === 0 ? -1 : 1) * (w / 2 + 10);
            const b = button(s, x, y, w, label, () => show(id), id === tab, LAND ? 84 : 112).setDepth(m.depth + 4);
            m.objs.push(b); // fermé avec la fenêtre (sans rejouer l'animation d'entrée)
            return b;
        });
    };
    const show = (id: 'joueurs' | 'ligues') => {
        if (id === tab) return;
        tab = id;
        drawTabs();
        m.content.removeAll(true);
        m.setScroll(id === 'joueurs' ? players(s, m, data) : leagues(s, m, data));
    };
    drawTabs();
    m.setScroll(tab === 'joueurs' ? players(s, m, data) : leagues(s, m, data));
}

/**
 * En-tête : ton emblème de ligue, ton nom de ligue, tes trophées, ta place, et la barre vers la ligue suivante.
 */
function myRank(s: Phaser.Scene, m: ModalWin, d: Ranking, headH: number) {
    const t = tierOf(d.me.trophies),
        nx = nextTier(d.me.trophies);
    const D = m.depth + 4;
    const em = LAND ? 150 : 190;
    const x0 = m.body.x + 10;
    const cy = m.headY + (headH - (LAND ? 110 : 140)) / 2 + 10;
    m.track(
        s.add
            .image(x0 + em / 2, cy, `rang_${t.id}`)
            .setDisplaySize(em, em)
            .setDepth(D),
    );
    const tx = x0 + em + 26,
        tw = m.body.x + m.body.w - 10 - tx;
    // positions calculées ici, jamais lues sur un objet déjà suivi (son animation d'entrée l'a déplacé)
    const ny = cy - em * 0.32;
    const name = m.track(
        text(s, tx, ny, t.name, LAND ? 44 : 56, t.color)
            .setOrigin(0, 0.5)
            .setDepth(D),
    );
    // trophées à droite du nom : icône puis nombre
    const icon = LAND ? 40 : 50;
    const ix = tx + name.width + 24 + icon / 2;
    m.track(s.add.image(ix, ny, 'i_trophee').setDisplaySize(icon, icon).setDepth(D));
    m.track(
        text(s, ix + icon / 2 + 8, ny, String(d.me.trophies), LAND ? 36 : 46, '#ffe08a')
            .setOrigin(0, 0.5)
            .setDepth(D),
    );
    const pos = d.me.rank
        ? L(
              `${d.me.rank}${d.me.rank === 1 ? 'er' : 'e'} sur ${d.total} joueurs classés`,
              `#${d.me.rank} of ${d.total} ranked players`,
          )
        : L('Pas encore classé : gagne une partie', 'Not ranked yet: win a game');
    const line = m.track(
        text(s, tx, cy + 2, `${pos} · ${L('record', 'best')} ${d.me.best}`, LAND ? 24 : 30, '#b3ab98', {
            fontFamily: FONT_BODY,
            fontStyle: '800',
        })
            .setOrigin(0, 0.5)
            .setStroke('#000', 0)
            .setDepth(D),
    );
    fitLine(line, tw, LAND ? 24 : 30, 14);
    // barre de progression vers la ligue suivante
    const pct = nx ? (d.me.trophies - t.min) / (nx.min - t.min) : 1;
    const by = cy + em * 0.3,
        bh = LAND ? 16 : 20;
    const g = m.track(s.add.graphics().setDepth(D));
    g.fillStyle(0x0b0d14, 1).fillRoundedRect(tx, by - bh / 2, tw, bh, bh / 2);
    g.fillStyle(0xf0c24b, 1).fillRoundedRect(tx, by - bh / 2, Math.max(bh, tw * pct), bh, bh / 2);
    g.lineStyle(2, 0x4a3a22, 1).strokeRoundedRect(tx, by - bh / 2, tw, bh, bh / 2);
    const next = m.track(
        text(
            s,
            tx,
            by + bh / 2 + (LAND ? 18 : 24),
            nx
                ? L(
                      `Encore ${nx.min - d.me.trophies} trophées pour ${nx.name}`,
                      `${nx.min - d.me.trophies} more ${P(nx.min - d.me.trophies, '', '', 'trophy', 'trophies')} to reach ${nx.name}`,
                  )
                : L('Ligue la plus haute atteinte', 'Top league reached'),
            LAND ? 22 : 28,
            '#9a927f',
            { fontFamily: FONT_BODY, fontStyle: '800' },
        )
            .setOrigin(0, 0.5)
            .setStroke('#000', 0)
            .setDepth(D),
    );
    fitLine(next, tw, LAND ? 22 : 28, 14);
}

/**
 * Onglet Joueurs : le top 100 ; toucher un joueur ouvre son profil.
 *
 * @returns  le bas du contenu
 */
function players(s: Phaser.Scene, m: ModalWin, d: Ranking): number {
    let y = m.body.y + m.pad;
    if (!d.top.length) {
        m.add(
            text(
                s,
                m.cx,
                y + 50,
                L('Personne n’est encore classé.', 'Nobody is ranked yet.'),
                LAND ? 28 : 36,
                '#9a927f',
            ),
        );
        return y + 110;
    }
    const x0 = m.body.x + 10,
        w = m.body.w - 20;
    const RANK_COLORS = ['#ffd700', '#d8dde6', '#d98a4e'];
    d.top.forEach((p, i) => {
        const cy = y + ROW / 2;
        const me = p.pseudo === account.pseudo;
        const g = s.add.graphics();
        if (me) g.fillStyle(0x3a2c12, 1).fillRoundedRect(x0, y + 3, w, ROW - 6, 14);
        else g.lineStyle(2, 0x2a2418, 1).lineBetween(x0, y + ROW, x0 + w, y + ROW);
        const n = text(
            s,
            x0 + (LAND ? 56 : 72),
            cy,
            String(i + 1),
            LAND ? 32 : 40,
            RANK_COLORS[i] ?? '#b3ab98',
        ).setOrigin(1, 0.5);
        const em = ROW * 0.62;
        const emb = s.add.image(x0 + (LAND ? 104 : 130), cy, `rang_${tierOf(p.trophies).id}`).setDisplaySize(em, em);
        const vx = x0 + w - 14;
        const v = text(s, vx, cy, String(p.trophies), LAND ? 32 : 40, '#ffe08a').setOrigin(1, 0.5);
        const ic = s.add
            .image(v.x - v.width - (LAND ? 22 : 28), cy, 'i_trophee')
            .setDisplaySize(LAND ? 34 : 44, LAND ? 34 : 44);
        const nx = emb.x + em / 2 + 18;
        const name = text(s, nx, cy, p.pseudo, LAND ? 30 : 38, '#f3ead8').setOrigin(0, 0.5);
        fitLine(name, ic.x - (LAND ? 22 : 28) - nx - 10, LAND ? 30 : 38, 16);
        const hit = s.add.zone(x0 + w / 2, cy, w, ROW).setInteractive({ useHandCursor: true });
        hit.on('pointerup', () => {
            if (m.moved()) return;
            m.close();
            openPlayerProfile(p.pseudo);
        });
        m.add(g, n, emb, ic, v, name, hit);
        y += ROW;
    });
    return y;
}

/**
 * Onglet Ligues : les six paliers, du plus haut au plus bas ; le tien encadré d'or, ceux pas encore atteints estompés.
 *
 * @returns  le bas du contenu
 */
function leagues(s: Phaser.Scene, m: ModalWin, d: Ranking): number {
    let y = m.body.y + m.pad;
    const x0 = m.body.x + 10,
        w = m.body.w - 20;
    const mine = tierOf(d.me.trophies);
    for (const t of [...TIERS].reverse()) {
        const cur = t.id === mine.id,
            got = d.me.trophies >= t.min,
            nb = d.top.filter((p) => tierOf(p.trophies).id === t.id).length;
        const h = LEAGUE - 12,
            cy = y + h / 2;
        const g = s.add.graphics();
        g.fillStyle(cur ? 0x3a2c12 : 0x1a1f2c, 1)
            .fillRoundedRect(x0, y, w, h, 18)
            .lineStyle(cur ? 4 : 2, cur ? 0xf0c24b : 0x2a2418, 1)
            .strokeRoundedRect(x0, y, w, h, 18);
        const em = h * 0.78;
        const emb = s.add
            .image(x0 + 20 + em / 2, cy, `rang_${t.id}`)
            .setDisplaySize(em, em)
            .setAlpha(got ? 1 : 0.4);
        const tx = emb.x + em / 2 + 20;
        const name = text(s, tx, cy - h * 0.16, t.name, LAND ? 36 : 46, t.color)
            .setOrigin(0, 0.5)
            .setAlpha(got ? 1 : 0.6);
        const sub = `${nb} ${P(nb, 'joueur', 'joueurs', 'player', 'players')}${got ? '' : ` · ${L('encore', 'needs')} ${t.min - d.me.trophies}`}`;
        const st = text(s, tx, cy + h * 0.2, sub, LAND ? 22 : 28, '#9a927f', {
            fontFamily: FONT_BODY,
            fontStyle: '800',
        })
            .setOrigin(0, 0.5)
            .setStroke('#000', 0);
        const v = text(s, x0 + w - 20, cy, `${t.min}${t.min ? '+' : ''}`, LAND ? 32 : 40, '#ffe08a').setOrigin(1, 0.5);
        const ic = s.add
            .image(v.x - v.width - (LAND ? 24 : 30), cy, 'i_trophee')
            .setDisplaySize(LAND ? 36 : 46, LAND ? 36 : 46);
        m.add(g, emb, name, st, ic, v);
        if (cur) {
            const here = text(
                s,
                name.x + name.width + 18,
                name.y,
                L('Tu es ici', 'You are here'),
                LAND ? 20 : 26,
                '#3b2604',
                {
                    fontFamily: FONT_BODY,
                    fontStyle: '900',
                    backgroundColor: '#f0c24b',
                    padding: { x: 10, y: 4 },
                },
            )
                .setOrigin(0, 0.5)
                .setStroke('#000', 0);
            m.add(here);
        }
        y += LEAGUE;
    }
    return y;
}
