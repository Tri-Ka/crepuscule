// Constantes et petites aides partagées par la scène de partie (Play.ts) et ses modules : géométrie du plateau,
// clés de la main, voix des impacts, verbes du journal.

import { CARD_BY_ID } from '../../../cards/index.ts';
import { CONFIG } from '../../../config.ts';
import { RANGED_TAGS } from '../../../engine.ts';
import { L, EN } from '../../../i18n.ts';
import { type Victim } from '../../projectiles.ts';
import { H, LAND, OX, OY, W } from '../../ui.ts';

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
export const BOARD_CW = LAND ? 124 : 194,
    HAND_CW = LAND ? 180 : 210,
    PILE_CW = LAND ? 128 : 112,
    SHOW_CW = LAND ? 330 : 420;
/** Cartes montrées sur chaque tas de défausse ; les plus anciennes, cachées dessous, sont retirées (la fenêtre « Défausse » les montre toutes). */
export const PILE_MAX = 6;
export const SLOT_STEP = BOARD_CW + (LAND ? 30 : 44);
export const CX = W / 2; // centre du plateau
export const GLIM = 92; // icône de Lueur à côté du Cœur (ordinateur)
export const Y = LAND
    ? {
          top: 60,
          oppBar: 62,
          oppHero: 62,
          // rangées espacées de 172 (cartes de 165 de haut) : les pastilles ATQ/PV ne mordent pas sur la voisine
          oppBack: 207,
          oppFront: 379,
          hint: 474,
          meFront: 569,
          meBack: 741,
          meHero: 882,
          meBar: 882,
          buttons: 0,
          hand: 1095, // la main déborde sous le bord : on en voit le haut, elle remonte au survol
      }
    : {
          top: 82 + OY * 0.3,
          oppBar: 222 + OY * 0.5,
          // plateau agrandi : le bas (ta barre, boutons, main) est tassé vers le bord
          oppBack: 430 + OY * 0.7,
          oppFront: 698 + OY * 0.85,
          hint: 850 + OY,
          meFront: 1001 + OY * 1.15,
          meBack: 1269 + OY * 1.3,
          oppHero: 0,
          meHero: 0,
          meBar: 1495 + OY * 1.5,
          buttons: 1622 + OY * 1.65,
          // la main déborde sous le bord de l'écran : on en voit le haut (coût, illustration, nom)
          hand: 1830 + OY * 1.8,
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
/** Barre de joueur : centre et largeur. Ordinateur : un bandeau fin centré sur le héros, au-dessus (adversaire) ou
 *  au-dessous (toi) du plateau. Téléphone : toute la largeur. */
export const BAR = LAND ? { x: CX, w: 1040, h: 108 } : { x: W / 2, w: 1040, h: 210 };
/** Hauteur des compteurs ronds des piles (coin bas droit de la pile). */
export const BADGE_DY = LAND ? 0.5 : 0.62;
/** Téléphone : défausse et pioche aux deux bouts de la barre du joueur. */
export const DISCARD_X = CX - 450,
    DECK_X = CX + 450;
/** Marge des piles au bord de l'écran (ordinateur). */
const PILE_EDGE = 150 + OX * 0.3;

/**
 * Place de la défausse d'un joueur. Ordinateur : dans les coins à gauche (la mienne en bas, celle de l'adversaire en
 * haut), face visible. Téléphone : au bout gauche de sa barre.
 *
 * @param mine true pour ma défausse
 * @returns le centre de la pile
 */
export function discardAt(mine: boolean): { x: number; y: number } {
    if (!LAND) return { x: DISCARD_X, y: mine ? Y.meBar : Y.oppBar };
    return { x: PILE_EDGE, y: mine ? 965 : 215 }; // la mienne assez bas pour laisser la consigne au-dessus
}

/** Échelle de la pile de pioche : ordinateur, réduite pour tenir dans le bandeau du héros. */
export const DECK_SC = LAND ? 0.55 : 0.85;

/**
 * Place de la pioche d'un joueur. Ordinateur : au bout du bandeau de son héros (face cachée) ; celle de l'adversaire
 * après les dos de sa main. Téléphone : au bout droit de sa barre.
 *
 * @param mine true pour ma pioche
 * @returns le centre de la pile
 */
export function deckAt(mine: boolean): { x: number; y: number } {
    if (!LAND) return { x: DECK_X, y: mine ? Y.meBar : Y.oppBar };
    return mine ? { x: HERO_ROW.bandEnd + 70, y: Y.meHero } : { x: OPP_HAND.x + 150, y: Y.oppHero };
}

/** Dos de la main adverse : après sa Lueur (téléphone : relatif au centre, la tablette est plus large). */
export const OPP_HAND = LAND ? { x: CX + 440, y: Y.oppHero } : { x: CX + 340, y: Y.oppBar };
/** Demi-largeur de l'éventail de la main adverse, d'un dos extrême au centre : au téléphone, il tient entre la Lueur et la pioche. */
export const OPP_FAN = LAND ? 91 : 44;
/** Bandeau d'un héros (avatar, nom, Cœur, Lueur), centré sur le plateau ; `h` : hauteur du double filet doré. */
export const HERO_ROW = LAND
    ? { avatar: CX - 400, heart: CX + 150, glim: CX + 258, bandEnd: CX + 340, h: 74, ad: 116 }
    : { avatar: CX - 300, heart: CX + 110, glim: CX + 215, bandEnd: CX + 275, h: 96, ad: 150 };
/** Colonne de droite (paysage) : statut du tour et boutons. */
export const RIGHT_X = W - 290 - OX * 0.5;
/** Panneau de la carte survolée (paysage) : à gauche, à mi-hauteur. */
// centré dans l'espace libre entre le bord gauche et l'avatar ; juste assez grand pour la carte (270 × 360) et ses pastilles
export const INFO = { x: (HERO_ROW.avatar - HERO_ROW.ad / 2) / 2, y: H / 2, w: 340, h: 420 };
/** Bandeau de consigne. */
/** Seulement quand il y a quelque chose à dire (une sélection, un coup de l'adversaire). Ordinateur : texte seul,
 *  sous l'aperçu de carte (jamais sur le plateau) ; téléphone : entre les deux camps, pendant une sélection. */
export const HINT = LAND
    ? { x: INFO.x, y: INFO.y + INFO.h / 2 + 50, w: 380, h: 84, size: 22 }
    : { x: 615 + OX, y: 850 + OY, w: 880, h: 62, size: 30 };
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
