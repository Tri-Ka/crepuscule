// Constantes et petites aides partagées par la scène de partie (Play.ts) et ses modules : géométrie du plateau,
// clés de la main, voix des impacts, verbes du journal.

import { CARD_BY_ID } from '../../../cards/index.ts';
import { CONFIG } from '../../../config.ts';
import { RANGED_TAGS } from '../../../engine.ts';
import { L, EN } from '../../../i18n.ts';
import { type Victim } from '../../projectiles.ts';
import { LAND, OX, OY, W } from '../../ui.ts';

/** Peuples dont les créatures crient comme des monstres (voix des impacts de flèche). */
export const MONSTRES = new Set(['orcs', 'squelettes', 'demons', 'sauriens', 'dragons']);
export const victimOf = (cardId: string): Victim =>
    MONSTRES.has(CARD_BY_ID[cardId]?.faction ?? '') ? 'monstre' : 'humain';

export type Side = 0 | 1;
/** Main : chaque exemplaire a sa clé « id#n » (n-ième exemplaire de la carte dans la main). */
export const cid = (key: string) => key.split('#')[0];
export const handKeys = (hand: string[]) => {
    const n: Record<string, number> = {};
    return hand.map((id) => `${id}#${(n[id] = (n[id] ?? -1) + 1)}`);
};
export const handIndexOf = (hand: string[], key: string) => handKeys(hand).indexOf(key);
export const isRangedId = (id: string) => CARD_BY_ID[id].tags.some((t) => RANGED_TAGS.includes(t));
export interface Snap {
    side: Side;
    cardId: string;
    atk: number;
    max: number;
    left: number;
    armor: boolean;
    buff: number;
    buffAtk: number;
    poison: number;
    asleep: boolean;
}

// ----- mise en page -----
// Portrait (téléphone) : tout en colonne. Paysage (ordinateur) : barres de joueur à gauche, plateau au centre,
// boutons et détail de la carte survolée à droite, main en bas.
export const BOARD_CW = LAND ? 116 : 150,
    HAND_CW = LAND ? 180 : 210,
    PILE_CW = LAND ? 128 : 112,
    SHOW_CW = LAND ? 330 : 420;
export const SLOT_STEP = BOARD_CW + (LAND ? 30 : 44);
export const CX = W / 2; // centre du plateau
export const GLIM = 92; // icône de Lueur à côté du Cœur (ordinateur)
export const Y = LAND
    ? {
          top: 60,
          oppBar: 340,
          oppHero: 66,
          oppBack: 207,
          oppFront: 368,
          hint: 476,
          meFront: 584,
          meBack: 745,
          meHero: 885,
          meBar: 778,
          buttons: 0,
          hand: 1060,
      }
    : {
          top: 82 + OY * 0.3,
          oppBar: 222 + OY * 0.5,
          oppBack: 450 + OY * 0.7,
          oppFront: 660 + OY * 0.85,
          hint: 795 + OY,
          meFront: 930 + OY * 1.15,
          meBack: 1140 + OY * 1.3,
          oppHero: 0,
          meHero: 0,
          meBar: 1345 + OY * 1.5,
          buttons: 1505 + OY * 1.6,
          hand: 1725 + OY * 1.8,
      };
/** Position d'un emplacement : 1re ligne (row 0) côté centre, 2e ligne (row 1) côté joueur. */
/**
 * Abscisse d'une colonne du plateau. Le plateau adverse est vu comme à une vraie table, de l'autre côté : sa colonne 0
 * (à SA gauche) est à MA droite. Les règles ne relient jamais une colonne à la colonne adverse de même numéro, seul
 * l'affichage est tourné.
 */
export const slotX = (slot: number, mine = true) =>
    CX + ((mine ? slot : CONFIG.ROW_SIZE - 1 - slot) - (CONFIG.ROW_SIZE - 1) / 2) * SLOT_STEP;
export const rowY = (mine: boolean, row: number) =>
    mine ? (row === 0 ? Y.meFront : Y.meBack) : row === 0 ? Y.oppFront : Y.oppBack;
/** Barre de joueur : centre et largeur. */
export const BAR = LAND ? { x: 295 + OX * 0.5, w: 550, h: 300 } : { x: W / 2, w: 1040, h: 210 };
/** Hauteur des compteurs ronds des piles (au-dessus du bouton Piocher sur ordinateur). */
export const BADGE_DY = LAND ? 0.5 : 0.62;
export const DISCARD_X = BAR.x - BAR.w / 2 + (LAND ? 115 : 80),
    DECK_X = BAR.x + BAR.w / 2 - (LAND ? 130 : 120);
/** Ordinateur : mes piles remontées dans le tapis (place du bouton « Piocher » sous la pioche), celles de l'adversaire
 *  (sans bouton) un peu descendues, loin du titre. */
export const pileDY = (mine: boolean) => (LAND ? (mine ? -18 : 26) : 0);
export const OPP_HAND = LAND
    ? { x: CX + SLOT_STEP + BOARD_CW / 2 + 130, y: Y.oppBack - 20 }
    : { x: W / 2 + 220, y: Y.oppBar + 10 }; // portrait : relatif au centre (tablette plus large)
/** Colonne de droite (paysage) : boutons et détail de carte. */
export const RIGHT_X = W - 290 - OX * 0.5;
/** Bandeau de consigne. */
/** Paysage : colonne de gauche, entre les deux barres (2 lignes). Portrait : entre les fronts, seulement pendant une sélection. */
export const HINT = LAND
    ? { x: 295 + OX * 0.5, y: 560, w: 540, h: 120, size: 27 }
    : { x: 615 + OX, y: 795 + OY, w: 880, h: 62, size: 30 };
export const D = { slot: 1, board: 10, bar: 20, pile: 30, hand: 100, lifted: 400, fly: 600 };

/** Ligne du journal du moteur : J1/J2 → Toi/Adv. (en anglais, « You » demande le verbe sans -s : « You play »). */
/** Créatures qui se battent à mains nues (poings, coups de tête, prises : d'après leur illustration, triées le 2026-12-05) : leur coup au corps à corps fait le bruit d'un poing. */
export const BARE_HANDS = new Set([
    'de_brute',
    'de_colosse_cendres',
    'de_colosse_soufre',
    'de_damne',
    'de_golem_magma',
    'de_moloch',
    'de_titan_lave',
    'de_videur',
    'fe_geant_collines',
    'fe_geant_mousses',
    'fe_geant_ronfleur',
    'fe_korrigan_tumulus',
    'h_bastion',
    'h_garde',
    'h_hercule',
    'na_colosse',
    'na_colosse_runes',
    'na_golem_charbon',
    'na_golem_cuivre',
    'na_golem_fer',
    'na_golem_runique',
    'na_golem_solaire',
    'na_golem_tonneau',
    'na_tete_dure',
    'o_belier',
    'o_bouldok',
    'o_brute',
    'o_brute_tatouee',
    'o_champion_fosse',
    'o_enrage',
    'o_geant',
    'o_gorbag',
    'o_jeune_brute',
    'o_krull',
    'o_ogre_lutteur',
    'o_titan',
    'o_troll',
    'pi_bagarreur_taverne',
    'pi_cogneur_pont',
    'pi_mutins_masse',
    'pi_videur',
    'sa_alligator_videur',
    'sa_iguane_bagarreur',
    'sa_varan_lutteur',
    'sq_gardien_portes',
    'sq_golem_chair',
    'sq_golem_os',
    'sq_golem_tombes',
    'sq_momie',
    'sq_pestifere',
    'sq_titan_os',
    'sq_videur',
    'sq_zombie',
]);
export const YOU_VERB: Record<string, string> = {
    plays: 'play',
    moves: 'move',
    recalls: 'recall',
    resupplies: 'resupply',
    swaps: 'swap',
    is: 'are',
    dies: 'die',
};
export function whoSays(m: string, me: number): string {
    return m.replace(/J([12])(?: (\w+))?/g, (_all, n: string, verb?: string) => {
        const mine = Number(n) - 1 === me;
        const name = mine ? L('Toi', 'You') : L('Adv.', 'Opp.');
        if (!verb) return name;
        return `${name} ${EN && mine ? (YOU_VERB[verb] ?? verb) : verb}`;
    });
}

/** Cri d'une bête (entrée en jeu et mort), selon son identifiant ; null si on n'a pas (encore) de son pour cette espèce. */
export const ANIMAL_CRIES: [RegExp, string][] = [
    [/poule|_coq_/, 'poule'],
    // loups (liste exacte : « loup » se retrouve aussi dans Vesse-de-loup, Glouton…)
    [
        /^(o_x_louveteau|o_loup|o_cavalier|o_matriarche|o_chef_meute|o_eclaireur_loup|o_alpha|el_x_loup|o_louveteau_affame|o_loup_hurlune|o_mere_louve|o_vieux_loup|o_chevaucheuse|o_vashka|el_louve|fe_loup_lune|sq_loup_garou|el_fenrel)$/,
        'bete_loup',
    ],
    [/^(el_ours|na_ours|o_ours|h_ours_danseur|el_mere_ourse|el_papy_grizzly)$/, 'bete_ours'],
    [
        /^(o_sanglier|el_sanglier_elfe|na_sanglier|o_marcassin|o_cochon_bat|o_laie|el_marcassin|el_laie)$/,
        'bete_sanglier',
    ],
    [/^(el_panthere|el_tigre|el_lynx|el_jaguar|o_grakka)$/, 'bete_fauve'],
    [/^(el_cerf_blanc|el_roi_cerf|el_cerf_lune|el_cerf_brumes|el_daguet|el_elan)$/, 'bete_cerf'],
    [
        /^(el_x_faucon|el_faucon_tempete|el_oeuf_faucon|el_griffon_elfe|h_griffon_royal|h_griffon_solmar)$/,
        'bete_rapace',
    ],
    [/^(sq_corbeau|o_vautour|o_charognard)$/, 'bete_corbeau'],
    [
        /^(o_wyvern|o_wyrm|o_dragon_noir|de_dragon_infernal|de_wyrm_feu|de_wyverne_soufre|de_chimere|el_dragon_lune|el_dragon_vert|el_phenix|de_bete_gouffre|de_behemoth|de_tortue)$/,
        'bete_dragon',
    ],
    [
        /^(sa_x_serpent|sa_serpent_roseau|sa_serpent_geant|sa_serpent_cracheur|sa_vipere_eau|sa_vipere_cils|el_vipere|sa_hydre_marais|sa_hydre_venimeuse|sa_hydre_brume|de_hydre)$/,
        'bete_serpent',
    ],
    [/^pi_(x_)?perroquet/, 'bete_perroquet'],
    [/^(pi_(x_)?singe|pi_jojo$)/, 'bete_singe'],
    [/chien|molosse|cerbere|kerbi|baveux|hyene/, 'bete_chien'],
    [/_chat(_|$)/, 'bete_chat'],
    [/hibou|chouette|grand_duc/, 'bete_hibou'],
    [/(^|_)rat(_|$)|taupe/, 'bete_rat'],
    [/chauve|_vampire$/, 'bete_rat'], // chauves-souris : même couinement que les rats
    [/licorne|poney|cauchemar/, 'bete_cheval'],
    [/bouc|belier|mascotte/, 'bete_chevre'],
    [/grenouille|crapaud|rainette/, 'bete_grenouille'],
    [/moustique|libellule|scarabee/, 'bete_insecte'],
    [/mouette/, 'bete_mouette'],
];
export function animalCry(id: string): string | null {
    const c = CARD_BY_ID[id];
    if (!c || c.kind !== 'creature') return null;
    if (c.tags.includes('dragon')) return 'bete_dragon'; // dragons et wyvernes de la faction Dragons (pas les dragonniers ni les œufs)
    if (!c.tags.includes('bete') && !/poule/.test(id)) return null;
    return ANIMAL_CRIES.find(([re]) => re.test(id))?.[1] ?? null;
}
