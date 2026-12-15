// Fin de partie : récompenses (demandées au serveur en ligne), écran de fin, journal de la partie.
// Méthodes de PlayScene (this : la scène), recopiées sur son prototype dans Play.ts.

import { heroesOfferedBy, storyForChapter, storyChapter, storyWon, winStory } from '../../faction-stories.ts';
import * as Phaser from 'phaser';
import { CONFIG } from '../../../config.ts';
import { heroOf } from '../../../engine.ts';
import { L, EN } from '../../../i18n.ts';
import { CardView, RATIO, showPreview } from '../../card.ts';
import { music, sfx } from '../../audio.ts';
import { account, call, report, scheduleSync } from '../../account.ts';
import { addHistory, clearGame, setHistoryTrophies } from '../../session.ts';
import {
    addGems,
    addPendingPack,
    applyWallet,
    BOT_WIN_GEMS,
    claimReward,
    collection,
    grantCard,
    LOSS_GEMS,
    pendingPacks,
    WIN_GEMS,
    type PackKind,
    type RewardClaim,
} from '../../collection.ts';
import { CHALLENGE_BY_ID } from '../../../challenges.ts';
import { openBattleLog } from '../../battle-log.ts';
import { winChallenge } from '../../challenges.ts';
import {
    NARRATOR,
    campOf,
    endLine,
    epilogueOf,
    foeOf,
    isBeaten,
    isFinale,
    endReply,
    heroEndReply,
    winAgainst,
    type Line,
} from '../../campaign.ts';
import { dialogue } from '../../dialogue.ts';
import { resultOf } from '../../stats-core.ts';
import { recordGame } from '../../stats.ts';
import { gainedSince } from '../../achievements.ts';
import { endTally } from '../../game-tally.ts';
import { bumpGameEnd, refreshQuestsFromServer, setHardOk } from '../../quests.ts';
import { state } from '../../state.ts';
import { button, fit, flyGems, fx, H, modalOut, panel, shake, sparks, text, W } from '../../ui.ts';
import type { PlayScene } from '../Play.ts';

export const endMethods = {
    closeOverlay(this: PlayScene) {
        const o = this.overlay;
        this.overlay = [];
        modalOut(this, o);
    },

    showLog(this: PlayScene) {
        if (this.overlay.length) return;
        openBattleLog(this, this.log);
    },

    /** Fin de partie : victoire d'histoire ou de campagne, gemmes, quêtes, historique — enregistrés une seule fois, DÈS la fin du
     *  combat (avant le récit de fin : quitter pendant le récit ne doit pas faire perdre le chapitre gagné). */
    settle(this: PlayScene) {
        if (this.rewarded) return;
        this.rewarded = true;
        const g = this.g,
            won = g.winner === this.me,
            draw = g.winner === 'draw';
        // récompense de la 1re victoire (histoire, campagne, défi) : notée ici, encaissée par claimEndReward
        let claim: RewardClaim | null = null,
            packs: PackKind[] = [],
            card: string | null = null,
            campGems = 0; // gemmes de la 1re victoire d'une étape de campagne (réglées dans l'étape)
        if (won && this.start.campaign) {
            const story = storyChapter(this.start.campaign);
            const sr = story ? winStory(story.id) : null;
            if (sr) {
                this.chReward = { gems: sr.gems, pack: null, card: sr.card, title: sr.title };
                claim = { kind: 'story', chapter: story!.id };
                packs = sr.packs;
                card = sr.card;
                if (sr.packs.length || sr.card)
                    this.campReward = {
                        faction: sr.packs[0] ?? storyForChapter(story!.id)!.faction,
                        n: sr.packs.length,
                        legendary: sr.card,
                    };
            }
            const r = story ? null : winAgainst(this.start.campaign);
            if (r) {
                claim = { kind: 'campaign', hero: this.start.campaign };
                campGems = r.gems ?? WIN_GEMS;
                packs = r.packs;
                card = r.card;
                this.campReward = { faction: r.packs[0] ?? r.faction, n: r.packs.length, legendary: r.card };
            }
        }
        if (won && this.start.challenge) {
            const r = winChallenge(this.start.challenge);
            if (r) {
                this.chReward = r;
                claim = { kind: 'challenge', id: this.start.challenge };
                packs = r.pack ? [r.pack] : [];
                card = r.card;
                if (r.pack || r.card)
                    this.campReward = {
                        faction: r.pack ?? CHALLENGE_BY_ID[this.start.challenge].faction,
                        n: r.pack ? 1 : 0,
                        legendary: r.card,
                    };
            }
        }
        this.gainGems = this.tuto
            ? 0
            : this.start.challenge || storyChapter(this.start.campaign)
              ? (this.chReward?.gems ?? 0)
              : this.start.campaign
                ? campGems
                : won
                  ? BOT_WIN_GEMS
                  : LOSS_GEMS; // LOSS_GEMS = 0 : perdre ou capituler ne rapporte rien
        // victoire ordinaire contre l'ordinateur ; sur un compte en ligne, c'est le serveur qui arbitre la partie et la paie
        if (!claim && won && !this.tuto && !this.start.campaign && !this.online) claim = { kind: 'win' };
        if (this.online?.bot) this.takeBotReward();
        else if (claim && !this.online) this.claimEndReward(claim, packs, card);
        // quêtes du jour : parties jouées / gagnées (pas le tutoriel)
        if (!this.tuto) {
            const end = endTally(g, this.me, this.vsHuman());
            setHardOk(this.hardFoe());
            const done = bumpGameEnd(end);
            // partie arbitrée par le serveur : il a compté les mêmes quêtes, sa version fait foi
            if (this.online) void refreshQuestsFromServer();
            recordGame(resultOf(end));
            const gained = gainedSince(this.badges0);
            for (const { badge, tier } of gained)
                report('badge', { id: badge.id, name: badge.name, tier, single: badge.steps.length === 1 }); // journal du serveur
            this.toasts = { done, gained };
        }
    },

    /** Encaisse la récompense de la partie : en ligne, le serveur la vérifie et la donne (gemmes, packs, carte) ;
     *  hors ligne, elle est appliquée ici. Mêmes règles des deux côtés : l'écran de fin affiche déjà le bon gain. */
    claimEndReward(this: PlayScene, claim: RewardClaim, packs: PackKind[], card: string | null) {
        void claimReward(claim, () => {
            addGems(this.gainGems);
            packs.forEach((kind) => addPendingPack(kind));
            if (card) grantCard(card);
        });
    },

    /**
     * Partie contre l'ordinateur jouée sur le serveur : il a payé la victoire lui-même ; on recopie son porte-monnaie,
     * et l'écran de fin montre ce qu'il a réellement payé (rien si la récompense unique était déjà prise).
     */
    takeBotReward(this: PlayScene) {
        const paid = this.serverReward;
        this.gainGems = paid?.gems ?? 0;
        if (!paid) {
            this.campReward = null;
            return;
        }
        applyWallet(paid.wallet);
    },

    /**
     * Écran où mène la fin de partie (bouton de droite) : le livre ou la carte d'une histoire, les défis, la carte
     * de la campagne, sinon l'accueil. La boutique ouverte pour un pack gagné y ramène aussi.
     *
     * @param won   la partie est gagnée
     * @param camp  étape de campagne jouée (null sinon)
     */
    nextScreen(
        this: PlayScene,
        won: boolean,
        camp: ReturnType<typeof foeOf> | null,
    ): { key: string; data?: object; label: string; primary: boolean } {
        const c = this.start.campaign;
        const story = storyChapter(c) ? storyForChapter(c) : null;
        if (story)
            return {
                key: 'campagne',
                data: {
                    stories: true,
                    storyList: true,
                    storyId: story.id,
                    // défaite : retour à la carte de la campagne (s'il y en a une), sans rouvrir le livre
                    storyMap: !won && !!story.map,
                    // victoire : le livre s'ouvre sur la suite du récit de ce chapitre (« Après la bataille »)
                    afterChapter: won ? story.chapters.findIndex((ch) => ch.id === c) : undefined,
                },
                label: !won && story.map ? L('Carte', 'Map') : L('Histoire', 'Story'),
                primary: won,
            };
        const chal = this.start.challenge ? CHALLENGE_BY_ID[this.start.challenge] : null;
        if (chal)
            return { key: 'defis', data: { faction: chal.faction }, label: L('Défis', 'Challenges'), primary: won };
        if (camp)
            return {
                key: 'campagne',
                data: camp.part ? { camp: camp.camp, part: camp.part } : { camp: camp.camp },
                label: L('Campagne', 'Campaign'),
                primary: won,
            };
        return { key: 'menu', label: L('Accueil', 'Home'), primary: this.tuto || won };
    },

    gameOver(this: PlayScene) {
        this.closeGrave();
        if (this.overlay.length) return;
        if (this.tuto) {
            this.tutoUi.forEach((o) => o.destroy());
            this.tutoUi = [];
            this.tutoPoint();
        } // la bulle du tutoriel s'efface
        const g = this.g;
        // campagne : le héros adverse a le dernier mot (et, après l'Éclipse vaincue, l'épilogue), puis le panneau de fin ;
        // histoire de faction : la suite du récit (« Après la bataille », épilogue) se lit ensuite dans le livre
        if (this.start.campaign && !this.vsHuman() && this.endTalk !== 2) {
            if (this.endTalk === 1) return;
            const story = storyChapter(this.start.campaign);
            // clé de récompense de l'étape : sert à savoir quels héros sa 1re victoire débloque
            const stepKey = `${story ? 'story' : 'campaign'}:${this.start.campaign}`;
            const firstWin = story ? !storyWon(story.id) : !isBeaten(this.start.campaign);
            this.settle(); // le chapitre est gagné tout de suite, même si on quitte pendant le récit
            const last = story
                ? g.winner === this.me
                    ? story.win
                    : story.lose
                : endLine(this.start.campaign, g.winner === this.me);
            const won = g.winner === this.me;
            const unlocks = won && firstWin ? heroesOfferedBy(stepKey) : [];
            // sans dernier mot du héros adverse, un héros débloqué est annoncé quand même
            if (last || unlocks.length) {
                this.endTalk = 1;
                // toutes les campagnes : le héros du joueur répond au dernier mot du boss (victoire ou défaite)
                const reply = story
                    ? heroEndReply(story, state.hero, won)
                    : endReply(this.start.campaign, state.hero, won);
                const lines: Line[] = [
                    ...(last ? [last] : []),
                    ...(reply ? [reply] : []),
                    ...(isFinale(this.start.campaign) && won ? epilogueOf(campOf(this.start.campaign)) : []),
                    ...unlocks.map((h) => ({
                        who: NARRATOR,
                        hero: h.id,
                        title: L('Nouveau héros', 'New hero'),
                        text: L(`${h.name}\nrejoint tes héros !`, `${h.name}\njoins your heroes!`),
                    })),
                ];
                this.time.delayedCall(700, () =>
                    dialogue(this, lines, () => {
                        this.endTalk = 2;
                        this.gameOver();
                    }),
                );
                return;
            }
        }
        // combat standard : un des deux héros a le mot de la fin (réplique de victoire ou de défaite), puis le panneau
        if (!this.start.campaign && this.endTalk !== 2) {
            if (this.endTalk === 1) return;
            const lines = this.barkLines('end');
            if (lines.length) {
                this.endTalk = 1;
                this.time.delayedCall(700, () =>
                    dialogue(this, lines, () => {
                        this.endTalk = 2;
                        this.gameOver();
                    }),
                );
                return;
            }
        }
        const won = g.winner === this.me,
            draw = g.winner === 'draw';
        const title = draw ? L('Égalité', 'Draw') : won ? L('Victoire !', 'Victory!') : L('Défaite', 'Defeat');
        const dim = this.add
            .rectangle(W / 2, H / 2, W, H, 0x05060a, 0)
            .setDepth(1100)
            .setInteractive();
        // tout le panneau dans un conteneur : il entre d'un bloc (rebond en victoire, chute en défaite)
        const bg = panel(this, 0, 0, 820, 600);
        const t = text(this, 0, -150, title, 110, won ? '#f0c24b' : '#ff8a80');
        // endReason reste en français (valeur du moteur, enregistrée dans l'historique) : seul l'affichage est traduit
        const reasonEn = (r: string) =>
            r === 'double KO'
                ? 'Double KO'
                : r === 'limite de tours'
                  ? 'Turn limit reached'
                  : r.endsWith(' abandonne')
                    ? `${r.slice(0, -' abandonne'.length)} surrendered`
                    : r;
        const why =
            g.endReason === 'cœur'
                ? L(
                      `${won ? 'Cœur adverse détruit' : 'Ton Cœur est détruit'} · tour ${Math.ceil(g.turn / 2)}`,
                      `${won ? 'Enemy Heart destroyed' : 'Your Heart was destroyed'} · turn ${Math.ceil(g.turn / 2)}`,
                  )
                : g.endReason === 'abandon'
                  ? won
                      ? L('L’adversaire a capitulé', 'Your opponent surrendered')
                      : L('Tu as capitulé', 'You surrendered')
                  : EN
                    ? reasonEn(g.endReason ?? '')
                    : g.endReason;
        const sub = text(this, 0, -40, why, 34, '#b3ab98', { align: 'center', wordWrap: { width: 720 } });
        // gemmes gagnées (une seule fois par partie) ; campagne : seulement la 1re victoire contre ce héros, avec un pack
        // qui attend dans la boutique (ouvert tout de suite si on veut)
        this.settle();
        if (this.toasts) {
            this.questToasts(this.toasts.done, 1200);
            this.badgeToasts(this.toasts.gained, 1200 + this.toasts.done.length * 1600);
            this.toasts = null;
        }
        const gain = this.gainGems;
        if (this.tuto) {
            this.recorded = true;
            try {
                localStorage.setItem('crepuscule.tuto', '1');
            } catch {
                /* ignoré */
            }
            // la sauvegarde ne part au serveur que sur demande : sans cet envoi, le drapeau était effacé au prochain
            // chargement (la sauvegarde du serveur remplace l'état local) et le tutoriel était reproposé
            scheduleSync();
        }
        if (!this.recorded) {
            this.recorded = true;
            const me = g.players[this.me],
                opp = g.players[1 - this.me];
            this.histDate = new Date().toISOString();
            addHistory({
                date: this.histDate,
                result: draw ? 'égalité' : won ? 'victoire' : 'défaite',
                faction: me.faction,
                hero: me.hero,
                oppFaction: opp.faction,
                oppHero: opp.hero,
                opp: this.vsHuman() ? this.online?.opp : undefined,
                turns: Math.ceil(g.turn / 2),
                reason: g.endReason,
            });
            clearGame();
        }
        const on = this.online,
            camp = this.start.campaign && !this.vsHuman() ? foeOf(this.start.campaign) : null,
            cr = this.campReward;
        // trophées : parties arbitrées par le serveur (en ligne, ou contre l'ordinateur en partie libre), pas campagne ni défis
        const ranked = !!on && !camp && !this.start.campaign && !this.start.challenge && !draw;
        // récompenses : rien que des icônes et leur valeur, en une rangée ; elles s'envolent ensuite vers les compteurs du haut
        type Chip = { icon: Phaser.GameObjects.Image; txt: Phaser.GameObjects.Text; w: number };
        const chips: Chip[] = [];
        const chip = (key: string, label: string, color: string, ih: number) => {
            const icon = this.add.image(0, 40, key).setAlpha(0);
            icon.setScale(ih / icon.height);
            const txt = text(this, 0, 40, label, 48, color).setOrigin(0, 0.5).setAlpha(0);
            const c = { icon, txt, w: icon.displayWidth + 14 + Math.max(70, txt.width) };
            chips.push(c);
            return c;
        };
        const gemChip = gain > 0 ? chip('gemme_verte', `+${gain}`, '#8dff7a', 66) : null;
        const cupChip = ranked
            ? chip(won ? 'i_trophee' : 'i_trophee_perdu', '…', won ? '#ffe08a' : '#ff9a8a', 62)
            : null;
        const packChip =
            cr && cr.n > 0 && this.textures.exists(`pack_${cr.faction}`)
                ? chip(`pack_${cr.faction}`, `×${cr.n}`, '#ffd96a', 110)
                : null;
        // héros 3 : la carte légendaire offerte, en petit (toucher pour l'agrandir)
        if (cr?.legendary) {
            const id = cr.legendary,
                LW = 96;
            const v = new CardView(this, id, LW, { still: true })
                .setPosition(0, 40)
                .setAlpha(0)
                .setSize(LW, LW * RATIO);
            v.setInteractive({ useHandCursor: true }).on('pointerup', () => {
                // aperçu en grand ; un voile capte le toucher suivant (qu'il ne tombe pas sur un bouton dessous) et le ferme
                const close = showPreview(this, id, 1300);
                const veil = this.add
                    .rectangle(W / 2, H / 2, W, H, 0, 0)
                    .setDepth(1500)
                    .setInteractive(); // au-dessus de la zone d'inclinaison de la carte
                veil.once('pointerup', () => {
                    veil.destroy();
                    close();
                });
            });
            const txt = text(this, 0, 40, '×1', 48, '#ffb347').setOrigin(0, 0.5).setAlpha(0);
            chips.push({ icon: v as unknown as Phaser.GameObjects.Image, txt, w: LW + 14 + Math.max(70, txt.width) });
        }
        const layout = () => {
            const GAP = 60,
                tot = chips.reduce((t, c) => t + c.w, 0) + GAP * (chips.length - 1);
            let x = -tot / 2;
            for (const c of chips) {
                c.icon.setX(x + c.icon.displayWidth / 2);
                c.txt.setX(x + c.icon.displayWidth + 14);
                x += c.w + GAP;
            }
        };
        layout();
        const chipObjs = chips.flatMap((c) => [c.icon, c.txt]);
        // compteurs en haut de l'écran (au-dessus du voile) : les gemmes et les trophées y arrivent
        const hud: Phaser.GameObjects.GameObject[] = [];
        const counter = (x: number, key: string, value: number, color: string) => {
            const ic = this.add.image(x, 62, key).setDepth(1103).setAlpha(0);
            ic.setScale(54 / ic.height).setData('s0', ic.scale);
            const tx = text(this, x + 36, 62, String(value), 40, color)
                .setOrigin(0, 0.5)
                .setDepth(1103)
                .setAlpha(0);
            hud.push(ic, tx);
            this.tweens.add({ targets: [ic, tx], alpha: 1, duration: 300, delay: 600 });
            return { ic, tx };
        };
        const gemHud = gemChip
            ? counter(W - (cupChip && won ? 470 : 260), 'gemme_verte', collection.gems - gain, '#8dff7a')
            : null;
        const cupHud =
            cupChip && won ? counter(W - 260, 'i_trophee', Math.max(0, account.trophies ?? 0), '#ffe08a') : null;
        const fly = (
            c: Chip,
            hudc: { ic: Phaser.GameObjects.Image; tx: Phaser.GameObjects.Text },
            total: number,
            from: number,
            tex: string,
            tint: number,
        ) => {
            if (!c.icon.active) return;
            const n = Math.max(1, Math.min(10, Math.round((total - from) / 10) || 1));
            const sx = box.x + c.icon.x * box.scaleX,
                sy = box.y + c.icon.y * box.scaleY;
            flyGems(
                this,
                sx,
                sy,
                hudc.ic.x,
                hudc.ic.y,
                n,
                (i) => {
                    if (!hudc.tx.active) return;
                    hudc.tx.setText(String(Math.round(from + ((total - from) * (i + 1)) / n)));
                    const s0 = hudc.ic.getData('s0') as number;
                    this.tweens.killTweensOf(hudc.ic);
                    this.tweens.add({ targets: hudc.ic, scale: { from: s0 * 1.35, to: s0 }, duration: 180 });
                },
                () => {
                    if (hudc.tx.active) hudc.tx.setText(String(total));
                },
                1104,
                tex,
                tint,
            );
        };
        // en ligne / contre l'ordinateur : trophées gagnés ou perdus (calculés par le serveur), affichés dès qu'ils arrivent
        if (cupChip) {
            const showT = (t: { delta: number; total: number; capped: boolean; bot?: boolean } | null) => {
                if (!cupChip.txt.active) return;
                if (t && this.histDate) setHistoryTrophies(this.histDate, t.delta);
                if (!t) {
                    cupChip.icon.setVisible(false);
                    cupChip.txt.setVisible(false);
                    return;
                }
                const d = t.capped ? 0 : t.delta;
                cupChip.txt
                    .setText(`${d >= 0 ? '+' : '−'}${Math.abs(d)}`)
                    .setColor(d > 0 ? '#ffe08a' : d < 0 ? '#ff9a8a' : '#b3ab98');
                this.tweens.add({ targets: [cupChip.icon, cupChip.txt], alpha: 1, duration: 300 });
                this.tweens.add({
                    targets: cupChip.icon,
                    scale: { from: cupChip.icon.scale * 1.7, to: cupChip.icon.scale },
                    duration: 500,
                    ease: 'Back.out',
                });
                const before = account.trophies ?? t.total - d;
                account.trophies = t.total;
                if (d > 0) {
                    sfx('chime');
                    if (cupHud)
                        this.time.delayedCall(500, () => fly(cupChip, cupHud, t.total, before, 'i_trophee', 0xffd070));
                } else if (cupHud) cupHud.tx.setText(String(t.total));
            };
            // le serveur note la fin de partie au dernier coup : on relit l'état du salon (quelques essais)
            const fetchT = async (tries: number) => {
                if (!on) return;
                const r = await call(`room/state?code=${on.code}&v=0`).catch(() => null);
                const t = (r?.data.trophies ?? null) as { delta: number; total: number; capped: boolean } | null;
                if (t || tries <= 0) showT(t);
                else this.time.delayedCall(800, () => void fetchT(tries - 1));
            };
            this.time.delayedCall(900, () => void fetchT(4));
        }
        const by = chips.length ? 170 : 130;
        // victoire : on avance (Histoire, Défis…) en bouton principal, « Rejouer » en secondaire ; défaite : l'inverse
        // campagne : « Ouvrir le pack » (s'il vient d'être gagné ; sinon il attend dans la boutique) ou « Rejouer »
        // où ramène la suite (bouton de droite) ; la boutique (pack gagné) y ramène aussi par son ←
        const next = this.nextScreen(won, camp);
        const again =
            cr && cr.n > 0
                ? button(
                      this,
                      -180,
                      by,
                      320,
                      cr.n > 1 ? L('Ouvrir les packs', 'Open the packs') : L('Ouvrir le pack', 'Open the pack'),
                      () =>
                          this.scene.start('shop', {
                              back: next.key,
                              backData: next.data,
                              openPending: pendingPacks().length - 1,
                          }),
                      true,
                  )
                : button(
                      this,
                      -180,
                      by,
                      320,
                      L('Rejouer', 'Play again'),
                      () => {
                          this.closeOverlay();
                          if (this.vsHuman()) this.scene.start('deck');
                          else
                              this.scene.restart({
                                  opp: this.start.opp,
                                  campaign: this.start.campaign,
                                  challenge: this.start.challenge,
                              });
                      },
                      !won,
                  );
        if (this.chReward?.title) {
            sub.setText(
                `${sub.text}\n${L(`Titre gagné : ${this.chReward.title}`, `Title earned: ${this.chReward.title}`)}`,
            ).setColor('#ffe08a');
            fit(sub, 740, 90, 34, 20);
            sub.setY(-82);
            t.setY(-178);
        }
        const menu = button(this, 180, by, 320, next.label, () => this.scene.start(next.key, next.data), next.primary);
        if (this.tuto) {
            again.setVisible(false);
            menu.setX(0);
        } // tutoriel : pas de « Rejouer », juste le retour à l'accueil
        const box = this.add.container(W / 2, H / 2, [bg, t, sub, ...chipObjs, again, menu]).setDepth(1101);
        this.overlay = [dim, box, ...hud];
        this.tweens.add({ targets: dim, fillAlpha: 0.75, duration: 300 });
        const gemsIn = (delay: number) => {
            const show = chips.filter((c) => c !== cupChip);
            show.forEach((c, i) => {
                this.tweens.add({ targets: [c.icon, c.txt], alpha: 1, duration: 300, delay: delay + i * 180 });
                this.tweens.add({
                    targets: c.icon,
                    scale: { from: c.icon.scale * 1.6, to: c.icon.scale },
                    duration: 500,
                    delay: delay + i * 180,
                    ease: 'Back.out',
                });
            });
            if (gemChip && gemHud)
                this.time.delayedCall(delay + 900, () =>
                    fly(gemChip, gemHud, collection.gems, collection.gems - gain, 'gemme_verte', 0x8dff7a),
                );
            if (packChip)
                this.tweens.add({
                    targets: packChip.icon,
                    angle: { from: -4, to: 4 },
                    duration: 900,
                    yoyo: true,
                    repeat: -1,
                    ease: 'Sine.inOut',
                    delay: delay + 500,
                });
        };
        if (won) {
            // VICTOIRE : le panneau jaillit et rebondit, pluie de cotillons, gerbes dorées, titre qui pulse
            music.play(this.bossFight() ? 'bossVictory' : 'victory');
            sfx('applaudissements', 0.2); // la foule applaudit
            box.setScale(0.2).setAlpha(0);
            this.tweens.add({
                targets: box,
                scale: 1,
                alpha: 1,
                duration: 700,
                ease: 'Elastic.out',
                easeParams: [1, 0.6],
            });
            this.tweens.add({
                targets: t,
                scale: 1.08,
                duration: 520,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.inOut',
                delay: 700,
            });
            gemsIn(700);
            this.confetti();
            // la coupe tombe sur le panneau, halo doré qui tourne derrière, scintillements
            const rays = this.add
                .image(0, -390, 'spark')
                .setTint(0xffd070)
                .setBlendMode('ADD')
                .setDisplaySize(560, 560)
                .setAlpha(0);
            // campagne : le trophée du héros battu (art/web/tr_<héros>.webp) à la place de la coupe
            // défi : le trophée réglé dans l'admin (chargé par l'écran des défis)
            const storyTrophy =
                storyChapter(this.start.campaign)?.trophy ?? (this.start.challenge ? this.chReward?.trophy : null);
            const trophy =
                storyTrophy && this.textures.exists(storyTrophy)
                    ? storyTrophy
                    : camp?.chapter.trophy && this.textures.exists(camp.chapter.trophy)
                      ? camp.chapter.trophy
                      : null;
            const cup = this.add.image(0, -1200, trophy ?? 'fin_coupe');
            if (trophy) cup.setScale(340 / cup.height);
            else cup.setDisplaySize(300, 300);
            box.addAt(rays, 0);
            box.add(cup);
            this.tweens.add({
                targets: cup,
                y: -390,
                duration: 650,
                delay: 250,
                ease: 'Bounce.out',
                onComplete: () => {
                    sfx('bless');
                    this.tweens.add({ targets: rays, alpha: 0.85, duration: 300 });
                    this.tweens.add({ targets: rays, angle: 360, duration: 6000, repeat: -1 });
                    this.tweens.add({
                        targets: cup,
                        y: -405,
                        angle: { from: -3, to: 3 },
                        duration: 900,
                        yoyo: true,
                        repeat: -1,
                        ease: 'Sine.inOut',
                    });
                    const glint = () => {
                        if (!cup.active) return;
                        sparks(
                            this,
                            box.x + (Math.random() - 0.5) * 220,
                            box.y - 390 + (Math.random() - 0.5) * 220,
                            0xfff0b0,
                            8,
                            260,
                        );
                        this.time.delayedCall(450, glint);
                    };
                    glint();
                },
            });
            [0, 350, 700].forEach((d, i) =>
                this.time.delayedCall(d, () => {
                    sparks(this, W / 2 + (i - 1) * 260, H / 2 - 220, [0xffd070, 0xfff0b0, 0x8dd8ff][i], 45, 900);
                    sfx('chime');
                }),
            );
        } else if (!draw) {
            // DÉFAITE : le panneau tombe du ciel, s'écrase, rebondit mollement puis reste pendu de travers
            music.play('defeat');
            box.setY(-H * 0.6).setAngle(-4);
            sfx('lose');
            this.tweens.chain({
                targets: box,
                tweens: [
                    { y: H / 2, angle: 0, duration: 520, ease: 'Quad.in' },
                    { y: H / 2 - 40, angle: 3, duration: 160, ease: 'Sine.out' },
                    { y: H / 2, angle: 0, duration: 140, ease: 'Sine.in' },
                    { angle: 9, y: H / 2 + 26, duration: 900, ease: 'Bounce.out', delay: 380 },
                ],
            });
            this.time.delayedCall(520, () => {
                sfx('heart');
                sfx('death', 0.05);
                sfx('huee', 0.25); // la foule hue
                shake(this, 0.018);
                fx(this, 'fx_poussiere', W / 2 - 330, H / 2 + 300, 260);
                fx(this, 'fx_poussiere', W / 2 + 330, H / 2 + 300, 260);
                sparks(this, W / 2, H / 2 + 300, 0x9a8a70, 30, 500);
            });
            // un clou lâche : la planche pivote, petit éclat de bois au coin
            this.time.delayedCall(1100, () => {
                sfx('place');
                sparks(this, W / 2 - 400, H / 2 - 290, 0xc89060, 14, 380);
            });
            this.tweens.add({ targets: t, angle: -6, y: t.y + 10, duration: 900, delay: 1100, ease: 'Bounce.out' });
            gemsIn(1300);
            // le crâne s'écrase sur le panneau (et penche avec lui), un peu de fumée
            // (posé SUR le bord haut du panneau, entièrement visible ; pas de fumée en boucle : elle rejouait un bruit de carte)
            const skull = this.add
                .image(0, -1400, 'fin_crane')
                .setDisplaySize(230, 230)
                .setAngle(-20)
                .setOrigin(0.5, 0.92);
            box.add(skull);
            this.tweens.add({
                targets: skull,
                y: -292,
                angle: 4,
                duration: 700,
                delay: 700,
                ease: 'Bounce.out',
                onComplete: () => {
                    sfx('thud');
                    this.tweens.add({
                        targets: skull,
                        angle: 9,
                        duration: 1400,
                        yoyo: true,
                        repeat: -1,
                        ease: 'Sine.inOut',
                    });
                },
            });
        } else {
            box.setScale(0.6).setAlpha(0);
            this.tweens.add({ targets: box, scale: 1, alpha: 1, duration: 350, ease: 'Back.out' });
            music.stop();
            gemsIn(400);
        }
    },
};
