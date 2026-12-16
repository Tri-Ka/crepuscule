// Pioches et défausses : piles dessinées, compteur, fenêtre « Défausse » (cartes jouées ou perdues).
// Méthodes de PlayScene (this : la scène), recopiées sur son prototype dans Play.ts.

import * as Phaser from 'phaser';
import { CARD_BY_ID } from '../../../cards/index.ts';
import { costOf } from '../../../engine.ts';
import { L } from '../../../i18n.ts';
import { CardView, RATIO, showPreview } from '../../card.ts';
import { sfx } from '../../audio.ts';
import { jitter } from '../../state.ts';
import { button, fit, H, HOVER, hoverScale, LAND, modal, ms, sparks, text, W } from '../../ui.ts';
import type { PlayScene } from '../Play.ts';
import { type Side, PILE_CW, PILE_MAX, discardAt, D } from './shared.ts';

export const pilesMethods = {
    /** Reprise d'une partie : le tas de défausse montre les dernières cartes de `grave`. */
    rebuildPiles(this: PlayScene) {
        for (const side of [0, 1] as Side[]) {
            const grave = this.g.players[side].grave;
            if (!grave?.length || this.discard[side].length) continue;
            const at = discardAt(side === this.me);
            grave.slice(-PILE_MAX).forEach((id, k) => {
                if (!CARD_BY_ID[id]) return;
                const s = side * 5000 + k * 13;
                const v = new CardView(this, id, PILE_CW, { still: true, noStats: true })
                    .setPosition(at.x + jitter(s + 1) * 26, at.y + jitter(s + 2) * 18)
                    .setAngle(jitter(s + 3) * 60)
                    .setDepth(D.pile + k)
                    .flatten(1);
                this.discard[side].push(v);
            });
        }
    },

    /** Mémoire graphique perdue puis rendue (téléphone en veille, autre application) : les cartes aplaties sont refaites. */
    redrawPiles(this: PlayScene) {
        for (const pile of this.discard) pile.splice(0).forEach((v) => v.destroy());
        if (this.g) this.rebuildPiles();
    },

    /** Tas de défausse fidèle à `grave` : une carte repartie (rendue en main, ranimée) quitte le tas ; compteur à jour. */
    syncPile(this: PlayScene, side: Side) {
        const grave = this.g.players[side].grave;
        const badge = this.graveBadge[side];
        if (badge) {
            (badge.getData('txt') as Phaser.GameObjects.Text).setText(String(grave?.length ?? 0));
            badge.setVisible(!!grave?.length);
        }
        if (!grave) return; // vieille partie (ou serveur) sans défausse : on n'y touche pas
        const pile = this.discard[side];
        const n = (id: string) => grave.reduce((a, x) => a + (x === id ? 1 : 0), 0);
        for (let i = pile.length - 1; i >= 0; i--) {
            const id = pile[i].card.id;
            if (pile.filter((v) => v.card.id === id).length <= n(id)) continue;
            const [v] = pile.splice(i, 1);
            v.meta.leaving = 1;
            this.tweens.add({
                targets: v,
                alpha: 0,
                scale: v.scale * 1.6,
                y: v.y - 60,
                duration: ms(400),
                ease: 'Sine.in',
                onComplete: () => v.destroy(),
            });
            sparks(this, v.x, v.y, 0xd8c8ff, 12, 260);
        }
    },

    graveKey(this: PlayScene) {
        return (
            this.g.players.map((p) => (p.grave ?? []).join(',')).join('|') + `#${this.g.players[this.me].deck.length}`
        );
    },

    refreshGrave(this: PlayScene) {
        const ui = this.graveUi;
        if (ui && ui.key !== this.graveKey()) this.openGrave(ui.side, ui.m.getScroll(), ui.deck);
    },

    /** Ferme la fenêtre de la défausse / pioche ; `instant` : sans animation (elle est aussitôt reconstruite). */
    closeGrave(this: PlayScene, instant = false) {
        const ui = this.graveUi;
        if (!ui) return;
        this.graveUi = null;
        ui.zoom?.();
        ui.off();
        ui.m.close(instant);
    },

    /** Défausse (ou pioche) : la fenêtre commune (ui.modal) — ruban de titre, bascule Moi / Adversaire, grille de cartes
     *  qui défile (découpée net, barre de défilement, glisser, molette), toucher une carte l'agrandit. */
    openGrave(this: PlayScene, side: Side, scroll = 0, deck = false) {
        if (!this.g) return;
        const reopen = !!this.graveUi;
        this.closeGrave(true);
        if (!reopen) sfx('draw');
        const g = this.g;
        const D0 = 1100;
        const PW = LAND ? Math.min(W - 160, 1560) : W - 40,
            PH = LAND ? H - 70 : Math.min(H - 220, 2000);
        const cx = W / 2,
            cy = LAND ? H / 2 + 20 : H / 2 + 30; // le ruban dépasse du bord haut : un peu de place au-dessus
        const nDeck = g.players[this.me].deck.length;
        const m = modal(this, {
            w: PW,
            h: PH - (LAND ? 40 : 20),
            cx,
            cy,
            depth: D0,
            veilAlpha: 0.78,
            scroll: true,
            scrollStart: scroll,
            animate: !reopen,
            title: deck ? L('Ta pioche', 'Your deck') : L('Défausse', 'Discard pile'),
            // pioche : seulement la sienne (celle de l'adversaire reste secrète), triée par coût : l'ordre de pioche ne se voit pas
            subtitle: deck
                ? nDeck > 1
                    ? L(`${nDeck} cartes restantes · ordre secret`, `${nDeck} cards left · order hidden`)
                    : nDeck === 1
                      ? L('1 carte restante', '1 card left')
                      : L('Plus aucune carte', 'No cards left')
                : undefined,
            headerH: deck ? 0 : 120,
            footer: deck
                ? L('Touche une carte pour l’agrandir · triées par coût', 'Tap a card to enlarge it · sorted by cost')
                : L(
                      'Touche une carte pour l’agrandir · la plus récente d’abord',
                      'Tap a card to enlarge it · most recent first',
                  ),
            escape: () => {
                if (this.graveUi?.zoom) {
                    closeZoom();
                    return true;
                }
                return false;
            },
            onClose: () => {
                if (this.graveUi?.m === m) {
                    this.graveUi.zoom?.();
                    this.graveUi.off();
                    this.graveUi = null;
                }
            },
        });
        // bascule Moi / Adversaire (le camp affiché est le bouton doré)
        if (!deck) {
            const tw = Math.min(400, (PW - 120) / 2),
                ty = m.headY + 56;
            for (const [i, s] of [
                [0, this.me],
                [1, (1 - this.me) as Side],
            ] as const) {
                const n = (g.players[s].grave ?? []).length;
                const lbl = s === this.me ? L(`Moi · ${n}`, `You · ${n}`) : L(`Adversaire · ${n}`, `Opponent · ${n}`);
                m.track(
                    button(
                        this,
                        cx + (i === 0 ? -1 : 1) * (tw / 2 + 12),
                        ty,
                        tw,
                        lbl,
                        () => {
                            if (s !== side) {
                                sfx('card');
                                this.time.delayedCall(0, () => this.openGrave(s));
                            }
                        },
                        s === side,
                        92,
                    ).setDepth(D0 + 4),
                );
            }
        }
        // grille
        const ids = deck
            ? g.players[this.me].deck
                  .filter((id) => CARD_BY_ID[id])
                  .slice()
                  .sort((a, b) => costOf(g, a) - costOf(g, b) || CARD_BY_ID[a].name.localeCompare(CARD_BY_ID[b].name))
            : (g.players[side].grave ?? [])
                  .filter((id) => CARD_BY_ID[id])
                  .slice()
                  .reverse();
        const view = m.body;
        const gap = LAND ? 30 : 28,
            cw = LAND ? 210 : Math.min(290, (view.w - 30 - gap * 2) / 3); // marge : badges qui débordent
        const ch = cw * RATIO;
        const cols = Math.max(1, Math.floor((view.w + gap) / (cw + gap)));
        const stepX = cw + gap,
            stepY = ch + gap + 8;
        const rows = Math.ceil(ids.length / cols);
        ids.forEach((id, i) => {
            const col = i % cols,
                row = Math.floor(i / cols),
                inRow = Math.min(cols, ids.length - row * cols);
            const px = view.x + view.w / 2 + (col - (inRow - 1) / 2) * stepX,
                py = view.y + m.pad + ch / 2 + row * stepY;
            const v = new CardView(this, id, cw, { still: true })
                .setPosition(px, py)
                .setInteractive({ useHandCursor: true });
            hoverScale(v, { k: HOVER.icon });
            v.on('pointerup', () => {
                if (!m.moved() && this.graveUi && !this.graveUi.zoom) zoom(id);
            });
            if (!reopen) {
                v.setScale(0.9);
                this.tweens.add({
                    targets: v,
                    scale: 1,
                    duration: ms(220),
                    delay: Math.min(i, 12) * 25,
                    ease: 'Back.out',
                });
            }
            m.add(v);
        });
        if (!ids.length) {
            const empty = text(
                this,
                cx,
                view.y + view.h * 0.35,
                deck
                    ? L('Ta pioche est vide.', 'Your deck is empty.')
                    : side === this.me
                      ? L('Aucune carte dans ta défausse pour l’instant.', 'No cards in your discard pile yet.')
                      : L(
                            'Aucune carte dans la défausse adverse pour l’instant.',
                            'No cards in your opponent’s discard pile yet.',
                        ),
                36,
                '#b3ab98',
                { align: 'center' },
            ).setDepth(D0 + 3);
            fit(empty, view.w - 60, 140, 36, 20);
            m.track(empty);
        }
        m.setScroll(view.y + m.pad + rows * stepY - gap - 8);
        // carte agrandie (fiche de la carte, comme l'appui long) ; toucher à côté ou Échap la referme
        let zoneClose: Phaser.GameObjects.Zone | null = null;
        const closeZoom = () => {
            const ui = this.graveUi;
            ui?.zoom?.();
            if (ui) ui.zoom = null;
            zoneClose?.destroy();
            zoneClose = null;
            m.hide(false);
        };
        const zoom = (id: string) => {
            if (!this.graveUi) return;
            sfx('card');
            this.graveUi.zoom = showPreview(this, id, 1200);
            m.hide(true); // la grille découpée se dessine par-dessus tout : cachée pendant la fiche agrandie
            zoneClose = this.add.zone(0, 0, W, H).setOrigin(0, 0).setDepth(1199).setInteractive();
            zoneClose.on('pointerup', closeZoom);
        };
        this.graveUi = {
            m,
            side,
            key: this.graveKey(),
            zoom: null,
            off: () => {
                zoneClose?.destroy();
                zoneClose = null;
            },
            deck,
        };
    },
};
