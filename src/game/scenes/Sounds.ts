// Page des sons : chaque bruitage du jeu, déclenché avec l'animation où on l'entend en partie.
// Ouverte par l'adresse du jeu suivie de #sons (outil de réglage, pas de bouton dans les menus).
import * as Phaser from 'phaser';
import { L } from '../../i18n.ts';
import { music, ouch, sfx } from '../audio.ts';
import { CardView } from '../card.ts';
import { fist, heartShatter, impact, shoot, type Victim } from '../projectiles.ts';
import { fistFx, meleeFx, type Elem } from '../elements.ts';
import {
    button,
    clipView,
    cover,
    dragScroll,
    fit,
    fx,
    H,
    LAND,
    ribbonTitle,
    shake,
    sparks,
    text,
    tween,
    W,
    wait,
} from '../ui.ts';

type Entry = { label: string; play: () => Promise<void> | void };
type Group = { title: string; items: Entry[] };

export class SoundsScene extends Phaser.Scene {
    constructor() {
        super('sons');
    }
    private busy = false;

    create() {
        cover(this, 'fond_menu');
        music.stop();
        ribbonTitle(
            this,
            W / 2,
            LAND ? 70 : 110,
            L('Les sons du jeu', 'Game sounds'),
            LAND ? 700 : 900,
            LAND ? 50 : 60,
        );

        // scène d'exemple : attaquant (Humain) à gauche, cible au centre, Cœur à droite
        const stageY = LAND ? 330 : 470,
            cw = LAND ? 190 : 230;
        const ax = W * (LAND ? 0.2 : 0.18),
            tx = W * 0.5,
            hx = W * (LAND ? 0.8 : 0.82);
        const att = new CardView(this, 'h_fantassin', cw, { compact: true, still: true }).setPosition(ax, stageY);
        let target = new CardView(this, 'o_grunt', cw, { compact: true, still: true }).setPosition(tx, stageY);
        const heart = this.add.image(hx, stageY, 'i_coeur');
        heart.setScale((cw * 0.75) / Math.max(heart.width, heart.height));
        const size = cw;

        const reset = () => {
            target.destroy();
            target = new CardView(this, 'o_grunt', cw, { compact: true, still: true }).setPosition(tx, stageY);
        };
        const lunge = async (x: number, y: number, boom: string | null, el: Elem = 'physique', look?: string) => {
            sfx('swing');
            await tween(this, {
                targets: att,
                x: ax + (x - ax) * 0.25,
                y: stageY - 20,
                angle: -6,
                scale: 1.12,
                duration: 130,
                ease: 'Sine.out',
            });
            await tween(this, { targets: att, x: ax + (x - ax) * 0.72, y, angle: 4, duration: 110, ease: 'Cubic.in' });
            impact(this, el, x, y, size, undefined, boom, look);
            await tween(this, { targets: att, x: ax, y: stageY, angle: 0, scale: 1, duration: 220, ease: 'Back.out' });
        };
        const die = async (cry: string) => {
            fx(this, 'fx_impact', tx, stageY, size * 1.2, 0, false);
            sfx(cry);
            sparks(this, tx, stageY, 0xffb070, 20);
            shake(this);
            await tween(this, {
                targets: target,
                angle: { from: -6, to: 6 },
                scale: 1.08,
                duration: 70,
                yoyo: true,
                repeat: 2,
            });
            await tween(this, { targets: target, alpha: 0, scale: 0.6, duration: 300 });
            await wait(this, 300);
            reset();
        };
        const shot = (e: Elem, v: Victim = 'monstre') =>
            shoot(this, e, ax, stageY, v === 'coeur' ? hx : tx, stageY, size, 0, v);
        const onCard = (key: string, snd?: string) => {
            fx(this, key, tx, stageY, size * 1.3, 0, !snd);
            if (snd) sfx(snd);
        };
        const play = (s: string) => () => {
            sfx(s);
        };
        const arrive = async (id: string, snd: string, delay = 0.12) => {
            const v = new CardView(this, id, cw, { compact: true, still: true }).setPosition(tx, -cw);
            target.setVisible(false);
            sfx('card');
            sfx(snd, delay);
            await tween(this, { targets: v, y: stageY, duration: 280, ease: 'Cubic.out' });
            fx(this, 'fx_poussiere', tx, stageY + cw * 0.4, cw * 1.5, 0, false);
            sfx('pose');
            await wait(this, 900);
            v.destroy();
            target.setVisible(true);
        };

        const groups: Group[] = [
            {
                title: L('Corps à corps', 'Melee'),
                items: [
                    {
                        label: L('Lame dans la chair', 'Blade into flesh'),
                        play: () => lunge(tx, stageY, 'chair', 'physique', meleeFx('h_fantassin', 'normal')),
                    },
                    {
                        label: L('Coup fatal (sanglant)', 'Killing blow (bloody)'),
                        play: async () => {
                            await lunge(tx, stageY, 'coup_sanglant', 'physique', meleeFx('h_fantassin', 'fatal'));
                            await die('death');
                        },
                    },
                    {
                        label: L('Armure brisée', 'Armor broken'),
                        play: () => {
                            fx(this, 'fx_armure', tx, stageY, size, 0, false);
                            return lunge(tx, stageY, 'coup_armure', 'physique', meleeFx('h_fantassin', 'armure')).then(
                                () => sfx('armure_casse'),
                            );
                        },
                    },
                    {
                        label: L('Coup de poing', 'Punch'),
                        play: () => {
                            this.time.delayedCall(240, () => fist(this, fistFx('o_brute'), tx, stageY, size));
                            return lunge(tx, stageY, 'poing', 'physique', 'fx_poing');
                        },
                    },
                    { label: L('Coup sacré', 'Holy strike'), play: () => lunge(tx, stageY, 'hit', 'sacre') },
                    {
                        label: L('Humain blessé (aïe)', 'Human hurt (ouch)'),
                        play: async () => {
                            this.time.delayedCall(240, () => ouch('humain'));
                            await lunge(tx, stageY, 'hit', 'physique');
                        },
                    },
                    {
                        label: L('Monstre blessé (aïe)', 'Monster hurt (ouch)'),
                        play: async () => {
                            this.time.delayedCall(240, () => ouch('monstre'));
                            await lunge(tx, stageY, 'hit', 'physique');
                        },
                    },
                    {
                        label: L('Coup au Cœur', 'Hit on the Heart'),
                        play: async () => {
                            await lunge(hx, stageY, null);
                            sfx('heart');
                        },
                    },
                ],
            },
            {
                title: L('Tirs et sorts', 'Shots and spells'),
                items: [
                    { label: L('Flèche sur un humain', 'Arrow on a human'), play: () => shot('fleche', 'humain') },
                    { label: L('Flèche sur un monstre', 'Arrow on a monster'), play: () => shot('fleche', 'monstre') },
                    { label: L('Flèche sur le Cœur', 'Arrow on the Heart'), play: () => shot('fleche', 'coeur') },
                    { label: L('Flèche enflammée', 'Fire arrow'), play: () => shot('fleche_feu') },
                    { label: L('Flèche empoisonnée', 'Poison arrow'), play: () => shot('fleche_poison') },
                    { label: L('Hache lancée', 'Thrown axe'), play: () => shot('hache') },
                    { label: L('Boulet / coup de feu', 'Cannonball / gunshot'), play: () => shot('boulet') },
                    { label: L('Crachat', 'Spit'), play: () => shot('crachat') },
                    { label: L('Boule de feu', 'Fireball'), play: () => shot('feu') },
                    { label: L('Givre', 'Frost'), play: () => shot('glace') },
                    { label: L('Poison', 'Poison'), play: () => shot('poison') },
                    { label: L('Foudre', 'Lightning'), play: () => shot('foudre') },
                    { label: L('Arcane', 'Arcane'), play: () => shot('arcane') },
                    { label: L('Lumière sacrée', 'Holy light'), play: () => shot('sacre') },
                    { label: L('Ombre', 'Shadow'), play: () => shot('ombre') },
                    { label: L('Nature', 'Nature'), play: () => shot('nature') },
                ],
            },
            {
                title: L('Voix', 'Voices'),
                items: [
                    {
                        label: L('Cri de guerre (costaud)', 'Battle cry (tough guy)'),
                        play: () => arrive('o_roi_orc', 'cri'),
                    },
                    { label: L('Poule guerrière', 'War Hen'), play: () => arrive('h_x_poule', 'poule') },
                    {
                        label: L('Petit cri de fée (à l’entrée)', 'Small fairy cry (on play)'),
                        play: () => arrive('fe_farfadet_acrobate', 'cri_petit'),
                    },
                    {
                        label: L('Rot (glouton, taverne)', 'Burp (glutton, tavern)'),
                        play: () => arrive('o_goinfre', 'rot', 0.7),
                    },
                    { label: L('Mort d’une créature', 'Creature dies'), play: () => die('death') },
                    { label: L('Mort d’un humain', 'A human dies'), play: () => die('mort_humain') },
                ],
            },
            {
                title: L('Effets', 'Effects'),
                items: [
                    { label: L('Soin', 'Heal'), play: () => onCard('fx_soin') },
                    { label: L('Renfort (bonus)', 'Reinforcement (buff)'), play: () => onCard('fx_renfort') },
                    { label: L('Armure gagnée', 'Armor gained'), play: () => onCard('fx_armure') },
                    { label: L('Bénédiction', 'Blessing'), play: () => onCard('fx_lumiere', 'bless') },
                    { label: L('Empoisonné', 'Poisoned'), play: () => onCard('fx_poison') },
                    { label: L('Endormi', 'Put to sleep'), play: () => onCard('fx_nuage', 'nuit') },
                    {
                        label: L('Rage', 'Rage'),
                        play: () => {
                            sfx('rage');
                            fx(this, 'fx_flamme', tx, stageY, size * 1.2, 0, false);
                            const e = this.add.image(tx, stageY - cw * 0.12, 'fx_rage').setDepth(1000);
                            const k = (cw * 0.62) / Math.max(e.width, e.height);
                            e.setScale(k * 0.2);
                            return new Promise<void>((done) =>
                                this.tweens.chain({
                                    targets: e,
                                    tweens: [
                                        { scale: k * 1.15, duration: 220, ease: 'Back.out' },
                                        { angle: { from: -9, to: 9 }, duration: 60, yoyo: true, repeat: 4 },
                                        { alpha: 0, y: e.y - cw * 0.2, angle: 0, duration: 380, delay: 250 },
                                    ],
                                    onComplete: () => {
                                        e.destroy();
                                        done();
                                    },
                                }),
                            );
                        },
                    },
                    { label: L('Ding (récompense)', 'Ding (reward)'), play: play('chime') },
                ],
            },
            {
                title: L('Partie', 'Match'),
                items: [
                    { label: L('Carte jouée', 'Card played'), play: play('card') },
                    { label: L('Pioche', 'Draw'), play: play('draw') },
                    {
                        label: L('Carte qui frappe le plateau (paf)', 'Card slams the board (thwack)'),
                        play: () => onCard('fx_poussiere', 'pose'),
                    },
                    { label: L('Fin de tour', 'End of turn'), play: play('turn') },
                    {
                        label: L('Passage Jour / Nuit', 'Day / Night change'),
                        play: () => {
                            onCard('fx_soleil', 'astre');
                        },
                    },
                    {
                        label: L('Tombée de la nuit', 'Nightfall'),
                        play: () => {
                            onCard('fx_lune', 'astre_nuit');
                        },
                    },
                    {
                        label: L('Cœur de cristal brisé', 'Crystal Heart shatters'),
                        play: async () => {
                            const hsz = heart.displayWidth;
                            heart.setAlpha(0);
                            heartShatter(this, hx, stageY, hsz, () => {
                                heart.setTexture('coeur_vide').setDisplaySize(hsz, hsz);
                                heart.setAlpha(1);
                            });
                            await wait(this, 2200);
                            heart.setTexture('i_coeur').setDisplaySize(hsz, hsz);
                        },
                    },
                    { label: L('Défaite', 'Defeat'), play: play('lose') },
                    { label: L('La foule hue', 'The crowd boos'), play: play('huee') },
                    { label: L('Applaudissements', 'Applause'), play: play('applaudissements') },
                    { label: L('Page tournée', 'Page turn'), play: play('page') },
                ],
            },
            {
                title: L('Événements', 'Events'),
                items: [
                    { label: L('Brouillard', 'Fog'), play: () => onCard('fx_brume_a', 'evt_e_brouillard') },
                    {
                        label: L('Pluie de flèches', 'Arrow rain'),
                        play: () => onCard('fx_fleche', 'evt_e_pluie_fleches'),
                    },
                    {
                        label: L('Terre brûlée', 'Scorched earth'),
                        play: () => onCard('fx_brasier', 'evt_e_terre_brulee'),
                    },
                    { label: L('Aube', 'Dawn'), play: () => onCard('fx_soleil', 'evt_e_aube') },
                    { label: L('Marché noir', 'Black market'), play: () => onCard('fx_bourse', 'evt_e_marche_noir') },
                    { label: L('Convoi', 'Convoy'), play: () => onCard('fx_chariot', 'evt_e_convoi') },
                    { label: L('Charge', 'Charge'), play: () => onCard('fx_cavalier', 'evt_e_charge') },
                    { label: L('Éclipse', 'Eclipse'), play: () => onCard('fx_eclipse', 'evt_e_eclipse') },
                ],
            },
            {
                title: L('Boutique et interface', 'Shop and interface'),
                items: [
                    { label: L('Ouverture d’un pack', 'Pack opening'), play: play('pack') },
                    { label: L('Carte rare', 'Rare card'), play: play('eclat_rare') },
                    {
                        label: L('Carte légendaire', 'Legendary card'),
                        play: () => {
                            sfx('eclat_rare');
                            sfx('fanfare_legendaire', 0.12);
                        },
                    },
                    { label: L('Gemmes', 'Gems'), play: play('gemmes') },
                    { label: L('Médaille', 'Medal'), play: play('medaille') },
                    { label: L('Clic', 'Click'), play: play('click') },
                    { label: L('Survol', 'Hover'), play: play('tic') },
                    { label: L('Action refusée', 'Refused action'), play: play('nope') },
                ],
            },
        ];

        // liste à faire défiler sous la scène d'exemple
        const top = stageY + cw * 0.95,
            bottom = H - 30,
            cols = LAND ? 4 : 2,
            gap = 18;
        const bw = Math.min(LAND ? 430 : 480, (W - 80 - gap * (cols - 1)) / cols),
            bh = LAND ? 86 : 104;
        const sheet = this.add.container(0, 0);
        let y = 10;
        for (const g of groups) {
            const t = text(this, W / 2, y + 30, g.title, LAND ? 40 : 46, '#ffd98a');
            fit(t, W - 80, 60, LAND ? 40 : 46, 20);
            sheet.add(t);
            y += 80;
            g.items.forEach((it, i) => {
                const c = i % cols,
                    r = Math.floor(i / cols);
                const x0 = W / 2 - ((cols - 1) * (bw + gap)) / 2 + c * (bw + gap);
                sheet.add(
                    button(
                        this,
                        x0,
                        y + r * (bh + gap) + bh / 2,
                        bw,
                        it.label,
                        () => {
                            if (this.busy) return;
                            this.busy = true;
                            void Promise.resolve(it.play()).finally(() => {
                                this.busy = false;
                            });
                        },
                        false,
                        bh,
                    ),
                );
            });
            y += Math.ceil(g.items.length / cols) * (bh + gap) + 20;
        }
        sheet.y = top;
        clipView(this, sheet, { x: 0, y: top, w: W, h: bottom - top });
        const min = Math.min(0, bottom - top - y);
        dragScroll(this, 'y', min, (v) => {
            sheet.y = top + v;
        });
    }
}
