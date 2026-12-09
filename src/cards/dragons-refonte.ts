// Refonte des Dragons : « peu de créatures, mais énormes ».
//
// Les Dragons ne sont plus un peuple de nuée : plus aucune carte n'invoque d'œufs, de dragonnets ni de kobolds.
// Les kobolds et les œufs servent à PRÉPARER L'ANTRE : ils bénissent des emplacements (stats, Armure, Raid) où le
// grand dragon viendra se poser. Le bonus « si seul » est réservé aux dragons de 4 Lueur et plus, et les grands
// dragons gagnent en masse.
//
// Les cartes gardent leur identifiant (collections et decks enregistrés intacts, aucune migration) et leur
// illustration ; ce fichier réécrit leurs stats et leurs effets, puis leur texte est régénéré (comme cycle.ts).

import type { Card, Effect, Keyword, Scaling } from '../types.ts';
import { buildText, bless, blessAll, blessNear, blessOwn } from './helpers.ts';
import { DRAGONS3 } from './dragons3.ts';

/** Nouvelles cartes de l'extension : déjà dessinées pour la refonte, elles ne reçoivent pas le +1/+1. */
const NEW_IDS = new Set(DRAGONS3.map((c) => c.id));

/** Ce qu'une carte change (le reste est gardé). */
interface Rework {
    cost?: number;
    atk?: number;
    hp?: number;
    kw?: Keyword[];
    scaling?: Scaling[];
    onPlay?: Effect[];
    onDeath?: Effect[];
}

const draw = (n: number): Effect => ({ t: 'draw', n });

/** Cartes réécrites, par identifiant. */
export const REFONTE_DRAGONS: Record<string, Rework> = {
    // --- les œufs ne font plus éclore : ils laissent un nid chaud pour le prochain dragon ---
    dr_oeuf_fele: { hp: 2, onDeath: [blessOwn({ atk: 1, hp: 1 })] },
    dr_oeuf_gigogne: { onDeath: [blessOwn({ hp: 2 })] },
    dr_oeuf_dragon: { hp: 4, onDeath: [blessOwn({ atk: 2, hp: 2 })] },
    dr_oeuf_geant: { cost: 2, hp: 5, onDeath: [blessOwn({ atk: 3, hp: 3 })] },
    dr_oeuf_dore: { hp: 3, onDeath: [blessOwn({ atk: 1, hp: 1, armor: true }), draw(1)] },
    dr_oeuf_wyverne: { hp: 2, onDeath: [blessOwn({ atk: 1, raid: true })] },
    dr_oeuf_dore_geant: { hp: 8, kw: ['rempart'], onDeath: [blessOwn({ atk: 3, hp: 3, armor: true })] },
    dr_oeuf_ancestral: { hp: 8, onDeath: [blessOwn({ atk: 4, hp: 4, raid: true })] },

    // --- les couveuses et les kobolds préparent la place du maître ---
    dr_couveuse: { hp: 2, onPlay: [blessNear({ atk: 1, hp: 1 })] },
    dr_couveuse_royale: { onPlay: [blessNear({ atk: 1, hp: 2 })] },
    dr_gardien_couvee: { hp: 6, onPlay: [blessNear({ armor: true })] },
    dr_kobold_nounou: { onPlay: [], onDeath: [blessOwn({ atk: 2, hp: 1 })] },
    dr_kobold_notaire: { cost: 3, onPlay: [blessAll({ hp: 1 })] },
    dr_dragonnier_eleveur: { cost: 4, onPlay: [blessNear({ atk: 2, hp: 2 })] },
    dr_couvee_kobolds: { atk: 2, onPlay: [blessNear({ atk: 1, hp: 1 })] },
    dr_kobold_roi_mine: { hp: 5, onPlay: [blessAll({ atk: 1 })] },
    dr_kobold_solitaire: { hp: 2, scaling: [], onDeath: [blessOwn({ atk: 1, hp: 1 })] },
    dr_kobold_chef: { atk: 2, scaling: [], onPlay: [blessNear({ atk: 1 })] },
    dr_chef_meute: { scaling: [], onPlay: [blessNear({ hp: 2 })] },
    dr_kobold_tambour: { onPlay: [], onDeath: [blessOwn({ atk: 2 })] },
    dr_kobold_mineur: { onPlay: [], onDeath: [blessOwn({ hp: 2 })] },
    dr_kobold_cuisinier: { onPlay: [blessNear({ hp: 2 })] },
    dr_apprenti_dragonnier: { hp: 3, onPlay: [draw(1)] },

    // --- les petits kobolds deviennent des serviteurs d'antre (ils préparent la place au lieu de faire nombre) ---
    dr_kobold_guetteur: { onDeath: [blessOwn({ hp: 2 })] },
    dr_kobold_pilleur: { kw: [], onDeath: [blessOwn({ atk: 1, raid: true })] },
    dr_kobold_kamikaze: { onDeath: [blessAll({ atk: 1 })] },
    dr_kobold_chaudron: { onDeath: [blessOwn({ hp: 1 }), draw(1)] },
    dr_kobold_eclaireur: { onPlay: [blessNear({ hp: 1 })] },
    dr_kobold_forgeron: { onPlay: [blessNear({ atk: 1, hp: 1 })] },
    dr_kobold_bombardier: { onDeath: [blessOwn({ atk: 2 })] },
    dr_kobold_chapardeur: { hp: 2, kw: [], onDeath: [blessOwn({ atk: 1, raid: true })] },
    dr_kobold_galerie: { scaling: [], onDeath: [blessOwn({ hp: 2 })] },
    dr_kobold_blinde: { kw: [], onDeath: [blessOwn({ armor: true, hp: 1 })] },
    dr_kobold_obus: { hp: 2, kw: [] },
    dr_kobold_chef_guerre: { onPlay: [blessAll({ atk: 1, hp: 1 })] },
    dr_kobold_porte_banniere: { onPlay: [blessNear({ atk: 2, hp: 2 })] },

    // --- les sorts de couvée deviennent des bénédictions ---
    dr_s_eclosion_precoce: { cost: 1, onPlay: [bless({ atk: 1, hp: 2 }), draw(1)] },
    dr_s_oeuf_surprise: { onPlay: [bless({ atk: 2, hp: 2 })] },
    dr_s_appel_nid: { onPlay: [bless({ atk: 2, hp: 1 }), draw(1)] },
    dr_s_couvaison: { cost: 2, onPlay: [bless({ hp: 3, armor: true })] },
    dr_s_eclosion_hative: { cost: 2, onPlay: [bless({ atk: 1, raid: true }), draw(1)] },
    dr_s_eveil_couvee: { cost: 3, onPlay: [blessAll({ atk: 1, hp: 1 }), { t: 'healHeart', n: 2 }] },
    dr_s_couvee_royale: { cost: 4, onPlay: [blessAll({ atk: 2, hp: 2 })] },
    dr_s_envol_wyverneaux: { cost: 3, onPlay: [bless({ atk: 1, raid: true }), draw(1)] },
    dr_s_ruee_grotte: { onPlay: [blessAll({ atk: 1, raid: true })] },
    dr_s_eveil_wyrm: { cost: 5, onPlay: [{ t: 'buffAllies', atk: 2, hp: 2 }] },
    dr_s_magot_cache: { onPlay: [draw(2)] },
    dr_s_inventaire: { cost: 3, onPlay: [draw(1), blessAll({ hp: 1 })] },
    dr_s_eboulement_magot: { onPlay: [{ t: 'hitAllEnemies', n: 2 }, draw(1)] },

    // --- les légendaires de couvée : un seul grand corps au lieu d'une portée ---
    dr_mere_des_dragons: { cost: 6, atk: 6, hp: 8, onPlay: [blessAll({ atk: 2, hp: 2 })] },
    dr_reine_dragons: { atk: 8, hp: 8, onPlay: [{ t: 'buffAllies', atk: 1, hp: 1 }] },
    dr_dragonne_mere: { cost: 5, atk: 5, hp: 7, onPlay: [blessNear({ atk: 1, hp: 1 })] },
    dr_grand_mere_coquille: { atk: 7, hp: 9, onPlay: [blessAll({ atk: 1, hp: 1, armor: true })] },
    dr_roi_kobolds: { onPlay: [blessAll({ raid: true })] },
    dr_seigneur_kobold: { atk: 5, hp: 7, onPlay: [blessAll({ atk: 1, hp: 1 })] },
    dr_pactole: { atk: 7, hp: 8, onPlay: [draw(1)] },
    dr_cheffe_escadrille: { onPlay: [blessNear({ atk: 1, raid: true })] },
    dr_wyverne_couveuse: { onDeath: [blessOwn({ atk: 2, raid: true })] },

    // --- « si seul » retiré des petits dragons ---
    dr_drakeau_solitaire: { hp: 4, scaling: [] },
    dr_jeune_drake: { hp: 3, scaling: [] },
    dr_wyverne_sauvage: { hp: 4, scaling: [] },
    dr_dragon_ermite: { atk: 2, hp: 6, kw: ['rempart'], scaling: [] }, // « pas de visites » : il garde l'entrée
    dr_dragonne_farouche: { hp: 5, scaling: [] },

    // --- grands dragons : plus de masse ---
    dr_dragon_ancien: { atk: 8, hp: 9 },
    dr_grand_drake: { atk: 6, hp: 8 },
    dr_dragon_rubis: { kw: ['armure'] }, // écailles-gemmes
    dr_drake_pourpre: { atk: 5 },
    dr_vieux_dragon: { atk: 7, hp: 8 },
    dr_dragon_aureole: { atk: 8, hp: 9 },
    dr_dragon_primordial: { atk: 8, hp: 9 },
    dr_vermifax: { atk: 8, hp: 9 },
};

/**
 * Applique la refonte aux cartes des Dragons (et régénère leur texte). Les dragons de 5-6 Lueur sans réécriture
 * propre gagnent +1/+1 : un grand dragon doit peser plus lourd qu'une créature d'un autre peuple au même coût.
 */
export function applyRefonteDragons(cards: Card[]) {
    for (const c of cards) {
        if (c.faction !== 'dragons') continue;
        const r = REFONTE_DRAGONS[c.id];
        if (r) {
            if (r.cost !== undefined) c.cost = r.cost;
            if (r.atk !== undefined) c.atk = r.atk;
            if (r.hp !== undefined) c.hp = r.hp;
            if (r.kw) c.keywords = r.kw;
            if (r.scaling) c.scaling = r.scaling;
            if (r.onPlay) c.onPlay = r.onPlay;
            if (r.onDeath) c.onDeath = r.onDeath;
        } else if (c.kind === 'creature' && c.collectible && c.cost >= 5 && c.tags.includes('dragon') && !NEW_IDS.has(c.id)) {
            c.atk += 1;
            c.hp += 1;
        }
        if (r || c.kind === 'creature') c.text = buildText(c);
    }
}
