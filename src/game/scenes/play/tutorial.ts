// Partie guidée (première connexion) : scénario écrit, une étape à la fois, zones touchables et repère doré.
// Méthodes de PlayScene (this : la scène), recopiées sur son prototype dans Play.ts.

import * as Phaser from 'phaser';
import { CARD_BY_ID, CARDS_OF } from '../../../cards/index.ts';
import { CONFIG } from '../../../config.ts';
import { canMove as canMoveC, costOf, isRanged, isReady, legalActions, newGame, mulberry32 } from '../../../engine.ts';
import { HERO_BY_ID, HEROES_OF } from '../../../heroes.ts';
import { L } from '../../../i18n.ts';
import type { Action, Faction, GameState } from '../../../types.ts';
import { sfx } from '../../audio.ts';
import { state } from '../../state.ts';
import { fit, FONT_BODY, H, LAND, OY, text, W, wait } from '../../ui.ts';
import type { PlayScene } from '../Play.ts';
import { type Side, cid, BOARD_CW, HAND_CW, Y, slotX, rowY, INFO } from './shared.ts';
import { RATIO } from '../../card.ts';

export const TUTO: {
    text: string;
    extra?: boolean;
    cont?: boolean;
    at?: string;
    zones?: string[];
    skip?: (g: GameState, me: Side) => boolean;
    allow?: (a: Action, g: GameState, me: Side) => boolean;
    enter?: (g: GameState, me: Side) => void;
}[] = [
    {
        text: L(
            'Bienvenue sur le champ de bataille ! Ton but : détruire le Cœur adverse (en haut). Ici, il ne lui reste que 2 PV.',
            'Welcome to the battlefield! Your goal: destroy the enemy Heart (at the top). Here, it only has 2 HP left.',
        ),
        cont: true,
        at: 'coeurAdv',
    },
    {
        text: L(
            'En bas, c’est ton Cœur à toi. Chaque coup qui l’atteint lui retire 1 PV, peu importe la puissance de l’attaque. S’il tombe à 0 PV, tu as perdu : protège-le !',
            'At the bottom is your own Heart. Every hit that reaches it takes 1 HP, however strong the attack. If it drops to 0 HP, you lose: protect it!',
        ),
        cont: true,
        at: 'coeurMoi',
    },
    {
        text: L(
            `Voici ta Lueur ★ : elle paie tes cartes. Une de plus à chaque tour (${CONFIG.MAX_MANA} au plus), rechargée à chaque tour : dépense-la, elle ne se garde pas.`,
            `This is your Glimmer ★: it pays for your cards. One more each turn (${CONFIG.MAX_MANA} at most), refilled every turn: spend it, it doesn’t carry over.`,
        ),
        cont: true,
        at: 'lueur',
    },
    {
        text: L(
            'Lis une carte : en haut à gauche, son coût en Lueur. En bas, son ATQ (les dégâts qu’elle inflige) et ses PV (à 0, elle meurt). Le médaillon du haut : épée = corps à corps, arc = tir.',
            'Reading a card: top left, its Glimmer cost. At the bottom, its ATK (the damage it deals) and its HP (at 0, it dies). The top medallion: sword = melee, bow = ranged.',
        ),
        cont: true,
        at: 'carte:h_archer_novice',
    },
    {
        text: L(
            'Ton camp a 2 lignes. La 1re ligne, devant, encaisse les coups : au corps à corps, l’ennemi ne peut frapper que la 1re ligne… ou une créature de 2e ligne qui n’a personne devant elle.',
            'Your side has 2 rows. The front row takes the hits: in melee, the enemy can only strike the front row… or a back-row creature with nobody in front of it.',
        ),
        cont: true,
        at: 'ligne1',
    },
    {
        text: L(
            'La 2e ligne, derrière, est l’abri des tireurs : ils tirent de là sur n’importe quelle cible, sans subir de riposte. Astuce : un tireur caché derrière un de tes Gardes est intouchable au corps à corps !',
            'The back row is the shooters’ shelter: from there they hit any target and take no retaliation. Tip: a shooter hidden behind one of your Guards can’t be reached in melee!',
        ),
        cont: true,
        at: 'ligne2',
    },
    {
        text: L(
            'À toi : pose l’Archer novice en 2e ligne, derrière un Garde. En arrivant, il tire sur la créature ennemie de ton choix. (Lueur bonus pour ce tutoriel.)',
            `Your move: place the ${CARD_BY_ID.h_archer_novice.name} in the back row, behind a Guard. When it arrives, it shoots the enemy creature of your choice. (Bonus Glimmer for this tutorial.)`,
        ),
        at: 'main:h_archer_novice',
        // l'Archer coûte plus que la Lueur du 1er tour : on complète juste ce qu'il faut pour le poser
        enter: (g, me) => {
            g.players[me].mana = Math.max(g.players[me].mana, costOf(g, 'h_archer_novice'));
        },
        zones: ['main:h_archer_novice', 'videsMoi1'],
        allow: (a, g, me) =>
            a.type === 'play' &&
            g.players[me].hand[a.handIdx] === 'h_archer_novice' &&
            a.row === 1 &&
            a.slot !== CONFIG.ROW_SIZE - 1,
    },
    {
        text: L(
            'Une créature qui vient d’arriver dort (zzz) : elle attaquera au prochain tour. Tes Gardes aussi dorment au tout premier tour. Termine ton tour.',
            'A creature that just arrived is asleep (zzz): it will attack next turn. Your Guards are asleep on the very first turn too. End your turn.',
        ),
        at: 'fin',
        zones: ['fin'],
        allow: (a) => a.type === 'endTurn',
    },
    {
        text: L(
            'Aïe, l’orc a attaqué ! Un de ses Gardes a abattu le tien à droite : sa carte part à la défausse. Ta colonne de droite est vide, c’est une brèche : un autre Garde en a profité pour frapper ton Cœur (−1 PV).',
            'Ouch, the orc attacked! One of their Guards took down yours on the right: its card goes to the discard pile. Your right column is now empty, that’s a breach: another Guard used it to hit your Heart (−1 HP).',
        ),
        cont: true,
        at: 'coeurMoi',
        extra: true,
        skip: (g, me) => g.players[me].heart >= tutoMemory.heart0,
    },
    {
        text: L(
            'La nuit est tombée ! Le Jour et la Nuit alternent à chaque tour complet : c’est indiqué ici, en haut.',
            'Night has fallen! Day and Night alternate every full round: it’s shown here, at the top.',
        ),
        cont: true,
        at: 'cycle',
    },
    {
        text: L(
            'Certaines cartes changent selon le moment : le Grunt que l’orc vient de poser gagne +1 ATQ la nuit. Quand son bonus est actif, l’image de la carte se dore.',
            `Some cards change with the time: the ${CARD_BY_ID.o_grunt.name} the orc just played gets +1 ATK at night. When its bonus is active, the card’s picture turns golden.`,
        ),
        cont: true,
        at: 'grunt',
        skip: (g, me) => !g.players[1 - me].board.some((c) => c.cardId === 'o_grunt'),
    },
    {
        text: L(
            'À toi ! Attaque au corps à corps : touche ton Garde entouré d’or, puis le Garde adverse. Les deux se rendent les coups (riposte) : regarde toujours si ta créature survit à la riposte avant d’attaquer.',
            'Your turn! Melee attack: tap your Guard circled in gold, then the enemy Guard. Both hit each other (retaliation): always check that your creature survives the retaliation before attacking.',
        ),
        at: 'monGarde',
        zones: ['mesMelee', 'ennemis'],
        allow: (a, g, me) =>
            a.type === 'attack' && typeof a.target === 'number' && !isRanged(g.players[me].board[a.attacker]),
    },
    {
        text: L(
            'Ton Archer est un tireur (badge bleu) : il tire depuis la 2e ligne sur n’importe quelle cible, sans riposte. Abats le Grunt avant qu’il ne frappe fort cette nuit.',
            `Your Archer is a ranged unit (blue badge): it shoots from the back row at any target, with no retaliation. Take down the ${CARD_BY_ID.o_grunt.name} before it hits hard tonight.`,
        ),
        at: 'archer',
        zones: ['archer', 'ennemis'],
        allow: (a, g, me) =>
            a.type === 'attack' && typeof a.target === 'number' && isRanged(g.players[me].board[a.attacker]),
    },
    {
        text: L(
            'Ton héros a un pouvoir, une fois par tour. Touche le portrait de Dame Aube, puis ton Garde qui n’a pas encore attaqué : +1/+1.',
            `Your hero has a power, once per turn. Tap ${HERO_BY_ID.h_aube.name}’s portrait, then your Guard that hasn’t attacked yet: +1/+1.`,
        ),
        at: 'portrait',
        zones: ['portrait', 'mesMeleeLibres'],
        allow: (a, g, me) => {
            if (a.type !== 'power') return false;
            // pouvoir modifié dans l'admin (plus une cible alliée) : tout lancer convient, sinon le tutoriel bloquerait
            if (HERO_BY_ID.h_aube.power.target !== 'ally') return true;
            const guard = a.idx === undefined ? undefined : g.players[me].board[a.idx];
            return !!guard && !guard.attacked && !isRanged(guard);
        },
    },
    {
        text: L(
            'Chez l’adversaire, une colonne entière (1re et 2e ligne) est vide : c’est une brèche ! Son Cœur est à portée : frappe-le avec ton Garde renforcé. Même renforcé, un coup ne retire que 1 PV au Cœur.',
            'On your opponent’s side, a whole column (front and back row) is empty: that’s a breach! Their Heart is in reach: hit it with your boosted Guard. Even boosted, a hit only takes 1 HP from the Heart.',
        ),
        at: 'coeurAdv',
        zones: ['mesMeleeLibres', 'coeurAdv'],
        allow: (a) => a.type === 'attack' && a.target === 'heart',
    },
    {
        text: L(
            'Plus personne ne peut agir et plus de Lueur : termine ton tour.',
            'Nobody can act and you’re out of Glimmer: end your turn.',
        ),
        at: 'fin',
        zones: ['fin'],
        allow: (a) => a.type === 'endTurn',
    },
    {
        text: L(
            'L’orc a posé une Brute avec Rempart (le petit mur) et un Cogneur. Tant qu’un Rempart est là, il protège les autres créatures et le Cœur : il faut l’abattre d’abord. (Lueur bonus pour ce tutoriel.)',
            `The orc played a ${CARD_BY_ID.o_brute.name} with Bulwark (the little wall) and a ${CARD_BY_ID.o_cogneur.name}. While a Bulwark stands, it protects the other creatures and the Heart: you have to take it down first. (Bonus Glimmer for this tutorial.)`,
        ),
        cont: true,
        at: 'rempart',
        enter: (g, me) => {
            g.players[me].mana = 7;
        },
    },
    {
        text: L(
            'Les sorts agissent tout de suite. Lance le Javelot sur la Brute (3 dégâts).',
            `Spells take effect right away. Cast the ${CARD_BY_ID.h_s_javelot.name} on the ${CARD_BY_ID.o_brute.name} (3 damage).`,
        ),
        at: 'main:h_s_javelot',
        zones: ['main:h_s_javelot', 'ennemis', 'lancer'],
        allow: (a, g, me) => a.type === 'play' && g.players[me].hand[a.handIdx] === 'h_s_javelot',
    },
    // sort d'emplacement : on bénit la case vide de la brèche, le Milicien qui la bouche en profitera
    {
        text: L(
            'Attention : chez toi aussi une colonne est vide (panneau ⚠ sur ton portrait), ton Cœur est exposé ! Avant de la boucher, prépare la place.',
            'Careful: one of your columns is empty too (⚠ sign on your portrait), your Heart is exposed! Before plugging it, prepare the spot.',
        ),
        cont: true,
        at: 'brecheMoi',
        skip: (g, me) => tutoBreach(g, me) === undefined,
    },
    {
        text: L(
            'Un sort d’emplacement marque une case vide : un piège chez l’ennemi, une bénédiction chez toi. Lance Terre consacrée sur ta colonne vide.',
            `A slot spell marks an empty slot: a trap on the enemy’s side, a blessing on yours. Cast ${CARD_BY_ID.h_s_terre_consacree.name} on your empty column.`,
        ),
        at: 'main:h_s_terre_consacree',
        zones: ['main:h_s_terre_consacree', 'brecheMoi'],
        skip: (g, me) => tutoBreach(g, me) === undefined,
        allow: (a, g, me) =>
            a.type === 'play' &&
            g.players[me].hand[a.handIdx] === 'h_s_terre_consacree' &&
            a.row === 0 &&
            a.slot === tutoBreach(g, me),
    },
    {
        text: L(
            'L’emplacement est béni (bordure dorée). La première créature qui s’y pose reçoit +2 PV et l’Armure. Pose le Milicien dessus pour boucher la brèche.',
            `The slot is blessed (golden border). The first creature to land there gets +2 HP and Armor. Place the ${CARD_BY_ID.h_milicien.name} on it to plug the breach.`,
        ),
        at: 'main:h_milicien',
        zones: ['main:h_milicien', 'brecheMoi'],
        allow: (a, g, me) =>
            a.type === 'play' &&
            g.players[me].hand[a.handIdx] === 'h_milicien' &&
            a.slot !== undefined &&
            !g.players[me].board.some((c) => c.slot === a.slot),
    },
    // il peut rester un trou (deux colonnes vides) : on apprend alors à déplacer une créature d'une colonne pleine
    {
        text: L(
            'Il reste une colonne vide ! Déplace une créature d’une colonne qui en a deux vers le trou (un déplacement par tour, à la place de son attaque).',
            'There’s still an empty column! Move a creature from a column that has two into the gap (one move per turn, instead of its attack).',
        ),
        at: 'brecheMoi',
        zones: ['mesDoublees', 'brecheMoi'],
        extra: true,
        skip: (g, me) => tutoBreach(g, me) === undefined,
        allow: (a, g, me) => {
            const b = g.players[me].board;
            const c = b[(a as { idx?: number }).idx ?? -1];
            return (
                a.type === 'move' &&
                !!c &&
                !b.some((x) => x.slot === a.slot) &&
                b.some((x) => x !== c && x.slot === c.slot)
            );
        },
    },
    {
        text: L(
            'Plus de cartes utiles ? Le Ravitaillement fait piocher 1 carte pour 2 Lueur, autant de fois que tu peux payer. ' +
                (LAND ? 'Clique sur ta pioche.' : 'Touche ta pioche.'),
            'Out of useful cards? Supply draws 1 card for 2 Glimmer, as often as you can pay. ' +
                (LAND ? 'Click your deck.' : 'Tap your deck.'),
        ),
        at: 'pioche',
        zones: ['pioche'],
        allow: (a) => a.type === 'supply',
    },
    {
        text: L(
            'La voie est libre : achève le Cœur adverse avec une créature qui peut encore attaquer !',
            'The way is clear: finish off the enemy Heart with a creature that can still attack!',
        ),
        at: 'coeurAdv',
        allow: () => true,
    },
];

/** PV de mon Cœur au début du tutoriel (pour savoir si l'orc l'a frappé). */
export const tutoMemory = { heart0: 0 };

/** Première colonne vide chez moi (brèche), ou undefined. */
export function tutoBreach(g: GameState, me: Side) {
    const b = g.players[me].board;
    return Array.from({ length: CONFIG.ROW_SIZE }, (_, i) => i).find((i) => !b.some((c) => c.slot === i));
}

export const tutorialMethods = {
    /** Zones touchables de l'étape en cours (cercles) ; null = tout est permis. */
    /** Zones cliquables pendant le tuto ; le drapeau blanc répond toujours : on peut quitter la partie guidée
     *  quand on veut (sans rien gagner, elle ne rapporte rien tant qu'elle n'est pas finie). */
    tutoZones(this: PlayScene): { x: number; y: number; r: number }[] | null {
        if (this.overlay.length) return null; // fenêtre ouverte (capituler, journal…) : elle répond normalement
        const z = this.tutoZonesStep();
        // toujours actifs : drapeau blanc (quitter), lexique et son (ordinateur) ; drapeau et menu d'options (téléphone)
        const top = LAND
            ? [{ x: 72, y: Y.top, r: 70 }, ...[350, 450].map((x) => ({ x, y: Y.top, r: 55 }))]
            : [
                  { x: 72, y: Y.top, r: 70 },
                  { x: 182, y: Y.top, r: 60 },
              ];
        return z ? [...z, ...top] : null;
    },

    tutoZonesStep(this: PlayScene): { x: number; y: number; r: number }[] | null {
        const st = TUTO[this.tutoStep];
        if (this.g.winner !== null) return null; // partie finie : l'écran de fin (Rejouer, Menu) doit répondre
        if (!st || this.g.active !== this.me) return [];
        if (st.cont) return []; // lecture : seul « Continuer » (au-dessus du calque) répond
        // seul l'endroit montré par le repère doré répond (les boutons système du haut sont ajoutés par tutoZones)
        const w = this.tutoWhere();
        if (!w) return [];
        // carte en main : tout le cercle répond (l'appui hors de la carte la choisit, voir tutoHandTap)
        return [w];
    },

    /**
     * Carte de la main montrée par l'étape en cours, si l'appui en (x, y) tombe dans son cercle mais pas sur la carte
     * elle-même (la carte soulevée au survol laisse le bas du cercle vide) : c'est au calque de la choisir.
     */
    tutoHandMiss(this: PlayScene, x: number, y: number): string | null {
        const st = TUTO[this.tutoStep];
        if (!st?.at?.startsWith('main:') || st.cont || this.selHand || this.aimPlace || this.g.active !== this.me)
            return null;
        const w = this.tutoWhere();
        if (!w || (x - w.x) ** 2 + (y - w.y) ** 2 > w.r * w.r) return null;
        const key = [...this.hand.keys()].find((k) => cid(k) === st.at!.slice(5));
        const card = key ? this.hand.get(key) : undefined;
        if (!key || !card || card.getBounds().contains(x, y)) return null; // sur la carte : elle répond seule
        return key;
    },

    /** Calque invisible par-dessus le jeu : il avale tout appui hors des zones de l'étape (le tutoriel guide pas à pas). */
    tutoBlocker(this: PlayScene) {
        this.input.setTopOnly(true);
        const z = this.add.zone(0, 0, W, H).setOrigin(0, 0).setDepth(1400);
        z.setInteractive(new Phaser.Geom.Rectangle(0, 0, W, H), (_area: unknown, x: number, y: number) => {
            const ok = this.tutoZones();
            if (ok === null) return false; // jeu libre : le calque laisse tout passer
            if (this.tutoHandMiss(x, y)) return true; // cercle d'une carte en main, à côté de la carte : le calque la choisit
            return !ok.some((c) => (x - c.x) ** 2 + (y - c.y) ** 2 <= c.r * c.r); // dans une zone : on laisse passer
        });
        z.on('pointerdown', (p: Phaser.Input.Pointer) => {
            if (this.busy || this.g.active !== this.me) return;
            const key = this.tutoHandMiss(p.worldX, p.worldY);
            if (key && costOf(this.g, cid(key)) <= this.g.players[this.me].mana) {
                // comme un appui sur la carte : elle est choisie, prête à poser
                this.selAtt = null;
                this.selMove = null;
                this.selHand = key;
                sfx('card');
                void this.refresh();
                return;
            }
            if (this.tutoZones() !== null) sfx('nope');
        });
    },

    /** Mise en place du tutoriel : Humains contre Orcs, mains et Cœur adverse choisis. */
    startTuto(this: PlayScene) {
        const deck = (f: Faction) =>
            CARDS_OF[f]
                .filter((c) => c.basic && c.collectible)
                .map((c) => c.id)
                .concat(CARDS_OF[f].filter((c) => c.basic && c.collectible).map((c) => c.id));
        this.me = 0;
        this.oppFaction = 'orcs';
        const prevFaction = state.faction;
        state.faction = 'humains'; // décor et cadres humains le temps du tutoriel
        this.events.once('shutdown', () => {
            state.faction = prevFaction;
        });
        this.g = newGame(deck('humains'), deck('orcs'), mulberry32(7), ['h_aube', HEROES_OF('orcs')[0].id]);
        const g = this.g;
        g.events = [];
        g.players[0].hand = ['h_archer_novice', 'h_s_javelot', 'h_s_terre_consacree', 'h_milicien'];
        g.players[1].hand = ['o_brute', 'o_grunt', 'o_cogneur'];
        g.players[1].heart = 2;
        tutoMemory.heart0 = g.players[0].heart;
        this.log = [L('Partie guidée.', 'Guided game.')];
        this.buildBars();
        this.tutoBlocker();
        void this.refresh().then(() => {
            this.busy = false;
            this.tutoShow();
        });
    },

    /** L'adversaire du tutoriel : à son 1er tour, un Garde frappe mon Cœur par la colonne vide ; à son 2e tour, il pose sa Brute (Rempart). */
    tutoOpp(this: PlayScene): Action {
        const g = this.g,
            opp = g.players[1 - this.me];
        if (g.turn === 1) {
            const mine = g.players[this.me].board,
                R = CONFIG.ROW_SIZE - 1;
            const acts = legalActions(g, false);
            // un Garde abat mon Garde de droite (colonne sans 2e ligne) : la colonne se vide, c'est une brèche
            const kill = acts.find(
                (a) =>
                    a.type === 'attack' &&
                    typeof a.target === 'number' &&
                    mine[a.target]?.slot === R &&
                    mine[a.target]?.row === 0 &&
                    !mine.some((c) => c.slot === R && c.row === 1),
            );
            if (kill) return kill;
            // un autre Garde en profite pour frapper mon Cœur
            const hit =
                g.players[this.me].heart >= tutoMemory.heart0 &&
                acts.find((a) => a.type === 'attack' && a.target === 'heart');
            if (hit) return hit;
        }
        // puis un Grunt (bonus de nuit) en 2e ligne, derrière un Garde encore debout
        const gi = opp.hand.indexOf('o_grunt');
        if (g.turn === 1 && gi >= 0) {
            const sl = opp.board.find(
                (c) => c.row === 0 && !opp.board.some((x) => x.row === 1 && x.slot === c.slot),
            )?.slot;
            if (sl !== undefined) {
                opp.mana = Math.max(opp.mana, 2);
                return { type: 'play', handIdx: gi, row: 1, slot: sl };
            }
        }
        const i = opp.hand.indexOf('o_brute');
        // 2e tour : une seule Brute (Rempart) au centre, puis un Cogneur sans effet à côté (le Rempart le protège)
        const free = [1, 0, 2].find((sl) => !opp.board.some((c) => c.row === 0 && c.slot === sl));
        const hasBrute = opp.board.some((c) => c.cardId === 'o_brute');
        if (g.turn === 3 && !hasBrute && i >= 0 && free !== undefined) {
            opp.mana = Math.max(opp.mana, costOf(g, 'o_brute'));
            return { type: 'play', handIdx: i, row: 0, slot: free };
        }
        const k = opp.hand.indexOf('o_cogneur');
        if (g.turn === 3 && hasBrute && k >= 0 && free !== undefined) {
            opp.mana = Math.max(opp.mana, costOf(g, 'o_cogneur'));
            return { type: 'play', handIdx: k, row: 0, slot: free };
        }
        return { type: 'endTurn' };
    },

    tutoAllows(this: PlayScene, a: Action) {
        const st = TUTO[this.tutoStep];
        if (!st || st.cont) return !st; // étape « Continuer » : on lit d'abord
        return !st.allow || st.allow(a, this.g, this.me);
    },

    tutoAfter(this: PlayScene) {
        const st = TUTO[this.tutoStep];
        if (!st || st.cont || this.tutoStep === TUTO.length - 1) return;
        this.tutoNext();
    },

    tutoNext(this: PlayScene) {
        this.tutoStep++;
        // étape qui attend le tour suivant : on patiente pendant le tour adverse
        const wait = () => {
            if (!this.scene.isActive() || this.g.winner !== null) return;
            if (this.g.active !== this.me || this.busy || Date.now() < this.cycleUntil) {
                this.time.delayedCall(300, wait);
                return;
            }
            this.tutoShow();
        };
        this.tutoUi.forEach((o) => o.destroy());
        this.tutoUi = [];
        this.tutoPoint();
        wait();
    },

    /** Bulle de la guide (Dame Aube) et repère doré qui pulse sur ce qu'il faut toucher. */
    tutoShow(this: PlayScene) {
        this.tutoUi.forEach((o) => o.destroy());
        this.tutoUi = [];
        const st = TUTO[this.tutoStep];
        if (!st) return;
        if (st.skip?.(this.g, this.me)) {
            this.tutoStep++;
            this.tutoShow();
            return;
        }
        st.enter?.(this.g, this.me);
        if (st.enter) void this.refresh();
        const tgt = this.tutoTarget(st.at);
        // bulle : en bas si la cible est en haut, et inversement
        // ordinateur : en haut de la colonne de gauche (sur la défausse adverse, sans intérêt pendant le tutoriel),
        // jamais sur le plateau ni sur l'aperçu de carte juste dessous ; téléphone : en haut ou en bas
        const bw = LAND ? 540 : 1000,
            maxH = LAND ? 220 : 430,
            top = !tgt || tgt.y > H / 2;
        // texte d'abord : la bulle prend sa hauteur (place du titre au-dessus, du bouton « Continuer » dessous
        // sur téléphone), sans dépasser maxH ni descendre sous la taille du portrait de la guide
        const below = st.cont && !LAND ? 130 : 24;
        const tx = this.add
            .text(0, 0, st.text, {
                fontFamily: FONT_BODY,
                fontStyle: '800',
                fontSize: LAND ? '25px' : '32px',
                color: '#f3ead8',
                wordWrap: { width: bw - 190 },
                lineSpacing: 4,
            })
            .setOrigin(0, 0);
        fit(tx, bw - 190, maxH - 60 - below, LAND ? 25 : 32, 16);
        const bh = Math.min(maxH, Math.max(LAND ? 150 : 170, Math.ceil(60 + tx.height + below)));
        tx.setPosition(-bw / 2 + 160, -bh / 2 + 60);
        const bx = LAND ? INFO.x : W / 2,
            // ordinateur : entre l'en-tête (menu, numéro du tour) et l'aperçu de carte ; téléphone : en haut ou en bas
            ys = LAND ? [INFO.y - INFO.h / 2 - bh / 2 - 4] : [150 + bh / 2 + OY * 0.4, H - 360 - bh / 2 - OY],
            by = ys[!LAND && !top ? 1 : 0];
        // étape facultative (« extra ») : elle garde le numéro de la précédente et ne compte pas dans le total
        const num = TUTO.slice(0, this.tutoStep + 1).filter((x) => !x.extra).length,
            tot = TUTO.filter((x) => !x.extra).length;
        const box = this.add.container(bx, by).setDepth(1500);
        const bg = this.add.graphics();
        bg.fillStyle(0x000000, 0.5).fillRoundedRect(-bw / 2 + 8, -bh / 2 + 10, bw, bh, 26);
        bg.fillStyle(0x161b27, 0.97)
            .fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 26)
            .lineStyle(5, 0xf0c24b, 1)
            .strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 26);
        const av = this.add.image(-bw / 2 + 80, -bh / 2 + (LAND ? 62 : 10), 'avatar_h_aube').setDisplaySize(136, 136); // ordinateur : sous le bouton retour
        const ring = this.add.circle(0, 0, 1).setVisible(false);
        const n = text(
            this,
            -bw / 2 + 160,
            -bh / 2 + 34,
            L(`Tutoriel · ${num}/${tot}`, `Tutorial · ${num}/${tot}`),
            24,
            '#f0c24b',
        ).setOrigin(0, 0.5);
        box.add([bg, ring, av, n, tx]);
        if (st.cont) {
            // bouton plat, assorti au cadre doré de la bulle (le bouton principal se tasse à cette petite taille)
            const BW = LAND ? 190 : 340,
                BH = LAND ? 50 : 100;
            const g = this.add.graphics();
            const draw = (hover: boolean) => {
                g.clear();
                g.fillStyle(0x000000, 0.35).fillRoundedRect(-BW / 2 + 3, -BH / 2 + 5, BW, BH, 18);
                g.fillStyle(hover ? 0xffd774 : 0xf0c24b, 1).fillRoundedRect(-BW / 2, -BH / 2, BW, BH, 18);
                g.fillStyle(0xffffff, hover ? 0.28 : 0.18).fillRoundedRect(
                    -BW / 2 + 6,
                    -BH / 2 + 5,
                    BW - 12,
                    BH * 0.4,
                    12,
                );
                g.lineStyle(3, 0x6b4708, 1).strokeRoundedRect(-BW / 2, -BH / 2, BW, BH, 18);
            };
            draw(false);
            const lbl = this.add
                .text(0, 0, L('Continuer ▸', 'Continue ▸'), {
                    fontFamily: FONT_BODY,
                    fontStyle: '900',
                    fontSize: LAND ? '24px' : '34px',
                    color: '#2a1a04',
                })
                .setOrigin(0.5);
            fit(lbl, BW - 30, BH - 10, LAND ? 24 : 34, 16);
            const b = this.add
                .container(bw / 2 - BW / 2 - 24, LAND ? -bh / 2 + 34 : bh / 2 - BH / 2 - 20, [g, lbl])
                .setSize(BW, BH)
                .setInteractive({ useHandCursor: true });
            b.on('pointerover', () => {
                draw(true);
                this.tweens.add({ targets: b, scale: 1.05, duration: 100 });
            });
            b.on('pointerout', () => {
                draw(false);
                this.tweens.add({ targets: b, scale: 1, duration: 100 });
            });
            b.on('pointerup', () => {
                sfx('click');
                this.tutoNext();
            });
            box.add(b);
        }
        // téléphone : les deux places possibles (haut, bas), pour que tutoPoint l'écarte du repère doré
        box.setData('ys', ys).setData('h', bh).setData('y', by);
        box.setAlpha(0);
        this.tweens.add({ targets: box, alpha: 1, y: { from: by + 20, to: by }, duration: 250, ease: 'Cubic.out' });
        this.tutoUi.push(box);
        this.tutoPoint();
    },

    /** Où toucher maintenant : dépend de l'étape ET de ce qui est déjà sélectionné. */
    tutoWhere(this: PlayScene): { x: number; y: number; r: number; rw?: number; rh?: number } | null {
        const st = TUTO[this.tutoStep];
        const g = this.g;
        if (!st || g.winner !== null) return null;
        if (st.cont) return this.tutoTarget(st.at);
        if (g.active !== this.me || this.busy) return null;
        const me = g.players[this.me],
            opp = g.players[1 - this.me];
        const R = Math.max(80, BOARD_CW * 0.75);
        const at = (c?: { uid: number }) => {
            const v = c && this.creatures.get(c.uid);
            return v ? { x: v.x, y: v.y, r: R } : null;
        };
        const slot = (row: number, sl: number) => ({ x: slotX(sl), y: rowY(true, row), r: R });
        const t = this.validTargets();
        const targetsOf = opp.board
            .filter((c) => t.creatures.has(c.uid))
            .concat(me.board.filter((c) => t.creatures.has(c.uid)));
        // cible à privilégier : le Rempart s'il y en a un (c'est lui qu'il faut abattre), sinon la première
        const bestTarget = () =>
            at(
                targetsOf.find((c) => CARD_BY_ID[c.cardId].keywords.includes('rempart')) ??
                    (st.at === 'archer' ? targetsOf.find((c) => c.cardId === 'o_grunt') : undefined) ??
                    targetsOf[0],
            );
        const heart = () => this.tutoTarget('coeurAdv');
        const breach = Array.from({ length: CONFIG.ROW_SIZE }, (_, i) => i).find(
            (i) => !me.board.some((c) => c.slot === i),
        );
        if (this.aimPlace || this.selPower) return bestTarget();
        if (st.at === 'brecheMoi' && this.selMove !== null) return breach === undefined ? null : slot(0, breach);
        if (this.selAtt !== null)
            return st.at === 'coeurAdv' && t.heart ? heart() : t.heart && !targetsOf.length ? heart() : bestTarget();
        // mauvaise carte prise en main : on ramène vers la bonne
        if (this.selHand && st.at?.startsWith('main:') && cid(this.selHand) !== st.at.slice(5))
            return this.tutoTarget(st.at);
        if (this.selHand) {
            const c = CARD_BY_ID[cid(this.selHand)];
            // sort d'emplacement : le repère va sur la case vide de la brèche
            if (c.kind === 'spell' && c.target === 'allySlot') return breach === undefined ? null : slot(0, breach);
            if (c.kind === 'spell')
                return c.target === 'none' ? { x: this.btnCast.x, y: this.btnCast.y, r: 120 } : bestTarget();
            if (st.zones?.includes('brecheMoi')) return breach === undefined ? null : slot(0, breach);
            for (let sl = 0; sl < CONFIG.ROW_SIZE - 1; sl++)
                if (!me.board.some((x) => x.row === 1 && x.slot === sl)) return slot(1, sl);
            return null;
        }
        // rien de sélectionné : ce qu'il faut toucher en premier
        const readyMelee = me.board.find((c) => !isRanged(c) && isReady(g, c, this.me));
        switch (st.at) {
            case 'monGarde':
                return at(readyMelee);
            case 'archer':
                return at(me.board.find((c) => isRanged(c) && isReady(g, c, this.me)));
            case 'coeurAdv':
                return st.zones
                    ? at(readyMelee)
                    : (at(me.board.find((c) => isReady(g, c, this.me))) ?? this.tutoTarget('fin')); // plus personne pour frapper : finir le tour
            case 'brecheMoi': {
                // la créature la plus proche de la brèche qui peut encore bouger
                const mv = me.board
                    .filter((c) => canMoveC(g, c) && me.board.some((x) => x !== c && x.slot === c.slot))
                    .sort((a, b) => Math.abs(a.slot - (breach ?? 0)) - Math.abs(b.slot - (breach ?? 0)));
                return at(mv[0]);
            }
            default:
                return this.tutoTarget(st.at);
        }
    },

    /** Place (ou déplace) le repère doré sur `tutoWhere()`. */
    tutoPoint(this: PlayScene) {
        if (!this.tuto) return;
        // pas de bulle affichée (tour adverse, étape suivante en attente) : pas de repère non plus
        const w = this.tutoUi.length ? this.tutoWhere() : null;
        const key = w ? `${Math.round(w.x)},${Math.round(w.y)},${Math.round(w.r)},${Math.round(w.rw ?? 0)}` : '';
        if (this.tutoPtr && this.tutoPtr.at === key) return;
        if (this.tutoPtr) {
            this.tweens.killTweensOf([this.tutoPtr.ring, this.tutoPtr.arrow]);
            this.tutoPtr.ring.destroy();
            this.tutoPtr.arrow.destroy();
            this.tutoPtr = null;
        }
        if (!w) return;
        // cercle sur un élément, ou cadre sur toute une ligne (rw × rh)
        const ring = (w.rw ? this.add.rectangle(w.x, w.y, w.rw, w.rh ?? w.rw) : this.add.circle(w.x, w.y, w.r))
            .setStrokeStyle(8, 0xffd75a)
            .setDepth(1490);
        if (w.rw) (ring as Phaser.GameObjects.Rectangle).setFillStyle(0xffd75a, 0.1);
        const top = w.rw ? (w.rh ?? w.rw) / 2 : w.r;
        const arrow = this.add
            .triangle(w.x, w.y - top - 40, 0, 0, 56, 0, 28, 40, 0xffd75a)
            .setStrokeStyle(4, 0x3b2604)
            .setDepth(1491);
        this.tweens.add({
            targets: ring,
            scale: { from: 1, to: w.rw ? 1.03 : 1.12 },
            alpha: { from: 1, to: 0.55 },
            duration: 650,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.inOut',
        });
        this.tweens.add({ targets: arrow, y: arrow.y - 18, duration: 450, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
        this.tutoPtr = { ring, arrow, at: key };
        this.tutoDodge(w.y - top - 80, w.y + top * 1.12);
    },

    /**
     * Téléphone : si la bulle cache le repère doré (de haut1 à bas1, flèche comprise), elle glisse à l'autre place
     * (haut ou bas de l'écran), celle qui le recouvre le moins.
     */
    tutoDodge(this: PlayScene, top1: number, bot1: number) {
        const box = this.tutoUi[0] as Phaser.GameObjects.Container | undefined;
        const ys = box?.getData('ys') as number[] | undefined;
        if (!box || !ys || ys.length < 2) return;
        const h = box.getData('h') as number;
        const overlap = (y: number) => Math.max(0, Math.min(bot1, y + h / 2) - Math.max(top1, y - h / 2));
        const best = ys.reduce((a, b) => (overlap(b) < overlap(a) ? b : a));
        if (overlap(best) >= overlap(box.getData('y') as number)) return;
        box.setData('y', best);
        this.tweens.killTweensOf(box);
        this.tweens.add({ targets: box, y: best, alpha: 1, duration: 250, ease: 'Cubic.out' });
    },

    /** Position de ce que la guide montre. */
    tutoTarget(this: PlayScene, at?: string): { x: number; y: number; r: number; rw?: number; rh?: number } | null {
        if (!at) return null;
        const g = this.g,
            me = g.players[this.me],
            opp = g.players[1 - this.me];
        const cv = (v?: Phaser.GameObjects.Container) =>
            v ? { x: v.x, y: v.y, r: Math.max(80, BOARD_CW * 0.75) } : null;
        if (this.aimPlace && at.startsWith('main:')) {
            const c = opp.board[0];
            return cv(c ? this.creatures.get(c.uid) : undefined);
        } // carte posée : le repère passe sur les cibles
        if (at.startsWith('main:')) {
            const id = at.slice(5);
            const k = [...this.hand.keys()].find((x) => cid(x) === id);
            const v = k ? this.hand.get(k) : undefined;
            // place au repos de la carte (pas sa hauteur soulevée au survol) : le cercle dessiné et la zone qui répond
            // restent au même endroit, que la carte soit soulevée ou non
            return v
                ? {
                      x: (v.meta.hx as number | undefined) ?? v.x,
                      y: (v.meta.hy as number | undefined) ?? v.y,
                      r: Math.max(80, BOARD_CW * 0.75),
                  }
                : null;
        }
        if (at === 'coeurAdv') {
            const h = this.bars[1 - this.me]?.heartIcon;
            return h ? { x: h.x, y: h.y, r: 70 } : null;
        }
        if (at === 'coeurMoi') {
            const h = this.bars[this.me]?.heartIcon;
            return h ? { x: h.x, y: h.y, r: 70 } : null;
        }
        // carte montrée en grand dans l'aperçu (ordinateur) ; sur téléphone, sa carte en main
        if (at.startsWith('carte:')) {
            if (!LAND) return this.tutoTarget(`main:${at.slice(6)}`);
            this.setInfo(at.slice(6));
            return { x: INFO.x, y: INFO.y - 70, r: 0, rw: 330, rh: 470 };
        }
        if (at === 'lueur') {
            const m = this.bars[this.me]?.mana;
            return m ? { x: m.x, y: m.y, r: 75 } : null;
        }
        if (at === 'ligne1' || at === 'ligne2') {
            // toute une ligne de mon camp : cadre arrondi au lieu du cercle
            const x0 = slotX(0),
                x1 = slotX(CONFIG.ROW_SIZE - 1);
            return {
                x: (x0 + x1) / 2,
                y: rowY(true, at === 'ligne1' ? 0 : 1),
                r: 0,
                rw: x1 - x0 + BOARD_CW * 1.25,
                rh: BOARD_CW * 1.55,
            };
        }
        if (at === 'grunt') {
            const c = opp.board.find((x) => x.cardId === 'o_grunt');
            return cv(c ? this.creatures.get(c.uid) : undefined);
        }
        if (at === 'cycle') return { x: this.sky.x, y: this.sky.y, r: 110 };
        if (at === 'portrait') {
            const a = this.avatarAt[this.me];
            return a ? { x: a.x, y: a.y, r: a.r + 16 } : null;
        }
        if (at === 'fin') return { x: this.btnEnd.x, y: this.btnEnd.y, r: 120 };
        if (at === 'pioche') {
            const d = this.bars[this.me]?.deck;
            return d ? { x: d.x, y: d.y, r: 90 } : null;
        }
        if (at === 'archer') {
            const c = me.board.find((x) => isRanged(x));
            return cv(c ? this.creatures.get(c.uid) : undefined);
        }
        if (at === 'monGarde') {
            const c = me.board.find((x) => !isRanged(x) && !x.attacked);
            return cv(c ? this.creatures.get(c.uid) : undefined);
        }
        if (at === 'brecheMoi') {
            const sl = Array.from({ length: CONFIG.ROW_SIZE }, (_, i) => i).find(
                (i) => !me.board.some((c) => c.slot === i),
            );
            return sl === undefined ? null : { x: slotX(sl), y: rowY(true, 0), r: BOARD_CW * 0.75 };
        }
        if (at === 'rempart') {
            const c = opp.board.find((x) => CARD_BY_ID[x.cardId].keywords.includes('rempart'));
            return cv(c ? this.creatures.get(c.uid) : undefined);
        }
        return null;
    },
};
