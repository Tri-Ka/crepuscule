// Profil du joueur : fiche (pseudo, rang, chiffres clés, faction préférée) et hauts faits (27 badges en 5 familles,
// médaille bronze / argent / or, progression vers le palier suivant). Toucher un badge : sa fiche détaillée.
// Paysage : fiche à gauche, badges à droite (défilent) ; portrait : fiche en haut, badges dessous (tout défile).
// Profil d'un autre joueur (toucher son pseudo dans le Classement ou la liste d'amis) : lu sur le serveur
// (/api/profile) ; on n'y voit que ce qu'il a débloqué (ni médailles à gagner, ni progression, ni trophées manquants).
import * as Phaser from 'phaser';
import { L } from '../../i18n.ts';
import { FACTION } from '../../factions.ts';
import { loadLazy } from '../lazy-art.ts';
import type { Faction } from '../../types.ts';
import { sfx } from '../audio.ts';
import { account, call } from '../account.ts';
import { allStories } from '../faction-stories.ts';
import { allBosses, allFoes, CAMPS, grandIds, tr, type Foe } from '../campaign.ts';
import { HERO_BY_ID } from '../../heroes.ts';
import { CARDS_OF, CARD_BY_ID } from '../../cards/index.ts';
import { rarityRank, rarityLabel } from '../../cards/rarity.ts';
import { CardView, showPreview } from '../card.ts';
import { myTitles, rewardOf, setTitle, titleText } from '../challenges.ts';
import { CHALLENGES } from '../../challenges.ts';
import { visualFile } from '../../visuals.ts';
import { owned } from '../collection.ts';
import { FACTION_IDS } from '../../factions.ts';
import { openProfile } from '../profile.ts';
import { tierOf as rankOf } from '../trophies.ts';
import { absorbStats, type Stats } from '../stats.ts';
import {
    BADGES,
    FAMILIES,
    isNew,
    localSrc,
    markSeen,
    medalOf,
    remoteSrc,
    score,
    setShowcase,
    tierOf,
    type Badge,
    type Src,
} from '../achievements.ts';
import {
    button,
    clipView,
    cover,
    dragScroll,
    fit,
    fitLine,
    FONT,
    FONT_BODY,
    H,
    HEAD_Y,
    header,
    LAND,
    modal,
    optionsButtons,
    ribbonTitle,
    scrollBar,
    OY,
    panel,
    roundButton,
    text,
    W,
} from '../ui.ts';

const TIER_NAME = () => [L('À gagner', 'Locked'), L('Bronze', 'Bronze'), L('Argent', 'Silver'), L('Or', 'Gold')];
const TIER_COLOR = ['#8a8478', '#e09a5c', '#d8e0ea', '#ffd45a'];

/** Défis qui donnent un trophée : identifiant, titre et clé de l'image (dans l'ordre de la liste des défis). */
function challengeTrophies(): { id: string; title: string; key: string }[] {
    return CHALLENGES.flatMap((c) => {
        const key = rewardOf(c).trophy;
        return key ? [{ id: c.id, title: c.title, key }] : [];
    });
}

export class ProfileScene extends Phaser.Scene {
    constructor() {
        super('profil');
    }
    private back = 'menu';
    private popup: Phaser.GameObjects.GameObject[] = [];
    private dragged = () => false;
    /** les touchers des premiers instants viennent encore de l'écran d'avant (le bouton qui a ouvert le profil) */
    private readyAt = 0;

    /** pseudo du joueur affiché (autre que soi), et ses données */
    private other: string | null = null;
    private src!: Src;
    private trophyCount = 0;
    /** Bas de l'en-tête : la liste qui défile est découpée net en dessous (clipView). */
    private hb = 0;

    init(data: { back?: string; pseudo?: string }) {
        this.back = data?.back ?? 'menu';
        this.popup = [];
        this.other = data?.pseudo && data.pseudo.toLowerCase() !== account.pseudo.toLowerCase() ? data.pseudo : null;
    }

    preload() {
        loadLazy(this, ['fond_profil']); // téléphone : chargé ici seulement
        // trophées des défis, envoyés depuis l'admin (art/custom/ui/tr_defi_<id>.webp)
        for (const c of challengeTrophies())
            if (!this.textures.exists(c.key)) this.load.image(c.key, `art/${visualFile(c.key)}`);
    }

    create() {
        this.cameras.main.fadeIn(220, 5, 6, 10);
        this.readyAt = performance.now() + 450;
        cover(
            this,
            this.textures.exists(LAND ? 'fond_profil_l' : 'fond_profil')
                ? LAND
                    ? 'fond_profil_l'
                    : 'fond_profil'
                : 'fond_menu',
        );
        this.add.rectangle(W / 2, H / 2, W, H, 0x0b0d14, 0.45).setDepth(-9);
        roundButton(this, 80, HEAD_Y, '←', () => this.scene.start(this.back)).setDepth(45);
        optionsButtons(this, W - 80, HEAD_Y);
        this.hb = header(this, {
            title: this.other ? L(`Profil de ${this.other}`, `${this.other}’s profile`) : L('Profil', 'Profile'),
        });
        if (!this.other) {
            // en ligne : on reprend d'abord les compteurs du journal du serveur (parties jouées avant les hauts faits)
            if (!account.online || !account.pseudo) {
                this.src = localSrc();
                this.build();
                return;
            }
            const t = setTimeout(() => go(), 2500);
            let done = false;
            const go = () => {
                if (done || !this.scene.isActive()) return;
                done = true;
                clearTimeout(t);
                this.src = localSrc();
                this.build();
            };
            void call(`profile?pseudo=${encodeURIComponent(account.pseudo)}`)
                .then((r) => {
                    if (r.ok) {
                        absorbStats(r.data.journal as Partial<Stats>);
                        absorbStats(r.data.stats as Partial<Stats>);
                    }
                    go();
                })
                .catch(go);
            return;
        }
        const wait = text(this, W / 2, H / 2, L('Chargement…', 'Loading…'), 40, '#e8dcc0');
        void call(`profile?pseudo=${encodeURIComponent(this.other)}`)
            .then((r) => {
                if (!this.scene.isActive()) return;
                if (!r.ok) {
                    wait.setText(String(r.data.error ?? L('Profil introuvable.', 'Profile not found.')));
                    return;
                }
                wait.destroy();
                this.other = String(r.data.pseudo ?? this.other);
                this.src = remoteSrc(r.data as Parameters<typeof remoteSrc>[0]);
                this.build();
            })
            .catch(() => wait.setText(L('Profil indisponible (hors ligne ?)', 'Profile unavailable (offline?)')));
    }

    private build() {
        // la liste défile sous l'en-tête, découpée net à sa zone (clipView) ; à droite, une colonne SB pour la barre de
        // défilement ; PAD : de l'air entre le contenu et les bords de la zone
        const HB = this.hb,
            SB = 52,
            PAD = 30;
        const top = LAND ? 150 : HB + PAD - 10;
        const scroller = this.add.container(0, 0);
        let view: { x: number; y: number; w: number; h: number }, end: number;
        if (LAND) {
            const cw = 560;
            this.card(60 + cw / 2, top + 10, cw, H - top - 40);
            const x0 = 60 + cw + 50,
                bw = W - x0 - 60 - SB;
            end = this.badges(
                scroller,
                x0,
                this.trophies(scroller, x0, this.showcase(scroller, x0, HB + PAD, bw), bw),
                bw,
            );
            view = { x: x0 - 30, y: HB, w: W - SB - 20 - (x0 - 30), h: H - HB };
        } else {
            const cw = W - 80 - SB;
            const cardH = this.card((W - SB) / 2, top + 10, cw, 0, scroller);
            end = this.badges(
                scroller,
                40,
                this.trophies(scroller, 40, this.showcase(scroller, 40, top + 10 + cardH + 40, cw), cw),
                cw,
            );
            view = { x: 0, y: HB, w: W - SB, h: H - HB };
        }
        const fullH = end - HB + PAD;
        const minY = Math.min(0, view.h - fullH);
        // fiches et fenêtres passent au-dessus : la liste découpée (dessinée par-dessus tout) est alors cachée
        clipView(this, scroller, view, () => this.popup.length > 0);
        const cull = this.culler(scroller, HB);
        const sc = dragScroll(
            this,
            'y',
            minY,
            (v) => {
                scroller.y = v;
                cull();
            },
            () => !this.popup.length,
        );
        this.dragged = () => sc.moved();
        scrollBar(
            this,
            W - SB / 2 - 6 - (LAND ? 14 : 0),
            view.y + 20,
            view.h - 40,
            view.h,
            fullH,
            minY,
            sc.get,
            sc.set,
            9,
        );
    }

    /** Ce qui défile hors de l'écran n'est plus dessiné (des centaines d'objets : médailles, trophées, textes ; sur
     *  téléphone, tout redessiner à chaque image faisait ramer). Hauteurs relevées une fois ; renvoie la mise à jour. */
    private culler(scroller: Phaser.GameObjects.Container, top: number) {
        type Vis = Phaser.GameObjects.GameObject & {
            visible: boolean;
            setVisible: (v: boolean) => unknown;
            getBounds?: () => Phaser.Geom.Rectangle;
        };
        const y0 = scroller.y;
        const spans = (scroller.list as Vis[])
            .filter((o) => o.visible && typeof o.getBounds === 'function')
            .map((o) => {
                const b = o.getBounds!();
                return { o, t: b.top - y0, b: b.bottom - y0 };
            });
        const cull = () => {
            for (const s of spans) s.o.setVisible(s.b + scroller.y > top - 40 && s.t + scroller.y < H + 40);
        };
        cull();
        return cull;
    }

    /** Fiche du joueur ; renvoie sa hauteur. `h` = 0 : hauteur selon le contenu (portrait). */
    private card(cx: number, y: number, w: number, h: number, into?: Phaser.GameObjects.Container): number {
        const s = this.src.stats,
            sc = score(this.src),
            other = !!this.other;
        const online = other || (account.online && !!account.pseudo);
        const freed = allFoes().filter((f) => this.src.beaten(f.id)).length;
        const items: Phaser.GameObjects.GameObject[] = [];
        // faction préférée : la plus gagnante (à défaut, celle choisie en dernier)
        const fav = (Object.entries(s.factionWins) as [Faction, number][]).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
        let yy = online ? 58 : 40; // un peu d’air au-dessus du bloc écu + pseudo
        const name = text(
            this,
            0,
            yy + 30,
            other ? this.other! : online ? account.pseudo : L('Joueur invité', 'Guest player'),
            64,
            '#f0c24b',
            { fontFamily: FONT, stroke: '#000', strokeThickness: 8 },
        );
        // écu du rang : grand, à gauche du bloc pseudo / titre / rang (alignés à gauche contre lui). Pseudo trop long pour
        // tenir à côté en assez gros : il passe seul sur toute la largeur, au-dessus, et l'écu (plus petit) ne garde que
        // titre et rang à sa droite.
        const EG = 26,
            EL = -w / 2 + 34; // EL : bord gauche de l’écu
        fitLine(name, w - 160 - EG - 74, 64, 40);
        const long = online && name.width > w - 160 - EG - 74;
        const ES = long ? 120 : 160,
            AW = online ? w - ES - EG - 34 - 40 : w - 80;
        type HeadObj = Phaser.GameObjects.Text | Phaser.GameObjects.Image;
        const head: HeadObj[][] = long ? [] : [[name]];
        if (long || !online) fitLine(name, w - 80, 64, 16);
        else fitLine(name, AW, 64, 40);
        items.push(name);
        yy += long ? 74 : 84;
        // titre gagné en mode Défi (sous le pseudo) ; sur son propre profil, toucher pour passer au titre suivant
        const mine = other ? [] : myTitles(),
            tt = titleText(this.src.title);
        if (tt || mine.length) {
            const label = text(
                this,
                0,
                yy + 8,
                tt ? `« ${tt} »` : L('Choisir un titre', 'Pick a title'),
                32,
                '#ffe08a',
                { fontFamily: FONT, stroke: '#000', strokeThickness: 6 },
            );
            fit(label, AW - 70, 44, 32, 16);
            const hrow: HeadObj[] = [label];
            head.push(hrow);
            const row: Phaser.GameObjects.GameObject[] = [label];
            if (this.textures.exists('i_titre')) {
                const ic = this.add.image(-label.width / 2 - 34, yy + 8, 'i_titre');
                ic.setScale(52 / ic.height);
                label.setX(30);
                ic.setX(label.x - label.displayWidth / 2 - 34);
                row.push(ic);
                hrow.push(ic);
            }
            if (mine.length) {
                label.setInteractive({ useHandCursor: true }).on('pointerup', () => {
                    if (this.popup.length || this.dragged()) return;
                    sfx('click');
                    const i = this.src.title ? mine.indexOf(this.src.title) : -1,
                        next = i + 1 < mine.length ? mine[i + 1] : null;
                    setTitle(next);
                    this.scene.restart({ back: this.back });
                });
            }
            items.push(...row);
            yy += 36; // même écart pseudo → titre et titre → rang
        }
        if (online) {
            const r = rankOf(this.src.trophies),
                key = `rang_${r.id}`;
            const row: Phaser.GameObjects.GameObject[] = [];
            const label = text(
                this,
                0,
                yy + 20,
                this.textures.exists(key) ? `${this.src.trophies}` : `${r.name} · ${this.src.trophies}`,
                34,
                r.color,
            ); // le rang se voit à l'écu
            fit(label, AW - 60, 48, 34, 18);
            const IC = 44; // coupe des trophées, juste après le nombre
            label.setX(-IC / 2 - 3);
            const cup = this.add
                .image(label.x + label.displayWidth / 2 + 6 + IC / 2, yy + 18, 'i_trophee')
                .setDisplaySize(IC, IC);
            head.push([label, cup]);
            if (this.textures.exists(key)) {
                // bloc de texte : ses bords réels, puis décalé pour que écu + bloc soient centrés
                let bw = 0,
                    y0 = Infinity,
                    y1 = -Infinity;
                const lefts = head.map((rw) => {
                    let a = Infinity,
                        b = -Infinity;
                    for (const o of rw) {
                        const r = o.getBounds();
                        a = Math.min(a, r.left);
                        b = Math.max(b, r.right);
                        y0 = Math.min(y0, r.top);
                        y1 = Math.max(y1, r.bottom);
                    }
                    bw = Math.max(bw, b - a);
                    return a;
                });
                // texte collé à l'écu : d'après sa largeur réelle (il est moins large que haut)
                const src = this.textures.get(key).getSourceImage() as HTMLImageElement,
                    sw = (ES * src.width) / src.height;
                const tx = EL + ES / 2 + sw / 2 + 2;
                void bw;
                head.forEach((rw, i) => {
                    for (const o of rw) o.x += tx - lefts[i];
                });
                const ex = EL + ES / 2,
                    ey = (y0 + y1) / 2;
                const halo = this.add
                    .image(ex, ey, 'spark')
                    .setBlendMode('ADD')
                    .setTint(Phaser.Display.Color.HexStringToColor(r.color).color)
                    .setDisplaySize(ES * 1.8, ES * 1.8)
                    .setAlpha(0.45);
                const em = this.add.image(ex, ey, key);
                em.setScale(ES / em.height);
                row.push(halo, em);
            }
            items.push(...row, label, cup);
            yy += 78;
        }
        // chiffres clés en tuiles (2 colonnes)
        const rate = s.games ? Math.round((100 * s.wins) / s.games) : 0;
        // cartes à collectionner (toutes factions) et celles qu'il possède
        const all = FACTION_IDS.flatMap((f) => CARDS_OF[f]),
            got = all.filter((c) => this.src.owned(c.id) > 0);
        const tiles: [string, string][] = [
            [String(s.games), L('Parties', 'Games')],
            [String(s.wins), L('Victoires', 'Wins')],
            [`${rate} %`, L('De victoires', 'Win rate')],
            [String(s.bestStreak), L('Meilleure série', 'Best streak')],
            [`${freed}/${allFoes().length}`, L('Héros libérés', 'Heroes freed')],
            [`${sc.got}/${sc.total}`, L('Médailles', 'Medals')],
            [`${got.length}/${all.length}`, L('Cartes débloquées', 'Cards unlocked')],
            [
                `${got.filter((c) => c.rarity === 'legendaire').length}/${all.filter((c) => c.rarity === 'legendaire').length}`,
                L('Légendaires', 'Legendaries'),
            ],
        ];
        const TW = (w - 130) / 2,
            TH = LAND ? 92 : 124,
            GAP = LAND ? 12 : 16;
        yy += 16;
        tiles.forEach(([v, l], i) => {
            const tx = -w / 2 + 55 + TW / 2 + (i % 2) * (TW + 20),
                ty = yy + TH / 2 + Math.floor(i / 2) * (TH + GAP);
            const g = this.add.graphics();
            g.fillStyle(0x0b0d14, 0.7)
                .fillRoundedRect(tx - TW / 2, ty - TH / 2, TW, TH, 18)
                .lineStyle(3, 0x6b4a26, 1)
                .strokeRoundedRect(tx - TW / 2, ty - TH / 2, TW, TH, 18);
            const vt = text(this, tx, ty - TH * 0.16, v, 50, '#f3ead8', {
                fontFamily: FONT,
                stroke: '#000',
                strokeThickness: 6,
            });
            fit(vt, TW - 24, TH * 0.5, 50, 20);
            const lt = text(this, tx, ty + TH * 0.27, l, 26, '#b3ab98', { fontFamily: FONT_BODY, fontStyle: '800' });
            fit(lt, TW - 24, TH * 0.3, 26, 14);
            items.push(g, vt, lt);
        });
        yy += Math.ceil(tiles.length / 2) * (TH + GAP) + 10;
        if (fav) {
            // sur 2 lignes : « Faction préférée » en petit, le nom du peuple dessous ; emblème à gauche, le tout centré
            const f = FACTION[fav],
                em = this.textures.exists(`i_embleme_${fav}`) ? this.add.image(0, yy + 36, `i_embleme_${fav}`) : null;
            const cap = text(this, 0, yy + 18, L('Faction préférée', 'Favorite faction'), 24, '#c9b48a', {
                stroke: '#000',
                strokeThickness: 4,
            }).setOrigin(0, 0.5);
            // nom du peuple sur le ruban de parchemin (sa couleur était illisible sur le fond sombre)
            const lt = ribbonTitle(this, 0, yy + 60, f.name, w - 200, 28);
            fitLine(cap, w - 200, 24, 14);
            const ES2 = 66,
                bw = Math.max(cap.width, lt.width),
                gw = (em ? ES2 + 18 : 0) + bw,
                x0 = -gw / 2;
            if (em) {
                em.setScale(ES2 / Math.max(em.width, em.height));
                em.setX(x0 + ES2 / 2);
                items.push(em);
            }
            cap.setX(x0 + (em ? ES2 + 18 : 0));
            lt.setX(cap.x + lt.width / 2); // ruban centré sur son milieu : aligné à gauche avec la légende
            items.push(cap, lt);
            yy += 100;
        }
        if (online && !other) {
            const b = button(this, 0, yy + 56, Math.min(440, w - 80), L('Mon compte', 'My account'), () => {
                if (!this.popup.length) openProfile(() => undefined);
            });
            items.push(b);
            yy += 130;
        }
        // marge du bas : le bord de bois du cadre (aucun bouton ne doit le chevaucher). Hauteur imposée (paysage) trop
        // petite pour le contenu : il est réduit d'un bloc (depuis le haut, centré) pour tenir au-dessus du bord
        const need = yy + 56,
            ch = h || need,
            k = h && need > h ? h / need : 1;
        const bg = panel(this, 0, ch / 2, w * 1.25, ch * 1.25).setScale(0.8);
        const c = this.add.container(cx, y, [bg, this.add.container(0, 0, items).setScale(k)]);
        if (into) into.add(c);
        return ch;
    }

    /** Salle des trophées : un trophée par héros de campagne battu, sur des étagères (une par campagne) ; pas encore
     *  battu : sa silhouette ; boss final pas encore battu : trophée voilé, nom caché. Renvoie le bas du contenu. */
    private trophies(into: Phaser.GameObjects.Container, x0: number, y0: number, bw: number): number {
        const COLS = LAND ? Math.max(6, Math.floor(bw / 175)) : W >= 1300 ? 7 : 5;
        const cell = bw / COLS,
            TH = Math.min(190, cell * 1.05),
            ROW = TH + 92;
        let y = y0,
            k = 0;
        if (
            this.other &&
            ![...allFoes(), ...allBosses()].some((f) => this.src.beaten(f.id)) &&
            !allStories().some((s) => s.chapters.some((c) => this.src.story(c.id))) &&
            !challengeTrophies().some((c) => this.src.challenge(c.id))
        )
            return y0; // autre joueur sans trophée
        const tt = text(this, x0 + 10, y + 34, L('Salle des trophées', 'Trophy hall'), 46, '#f0c24b', {
            fontFamily: FONT,
            stroke: '#000',
            strokeThickness: 7,
        }).setOrigin(0, 0.5);
        into.add([
            tt,
            this.add.rectangle(x0 + tt.width + 34, y + 36, bw - tt.width - 44, 4, 0x6b4a26).setOrigin(0, 0.5),
        ]);
        y += 80;
        for (const c of grandIds()) {
            const all: Foe[] = [...CAMPS[c].foes, ...CAMPS[c].finale];
            const got = all.filter((f) => this.src.beaten(f.id)).length;
            const foes = this.other ? all.filter((f) => this.src.beaten(f.id)) : all; // autre joueur : ses trophées seulement
            if (!foes.length) continue;
            this.trophyCount += foes.length;
            const st = text(
                this,
                x0 + 14,
                y + 20,
                `${tr(CAMPS[c].def.title)}${this.other ? ` · ${got}` : ` · ${got}/${foes.length}`}`,
                32,
                '#d8b0ff',
                { fontFamily: FONT, stroke: '#000', strokeThickness: 5 },
            ).setOrigin(0, 0.5);
            into.add(st);
            y += 50;
            const rows = Math.ceil(foes.length / COLS);
            for (let r = 0; r < rows; r++) {
                // étagère : planche de bois sombre sous la rangée
                const sy = y + r * ROW + TH + 6;
                const g = this.add.graphics();
                g.fillStyle(0x2a1a0c, 0.95)
                    .fillRoundedRect(x0 + 6, sy, bw - 12, 18, 6)
                    .fillStyle(0x6b4a26, 1)
                    .fillRect(x0 + 6, sy, bw - 12, 5);
                into.add(g);
            }
            foes.forEach((f, i) => {
                const cx = x0 + cell / 2 + (i % COLS) * cell,
                    by = y + Math.floor(i / COLS) * ROW + TH + 6;
                into.add(this.trophyCell(f, cx, by, TH, cell - 10, k++));
            });
            y += rows * ROW + 20;
        }
        for (const story of allStories()) {
            const won = (id: string) => this.src.story(id);
            const got = story.chapters.filter((c) => won(c.id)).length;
            const chapters = story.chapters.map((c, i) => ({ c, i })).filter(({ c }) => !this.other || won(c.id)); // autre joueur : ses trophées seulement
            if (!chapters.length) continue;
            this.trophyCount += chapters.length;
            const heading = text(
                this,
                x0 + 14,
                y + 20,
                `${story.title} · ${got}${this.other ? '' : `/${story.chapters.length}`}`,
                32,
                '#d8b0ff',
                { fontFamily: FONT, stroke: '#000', strokeThickness: 5 },
            ).setOrigin(0, 0.5);
            fit(heading, bw - 28, 40, 32, 14);
            into.add(heading);
            y += 50;
            const rows = Math.ceil(chapters.length / COLS);
            for (let r = 0; r < rows; r++) {
                const sy = y + r * ROW + TH + 6;
                const g = this.add.graphics();
                g.fillStyle(0x2a1a0c, 0.95)
                    .fillRoundedRect(x0 + 6, sy, bw - 12, 18, 6)
                    .fillStyle(0x6b4a26, 1)
                    .fillRect(x0 + 6, sy, bw - 12, 5);
                into.add(g);
            }
            chapters.forEach(({ c, i }, j) => {
                const cx = x0 + cell / 2 + (j % COLS) * cell,
                    by = y + Math.floor(j / COLS) * ROW + TH + 6;
                const key = this.textures.exists(c.trophy) ? c.trophy : 'tr_cache';
                const im = this.add.image(cx, by, key).setOrigin(0.5, 1);
                im.setScale(Math.min((TH * 0.95) / im.height, (cell * 0.9) / im.width));
                if (!won(c.id)) im.setTint(0x141018).setAlpha(0.55);
                const name = text(
                    this,
                    cx,
                    by + 40,
                    won(c.id) ? c.title : L(`Chapitre ${i + 1} · ???`, `Chapter ${i + 1} · ???`),
                    24,
                    '#f3ead8',
                );
                fit(name, cell - 10, 32, 24, 12);
                into.add([im, name]);
            });
            y += rows * ROW + 20;
        }
        return this.challengeShelf(into, x0, y, bw, COLS, cell, TH, ROW) + 10;
    }

    /**
     * Étagère des défis : un trophée par défi qui en donne un (réglé dans l'admin). Pas encore gagné : sa silhouette ;
     * profil d'un autre joueur : ses trophées seulement. Renvoie le bas de l'étagère.
     */
    private challengeShelf(
        into: Phaser.GameObjects.Container,
        x0: number,
        y: number,
        bw: number,
        COLS: number,
        cell: number,
        TH: number,
        ROW: number,
    ): number {
        const won = (id: string) => this.src.challenge(id);
        const all = challengeTrophies();
        const shown = this.other ? all.filter((c) => won(c.id)) : all;
        if (!shown.length) return y;
        this.trophyCount += shown.length;
        const got = all.filter((c) => won(c.id)).length;
        const heading = text(
            this,
            x0 + 14,
            y + 20,
            `${L('Défis', 'Challenges')} · ${got}${this.other ? '' : `/${all.length}`}`,
            32,
            '#d8b0ff',
            { fontFamily: FONT, stroke: '#000', strokeThickness: 5 },
        ).setOrigin(0, 0.5);
        into.add(heading);
        y += 50;
        const rows = Math.ceil(shown.length / COLS);
        for (let r = 0; r < rows; r++) {
            const sy = y + r * ROW + TH + 6;
            const g = this.add.graphics();
            g.fillStyle(0x2a1a0c, 0.95)
                .fillRoundedRect(x0 + 6, sy, bw - 12, 18, 6)
                .fillStyle(0x6b4a26, 1)
                .fillRect(x0 + 6, sy, bw - 12, 5);
            into.add(g);
        }
        shown.forEach((c, j) => {
            const cx = x0 + cell / 2 + (j % COLS) * cell,
                by = y + Math.floor(j / COLS) * ROW + TH + 6;
            const im = this.add.image(cx, by, this.textures.exists(c.key) ? c.key : 'tr_cache').setOrigin(0.5, 1);
            im.setScale(Math.min((TH * 0.95) / im.height, (cell * 0.9) / im.width));
            if (!won(c.id)) im.setTint(0x141018).setAlpha(0.55);
            const name = text(this, cx, by + 40, c.title, 24, won(c.id) ? '#f3ead8' : '#8a8070');
            fit(name, cell - 10, 32, 24, 12);
            into.add([im, name]);
        });
        return y + rows * ROW + 20;
    }

    /** Un trophée posé sur l'étagère (bas du socle en by). */
    private trophyCell(f: Foe, cx: number, by: number, TH: number, cw: number, k: number) {
        const at = this.src.beaten(f.id),
            boss = !f.part,
            hidden = boss && !at;
        const key = hidden ? 'tr_cache' : (f.chapter.trophy ?? `tr_${f.hero}`);
        const parts: Phaser.GameObjects.GameObject[] = [];
        if (this.textures.exists(key)) {
            const im = this.add.image(0, 0, key).setOrigin(0.5, 1);
            im.setScale(Math.min((TH * (boss ? 1.08 : 0.95)) / im.height, (cw * 0.98) / im.width));
            if (!at) im.setTint(0x141018).setAlpha(0.55); // pas encore gagné (voile du boss compris) : silhouette sombre
            parts.push(im);
        }
        const name = hidden ? '???' : (HERO_BY_ID[f.hero]?.name ?? f.hero);
        const nm = text(this, 0, 40, name, 24, at ? '#f3ead8' : '#8a8478', {
            fontFamily: FONT,
            stroke: '#000',
            strokeThickness: 4,
        });
        fit(nm, cw, 32, 24, 12);
        parts.push(nm);
        const c = this.add.container(cx, by, parts).setAlpha(0);
        c.setInteractive(new Phaser.Geom.Rectangle(-cw / 2, -TH, cw, TH + 60), Phaser.Geom.Rectangle.Contains);
        this.tweens.add({ targets: c, alpha: 1, duration: 300, delay: 40 + k * 20 });
        c.on('pointerup', () => {
            if (this.dragged() || this.popup.length || performance.now() < this.readyAt) return;
            sfx('click');
            this.trophyDetail(f);
        });
        return c;
    }

    /** Fiche d'un trophée : en grand, héros, date de la victoire (ou comment l'obtenir). */
    private trophyDetail(f: Foe) {
        const at = this.src.beaten(f.id),
            hidden = !f.part && !at,
            hero = HERO_BY_ID[f.hero];
        const PW = Math.min(820, W - 80),
            PH = 900;
        // fenêtre commune (ui.modal) : nom du héros sur le ruban, son titre, le trophée en grand, la date de la victoire
        const m = modal(this, {
            w: PW,
            h: PH,
            depth: 60,
            veilAlpha: 0.75,
            title: hidden ? '???' : (hero?.name ?? f.hero),
            subtitle: hidden ? L('Trophée caché', 'Hidden trophy') : (hero?.title ?? ''),
            onClose: () => {
                if (this.popup === m.objs) this.popup = [];
            },
        });
        const B = m.body;
        const key = hidden ? 'tr_cache' : (f.chapter.trophy ?? `tr_${f.hero}`);
        const IH = Math.min(380, B.h - 190);
        if (this.textures.exists(key)) {
            const glow = this.add
                .image(W / 2, B.y + 20 + IH / 2, 'spark')
                .setTint(0xffd070)
                .setBlendMode('ADD')
                .setDisplaySize(IH * 1.4, IH * 1.4)
                .setAlpha(at ? 0.6 : 0);
            const im = this.add.image(W / 2, B.y + 20 + IH, key).setOrigin(0.5, 1);
            im.setScale(Math.min(IH / im.height, (PW - 160) / im.width));
            if (!at) im.setTint(0x141018).setAlpha(0.55);
            m.add(glow, im);
        }
        const when = at
            ? new Date(at).toLocaleDateString(L('fr-FR', 'en-GB'), { day: 'numeric', month: 'long', year: 'numeric' })
            : '';
        const msg = at
            ? this.other
                ? L(
                      `${hero?.name ?? ''} vaincu par ${this.other} le ${when}`,
                      `${hero?.name ?? ''} defeated by ${this.other} on ${when}`,
                  )
                : L(`Vaincu le ${when}`, `Defeated on ${when}`)
            : hidden
              ? L(
                    'Libère tous les héros de cette campagne pour découvrir qui se cache derrière ce voile…',
                    'Free every hero of this campaign to find out who hides behind this veil…',
                )
              : L(
                    `Bats ${hero?.name ?? ''} en campagne pour gagner son trophée.`,
                    `Defeat ${hero?.name ?? ''} in the campaign to win their trophy.`,
                );
        const ms = text(this, W / 2, B.y + 20 + IH + 40, msg, 32, at ? '#8dff9a' : '#e8dcc0', {
            fontFamily: FONT_BODY,
            fontStyle: '800',
            align: 'center',
            wordWrap: { width: B.w - 40 },
        }).setOrigin(0.5, 0);
        fit(ms, B.w - 40, B.y + B.h - ms.y, 32, 16);
        m.add(ms);
        this.popup = m.objs;
    }

    /** Présentoir : la carte que le joueur met en avant (pour se la péter), sur un socle, dans un halo ; renvoie le bas. */
    private showcase(into: Phaser.GameObjects.Container, x0: number, y0: number, bw: number): number {
        const id = this.src.showcase,
            other = !!this.other;
        if (other && !id) return y0; // autre joueur sans carte en vitrine : rien
        const tt = text(this, x0 + 10, y0 + 34, L('Carte fétiche', 'Showcase card'), 46, '#f0c24b', {
            fontFamily: FONT,
            stroke: '#000',
            strokeThickness: 7,
        }).setOrigin(0, 0.5);
        into.add([
            tt,
            this.add.rectangle(x0 + tt.width + 34, y0 + 36, bw - tt.width - 44, 4, 0x6b4a26).setOrigin(0, 0.5),
        ]);
        const CW = LAND ? 270 : 300,
            CH = CW * (4 / 3),
            cx = x0 + bw / 2;
        const standW = CW * 1.75,
            cardTop = y0 + 100,
            cardBot = cardTop + CH;
        // halo doux qui respire derrière la carte
        const glow = this.add
            .image(cx, cardTop + CH / 2, 'spark')
            .setBlendMode('ADD')
            .setTint(0xffe2a0)
            .setDisplaySize(CW * 2.6, CW * 2.6)
            .setAlpha(0.55);
        this.tweens.add({
            targets: glow,
            alpha: { from: 0.35, to: 0.7 },
            duration: 1400,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.inOut',
        });
        into.add(glow);
        let stand: Phaser.GameObjects.Image | null = null;
        if (this.textures.exists('presentoir')) {
            stand = this.add.image(cx, cardBot - CH * 0.02, 'presentoir').setOrigin(0.5, 0.2); // la fente du socle (24 % de sa hauteur) reçoit le bas de la carte
            stand.setScale(standW / stand.width);
            into.add(stand); // derrière la carte : elle repose sur le coussin sans être masquée
        }
        if (id) {
            const v = new CardView(this, id, CW, { bare: true }).setPosition(cx, cardTop + CH / 2);
            v.setSize(CW, CH).setInteractive({ useHandCursor: true });
            v.on('pointerup', () => {
                if (this.dragged() || this.popup.length || performance.now() < this.readyAt) return;
                sfx('click');
                const close = showPreview(this, id, 70);
                this.popup = [this.add.zone(0, 0, 1, 1)];
                this.time.delayedCall(50, () =>
                    this.input.once('pointerup', () => {
                        close();
                        this.popup.forEach((o) => o.destroy());
                        this.popup = [];
                    }),
                );
            });
            into.add(v);
        } else {
            // pas encore de carte : emplacement vide en pointillés
            const g = this.add.graphics();
            g.lineStyle(4, 0x8a7a5a, 0.9);
            for (let i = 0; i < 28; i++) {
                const t0 = i / 28,
                    t1 = (i + 0.5) / 28,
                    per = (t: number) => {
                        const P = 2 * (CW + CH),
                            d = t * P;
                        return d < CW
                            ? [cx - CW / 2 + d, cardTop]
                            : d < CW + CH
                              ? [cx + CW / 2, cardTop + d - CW]
                              : d < 2 * CW + CH
                                ? [cx + CW / 2 - (d - CW - CH), cardTop + CH]
                                : [cx - CW / 2, cardTop + CH - (d - 2 * CW - CH)];
                    };
                const [ax, ay] = per(t0),
                    [bx, by] = per(t1);
                g.lineBetween(ax, ay, bx, by);
            }
            const q = text(this, cx, cardTop + CH / 2, '?', 140, '#8a7a5a', { fontFamily: FONT });
            into.add([g, q]);
        }
        let y = cardBot + (stand ? stand.displayHeight * 0.8 : 30);
        if (id && stand) {
            // rareté gravée sur la plaque du socle (mot court : lisible), nom de la carte en grand dessous
            const py = stand.y + stand.displayHeight * (0.66 - 0.2);
            const rk = text(this, cx, py, rarityLabel(id), 40, '#2a1606', {
                fontFamily: FONT,
                stroke: '#f6e2a8',
                strokeThickness: 3,
            });
            fit(rk, stand.displayWidth * 0.32, stand.displayHeight * 0.2, 40, 14);
            into.add(rk);
        }
        if (id) {
            // nom de la carte sur le ruban de parchemin, entre la plaque du socle (au-dessus) et le bouton (dessous)
            const S = 40,
                rh = S * 2.3;
            into.add(ribbonTitle(this, cx, y + 6 + rh / 2, CARD_BY_ID[id].name, Math.min(640, bw - 40), S));
            y += rh + 12;
        }
        if (!other) {
            const b = button(
                this,
                cx,
                y + 60,
                Math.min(460, bw - 40),
                id ? L('Changer de carte', 'Change card') : L('Choisir une carte', 'Pick a card'),
                () => {
                    if (!this.popup.length && performance.now() >= this.readyAt) this.pickShowcase();
                },
                !id,
            );
            into.add(b);
            y += 130;
        }
        return y + 30;
    }

    /** Choix de la carte fétiche : tes cartes, les plus rares d'abord, par pages. */
    private pickShowcase() {
        const ids = Object.values(CARDS_OF)
            .flat()
            .filter((c) => owned(c.id) > 0)
            .sort((a, b) => rarityRank(b.id) - rarityRank(a.id) || b.cost - a.cost || a.name.localeCompare(b.name))
            .map((c) => c.id);
        const COLS = LAND ? 6 : 3,
            ROWS = LAND ? 2 : 4,
            PER = COLS * ROWS;
        const PW = Math.min(W - 60, LAND ? 1500 : W - 60),
            PH = Math.min(H - 60, LAND ? 990 : 1550);
        // fenêtre commune (ui.modal) : ruban de titre, la page de cartes entre les flèches ‹ ›, le numéro de page
        const m = modal(this, {
            w: PW,
            h: PH,
            depth: 60,
            veilAlpha: 0.8,
            title: L('Choisis ta carte fétiche', 'Pick your showcase card'),
            onClose: () => {
                if (this.popup === m.objs) this.popup = [];
            },
        });
        let page = 0,
            views: Phaser.GameObjects.GameObject[] = [];
        const pages = Math.max(1, Math.ceil(ids.length / PER));
        const B = m.body,
            pg = text(this, W / 2, B.y + B.h - 20, '', 30, '#b3ab98');
        m.add(pg);
        const cellW = (B.w - 150) / COLS,
            gridTop = B.y + 10,
            gridH = B.h - 60,
            cellH = gridH / ROWS;
        const cw = Math.min(cellW - 24, (cellH - 20) * 0.75);
        const draw = () => {
            views.forEach((o) => o.destroy());
            views = [];
            ids.slice(page * PER, page * PER + PER).forEach((id, i) => {
                const x = W / 2 - (cellW * COLS) / 2 + cellW * (i % COLS) + cellW / 2,
                    y = gridTop + cellH * Math.floor(i / COLS) + cellH / 2;
                const v = new CardView(this, id, cw, { still: true, bake: true }).setPosition(x, y);
                v.setSize(cw, cw * (4 / 3)).setInteractive({ useHandCursor: true });
                v.on('pointerover', () => v.setScale(1.06));
                v.on('pointerout', () => v.setScale(1));
                v.on('pointerup', () => {
                    sfx('click');
                    setShowcase(id);
                    m.close();
                    this.scene.restart({ back: this.back, pseudo: this.other ?? undefined });
                });
                views.push(v);
                m.add(v);
            });
            pg.setText(ids.length ? `${page + 1} / ${pages}` : L('Aucune carte pour l’instant.', 'No cards yet.'));
        };
        m.track(
            roundButton(
                this,
                W / 2 - PW / 2 + 80,
                B.y + gridH / 2,
                '‹',
                () => {
                    if (page > 0) {
                        page--;
                        draw();
                    }
                },
                96,
            ).setDepth(m.depth + 4),
        );
        m.track(
            roundButton(
                this,
                W / 2 + PW / 2 - 80,
                B.y + gridH / 2,
                '›',
                () => {
                    if (page < pages - 1) {
                        page++;
                        draw();
                    }
                },
                96,
            ).setDepth(m.depth + 4),
        );
        draw();
        this.popup = m.objs;
    }

    /** Grille des badges par famille, à partir de (x0, y0), largeur bw ; renvoie le bas du contenu. */
    private badges(into: Phaser.GameObjects.Container, x0: number, y0: number, bw: number): number {
        const COLS = LAND ? Math.max(4, Math.floor(bw / 250)) : W >= 1300 ? 5 : 4;
        const cell = bw / COLS,
            D = Math.min(170, cell * 0.68),
            CH = D + 150;
        let y = y0;
        let k = 0,
            shown = 0;
        for (const fam of FAMILIES) {
            // autre joueur : seulement ses badges gagnés
            const list = BADGES.filter((b) => b.family === fam.id && (!this.other || tierOf(b, this.src) > 0));
            if (!list.length) continue;
            shown += list.length;
            const ft = text(this, x0 + 10, y + 34, fam.name, 46, '#f0c24b', {
                fontFamily: FONT,
                stroke: '#000',
                strokeThickness: 7,
            }).setOrigin(0, 0.5);
            const line = this.add
                .rectangle(x0 + ft.width + 34, y + 36, bw - ft.width - 44, 4, 0x6b4a26)
                .setOrigin(0, 0.5);
            into.add([ft, line]);
            y += 80;
            list.forEach((b, i) => {
                const cx = x0 + cell / 2 + (i % COLS) * cell,
                    cy = y + Math.floor(i / COLS) * CH + D / 2 + 10;
                into.add(this.badgeCell(b, cx, cy, D, cell - 16, k++));
            });
            y += Math.ceil(list.length / COLS) * CH + 20;
        }
        if (!shown && this.other) {
            into.add(
                text(
                    this,
                    x0 + bw / 2,
                    y + 60,
                    L(`${this.other} n’a pas encore de haut fait.`, `${this.other} has no achievements yet.`),
                    34,
                    '#b3ab98',
                ),
            );
            y += 120;
        }
        return y;
    }

    private badgeCell(b: Badge, cx: number, cy: number, D: number, cw: number, k: number) {
        const v = b.value(this.src),
            t = tierOf(b, this.src, v),
            fresh = !this.other && isNew(b, t);
        const parts: Phaser.GameObjects.GameObject[] = [];
        if (fresh) {
            const glow = this.add
                .image(0, 0, 'spark')
                .setTint(0xffd070)
                .setBlendMode('ADD')
                .setDisplaySize(D * 1.9, D * 1.9)
                .setAlpha(0.7);
            this.tweens.add({ targets: glow, alpha: 0.3, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
            parts.push(glow);
        }
        const med = this.add.image(0, 0, medalOf(b, t)).setDisplaySize(D, D);
        const sym = this.add.image(0, 0, `bd_${b.id}`).setDisplaySize(D * 0.6, D * 0.6);
        if (!t) {
            med.setTint(0x6e6a64);
            sym.setTint(0x3c3c46).setAlpha(0.7);
        } // pas encore gagné : médaille de pierre éteinte, symbole en ombre
        parts.push(med, sym);
        // paliers : petites étoiles sous la médaille (badge à 3 paliers)
        if (b.steps.length > 1)
            for (let i = 0; i < 3; i++) {
                const st = text(this, (i - 1) * 30, D / 2 + 6, '★', 30, i < t ? TIER_COLOR[i + 1] : '#3a3630', {
                    stroke: '#000',
                    strokeThickness: 4,
                });
                parts.push(st);
            }
        const nm = text(this, 0, D / 2 + 46, b.name, 30, t ? '#f3ead8' : '#9a927f', {
            fontFamily: FONT,
            stroke: '#000',
            strokeThickness: 5,
        });
        fit(nm, cw, 40, 30, 14);
        parts.push(nm);
        // progression vers le palier suivant (ou « ✓ »)
        const next = this.other ? undefined : b.steps[t]; // autre joueur : pas de progression, juste le palier
        const bwid = cw * 0.8,
            by = D / 2 + 86;
        if (next !== undefined) {
            const prev = t ? b.steps[t - 1] : 0,
                p = Math.max(0, Math.min(1, (v - prev) / (next - prev)));
            const g = this.add.graphics();
            g.fillStyle(0x0b0d14, 0.85).fillRoundedRect(-bwid / 2, by - 13, bwid, 26, 13);
            if (p > 0) g.fillStyle(0x8dff7a, 1).fillRoundedRect(-bwid / 2, by - 13, Math.max(26, bwid * p), 26, 13);
            g.lineStyle(2, 0x6b4a26, 1).strokeRoundedRect(-bwid / 2, by - 13, bwid, 26, 13);
            const pt = text(this, 0, by, `${Math.min(v, next)}/${next}`, 20, '#ffffff', {
                stroke: '#000',
                strokeThickness: 4,
            });
            fit(pt, bwid - 10, 24, 20, 12);
            parts.push(g, pt);
        } else {
            const full = t >= b.steps.length;
            parts.push(
                text(
                    this,
                    0,
                    by,
                    full ? L('✓ Complet', '✓ Complete') : TIER_NAME()[t],
                    24,
                    full ? '#ffd45a' : TIER_COLOR[t],
                    { stroke: '#000', strokeThickness: 4 },
                ),
            );
        }
        if (fresh) {
            // même étiquette que les cartes nouvelles du deck (Deck.ts) : vert clair cerclé de noir, légèrement penchée
            const tag = text(this, D * 0.4, -D * 0.44, L('NOUVEAU', 'NEW'), 26, '#8dff9a', {
                fontFamily: FONT,
                stroke: '#000',
                strokeThickness: 6,
            }).setAngle(-8);
            fitLine(tag, cw * 0.62, 26, 14);
            parts.push(tag);
        }
        const c = this.add.container(cx, cy, parts).setAlpha(0); // pas de setSize : la zone touchable (ci-dessous) reste en coordonnées locales
        c.setInteractive(new Phaser.Geom.Rectangle(-cw / 2, -D / 2, cw, D + 120), Phaser.Geom.Rectangle.Contains);
        this.tweens.add({ targets: c, alpha: 1, duration: 300, delay: 60 + k * 25 });
        c.on('pointerup', () => {
            if (this.dragged() || this.popup.length || performance.now() < this.readyAt) return;
            sfx('click');
            this.detail(b);
        });
        if (fresh) markSeen(b, t); // vu une fois affiché (la marque reste jusqu'à la prochaine visite)
        return c;
    }

    /** Fiche d'un badge : grande médaille, nom, paliers (seuil, gagné ou non). */
    private detail(b: Badge) {
        const v = b.value(this.src),
            t = tierOf(b, this.src, v);
        const PW = Math.min(820, W - 80),
            PH = 800 + (b.steps.length > 1 ? 120 : 0);
        // fenêtre commune (ui.modal) : nom du badge sur le ruban, grande médaille, palier atteint, la liste des paliers
        const m = modal(this, {
            w: PW,
            h: PH,
            depth: 60,
            veilAlpha: 0.75,
            title: b.name,
            onClose: () => {
                if (this.popup === m.objs) this.popup = [];
            },
        });
        const B = m.body,
            D = 230;
        const med = this.add.image(W / 2, B.y + 10 + D / 2, medalOf(b, t)).setDisplaySize(D, D);
        const sym = this.add.image(W / 2, med.y, `bd_${b.id}`).setDisplaySize(D * 0.6, D * 0.6);
        if (!t) {
            med.setTint(0x6e6a64);
            sym.setTint(0x3c3c46).setAlpha(0.7);
        }
        const tn = text(
            this,
            W / 2,
            med.y + D / 2 + 36,
            TIER_NAME()[b.steps.length === 1 && t ? 3 : t],
            34,
            TIER_COLOR[b.steps.length === 1 && t ? 3 : t],
        );
        fit(tn, B.w - 40, 48, 34, 16);
        m.add(med, sym, tn);
        let y = tn.y + 64;
        const shown = b.steps.filter((n) => !this.other || v >= n).length; // autre joueur : seulement les paliers gagnés
        const lineH = Math.max(40, Math.min(80, (B.y + B.h - y + 28) / Math.max(1, shown)));
        b.steps.forEach((n, i) => {
            if (this.other && v < n) return;
            const ok = v >= n,
                col = b.steps.length === 1 ? 3 : i + 1;
            const line = text(this, W / 2, y, `${ok ? '✓' : '○'}  ${b.goal(n)}`, 32, ok ? TIER_COLOR[col] : '#cfc6b2', {
                fontFamily: FONT_BODY,
                fontStyle: '800',
                align: 'center',
                wordWrap: { width: B.w - 40 },
            });
            fit(line, B.w - 40, lineH - 8, 32, 14);
            m.add(line);
            y += lineH;
        });
        this.popup = m.objs;
    }
}
