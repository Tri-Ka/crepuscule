// Partie en ligne : arrivée dans la salle, boucle d'attente des coups adverses, envoi des miens, horloge du tour.
// Méthodes de PlayScene (this : la scène), recopiées sur son prototype dans Play.ts.

import { applyAction, mulligan, setLogger } from '../../../engine.ts';
import { L } from '../../../i18n.ts';
import type { Action, Faction, GameState } from '../../../types.ts';
import { sfx } from '../../audio.ts';
import { call } from '../../account.ts';
import { dialogue } from '../../dialogue.ts';
import { state } from '../../state.ts';
import { H, LAND, ms, text, W, wait } from '../../ui.ts';
import type { PlayScene } from '../Play.ts';
import { type Side, D } from './shared.ts';

export const onlineMethods = {
    /** Partie en ligne : état initial + coups déjà joués, reçus du serveur ; puis attente des coups adverses. */
    async startOnline(this: PlayScene, code: string) {
        let r = await call(`room/state?code=${code}&v=0`).catch(() => null);
        // main de départ en ligne : choix des cartes à remplacer, puis attente de l'adversaire
        if (r?.ok && r.data.status === 'mulligan') {
            if (!r.data.mullDone) {
                const idx = await new Promise<number[]>((res) =>
                    this.showMulligan(() => undefined, { hand: r!.data.hand as string[], send: res }),
                );
                await call(`room/mulligan?code=${code}`, 'POST', { idx }).catch(() => null);
            }
            const wt = text(
                this,
                W / 2,
                H / 2,
                L('En attente de l’adversaire…', 'Waiting for your opponent…'),
                48,
                '#f0c24b',
            ).setDepth(1200);
            this.tweens.add({ targets: wt, alpha: 0.5, duration: 700, yoyo: true, repeat: -1 });
            while (r?.ok && r.data.status === 'mulligan' && this.scene.isActive())
                r = await call(`room/state?code=${code}&v=0`).catch(() => null);
            wt.destroy();
            if (!this.scene.isActive()) return;
        }
        if (!r?.ok || !r.data.start) {
            this.scene.start('menu');
            return;
        }
        const d = r.data as unknown as {
            seat: 0 | 1;
            version: number;
            start: GameState;
            actions: { seat: number; action: Action }[];
            players: { pseudo: string; faction: Faction; seat: number }[];
        };
        this.g = d.start;
        this.me = d.seat;
        const opp = d.players.find((p) => p.seat !== d.seat)!;
        this.oppFaction = opp.faction;
        for (const a of d.actions) {
            setLogger(null);
            applyAction(this.g, a.action as Action);
        }
        this.online = { code, seat: d.seat, version: 1 + d.actions.length, opp: opp.pseudo };
        this.syncClock(r.data.turnLeft);
        this.log = [
            L(`Partie en ligne contre ${opp.pseudo}.`, `Online game vs. ${opp.pseudo}.`),
            this.me === 0
                ? L('Tu commences.', 'You go first.')
                : L(`${opp.pseudo} commence.`, `${opp.pseudo} goes first.`),
        ];
        this.persist();
        this.begin(
            this.g.active === this.me
                ? L('À toi de jouer !', 'Your turn!')
                : L(`Tour de ${opp.pseudo}`, `${opp.pseudo}’s turn`),
        );
        if (!d.actions.length) {
            const lines = this.barkLines('start');
            if (lines.length) dialogue(this, lines, () => undefined);
        } // court échange entre les deux héros
    },

    /** Attente des coups de l'adversaire en ligne (requête longue), joués avec les mêmes animations que le bot. */
    async onlineLoop(this: PlayScene) {
        const g = this.g,
            on = this.online!;
        while (this.game0() === g && this.scene.isActive() && g.winner === null) {
            const r = await call(`room/state?code=${on.code}&v=${on.version}&e=${Math.max(0, this.emoteSeen)}`).catch(
                () => null,
            );
            if (this.game0() !== g || !this.scene.isActive()) return;
            if (!r?.ok) {
                await wait(this, 2000);
                continue;
            }
            this.takeEmotes((r.data.emotes ?? []) as { seat: number; id: string; n: number }[]);
            // coup n° k de la réponse = version from + k + 1 ; déjà vu (version ≤ la mienne) : ignoré
            const acts = (r.data.actions ?? []) as { seat: number; action: Action | { type: 'concede' } }[];
            const from = Number(r.data.from ?? on.version);
            for (let k = 0; k < acts.length; k++) {
                const ver = from + k + 1,
                    a = acts[k];
                if (ver <= on.version) continue;
                if (a.action.type === 'concede') {
                    g.winner = (1 - a.seat) as Side;
                    g.endReason = a.seat === this.me ? 'abandon' : `${on.opp} abandonne`;
                    on.version = ver;
                    this.persist();
                    this.gameOver();
                    return;
                }
                // mon coup : déjà joué ici (sauf fin de tour jouée d'office par le serveur, temps écoulé)
                if (a.seat === this.me && !(a as { timeout?: boolean }).timeout) {
                    on.version = Math.max(on.version, ver);
                    continue;
                }
                if ((a as { timeout?: boolean }).timeout)
                    this.log.push(
                        a.seat === this.me
                            ? L('Temps écoulé : ton tour est fini.', 'Time’s up: your turn is over.')
                            : L(`Temps écoulé pour ${on.opp}.`, `Time’s up for ${on.opp}.`),
                    );
                while (this.busy || Date.now() < Math.max(this.cycleUntil, this.botHoldUntil)) await wait(this, 100);
                if (ver <= on.version) continue;
                this.busy = true;
                await this.perform(a.action as Action, true);
                on.version = ver;
                this.persist();
                this.busy = false;
            }
            this.syncClock(r.data.turnLeft);
        }
    },

    /** Temps restant envoyé par le serveur (ms) : recale l'horloge du tour. */
    syncClock(this: PlayScene, left: unknown) {
        if (typeof left !== 'number' || !this.g || this.g.winner !== null) return;
        this.turnEndsAt = Date.now() + left;
        this.clockSide = this.g.active;
    },

    /** Anneau du temps de tour autour du portrait du joueur actif (en ligne) : doré, puis orange, puis rouge ;
     *  sablier en badge (rouge et tremblant à la fin), secondes affichées et tic-tac les 10 dernières secondes. */
    tickClock(this: PlayScene) {
        const g = this.g;
        // contre l'ordinateur : pas de chrono (personne n'attend), seulement en ligne
        if (this.tuto || !this.online || !g || g.winner !== null || !this.avatarAt.length) {
            this.clockUi?.ring.clear();
            this.clockUi?.glass.setVisible(false);
            this.clockUi?.secs.setVisible(false);
            return;
        }
        if (this.clockSide !== g.active) {
            this.clockSide = g.active;
            this.turnEndsAt = Date.now() + 60_000;
        } // tour changé ici : 60 s, recalé au prochain message du serveur
        if (!this.clockUi) {
            this.clockUi = {
                ring: this.add.graphics().setDepth(D.bar + 1.5),
                glass: this.add.image(0, 0, 'i_sablier').setDepth(D.bar + 5),
                secs: text(this, 0, 0, '', 30, '#ffffff', { stroke: '#1a0a00', strokeThickness: 6 }).setDepth(
                    D.bar + 6,
                ),
                lastTick: -1,
            };
        }
        const ui = this.clockUi,
            a = this.avatarAt[g.active];
        const left = Math.max(0, this.turnEndsAt - Date.now()),
            f = Math.min(1, left / 60_000),
            s = Math.ceil(left / 1000);
        const col = s > 20 ? 0xf0c24b : s > 10 ? 0xff9a3c : 0xff4a3a;
        const R = a.r + 9,
            th = LAND ? 9 : 11;
        ui.ring.clear();
        ui.ring
            .lineStyle(th + 4, 0x0b0d14, 0.85)
            .beginPath()
            .arc(a.x, a.y, R, 0, Math.PI * 2)
            .strokePath();
        ui.ring
            .lineStyle(th, col, 1)
            .beginPath()
            .arc(a.x, a.y, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f, false)
            .strokePath();
        // sablier : ordinateur, à droite du cœur, secondes à côté ; téléphone, en badge sur le portrait, secondes dessous
        const gs = LAND ? 84 : a.r * 0.95,
            urgent = s <= 10;
        ui.glass
            .setTexture(urgent ? 'i_sablier_rouge' : 'i_sablier')
            .setDisplaySize(gs, gs)
            .setVisible(true)
            .setPosition(a.gx + (urgent ? Math.sin(Date.now() / 40) * 2 : 0), a.gy)
            .setAngle(urgent ? Math.sin(Date.now() / 60) * 8 : 0);
        ui.secs
            .setFontSize(LAND ? 40 : 30)
            .setText(String(s))
            .setColor(urgent ? '#ff8a7a' : '#ffffff')
            .setVisible(LAND || s <= 20)
            .setOrigin(LAND ? 0 : 0.5, 0.5)
            .setPosition(LAND ? a.gx + gs * 0.5 + 8 : a.gx, LAND ? a.gy : a.gy + gs * 0.55);
        if (urgent && s !== ui.lastTick && s > 0) {
            ui.lastTick = s;
            if (g.active === this.me) {
                sfx('click');
                this.tweens.add({ targets: ui.secs, scale: { from: 1.5, to: 1 }, duration: 250 });
            }
        }
    },

    /** Coup en ligne : envoyé au serveur (qui le vérifie), puis joué ici. Refusé : on resynchronise la partie. */
    async runOnline(this: PlayScene, a: Action, dragged: boolean) {
        const on = this.online!;
        if (this.g.active !== this.me) return;
        this.busy = true;
        const r = await call(`room/act?code=${on.code}`, 'POST', { action: a, v: on.version }).catch(() => null);
        if (!r?.ok) {
            this.busy = false;
            this.scene.restart({ code: on.code });
            return;
        }
        on.version = Math.max(on.version, Number(r.data.version));
        await this.perform(a, false, dragged);
        this.persist();
        this.busy = false;
    },
};
