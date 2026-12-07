// Partie en ligne : arrivée dans la salle, boucle d'attente des coups adverses, envoi des miens, horloge du tour.
// Sert aussi aux parties contre l'ordinateur d'un compte en ligne (online.bot) : le serveur le fait jouer.
// Méthodes de PlayScene (this : la scène), recopiées sur son prototype dans Play.ts.

import { isDay, mulligan } from '../../../engine.ts';
import { applyReveal, type Reveal } from '../../../hidden.ts';
import { L } from '../../../i18n.ts';
import type { Action, Faction, GameState } from '../../../types.ts';
import { sfx } from '../../audio.ts';
import { call } from '../../account.ts';
import { dialogue } from '../../dialogue.ts';
import { state } from '../../state.ts';
import { banner, H, LAND, ms, text, W, wait } from '../../ui.ts';
import type { PlayScene, ServerReward } from '../Play.ts';
import { type Side, D } from './shared.ts';

/** Numéro de la dernière émote du salon (0 s'il n'y en a pas) : le serveur n'attend que s'il n'y a rien de plus récent. */
function lastEmote(data: Record<string, unknown>): number {
    const emotes = (data.emotes ?? []) as { n: number }[];

    return emotes.reduce((last, emote) => Math.max(last, emote.n), 0);
}

export const onlineMethods = {
    /** Partie en ligne : état initial + coups déjà joués, reçus du serveur ; puis attente des coups adverses. */
    async startOnline(this: PlayScene, code: string) {
        let r = await call(`room/state?code=${code}&v=0`).catch(() => null);
        const bot = !!r?.data?.bot;
        let barsBuilt = false; // contre l'ordinateur : plateau déjà affiché derrière le récit d'avant-combat
        // main de départ en ligne : choix des cartes à remplacer, puis attente de l'adversaire
        if (r?.ok && r.data.status === 'mulligan') {
            if (!r.data.mullDone) {
                // contre l'ordinateur : le récit ou l'échange d'avant-combat, puis la main
                if (bot) {
                    this.g = r.data.preview as GameState;
                    this.me = r.data.seat as Side;
                    this.oppFaction = this.g.players[1 - this.me].faction;
                    this.buildBars();
                    barsBuilt = true;
                    await new Promise<void>((done) => this.playIntro(done));
                }
                const idx = await new Promise<number[]>((res) =>
                    this.showMulligan(() => undefined, { hand: r!.data.hand as string[], send: res }),
                );
                await call(`room/mulligan?code=${code}`, 'POST', { idx }).catch(() => null);
            }
            // contre l'ordinateur, sa main est déjà choisie : la partie commence tout de suite
            if (bot) r = await call(`room/state?code=${code}&v=0`).catch(() => null);
            else r = await this.waitForOpponentHand(code, r);
            if (!this.scene.isActive()) return;
        }
        if (!r?.ok || !r.data.state) {
            this.scene.start('menu');
            return;
        }
        // la partie telle qu'elle est maintenant, sans les cartes cachées (main et pioche adverses)
        const d = r.data as unknown as {
            seat: 0 | 1;
            version: number;
            state: GameState;
            players: { pseudo: string; faction: Faction; seat: number }[];
        };
        this.g = d.state;
        this.me = d.seat;
        const opp = d.players.find((p) => p.seat !== d.seat)!;
        this.oppFaction = opp.faction;
        const resumed = d.version > 1; // des coups ont déjà été joués : partie reprise
        this.online = { code, seat: d.seat, version: d.version, opp: opp.pseudo, bot };
        this.takeServerReward(r.data);
        if (bot) {
            this.startedVsBot(resumed, barsBuilt);
            return;
        }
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
        if (!resumed) {
            const lines = this.barkLines('start');
            if (lines.length) dialogue(this, lines, () => undefined);
        } // court échange entre les deux héros
    },

    /** En ligne : attend que l'adversaire ait choisi sa main de départ. */
    async waitForOpponentHand(this: PlayScene, code: string, r: Awaited<ReturnType<typeof call>> | null) {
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
            // attente longue : le serveur répond dès que l'adversaire a choisi (ou que le temps est écoulé)
            r = await call(`room/state?code=${code}&v=0&e=${lastEmote(r.data)}`).catch(() => null);
        wt.destroy();
        return r;
    },

    /** Partie contre l'ordinateur prête (ou reprise) : même début que hors ligne. */
    startedVsBot(this: PlayScene, resumed: boolean, barsBuilt: boolean) {
        this.log = [this.firstLogLine()];
        this.persist();
        if (!barsBuilt) this.buildBars();
        void this.refresh().then(() => {
            banner(
                this,
                resumed
                    ? `${isDay(this.g) ? L('Jour', 'Day') : L('Nuit', 'Night')} · ${L('Partie reprise', 'Game resumed')}`
                    : L(
                          `Jour · ${this.me === 0 ? 'Tu commences !' : "L'adversaire commence"}`,
                          `Day · ${this.me === 0 ? 'You go first!' : 'Opponent goes first'}`,
                      ),
                isDay(this.g) ? 'i_jour' : 'i_nuit',
            );
            this.busy = false;
            if (this.g.winner !== null) this.gameOver();
            else void this.onlineLoop();
        });
    },

    /** Partie arbitrée par le serveur : la récompense qu'il a payée arrive avec le dernier coup (ou l'abandon). */
    takeServerReward(this: PlayScene, data: Record<string, unknown> | null | undefined) {
        if (data?.reward) this.serverReward = data.reward as ServerReward;
    },

    /** Attente des coups de l'adversaire en ligne (requête longue), joués avec les mêmes animations que le bot. */
    async onlineLoop(this: PlayScene) {
        const g = this.g,
            on = this.online!;
        let lastSeat: number = g.active; // contre l'ordinateur : une pause de plus au 1er coup de son tour
        while (this.game0() === g && this.scene.isActive() && g.winner === null) {
            const r = await call(`room/state?code=${on.code}&v=${on.version}&e=${Math.max(0, this.emoteSeen)}`).catch(
                () => null,
            );
            if (this.game0() !== g || !this.scene.isActive()) return;
            if (!r?.ok) {
                await wait(this, 2000);
                continue;
            }
            this.takeServerReward(r.data);
            this.takeEmotes((r.data.emotes ?? []) as { seat: number; id: string; n: number }[]);
            // coup n° k de la réponse = version from + k + 1 ; déjà vu (version ≤ la mienne) : ignoré
            const acts = (r.data.actions ?? []) as {
                seat: number;
                action: Action | { type: 'concede' };
                timeout?: boolean;
                reveal?: Reveal;
            }[];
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
                if (on.bot) await this.botPause(a.action as Action, lastSeat !== a.seat);
                lastSeat = a.seat;
                if (this.game0() !== g || !this.scene.isActive()) return;
                if (ver <= on.version) continue;
                this.busy = true;
                applyReveal(g, this.me, a.reveal); // la carte jouée par l'adversaire, celles que je pioche
                await this.perform(a.action as Action, true);
                on.version = ver;
                this.persist();
                this.busy = false;
            }
            // tous les coups de la réponse sont joués ici : on se recale sur la vue du serveur, qui fait foi
            if (!this.busy && on.version === Number(r.data.version)) this.syncWithServer(r.data.state as GameState);
            this.syncClock(r.data.turnLeft);
        }
    },

    /**
     * Recale la partie sur la vue envoyée par le serveur (même objet, contenu remplacé) : ce que le jeu ne pouvait pas
     * savoir en rejouant un coup (carte tirée de la pioche adverse…) est corrigé. Redessine si quelque chose change.
     */
    syncWithServer(this: PlayScene, view: GameState | undefined) {
        if (!view || this.g.winner !== null) return;
        if (JSON.stringify(view) === JSON.stringify(this.g)) return;
        Object.assign(this.g, view);
        void this.refresh();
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
        if (this.tuto || !this.vsHuman() || !g || g.winner !== null || !this.avatarAt.length) {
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
        this.takeServerReward(r.data);
        applyReveal(this.g, this.me, r.data.reveal as Reveal | undefined); // les cartes que ce coup me fait piocher
        await this.perform(a, false, dragged);
        this.persist();
        this.busy = false;
    },
};
