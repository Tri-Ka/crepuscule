// Chargement de toutes les images (dist/art/), barre de progression, texture d'étincelle.
import { hasArt } from '../art-missing.ts';
import * as Phaser from 'phaser';
import { allStories } from '../faction-stories.ts';
import { ALL_CARDS } from '../../cards/index.ts';
import { EVENT_IDS } from '../../engine.ts';
import { BOSS, BOSS2, HEROES, HIDDEN_HEROES } from '../../heroes.ts';
import { loadGame } from '../session.ts';
import { state } from '../state.ts';
import { prefetchArt } from '../art-loader.ts';
import { LAZY, LAZY_ON } from '../lazy-art.ts';
import { FACTIONS } from '../../factions.ts';
import { L } from '../../i18n.ts';
import { fit, H, LAND, RES, W, text } from '../ui.ts';
import { audioReady, sfx, soundMode, unlockAudio } from '../audio.ts';
import { factionVisuals, MARK_VISUALS, visualFile, visualsState } from '../../visuals.ts';
import { isCodeHero } from '../../hero-data.ts';
import { heroArtFile } from '../../heroes.ts';
import { isStoryArt } from '../../campaign-defs.ts';

export const ICONS = [
    ...FACTIONS.map((f) => `embleme_${f.id}`),
    'chopes',
    'reglages',
    'quitter',
    'raid',
    'venin',
    'perforant',
    'armure',
    'rempart',
    'lueur',
    'atq',
    'pv',
    'coeur',
    'jour',
    'nuit',
    'sommeil',
    'sort',
    'mort',
    'tir',
    'melee',
    'danger',
    'brouillard',
    'terre_brulee',
    'eclipse',
    'marche_noir',
    'trophee',
    'trophee_perdu',
    'classement',
    'amis',
    'bloque',
    'sablier',
    'sablier_rouge',
    'renvoi',
    'defausse',
];
/** Éléments d'interface de la planche icones-03 (art/web/<nom>.webp). */
const UI2 = [
    'hb_cap_g',
    'hb_seg',
    'hb_cap_d',
    'hb_plaque',
    'hb_blason',
    'bb_cap_g',
    'bb_seg',
    'bb_cap_d',
    'plaque_titre',
    'medaillon',
    'cadre_legende',
    'cadre_or',
    'presentoir',
    'i_retour_a',
    'cadre_prisme',
    ...FACTIONS.map((f) => `cadre_prisme_${f.prefix}`),
    'gemme_commune',
    'gemme_rare',
    'gemme_legendaire',
    'badge_poison',
    'badge_tir',
    'jeton_plein',
    'jeton_vide',
    'cadenas',
    'etiquette_carte',
    'rang_bronze',
    'rang_argent',
    'rang_or',
    'rang_platine',
    'rang_diamant',
    'rang_legende',
];
const UI = FACTIONS.map((f) => f.prefix)
    .flatMap((f) => ['creature', 'sort'].flatMap((k) => ['', '_rare', '_leg'].map((r) => `cadre_${f}_${k}${r}`)))
    .concat(
        FACTIONS.map((f) => `cadre_${f.prefix}_plateau`),
        FACTIONS.map((f) => `dos_${f.id}`),
        [
            'dos_carte',
            'emplacement',
            // emplacements marqués (piège, bénédiction) : chargés seulement une fois dessinés (repli : emplacement teinté)
            ...Object.keys(MARK_VISUALS).filter(hasArt),
            'livre_ouvert',
            'livre_page',
            'livre_onglet',
            'livre_ferme',
            'fleche_encre_g',
            'fleche_encre_d',
            'son_encre', // conteur actif / coupé, en haut à droite des pages du livre (src/game/book.ts)
            'son_encre_coupe',
            'gemme_cout',
            'badge_atq',
            'badge_pv',
            'badge_sort',
            'i_baguette',
            'panneau',
            'panneau_cadre',
            'tapis',
            'tapis_humains',
            'tapis_orcs',
            'tapis_squelettes',
            'tapis_elfes',
            'tapis_nains',
            'tapis_demons',
            'tapis_fees',
            'tapis_sauriens',
            'tapis_pirates',
            'tapis_dragons',
            'bouton_principal',
            'bouton_secondaire',
            'etiquette',
            'bouton_rond',
            'flaque_sang',
            'ruban_nom',
            'bandeau_heros',
            'pastille_tour',
            'interdit',
            'defil_rail',
            'defil_poignee',
            'defil_lisse',
            'defil_grip',
            'jouer_fermer',
            'tablette_main',
            'banniere_tour',
            'amis_rangee',
        ],
    );
const FX = [
    'fx_impact',
    'fx_explosion',
    'fx_soin',
    'fx_renfort',
    'fx_poison',
    'fx_armure',
    'fx_lumiere',
    'fx_entaille',
    'fx_poussiere',
    'fx_fleche',
    // coups au corps à corps selon l'arme (elements.ts meleeFx)
    'fx_epee',
    'fx_poing',
    'fx_sang',
    'fx_metal',
    'fx_hache',
    'fx_masse',
    'fx_lance',
    'fx_morsure',
    'fx_critique',
    'fx_rage',
    'fx_poing_main_1',
    'fx_poing_main_2',
    'fx_poing_main_3',
    'fx_poing_main_4',
    'fx_poing_main_6',
    'fx_poing_main_7',
    'coeur_casse_1',
    'coeur_casse_2',
    'coeur_casse_3',
    'coeur_casse_4',
    'eclat_rubis_1',
    'eclat_rubis_2',
    'eclat_cadre_1',
    'eclat_cadre_2',
    'coeur_vide',
    // attaques typées (projectiles.ts)
    'proj_feu',
    'proj_glace',
    'proj_poison',
    'proj_boulet',
    'proj_hache',
    'proj_arcane',
    'proj_sacre',
    'proj_ombre',
    'proj_nature',
    'fx_brasier',
    'fx_givre',
    'fx_ombre',
    'fx_feuilles',
    'fx_arcane',
    'fx_foudre',
    'proj_balle',
    'proj_crachat',
    'proj_fleche_feu',
];
/** Illustrations de la campagne 2 « Les Éclats » (planches art/planches/camp2-*.png) : cartes et images de royaume,
 *  par héros scène / éveil / indice / 2 chapitres, pages d'introduction, de révélation et d'épilogue. */
const CAMP2_FACTIONS = ['fees', 'sauriens', 'pirates', 'dragons'];
const CAMP2 = [
    'histoire_chute',
    'histoire_eclats',
    'histoire_peuples',
    'histoire_regard',
    'histoire_voyage',
    'histoire_secret',
    'histoire_reflet',
    'histoire_salle',
    'histoire_verite',
    'histoire_banquet',
    'histoire_gloire',
    ...CAMP2_FACTIONS.flatMap((f) => [
        `carte_${f}`,
        `carte_${f}_l`,
        `royaume_${f}`,
        `royaume_${f}_2`,
        `royaume_${f}_3`,
        `libre_${f}`,
    ]),
    ...HEROES.filter((h) => CAMP2_FACTIONS.includes(h.faction)).flatMap((h) => [
        `scene_${h.id}`,
        `eveil_${h.id}`,
        `indice_${h.id}`,
        `chap_${h.id}_1`,
        `chap_${h.id}_2`,
    ]),
];

/** Trophées des héros de campagne (profil, écran de victoire) ; tr_cache : boss final pas encore battu. */
const TROPHY_ART = [
    ...allStories().flatMap((s) => s.chapters.map((c) => c.trophy).filter((t) => t && !isStoryArt(t))),
    'tr_h_aube',
    'tr_h_brandon',
    'tr_h_fleche',
    'tr_o_grok',
    'tr_o_zog',
    'tr_o_vipere',
    'tr_sq_mortifer',
    'tr_sq_ombrelle',
    'tr_sq_osric',
    'tr_el_sylwen',
    'tr_el_faelar',
    'tr_el_ilyra',
    'tr_na_durgan',
    'tr_na_brunhilde',
    'tr_na_helga',
    'tr_de_malva',
    'tr_de_azrak',
    'tr_de_vesper',
    'tr_fe_morgane',
    'tr_fe_titania',
    'tr_fe_pic',
    'tr_sa_sssak',
    'tr_sa_vieille_ecaille',
    'tr_sa_ixa',
    'tr_pi_barbe_grise',
    'tr_pi_anne',
    'tr_pi_borgne',
    'tr_dr_cendrine',
    'tr_dr_gruk',
    'tr_dr_vorlag',
    'tr_x_eclipse',
    'tr_x_reflet',
    'tr_cache',
];
/** Symboles des hauts faits (profil). */
const BADGE_ART = [
    'bd_premiere',
    'bd_victoires',
    'bd_veteran',
    'bd_duelliste',
    'bd_serie',
    'bd_eclair',
    'bd_fil',
    'bd_liberateur',
    'bd_reflets',
    'bd_conquerant',
    'bd_collection',
    'bd_legendaires',
    'bd_packs',
    'bd_touche',
    'bd_fidele',
    'bd_quetes',
    'bd_assidu',
    'bd_grimpeur',
    'bd_intouchable',
    'bd_massacre',
    'bd_sorcier',
    'bd_armee',
    'bd_pouvoir',
    'bd_amis',
    'bd_marchand',
    'bd_tresor',
    'bd_heros',
    'bd_defieur',
    'bd_maitre_defis',
    'bd_peuple_defis',
    'i_titre',
];
const DECOR = [
    ...FACTIONS.map((f) => `pack_${f.id}`),
    'pack_mystere',
    'pack_cadeau',
    'gemme_verte',
    'gemmes_tas',
    'tampon_vaincu',
    'i_cadeau',
    'mode_solo',
    'mode_campagne',
    'couv_camp1',
    'couv_camp2',
    'mode_multi',
    'mode_defi',
    'i_vaincu',
    'i_verrou',
    'i_recompense',
    'carte_humains',
    'carte_humains_l',
    'carte_orcs',
    'carte_orcs_l',
    'carte_squelettes',
    'carte_squelettes_l',
    'carte_elfes',
    'carte_elfes_l',
    'carte_nains',
    'carte_nains_l',
    'carte_demons',
    'carte_demons_l',
    'histoire_ciel',
    'histoire_lettres',
    'histoire_guerre',
    'histoire_fils',
    'histoire_ombre',
    'histoire_aube',
    'indice_lettre',
    'indice_fil',
    'indice_bocal',
    'scene_h_aube',
    'scene_h_brandon',
    'scene_h_fleche',
    'scene_o_grok',
    'scene_o_zog',
    'scene_o_vipere',
    'scene_sq_mortifer',
    'scene_sq_ombrelle',
    'scene_sq_osric',
    'scene_el_sylwen',
    'scene_el_faelar',
    'scene_el_ilyra',
    'scene_na_durgan',
    'scene_na_brunhilde',
    'scene_na_helga',
    'scene_de_malva',
    'scene_de_azrak',
    'scene_de_vesper',
    'royaume_humains',
    'royaume_orcs',
    'royaume_squelettes',
    'royaume_elfes',
    'royaume_nains',
    'royaume_demons',
    'histoire_tour',
    'histoire_fete',
    'histoire_champion',
    'cadre_vide',
    'fond_campagne',
    'fond_campagne_l',
    'fond_eclipse',
    'fond_eclipse_l',
    'i_chronique',
    'i_soleil_noir',
    'medaille_champion',
    'i_combat',
    'i_parchemin',
    'i_etoile',
    'fond_menu',
    'plateau_jour',
    'plateau_nuit',
    'fond_menu_l',
    'plateau_jour_l',
    'plateau_nuit_l',
    'logo',
    'fin_coupe',
    'fin_crane',
    'fx_lune',
    'fx_soleil',
    'fx_brume_a',
    'fx_brume_b',
    'fx_eclair',
    'fx_eclair_b',
    'fx_orage',
    'fx_nuage',
    'fx_chariot',
    'fx_eclipse',
    'fx_rayon',
    'fx_flamme',
    'fx_cavalier',
    'fx_piece',
    'fx_bourse',
    'royaume_humains_2',
    'royaume_humains_3',
    'eveil_h_aube',
    'indice_h_aube',
    'chap_h_aube_1',
    'chap_h_aube_2',
    'eveil_h_brandon',
    'chap_h_brandon_1',
    'chap_h_brandon_2',
    'eveil_h_fleche',
    'chap_h_fleche_1',
    'chap_h_fleche_2',
    'libre_humains',
    'royaume_orcs_2',
    'royaume_orcs_3',
    'eveil_o_grok',
    'indice_o_grok',
    'chap_o_grok_1',
    'chap_o_grok_2',
    'eveil_o_zog',
    'indice_o_zog',
    'chap_o_zog_1',
    'chap_o_zog_2',
    'eveil_o_vipere',
    'indice_o_vipere',
    'chap_o_vipere_1',
    'chap_o_vipere_2',
    'libre_orcs',
    'royaume_squelettes_2',
    'royaume_squelettes_3',
    'eveil_sq_mortifer',
    'indice_sq_mortifer',
    'chap_sq_mortifer_1',
    'chap_sq_mortifer_2',
    'eveil_sq_ombrelle',
    'chap_sq_ombrelle_1',
    'chap_sq_ombrelle_2',
    'eveil_sq_osric',
    'indice_sq_osric',
    'chap_sq_osric_1',
    'chap_sq_osric_2',
    'libre_squelettes',
    'royaume_elfes_2',
    'royaume_elfes_3',
    'eveil_el_sylwen',
    'indice_el_sylwen',
    'chap_el_sylwen_1',
    'chap_el_sylwen_2',
    'eveil_el_faelar',
    'indice_el_faelar',
    'chap_el_faelar_1',
    'chap_el_faelar_2',
    'eveil_el_ilyra',
    'indice_el_ilyra',
    'chap_el_ilyra_1',
    'chap_el_ilyra_2',
    'libre_elfes',
    'royaume_nains_2',
    'royaume_nains_3',
    'eveil_na_durgan',
    'indice_na_durgan',
    'chap_na_durgan_1',
    'chap_na_durgan_2',
    'eveil_na_brunhilde',
    'indice_na_brunhilde',
    'chap_na_brunhilde_1',
    'chap_na_brunhilde_2',
    'eveil_na_helga',
    'indice_na_helga',
    'chap_na_helga_1',
    'chap_na_helga_2',
    'libre_nains',
    'royaume_demons_2',
    'royaume_demons_3',
    'eveil_de_malva',
    'indice_de_malva',
    'chap_de_malva_1',
    'chap_de_malva_2',
    'eveil_de_azrak',
    'indice_de_azrak',
    'chap_de_azrak_1',
    'chap_de_azrak_2',
    'eveil_de_vesper',
    'indice_de_vesper',
    'chap_de_vesper_1',
    'chap_de_vesper_2',
    'libre_demons',
    'nav_boutique',
    'nav_collection',
    'nav_classement',
    'nav_historique',
    'nav_regles',
    'nav_tutoriel',
    'nav_quetes',
    'i_sac_gemmes',
    'nav_installer',
    'cadre_heros_humains',
    'cadre_heros_orcs',
    'cadre_heros_squelettes',
    'cadre_heros_elfes',
    'cadre_heros_nains',
    'cadre_heros_demons',
    'cadre_heros_fees',
    'cadre_heros_sauriens',
    'cadre_heros_pirates',
    'cadre_heros_dragons',
    'nav_profil',
    'i_haut_fait',
    'fond_profil',
    'fond_profil_l',
    'med_bronze',
    'med_argent',
    'med_or',
    'med_verrou',
    ...BADGE_ART,
    ...TROPHY_ART,
    ...CAMP2,
];

/** 1er temps : seulement l'illustration de chargement et le logo (légers), pour afficher tout de suite un bel écran. */
export class Boot extends Phaser.Scene {
    constructor() {
        super('boot');
    }
    preload() {
        this.cameras.main.setZoom(RES).centerOn(W / 2, H / 2);
        this.load.setPath('art/');
        // numéro de version : chaque mise à jour recharge les images (le navigateur les garde 7 jours en cache)
        const v = (globalThis as { CREP_V?: string }).CREP_V;
        if (v)
            this.load.on('addfile', (_k: string, _t: string, _l: unknown, f: { url: string }) => {
                if (typeof f.url === 'string' && !f.url.startsWith('data:') && !f.url.includes('?')) f.url += `?v=${v}`;
            });
        this.load.image('chargement', visualFile(LAND ? 'chargement_l' : 'chargement'));
        this.load.image('logo', visualFile('logo'));
    }
    create() {
        // étincelle (utilisée par la barre de chargement et les effets)
        const tex = this.textures.createCanvas('spark', 32, 32);
        if (tex) {
            const ctx = tex.getContext();
            const gr = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
            gr.addColorStop(0, 'rgba(255,255,255,1)');
            gr.addColorStop(0.4, 'rgba(255,240,200,.8)');
            gr.addColorStop(1, 'rgba(255,200,120,0)');
            ctx.fillStyle = gr;
            ctx.fillRect(0, 0, 32, 32);
            tex.refresh();
        }
        this.scene.start('preload');
    }
}

/** 2e temps : tout le reste, avec l'illustration, le logo et une barre de progression dorée. */
/** Illustrations de l'histoire (campagne) : hors du démarrage, chargées en fond puis exigées par l'écran de campagne. */
export const STORY = /^(royaume_|chap_|eveil_|indice_|scene_|histoire_|libre_)/;
export const STORY_KEYS = () =>
    [
        ...DECOR.filter((k) => STORY.test(k)),
        ...allStories().flatMap((s) => [
            ...[
                'intro1',
                'intro2',
                'intro3',
                'scene1',
                'scene2',
                'scene3',
                'scene4',
                'epilogue',
                'epilogue2',
                'epilogue3',
                'ch1',
                'ch2',
                'ch3',
                'ch4',
                'ch5',
            ].map((k) => `hist_${s.id}_${k}`),
            `couv_hist_${s.id}`,
        ]),
    ].filter(hasArt);
const BUNDLE = !!(globalThis as { CREP_BUNDLE?: boolean }).CREP_BUNDLE;

export class Preload extends Phaser.Scene {
    constructor() {
        super('preload');
    }
    /** Barre de chargement (cachée quand vient « Touche pour jouer ») et sa position. */
    private bar: Phaser.GameObjects.GameObject[] = [];
    private barY = 0;

    preload() {
        // écran de chargement : même zoom que les autres scènes (écrans haute densité : RES > 1), sinon il n'occupe qu'un coin
        this.cameras.main.setZoom(RES).centerOn(W / 2, H / 2);
        const bg = this.add.image(W / 2, H / 2, 'chargement');
        bg.setScale(Math.max(W / bg.width, H / bg.height));
        this.add.rectangle(W / 2, H / 2, W, H, 0x0b0d14, 0.15);
        const logo = this.add.image(W / 2, LAND ? H * 0.3 : H * 0.26, 'logo');
        logo.setScale((LAND ? 760 : 900) / logo.width).setAlpha(0);
        this.tweens.add({ targets: logo, alpha: 1, y: logo.y - 20, duration: 700, ease: 'Back.out' });
        this.tweens.add({
            targets: logo,
            scale: logo.scale * 1.03,
            duration: 1600,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.inOut',
            delay: 700,
        });
        // barre : cadre sombre bordé d'or, remplissage doré avec reflet, étincelle au bout, pourcentage
        const BW = LAND ? 760 : 820,
            BH = 34,
            by = LAND ? H * 0.82 : H * 0.84;
        const g = this.add.graphics();
        g.fillStyle(0x0b0d14, 0.85).fillRoundedRect(W / 2 - BW / 2 - 8, by - BH / 2 - 8, BW + 16, BH + 16, 18);
        g.lineStyle(4, 0xf0c24b, 1).strokeRoundedRect(W / 2 - BW / 2 - 8, by - BH / 2 - 8, BW + 16, BH + 16, 18);
        const fill = this.add.graphics();
        const spark = this.add
            .image(W / 2 - BW / 2, by, 'spark')
            .setBlendMode('ADD')
            .setDisplaySize(70, 70)
            .setTint(0xffe9a0)
            .setVisible(false);
        const pct = text(this, W / 2, by + 62, L('Chargement…', 'Loading…'), 32, '#f3ead8');
        this.bar = [g, fill, spark, pct];
        this.barY = by;
        this.load.on('progress', (p: number) => {
            fill.clear();
            fill.fillStyle(0xe2a92f, 1).fillRoundedRect(W / 2 - BW / 2, by - BH / 2, Math.max(BH, BW * p), BH, 12);
            fill.fillStyle(0xffe08a, 0.9).fillRoundedRect(
                W / 2 - BW / 2 + 4,
                by - BH / 2 + 4,
                Math.max(BH - 8, BW * p - 8),
                BH * 0.35,
                8,
            );
            spark.setVisible(true).setX(W / 2 - BW / 2 + BW * p);
            pct.setText(L(`Chargement… ${Math.round(p * 100)} %`, `Loading… ${Math.round(p * 100)}%`));
        });
        this.tweens.add({
            targets: spark,
            scale: spark.scale * 1.3,
            alpha: 0.6,
            duration: 300,
            yoyo: true,
            repeat: -1,
        });
        this.load.setPath('art/');
        // numéro de version : chaque mise à jour recharge les images (le navigateur les garde 7 jours en cache)
        const v = (globalThis as { CREP_V?: string }).CREP_V;
        if (v)
            this.load.on('addfile', (_k: string, _t: string, _l: unknown, f: { url: string }) => {
                if (typeof f.url === 'string' && !f.url.startsWith('data:') && !f.url.includes('?')) f.url += `?v=${v}`;
            });
        // version artifact (claude.ai, 512 fichiers au plus) : les illustrations de cartes sont regroupées par faction
        // dans art/cartes-<faction>.json ({ id: data URI }) ; ailleurs, un fichier par carte
        if ((globalThis as { CREP_BUNDLE?: boolean }).CREP_BUNDLE) {
            for (const f of FACTIONS) {
                this.load.once(
                    `filecomplete-json-bundle_${f.id}`,
                    (_k: string, _t: string, data: Record<string, string>) => {
                        for (const c of ALL_CARDS)
                            if (c.faction === f.id && hasArt(c.id)) this.load.image(c.id, data[c.id] ?? `${c.id}.webp`);
                    },
                );
                this.load.json(`bundle_${f.id}`, `cartes-${f.id}.json`);
            }
        } // sinon : illustrations des cartes chargées à la demande, puis en fond (src/game/art-loader.ts)
        // emblèmes et dos de carte : version envoyée depuis l'admin s'il y en a une (src/visuals.ts)
        for (const k of ICONS) this.load.image(`i_${k}`, visualFile(`i_${k}`));
        // émotes des parties en ligne : 8 par faction
        const EMOTES = FACTIONS.map((f) => f.id).flatMap((f) =>
            ['salut', 'bravo', 'merci', 'oups', 'rire', 'grr', 'attends', 'hein'].map((e) => `emote_${f}_${e}`),
        );
        // téléphone (portrait) : pas les décors paysage (« _l »), jamais affichés — autant de mémoire graphique gagnée
        const all = [...UI, ...UI2, ...FX, ...DECOR, ...EVENT_IDS, ...EMOTES];
        const skipL = (k: string) => !LAND && !BUNDLE && k.endsWith('_l') && all.includes(k.slice(0, -2));
        // ordinateur : cartes des royaumes et plateaux en version paysage seulement (cover() la prend d'office)
        const skipP = (k: string) =>
            LAND && !BUNDLE && /^(carte_|plateau_)/.test(k) && !k.endsWith('_l') && all.includes(`${k}_l`);
        // téléphone : les images propres à un écran (royaume, pages de faction, émotes…) sont chargées par cet écran (lazy-art.ts)
        for (const k of all)
            if (k !== 'logo' && (BUNDLE || !STORY.test(k)) && !skipL(k) && !skipP(k) && !(LAZY_ON && LAZY.test(k)))
                this.load.image(k, visualFile(k));
        if (!LAZY_ON)
            for (const f of FACTIONS.filter((x) => !x.created))
                this.load.image(`faction_${f.id}`, `faction_${f.id}.webp`);
        // peuples créés dans l'admin : toutes leurs images viennent de l'admin (src/visuals.ts)
        for (const f of FACTIONS.filter((x) => x.created))
            for (const { key } of factionVisuals(f.id, f.prefix))
                if (visualsState()[key]) this.load.image(key, visualFile(key));
        // Utilise le portrait de Varn dès qu'il existe, sinon celui de Brandon.
        this.load.on('loaderror', (file: { key: string; url: string }) => {
            if (/^(heros|avatar)_h_paladin$/.test(file.key) && !file.url.includes('heros_h_aube.webp')) {
                this.load.image(file.key, 'heros_h_aube.webp');
                return;
            }
            if (/^(heros|avatar)_o_chamane_cendres$/.test(file.key) && !file.url.includes('heros_o_zog.webp')) {
                this.load.image(file.key, 'heros_o_zog.webp');
                return;
            }
            if (
                (file.key === 'heros_h_varn_repenti' || file.key === 'avatar_h_varn_repenti') &&
                !file.url.includes('heros_h_brandon.webp')
            ) {
                this.load.image(
                    file.key,
                    file.url.includes('heros_h_varn.webp') ? 'heros_h_brandon.webp' : 'heros_h_varn.webp',
                );
                return;
            }
            if (
                (file.key === 'heros_h_varn' || file.key === 'avatar_h_varn') &&
                !file.url.includes('heros_h_brandon.webp')
            )
                this.load.image(file.key, 'heros_h_brandon.webp');
        });
        this.load.image('heros_de_tharok', 'heros_de_tharok.webp');
        this.load.image('avatar_de_tharok', 'heros_de_tharok.webp');
        this.load.image('heros_dr_zyrathiel', 'heros_dr_zyrathiel.webp');
        this.load.image('avatar_dr_zyrathiel', 'heros_dr_zyrathiel.webp');
        this.load.image('heros_h_archimage', 'heros_h_archimage.webp');
        this.load.image('avatar_h_archimage', 'heros_h_archimage.webp');
        this.load.image('heros_h_paladin', 'heros_h_paladin.webp');
        this.load.image('avatar_h_paladin', 'heros_h_paladin.webp');
        this.load.image('heros_h_varn', 'heros_h_varn.webp');
        this.load.image('avatar_h_varn', 'heros_h_varn.webp');
        this.load.image('heros_h_marechal_cendre', 'heros_h_marechal_cendre.webp');
        this.load.image('avatar_h_marechal_cendre', 'avatar_h_marechal_cendre.webp');
        this.load.image('heros_sa_leviathan', 'heros_sa_leviathan.webp');
        this.load.image('avatar_sa_leviathan', 'avatar_sa_leviathan.webp');
        // héros sans fichier propre : on charge directement le portrait qui existe (pas de 404 dans la console)
        // portrait envoyé depuis l'admin, sinon celui du jeu ; un héros créé dans l'admin sans portrait prend
        // l'emblème de son peuple
        const replaced = visualsState();
        for (const h of [...HEROES, ...HIDDEN_HEROES, BOSS, BOSS2]) {
            const own = isCodeHero(h.id) || h === BOSS || h === BOSS2;
            const fallback = visualFile(`i_embleme_${h.faction}`);
            for (const [key, file] of [
                [`heros_${h.id}`, heroArtFile(h.id, 'heros')],
                [`avatar_${h.id}`, heroArtFile(h.id, 'avatar')],
            ])
                this.load.image(key, replaced[key] ? visualFile(key) : own ? `${file}.webp` : fallback);
        }
    }

    create() {
        // Étincelle ronde et douce pour les particules (déjà créée par l'écran précédent : on ne la refait pas)
        const tex = this.textures.exists('spark') ? null : this.textures.createCanvas('spark', 32, 32);
        if (tex) {
            const ctx = tex.getContext();
            const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
            g.addColorStop(0, 'rgba(255,255,255,1)');
            g.addColorStop(0.4, 'rgba(255,240,200,.8)');
            g.addColorStop(1, 'rgba(255,200,120,0)');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, 32, 32);
            tex.refresh();
        }
        // confetti : petit rectangle blanc (teinté à l'émission)
        const cf = this.textures.createCanvas('confetti', 14, 8);
        if (cf) {
            const x = cf.getContext();
            x.fillStyle = '#fff';
            x.fillRect(0, 0, 14, 8);
            cf.refresh();
        }
        // polices (art/fonts) : on attend qu'elles soient prêtes, sinon les premiers textes s'affichent dans la police de secours
        const ready =
            typeof document !== 'undefined' && document.fonts
                ? Promise.all([
                      document.fonts.load('40px "Lilita One"'),
                      document.fonts.load('800 20px "Nunito"'),
                      document.fonts.load('italic 800 20px "Nunito"'),
                      ...FACTIONS.map((f) => document.fonts.load(`700 30px "${f.font}"`)),
                  ]).catch(() => undefined)
                : Promise.resolve();
        // illustrations des cartes : en fond, la faction du joueur d'abord (les écrans demandent en priorité celles qu'ils affichent)
        if (!(globalThis as { CREP_BUNDLE?: boolean }).CREP_BUNDLE) {
            this.scene.launch('artloader');
            const mine = state.faction;
            // téléphone : seulement les cartes de sa faction ; les autres arrivent quand un écran les montre (toutes les
            // ~1500 illustrations en mémoire graphique, c'est trop pour un téléphone : tout se met à ramer). Les images de
            // l'histoire sont chargées par l'écran de campagne.
            // ordinateur aussi : tout précharger (2 300 illustrations, 2 Go de mémoire graphique, plus les images d'histoire)
            // faisait ramer même un PC ; les écrans demandent celles qu'ils affichent
            prefetchArt(
                state.deck.length
                    ? state.deck
                    : ALL_CARDS.filter((c) => c.faction === mine)
                          .slice(0, 30)
                          .map((c) => c.id),
            ); // son deck seulement
        }
        // partie en cours sauvegardée : on y retourne directement
        // adresse #sons : la page des sons (outil de réglage)
        const go = () =>
            location.hash === '#sons'
                ? this.scene.start('sons')
                : loadGame()
                  ? this.scene.start('play', { resume: true })
                  : this.scene.start('menu');
        void Promise.race([ready, new Promise((r) => setTimeout(r, 3000))]).then(() =>
            soundMode() === 'off' || audioReady() ? go() : this.tapToPlay(go),
        );
    }

    /** Le navigateur n'autorise le son qu'après un geste : « Touche pour jouer » à la place de la barre, et le premier
     *  toucher (ou une touche du clavier) lance le jeu avec sa musique (unlockAudio est branché sur ce geste, main.ts). */
    private tapToPlay(go: () => void) {
        for (const o of this.bar) (o as unknown as { setVisible(v: boolean): void }).setVisible(false);
        const t = text(this, W / 2, this.barY, L('Touche pour jouer', 'Tap to play'), 64, '#ffe08a').setStroke(
            '#2a1606',
            10,
        );
        fit(t, W - 120, 110, 64, 28);
        this.tweens.add({ targets: t, alpha: 0.45, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
        let done = false;
        const once = () => {
            if (done) return;
            done = true;
            unlockAudio();
            sfx('click');
            go();
        };
        this.add
            .zone(W / 2, H / 2, W, H)
            .setInteractive({ useHandCursor: true })
            .once('pointerdown', once);
        this.input.keyboard?.once('keydown', once);
    }
}
