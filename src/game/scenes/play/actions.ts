// Déroulement : chaque action passe par le moteur puis est animée (pose, attaque, pouvoir, défausse, morts) ; tour de l'ordinateur.
// Méthodes de PlayScene (this : la scène), recopiées sur son prototype dans Play.ts.

import { storyChapter } from '../../faction-stories.ts';
import * as Phaser from 'phaser';
import { strategistAgent } from '../../../agents.ts';
import { CARD_BY_ID } from '../../../cards/index.ts';
import { CONFIG } from '../../../config.ts';
import {
    powerAims,
    applyAction,
    piercePath,
    currentEvent,
    isDay,
    isRanged,
    heroOf,
    RANGED_TAGS,
    setLogger,
    statsOf,
} from '../../../engine.ts';
import { L } from '../../../i18n.ts';
import { FACTION } from '../../../factions.ts';
import type { Action, Card } from '../../../types.ts';
import { CardView } from '../../card.ts';
import { sfx } from '../../audio.ts';
import { elemOf, fistFx, isBlunt, meleeFx, type Elem } from '../../elements.ts';
import { impact, shoot, type Victim, fist } from '../../projectiles.ts';
import { foeOf, isFinale } from '../../campaign.ts';
import { afterMove, beforeMove, countsForHardQuests } from '../../game-tally.ts';
import { bumpMove, setHardOk } from '../../quests.ts';
import { jitter, state } from '../../state.ts';
import {
    banner,
    fx,
    H,
    LAND,
    ms,
    reducedMotion,
    shake,
    softShadow,
    sparks,
    texOr,
    text,
    tween,
    W,
    wait,
} from '../../ui.ts';
import type { PlayScene } from '../Play.ts';
import {
    MONSTRES,
    victimOf,
    type Side,
    handKeys,
    BOARD_CW,
    HAND_CW,
    PILE_CW,
    SHOW_CW,
    CX,
    Y,
    slotX,
    rowY,
    discardAt,
    PILE_MAX,
    D,
    BARE_HANDS,
    whoSays,
    animalCry,
} from './shared.ts';

export const actionsMethods = {
    step(this: PlayScene, action: Action): string {
        const g = this.g;
        const lines: string[] = [];
        const who = (m: string) => whoSays(m, this.me);
        setLogger((m) => lines.push(who(m)));
        applyAction(g, action);
        setLogger(null);
        // nouveau tour : un séparateur, avant ce qui arrive en début de tour (pioche, poison…)
        if (action.type === 'endTurn' && g.winner === null)
            this.log.push(
                `§${L('Tour', 'Turn')} ${Math.floor(g.turn / 2) + 1} · ${g.active === this.me ? L('à toi', 'you') : L('adversaire', 'opponent')}`,
            );
        this.log.push(...lines);
        if (!this.online) this.persist();
        this.selHand = null;
        this.selAtt = null;
        this.selMove = null;
        this.selPower = false;
        return lines.join(' · ');
    },

    /** Adversaire de vrai niveau pour les quêtes hardcore : en ligne, partie rapide, héros difficiles de la campagne (pas les défis). */
    /** Combat de boss (musique à part) : boss de campagne, boss final d'une histoire de faction, ou défi. */
    bossFight(this: PlayScene) {
        const c = this.start.campaign;
        return !!this.start.challenge || (!!c && (isFinale(c) || storyChapter(c)?.heart !== undefined));
    },

    hardFoe(this: PlayScene) {
        return countsForHardQuests(this.start);
    },

    /** Joue un coup (animations comprises) et compte la progression des quêtes du jour. */
    async perform(this: PlayScene, action: Action, isBot: boolean, dragged = false) {
        const g = this.g;
        const before = beforeMove(g, this.me, action);
        await this.performRaw(action, isBot, dragged);
        if (this.tuto || this.game0() !== g) return;
        setHardOk(this.hardFoe());
        const done = bumpMove(afterMove(g, this.me, before));
        this.questToasts(done);
    },

    async performRaw(this: PlayScene, action: Action, isBot: boolean, dragged = false) {
        const g = this.g;
        if (action.type === 'play') {
            await this.performPlay(action, isBot, dragged);
            return;
        }
        if (action.type === 'discard') {
            await this.performDiscard(action.handIdx);
            return;
        }
        if (action.type === 'power') {
            await this.performPower(action, isBot);
            return;
        }
        // rappel (le sien ou celui de l'adversaire) : la créature retourne dans la main de son camp, pas à la défausse
        if (action.type === 'recall') {
            const recalled = g.players[g.active].board[action.idx];
            if (recalled) this.recalling.add(recalled.uid);
        }
        if (action.type === 'attack') {
            const side = g.active;
            const attacker = g.players[side].board[action.attacker];
            const av = attacker ? this.creatures.get(attacker.uid) : undefined;
            const el: Elem = attacker ? elemOf(attacker.cardId) : 'physique';
            // l'éclat du type est montré à l'impact : pas d'entaille en plus sur la cible (la riposte garde la sienne)
            this.hitFx = '';
            // riposte : l'attaquant reçoit le coup de l'arme du défenseur (épée, crocs, hache…), la cible a déjà son éclat
            if (attacker && action.target !== 'heart') {
                const d = g.players[1 - side].board[action.target];
                if (d)
                    this.hitFxFor.set(
                        attacker.uid,
                        meleeFx(d.cardId, BARE_HANDS.has(d.cardId) ? 'poing' : attacker.armor ? 'armure' : 'normal'),
                    );
            }
            // Cœur visé : l'icône du Cœur (jamais le portrait du héros)
            const foeHeart = this.bars[(1 - side) as Side].heartIcon;
            let tx = foeHeart.x,
                ty = foeHeart.y;
            if (action.target !== 'heart') {
                const tv = this.creatures.get(g.players[1 - side].board[action.target].uid);
                if (tv) {
                    tx = tv.x;
                    ty = tv.y;
                }
            }
            const pp = piercePath(g, side, action.attacker, action.target); // Perforant : trajet de l'excédent, avant le coup
            if (av && !reducedMotion && attacker && isRanged(attacker)) {
                // tir : la créature recule d'un pas, son projectile (flèche, boule de feu, éclat de glace…) part, la cible est
                // touchée — pas de riposte
                const ox = av.x,
                    oy = av.y;
                await tween(this, {
                    targets: av,
                    y: oy + (ty > oy ? -14 : 14),
                    scale: 1.06,
                    duration: 110,
                    ease: 'Sine.out',
                });
                void tween(this, { targets: av, y: oy, scale: 1, duration: 200, ease: 'Back.out' });
                await shoot(
                    this,
                    el === 'physique' ? 'fleche' : el,
                    ox,
                    oy,
                    tx,
                    ty,
                    BOARD_CW,
                    0,
                    action.target === 'heart' ? 'coeur' : victimOf(g.players[1 - side].board[action.target].cardId),
                );
                if (action.target === 'heart') sfx('heart');
                await this.pierceFx(pp, side, tx, ty);
                const msg = this.step(action);
                this.lastMsg = isBot ? msg || this.lastMsg : '';
                await this.refresh();
                this.snapToSlot(av);
                return;
            }
            if (av && !reducedMotion) {
                const ox = av.x,
                    oy = av.y;
                av.setDepth(D.fly);
                sfx('swing');
                await tween(this, {
                    targets: av,
                    x: ox + (tx - ox) * 0.25,
                    y: oy + (ty - oy) * 0.25 - 20,
                    angle: -6,
                    scale: 1.12,
                    duration: 130,
                    ease: 'Sine.out',
                });
                await tween(this, {
                    targets: av,
                    x: ox + (tx - ox) * 0.72,
                    y: oy + (ty - oy) * 0.72,
                    angle: 4,
                    duration: 110,
                    ease: 'Cubic.in',
                });
                // coup de la créature : entaille, flammes, givre, poison… selon son type ; un coup de poing pour qui se bat à mains nues
                // lame contre une créature sans armure : la chair transpercée ; contre une Armure : le coup sur le métal
                const tc = action.target !== 'heart' ? g.players[1 - side].board[action.target] : undefined;
                const soft = !!tc && !tc.armor;
                // coup qui tue (sans Armure) : le bruit d'une attaque sanglante
                const fatal =
                    soft &&
                    !!attacker &&
                    statsOf(g, side, attacker).atk >= statsOf(g, (1 - side) as Side, tc!).hp - tc!.damage;
                const fists = el === 'physique' && !!attacker && BARE_HANDS.has(attacker.cardId);
                // image du coup selon l'arme (épée, hache, masse, lance, crocs, griffes de bête, poing) et son issue
                const look =
                    el === 'physique' && attacker
                        ? meleeFx(
                              attacker.cardId,
                              fists ? 'poing' : fatal ? 'fatal' : tc && !soft ? 'armure' : 'normal',
                          )
                        : undefined;
                impact(
                    this,
                    el,
                    tx,
                    ty,
                    BOARD_CW,
                    undefined,
                    fists ||
                        (el === 'physique' && (action.target === 'heart' || (!!attacker && isBlunt(attacker.cardId))))
                        ? 'poing' // mains nues, coup contondant ou coup au Cœur
                        : el === 'physique'
                          ? fatal
                              ? 'coup_sanglant'
                              : soft
                                ? 'chair'
                                : tc
                                  ? 'coup_armure'
                                  : undefined
                          : el === 'sacre'
                            ? 'hit'
                            : undefined,
                    look,
                );
                if (fists && attacker) fist(this, fistFx(attacker.cardId), tx, ty, BOARD_CW);
                // coup porté au Cœur : le bruit d'un coup de poing (le verre du Cœur qui se fêle suit, quand le compteur baisse) ;
                // (au corps à corps, le poing est le son d'impact ci-dessus ; un coup de feu, de givre… y ajoute le poing, décalé de
                // 0,03 s pour passer le filtre « un seul impact à la fois ») ; le coup qui brise le Cœur : poing et cassure mêlés
                const breaks = action.target === 'heart' && g.players[1 - side].heart <= 1; // une attaque retire toujours 1 PV au Cœur
                if (action.target === 'heart') {
                    if (el !== 'physique') sfx('poing', 0.03);
                    if (breaks) sfx('heart', 0.06);
                }
                await this.pierceFx(pp, side, tx, ty);
                const msg = this.step(action); // toujours appliquer l'action (le message n'est affiché que pour le bot)
                this.lastMsg = isBot ? msg || this.lastMsg : '';
                const done = this.refresh();
                await tween(this, { targets: av, x: ox, y: oy, angle: 0, scale: 1, duration: 220, ease: 'Back.out' });
                av.setDepth(D.board);
                this.snapToSlot(av);
                await done;
                return;
            }
        }
        if (action.type === 'endTurn') this.hitFx = 'fx_poison'; // dégâts de début de tour : le poison
        const pre = action.type === 'endTurn' ? structuredClone(g) : null;
        const msg = this.step(action);
        this.lastMsg = isBot ? msg || this.lastMsg : '';
        const wasDay = this.prevDay;
        const newRound = action.type === 'endTurn' && g.turn % 2 === 0 && !!currentEvent(g);
        let done: Promise<void>;
        if (newRound && pre && g.winner === null) {
            // Nouvelle manche avec événement, dans l'ordre et sans se presser : d'abord la fin de tour SANS l'événement
            // (état intermédiaire, rejoué à part : le moteur est déterministe), la ronde des astres, l'animation plein écran puis sa carte ; ensuite seulement ses effets (flèches, pioche, soin…) arrivent sur le plateau.
            const id = currentEvent(g)!;
            pre.events = [];
            setLogger(null);
            applyAction(pre, action);
            this.gReal = g;
            this.g = pre;
            try {
                await this.refresh();
                while (Date.now() < this.cycleUntil && this.scene.isActive()) await wait(this, 100); // après la lune / le soleil, bien visible
                // l'effet plein écran et, en même temps, son nom sur un ruban de parchemin (sans la carte) ; le ruban file
                // ensuite vers la pastille de l'événement (qui rouvre la carte au toucher)
                sfx(`evt_${id}`);
                const title = this.eventTitle(id);
                await Promise.all([this.eventFx(id), wait(this, ms(2200))]);
                await title();
            } finally {
                this.g = g;
                this.gReal = null;
            }
            this.hitFx = id === 'e_pluie_fleches' ? texOr(this, 'fx_impact', 'fx_epee') : 'fx_epee';
            done = this.refresh();
            this.botHoldUntil = Math.max(this.botHoldUntil, Date.now() + 900);
        } else done = this.refresh();
        if (newRound) await done; // l'événement a fini d'agir sur les cartes : alors seulement, la suite
        if (action.type === 'endTurn' && g.winner === null) {
            const day = isDay(g);
            const left = CONFIG.MAX_TURNS_EACH ? CONFIG.MAX_TURNS_EACH - Math.floor(g.turn / 2) : 99; // tours restants (celui-ci compris)
            const warn =
                left <= 2
                    ? left === 1
                        ? L(' · Dernier tour !', ' · Last turn!')
                        : L(' · Avant-dernier tour', ' · Second-to-last turn')
                    : '';
            const turnOf = g.active,
                g0 = g;
            // le bandeau du tour attend la fin de la bascule Jour / Nuit (lancée par le rafraîchissement) : une chose à la fois
            void (async () => {
                await wait(this, 60);
                while (Date.now() < this.cycleUntil && this.scene.isActive()) await wait(this, 100);
                if (!this.scene.isActive() || this.game0() !== g0 || g0.winner !== null || g0.active !== turnOf) return;
                banner(
                    this,
                    `${day ? L('Jour', 'Day') : L('Nuit', 'Night')} · ${turnOf === this.me ? L('À toi de jouer !', 'Your turn!') : L("Tour de l'adversaire", 'Opponent’s turn')}${warn}`,
                    day ? 'i_jour' : 'i_nuit',
                );
                if (wasDay !== null && wasDay !== day)
                    sparks(this, W / 2, H * 0.42, day ? 0xffd070 : 0x9fb0ff, 30, 700);
            })();
        }
        await done;
    },

    /** Pouvoir du héros : l'avatar s'anime, puis l'effet propre au pouvoir (orbe, carreau, poison, renfort). */
    async performPower(this: PlayScene, action: { type: 'power'; idx?: number; aims?: number[] }, isBot: boolean) {
        const g = this.g,
            side = g.active,
            p = g.players[side];
        const pw = heroOf(p).power;
        // créature vers laquelle part l'effet : la cible, ou la 1re cible choisie d'un pouvoir à plusieurs cibles
        const aimed = powerAims(pw)
            .map((s, i) => ({ s, i: pw.target === 'each' ? (action.aims?.[i] ?? -1) : (action.idx ?? -1) }))
            .find((a) => a.i >= 0);
        const c = aimed ? g.players[aimed.s === 'ally' ? side : ((1 - side) as Side)].board[aimed.i] : undefined;
        const v = c ? this.creatures.get(c.uid) : undefined;
        const before = new Set(g.players[side].board.map((x) => x.uid));
        const finish = async () => {
            this.powerFxUid = aimed?.s === 'ally' && c ? c.uid : -1;
            const msg = this.step({ ...action });
            this.lastMsg = isBot ? msg || this.lastMsg : '';
            await this.refresh();
            this.powerFxUid = -1;
        };
        if (reducedMotion || (pw.target !== 'none' && !v)) {
            await finish();
            return;
        }
        const medal = this.bars[side].power;
        const COL = {
            bless: [0xffd870, 0xfff6d0],
            rage: [0xff4a26, 0xffa040],
            shot: [0xd8e4ff, 0xffffff],
            curse: [0x70ff40, 0xc0ff90],
            summon: [FACTION[p.faction].glow, 0xffe8b0],
        }[pw.fx];
        // 1) l'avatar s'active : nom du pouvoir, étincelles, sursaut
        const name = text(this, medal.x, medal.y - 110, pw.name, 40, '#' + COL[0].toString(16).padStart(6, '0'))
            .setDepth(950)
            .setScale(0.4)
            .setAlpha(0);
        this.tweens.chain({
            targets: name,
            tweens: [
                { scale: 1, alpha: 1, duration: 200, ease: 'Back.out' },
                { y: name.y - 40, alpha: 0, duration: 600, delay: 500 },
            ],
            onComplete: () => name.destroy(),
        });
        sparks(this, medal.x, medal.y, COL[0], 18, 360);
        // son de départ (le trajet et l'impact ont les leurs) : cri de guerre pour la rage, incantation pour le soutien et le poison
        const start = { rage: 'cri', bless: 'sacre_lancer', curse: 'nature_lancer' }[pw.fx as string];
        if (start) sfx(start);
        await tween(
            this,
            pw.fx === 'rage'
                ? {
                      targets: medal,
                      scale: 1.25,
                      angle: { from: -10, to: 10 },
                      duration: 70,
                      yoyo: true,
                      repeat: 2,
                      ease: 'Sine.inOut',
                  }
                : { targets: medal, scale: 1.22, duration: 170, yoyo: true, ease: 'Sine.out' },
        );
        medal.setAngle(0);

        if (pw.fx === 'summon') {
            // renfort : cor (ou sifflet), poussière, la recrue surgit dans son emplacement
            sfx('place');
            await finish();
            const nc = g.players[side].board.find((x) => !before.has(x.uid));
            const nv = nc && this.creatures.get(nc.uid);
            if (nv) {
                fx(this, 'fx_poussiere', nv.x, nv.y + nv.cardH * 0.3, BOARD_CW * 1.6, 0, false);
                sfx('pose');
                sparks(this, nv.x, nv.y, COL[0], 24, 480);
                const ring = this.add
                    .circle(nv.x, nv.y, BOARD_CW * 0.5)
                    .setStrokeStyle(8, COL[1])
                    .setDepth(935)
                    .setScale(0.3);
                this.tweens.add({
                    targets: ring,
                    scale: 1.8,
                    alpha: 0,
                    duration: 600,
                    ease: 'Sine.out',
                    onComplete: () => ring.destroy(),
                });
            }
            return;
        }

        // 2) projectile vers la créature : orbe (soutien), carreau (tir) ou fiole (poison)
        const tv = v!;
        const proj = this.add
            .image(medal.x, medal.y, 'spark')
            .setTint(COL[1])
            .setBlendMode('ADD')
            .setDisplaySize(pw.fx === 'shot' ? 46 : 90, pw.fx === 'shot' ? 46 : 90)
            .setDepth(940);
        const trail = this.add
            .particles(0, 0, 'spark', {
                follow: proj,
                speed: 30,
                lifespan: pw.fx === 'shot' ? 200 : 380,
                scale: { start: 0.9, end: 0 },
                alpha: { start: 0.9, end: 0 },
                tint: COL[0],
                blendMode: 'ADD',
                frequency: 12,
            })
            .setDepth(939);
        const lift = { bless: 260, rage: 60, shot: 30, curse: 180 }[pw.fx];
        const mx = (medal.x + tv.x) / 2,
            my = Math.min(medal.y, tv.y) - lift;
        const path = { t: 0 };
        if (pw.fx === 'shot') sfx('swing');
        await tween(this, {
            targets: path,
            t: 1,
            duration: { bless: 520, rage: 300, shot: 220, curse: 600 }[pw.fx],
            ease: pw.fx === 'bless' || pw.fx === 'curse' ? 'Sine.inOut' : 'Cubic.in',
            onUpdate: () => {
                const t = path.t,
                    u = 1 - t;
                const wob = pw.fx === 'curse' ? Math.sin(t * Math.PI * 4) * 26 : 0; // le poison ondule
                proj.setPosition(
                    u * u * medal.x + 2 * u * t * mx + t * t * tv.x + wob,
                    u * u * medal.y + 2 * u * t * my + t * t * tv.y,
                );
            },
        });
        proj.destroy();
        trail.stop();
        this.time.delayedCall(400, () => trail.destroy());

        if (pw.fx === 'bless') await this.blessFx(tv, COL[0]);
        else if (pw.fx === 'rage') await this.rageFx(tv, COL[0]);
        else if (pw.fx === 'shot') {
            sparks(this, tv.x, tv.y, 0xffffff, 18, 520);
            shake(this, 0.004);
        } else {
            fx(this, 'fx_poison', tv.x, tv.y, BOARD_CW * 1.5);
            sparks(this, tv.x, tv.y, COL[0], 22, 380);
        }
        const buff = pw.effects.find((e) => e.t === 'buffTarget') as { atk: number; hp: number } | undefined;
        if (buff) {
            const gain = `+${buff.atk}/+${buff.hp}`;
            const t = text(
                this,
                tv.x,
                tv.y - tv.cardH * 0.25,
                pw.fx === 'rage' ? L(`RAGE ! ${gain}`, `RAGE! ${gain}`) : gain,
                pw.fx === 'rage' ? 60 : 56,
                pw.fx === 'rage' ? '#ff6a4a' : '#ffe08a',
            )
                .setDepth(950)
                .setScale(0.5);
            this.tweens.chain({
                targets: t,
                tweens: [
                    { scale: 1.2, duration: 160, ease: 'Back.out' },
                    { y: t.y - 120, alpha: 0, scale: 1, duration: 900, ease: 'Sine.in' },
                ],
                onComplete: () => t.destroy(),
            });
        }
        await finish();
    },

    /** Carte jouée : sort de la main (ou de la main adverse, face cachée), se montre, puis se pose ou agit et file en défausse. */
    async performPlay(this: PlayScene, action: Extract<Action, { type: 'play' }>, isBot: boolean, dragged: boolean) {
        const g = this.g;
        const side = g.active;
        const mine = side === this.me;
        const id = g.players[side].hand[action.handIdx];
        const card = CARD_BY_ID[id];
        let v: CardView;
        if (mine) {
            // l'exemplaire joué quitte la main ; les exemplaires suivants de la même carte prennent sa clé
            const key = handKeys(g.players[side].hand)[action.handIdx];
            v = this.hand.get(key)!;
            this.hand.delete(key);
            const k0 = Number(key.split('#')[1]);
            for (let k = k0 + 1; this.hand.has(`${id}#${k}`); k++) {
                const nv = this.hand.get(`${id}#${k}`)!;
                nv.meta.key = `${id}#${k - 1}`;
                this.hand.set(`${id}#${k - 1}`, nv);
                this.hand.delete(`${id}#${k}`);
                this.known[this.me].delete(`${id}#${k}`);
            }
            v.meta.flying = 1;
            v.unprint().setGlow(null).setDepth(D.fly); // montrée en grand : ses éléments d'origine, nets
        } else {
            v = new CardView(this, id, HAND_CW, { faceDown: true })
                .setPosition(this.oppHand.x, this.oppHand.y)
                .setScale(62 / HAND_CW)
                .setDepth(D.fly);
            this.oppHandShown = Math.max(0, this.oppHandShown - 1);
        }
        const show = { x: CX, y: LAND ? Y.hint : H * 0.42 };
        sfx('card');
        // gloutons, buveurs et piliers de taverne : un rot sonore en arrivant
        if (
            /glouton|goute_tonneau|taverne|tavernier|taverniere|videur|goinfre|banquet|gamelle|biere|festin|soupe/.test(
                id,
            )
        )
            sfx('rot', 0.7);
        // poules (la Poule guerrière du Fermier) : caquètement
        if (
            card.kind === 'creature' &&
            (/poule/.test(id) || card.onPlay.some((e) => 'id' in e && /poule/.test(String(e.id))))
        )
            sfx('poule', 0.45);
        // bêtes : leur cri à l'entrée en jeu (chien, chat, hibou, cheval…)
        else if (animalCry(id)) sfx(animalCry(id)!, 0.3);
        if (card.kind === 'creature') {
            // cri de guerre grave : seulement les gros bras (guerriers costauds des peuples guerriers) ; petit cri pour les fées à effet
            const NOT_WARRIOR = [
                'bete',
                'golem',
                'esprit',
                'fantome',
                'sirene',
                'perroquet',
                'navire',
                'objet',
                'clerc',
                'archer',
                'gobelin',
                'paysan',
                'cuisinier',
            ];
            const tough =
                ['humains', 'orcs', 'nains', 'pirates'].includes(card.faction) &&
                card.atk + card.hp >= 8 &&
                !card.tags.some((t) => NOT_WARRIOR.includes(t));
            if (tough) sfx('cri', 0.12);
            else if (card.faction === 'fees' && card.onPlay.length) sfx('cri_petit', 0.12);
        } // créature à effet d'entrée : son cri de guerre (petit cri aigu chez les fées)
        if (!(dragged && card.kind === 'creature')) {
            // montrée en grand au-dessus du plateau : ombre portée, retirée quand la carte part à sa place
            const shadow = softShadow(this, 0, 10, v.cardW * 0.96, v.cardH * 0.96, 22);
            v.addAt(shadow, 0);
            await tween(this, {
                targets: v,
                ...show,
                angle: 0,
                scale: SHOW_CW / HAND_CW,
                duration: ms(320),
                ease: 'Cubic.out',
            });
            if (!mine) {
                await v.flip(false);
                await wait(this, 600);
            } else await wait(this, 140);
            shadow.destroy();
        }
        // effets visibles d'un sort : positions prises avant l'action (les cibles peuvent mourir)
        const allFx = this.effectSpots(side, card, action.target?.idx);
        // attaques (dégâts, poison, Cœur) : un projectile du type de la carte part d'elle vers chaque cible, AVANT que les
        // dégâts ne s'affichent ; le reste (soin, renfort, armure…) s'affiche comme avant
        const hits = allFx.filter((f) => f[3]),
            spellFx = allFx.filter((f) => !f[3]);
        if (hits.length && !reducedMotion) {
            const el = elemOf(id);
            let from = { x: v.x, y: v.y };
            if (card.kind === 'creature' && action.slot !== undefined) {
                // la créature se pose d'abord à sa place, puis tire en arrivant
                const px = slotX(action.slot, mine),
                    py = rowY(mine, action.row ?? 0);
                await tween(this, {
                    targets: v,
                    x: px,
                    y: py,
                    angle: 0,
                    scale: BOARD_CW / HAND_CW,
                    duration: ms(260),
                    ease: 'Cubic.in',
                });
                fx(this, 'fx_poussiere', px, py + BOARD_CW * 0.4, BOARD_CW * 1.5, 0, false);
                sfx('pose');
                from = { x: px, y: py };
                await tween(this, {
                    targets: v,
                    y: py + (hits[0][2] > py ? -14 : 14),
                    scale: (BOARD_CW / HAND_CW) * 1.06,
                    duration: 110,
                    ease: 'Sine.out',
                });
                void tween(this, { targets: v, y: py, scale: BOARD_CW / HAND_CW, duration: 200, ease: 'Back.out' });
            }
            const foeF = heroOf(g.players[1 - side]).faction,
                hv = this.bars[(1 - side) as Side].heartIcon;
            const victim = (x: number, y: number): Victim =>
                x === hv.x && y === hv.y ? 'coeur' : MONSTRES.has(foeF) ? 'monstre' : 'humain';
            const ranged = card.tags.some((t) => RANGED_TAGS.includes(t));
            if (card.kind === 'creature' && action.slot !== undefined && !ranged) {
                // créature de mêlée : son attaque d'arrivée reprend son attaque normale (élan vers chaque cible, coup, même son)
                const ox = from.x,
                    oy = from.y;
                v.setDepth(D.fly);
                for (const [, x, y] of hits) {
                    sfx('swing');
                    await tween(this, {
                        targets: v,
                        x: ox + (x - ox) * 0.25,
                        y: oy + (y - oy) * 0.25 - 20,
                        angle: -6,
                        scale: (BOARD_CW / HAND_CW) * 1.12,
                        duration: 130,
                        ease: 'Sine.out',
                    });
                    await tween(this, {
                        targets: v,
                        x: ox + (x - ox) * 0.72,
                        y: oy + (y - oy) * 0.72,
                        angle: 4,
                        duration: 110,
                        ease: 'Cubic.in',
                    });
                    impact(
                        this,
                        el,
                        x,
                        y,
                        BOARD_CW,
                        undefined,
                        el === 'physique' && (BARE_HANDS.has(id) || isBlunt(id))
                            ? 'poing'
                            : el === 'sacre'
                              ? 'hit'
                              : undefined,
                        el === 'physique' ? meleeFx(id, BARE_HANDS.has(id) ? 'poing' : 'normal') : undefined,
                    );
                    if (el === 'physique' && BARE_HANDS.has(id)) fist(this, fistFx(id), x, y, BOARD_CW);
                    await tween(this, {
                        targets: v,
                        x: ox,
                        y: oy,
                        angle: 0,
                        scale: BOARD_CW / HAND_CW,
                        duration: 220,
                        ease: 'Back.out',
                    });
                }
            } else {
                // tireur ou sort : le même projectile que son attaque normale (un tireur « physique » tire une flèche)
                const shot: Elem = card.kind === 'creature' && ranged && el === 'physique' ? 'fleche' : el;
                await Promise.all(
                    hits.map(([, x, y], i) => shoot(this, shot, from.x, from.y, x, y, BOARD_CW, i * 90, victim(x, y))),
                );
            }
            this.hitFx = ''; // l'impact est déjà montré
        }
        if (card.kind === 'creature') this.pendingUid = g.nextUid;
        const graveBefore = (g.players[side].grave ?? []).filter((x) => x === id).length;
        const msg = this.step(action);
        this.lastMsg = isBot ? msg || this.lastMsg : '';

        if (card.kind === 'creature') {
            const done = this.refresh();
            const dest = this.creatures.get(this.pendingUid);
            if (dest) {
                await tween(this, {
                    targets: v,
                    x: dest.x,
                    y: dest.y - 30,
                    angle: 0,
                    scale: BOARD_CW / HAND_CW,
                    duration: ms(280),
                    ease: 'Cubic.in',
                });
                v.destroy();
                this.pendingUid = -1;
                dest.setAlpha(1).setScale(1.25);
                await tween(this, { targets: dest, scale: 1, duration: ms(260), ease: 'Bounce.out' });
                fx(this, 'fx_poussiere', dest.x, dest.y + dest.cardH * 0.3, BOARD_CW * 1.5, 0, false);
                sfx('pose'); // la carte frappe le plateau : paf !
                sparks(this, dest.x, dest.y + dest.cardH * 0.4, 0xd8c8a0, 14, 300);
                shake(this, 0.003);
                for (const [k, x, y] of spellFx.filter(([k]) => k !== 'fx_renfort'))
                    fx(this, k, x, y, BOARD_CW * 1.3, 100);
                void this.refresh();
            } else {
                // pas sur le plateau : renvoyée en main (la carte y retourne), ou morte dès son arrivée (effet adverse, malus
                // de nuit qui la met à 0 PV…) : on la voit alors mourir et partir sur le tas de défausse, au lieu de s'évaporer
                const uid = this.pendingUid;
                this.pendingUid = -1;
                if (g.bounced?.includes(uid)) {
                    v.destroy();
                    void this.refresh();
                } else if ((g.players[side].grave ?? []).filter((x) => x === id).length > graveBefore) {
                    v.meta.flying = 0;
                    await this.dies(v, side);
                    void this.refresh();
                } else {
                    v.destroy();
                    void this.refresh();
                }
            }
            await done;
        } else {
            const done = this.refresh();
            for (const [k, x, y] of spellFx) {
                fx(this, k, x, y, BOARD_CW * 1.45);
                sparks(this, x, y, k === 'fx_soin' ? 0x80ff90 : k === 'fx_poison' ? 0x90ff50 : 0xffd070, 12, 320);
            }
            await wait(this, 520);
            await Promise.all([done, this.toDiscard(side, v)]);
        }
    },

    /** Où montrer les effets d'une carte (sort ou effet d'entrée). */
    effectSpots(this: PlayScene, side: Side, card: Card, targetIdx?: number): [string, number, number, boolean][] {
        const g = this.g,
            foe = (1 - side) as Side,
            out: [string, number, number, boolean][] = [];
        const at = (s: Side, i: number) => {
            const c = g.players[s].board[i];
            const v = c && this.creatures.get(c.uid);
            return v ? ([v.x, v.y] as const) : null;
        };
        const all = (s: Side) =>
            g.players[s].board.map((_, i) => at(s, i)).filter(Boolean) as (readonly [number, number])[];
        const heart = (s: Side) => [this.bars[s].heartIcon.x, this.bars[s].heartIcon.y] as const; // le Cœur (jamais le portrait)
        const tgt =
            targetIdx !== undefined
                ? at(card.kind === 'creature' || card.target === 'enemy' ? foe : side, targetIdx)
                : null;
        const ATK = ['fx_entaille', 'fx_poison', 'fx_explosion']; // effets offensifs : montrés par un projectile
        const push = (k: string, p: readonly [number, number] | null, atk = ATK.includes(k)) => {
            if (p) out.push([k, p[0], p[1], atk]);
        };
        for (const e of card.onPlay) {
            switch (e.t) {
                case 'hitTarget':
                case 'hitEnemy':
                    push('fx_entaille', tgt);
                    break;
                case 'poisonEnemy':
                    push('fx_poison', tgt);
                    break;
                case 'killTargetIfHpLE':
                    push(
                        card.faction === 'humains' || card.faction === 'elfes' ? 'fx_lumiere' : 'fx_poison',
                        tgt,
                        true,
                    );
                    break;
                case 'buffTarget':
                    push('fx_renfort', tgt);
                    break;
                case 'healTarget':
                    push('fx_soin', tgt);
                    break;
                case 'armorTarget':
                    push('fx_armure', tgt);
                    break;
                case 'buffAllies':
                    all(side).forEach((p) => push('fx_renfort', p));
                    break;
                case 'hitAllEnemies':
                    all(foe).forEach((p) => push('fx_explosion', p));
                    break;
                case 'hurtHeart':
                    push('fx_explosion', heart(foe));
                    break;
                case 'healHeart':
                    push('fx_soin', heart(side));
                    break;
                default:
                    break;
            }
        }
        return out;
    },

    /** Défausse imposée : la carte choisie quitte la main (révélée) et file sur la défausse. */
    async performDiscard(this: PlayScene, handIdx: number) {
        const g = this.g,
            side = g.active as Side,
            id = g.players[side].hand[handIdx];
        let x = this.oppHand.x,
            y = this.oppHand.y,
            sc = 62 / HAND_CW;
        if (side === this.me) {
            const key = handKeys(g.players[side].hand)[handIdx],
                hv = key ? this.hand.get(key) : undefined;
            if (hv) {
                x = hv.x;
                y = hv.y;
                sc = hv.scale;
            }
        } else this.oppHandShown = Math.max(0, this.oppHandShown - 1);
        const msg = this.step({ type: 'discard', handIdx });
        this.lastMsg = side === this.me ? '' : msg || this.lastMsg;
        if (!id || !CARD_BY_ID[id]) {
            await this.refresh();
            return;
        }
        const v = new CardView(this, id, HAND_CW, {}).setPosition(x, y).setScale(sc).setDepth(D.fly);
        sfx('card');
        const done = this.refresh();
        if (!reducedMotion) {
            const shadow = softShadow(this, 0, 10, v.cardW * 0.96, v.cardH * 0.96, 22); // montrée en grand : ombre portée
            v.addAt(shadow, 0);
            await tween(this, {
                targets: v,
                x: CX,
                y: LAND ? Y.hint : H * 0.42,
                angle: 0,
                scale: SHOW_CW / HAND_CW,
                duration: ms(300),
                ease: 'Cubic.out',
            });
            await wait(this, side === this.me ? 250 : 700);
            shadow.destroy();
        }
        await Promise.all([done, this.toDiscard(side, v)]);
    },

    /** Créature morte : éclair, tremblement, puis envol vers la défausse. */
    async dies(this: PlayScene, v: CardView, side: Side, poisoned = false) {
        v.setGlow(null).setDepth(D.fly);
        if (!reducedMotion) {
            fx(this, poisoned ? 'fx_poison' : 'fx_impact', v.x, v.y, BOARD_CW * 1.2, 0, false);
            // cri de mort : une bête pousse son cri (poule, chien, chat…), un humain crie, sinon 3 prises au hasard
            sfx(animalCry(v.card.id) ?? (['humains', 'pirates'].includes(v.card.faction) ? 'mort_humain' : 'death'));
            if (poisoned) sparks(this, v.x, v.y, 0x90ff50, 18, 320);
            sparks(this, v.x, v.y, 0xffb070, 20);
            await tween(this, {
                targets: v,
                angle: { from: -6, to: 6 },
                scale: 1.08,
                duration: 70,
                yoyo: true,
                repeat: 2,
            });
            v.each((o: Phaser.GameObjects.GameObject) =>
                (o as unknown as { setAlpha?: (a: number) => void }).setAlpha?.(0.85),
            );
        }
        await this.toDiscard(side, v);
    },

    /** Envoie une carte sur la défausse : elle y reste, posée de travers sur le tas. */
    async toDiscard(this: PlayScene, side: Side, v: CardView) {
        const pile = this.discard[side];
        const at = discardAt(side === this.me);
        const k = this.g.players[side].grave?.length ?? pile.length; // position de travers propre à chaque carte
        const s = side * 5000 + k * 13;
        v.disableInteractive();
        v.hideStats();
        sfx('draw', 0.1);
        await tween(this, {
            targets: v,
            x: at.x + jitter(s + 1) * 26,
            y: at.y + jitter(s + 2) * 18,
            angle: jitter(s + 3) * 60,
            scale: PILE_CW / v.cardW,
            duration: ms(380),
            ease: 'Cubic.inOut',
        });
        v.flatten(PILE_CW / v.cardW);
        pile.push(v);
        if (pile.length > PILE_MAX) pile.shift()!.destroy();
        pile.forEach((c, i) => c.setDepth(D.pile + i)); // la dernière arrivée toujours dessus
        this.syncPile(side);
    },

    /**
     * Pause avant un coup de l'ordinateur (ici ou sur le serveur) : tutoriel, chaque coup bien visible ; sinon un rythme
     * lisible, un tour vide ne passe pas en un éclair, et une pause de plus au 1er coup de son tour.
     */
    botPause(this: PlayScene, a: Action, first: boolean) {
        const pause = this.tuto ? (a.type === 'endTurn' ? 1200 : 2000) : a.type === 'endTurn' ? 700 : 800;
        return wait(this, pause + (first ? 900 : 0));
    },

    async botLoop(this: PlayScene) {
        const g = this.g;
        if (this.botRunning) return;
        this.botRunning = true;
        let first = true; // 1er coup de son tour : une pause, le temps de voir que c'est à lui
        try {
            while (this.game0() === g && this.scene.isActive() && g.winner === null && g.active !== this.me) {
                while (Date.now() < Math.max(this.cycleUntil, this.botHoldUntil) && this.scene.isActive())
                    await wait(this, 150); // toutes les animations finies
                // une seule IA pour tous les combats (hors tutoriel) : la difficulté vient des decks et des bonus
                const a = this.tuto ? this.tutoOpp() : strategistAgent(g, state.rng);
                await this.botPause(a, first);
                first = false;
                if (this.game0() !== g || !this.scene.isActive()) break;
                this.busy = true;
                await this.perform(a, true);
                this.busy = false;
            }
        } finally {
            this.busy = false;
            this.botRunning = false;
        }
    },
};
