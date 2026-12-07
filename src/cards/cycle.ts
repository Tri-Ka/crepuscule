// Cycle Jour / Nuit, carte par carte : chaque carte réagit selon ce qu'elle est (la chouette voit la nuit, le vampire
// craint le soleil, la forge tourne le jour, l'arbalétrier vise mal dans le noir…). Bonus ou malus, de jour ou de nuit.
// Ajouté aux cartes qui n'ont pas déjà un effet de jour ou de nuit ; le texte des cartes est régénéré.
import type { Card } from '../types.ts';
import { buildText } from './helpers.ts';
import { CYCLE_HUMAINS4 } from './humains4.ts';
import { CYCLE_ORCS4 } from './orcs4.ts';
import { CYCLE_SQUELETTES4 } from './squelettes4.ts';
import { CYCLE_ELFES4 } from './elfes4.ts';
import { CYCLE_NAINS4 } from './nains4.ts';
import { CYCLE_DEMONS4 } from './demons4.ts';
import { CYCLE_HUMAINS5 } from './humains5.ts';
import { CYCLE_ORCS5 } from './orcs5.ts';
import { CYCLE_SQUELETTES5 } from './squelettes5.ts';
import { CYCLE_ELFES5 } from './elfes5.ts';
import { CYCLE_NAINS5 } from './nains5.ts';
import { CYCLE_DEMONS5 } from './demons5.ts';
import { CYCLE_FEES2 } from './fees2.ts';
import { CYCLE_SAURIENS2 } from './sauriens2.ts';
import { CYCLE_PIRATES2 } from './pirates2.ts';
import { CYCLE_DRAGONS2 } from './dragons2.ts';

type Cyc = ['atk' | 'hp', number, 'day' | 'night'];
export const CARD_CYCLE: Record<string, Cyc> = {
    // Humains
    h_sentinelle: ['hp', 1, 'night'],
    h_eclaireur: ['atk', 1, 'day'],
    h_fauconnier: ['atk', -1, 'night'],
    h_arbaletrier: ['atk', -1, 'night'],
    h_tireur: ['atk', -1, 'night'],
    h_paladin: ['hp', 1, 'day'],
    h_champion: ['atk', 1, 'day'],
    h_sainte: ['atk', 1, 'day'],
    h_inquisiteur: ['atk', 1, 'day'],
    h_espion: ['atk', 1, 'night'],
    h_pyromancienne: ['atk', 1, 'night'],
    h_cavalier: ['atk', -1, 'night'],
    h_chapelain: ['hp', 1, 'day'],
    h_soeur: ['hp', 1, 'night'],
    h_guerisseuse: ['hp', 1, 'day'],
    h_mage: ['atk', 1, 'night'],
    h_archimage: ['atk', 1, 'night'],
    h_bastion: ['hp', 1, 'day'],
    h_griffon: ['atk', 1, 'day'],
    // Orcs
    o_troll: ['atk', -1, 'day'],
    o_vautour: ['atk', 1, 'day'],
    o_sanglier: ['atk', 1, 'day'],
    o_assassin: ['atk', 1, 'night'],
    o_detrousseur: ['atk', 1, 'night'],
    o_ogre: ['atk', -1, 'night'],
    o_chamane_tempete: ['atk', 1, 'day'],
    o_mammouth: ['hp', 1, 'day'],
    o_sorciere: ['atk', 1, 'night'],
    o_geant: ['hp', 1, 'day'],
    o_eclaireur_loup: ['atk', 1, 'night'],
    o_frondeur: ['atk', 1, 'day'],
    o_grunt: ['atk', 1, 'night'],
    o_rat: ['atk', 1, 'night'],
    o_saccageur: ['atk', 1, 'night'],
    o_ecorcheur: ['atk', 1, 'night'],
    o_chasseur_tetes: ['atk', 1, 'night'],
    o_alpha: ['atk', 1, 'night'],
    o_necromancienne: ['hp', 1, 'night'],
    o_wyrm: ['atk', 1, 'day'],
    // Squelettes
    sq_banshee: ['atk', 1, 'night'],
    sq_goule: ['atk', 1, 'night'],
    sq_feu_fatuel: ['atk', 1, 'night'],
    sq_baron: ['atk', -1, 'day'],
    sq_reine_vampire: ['atk', -1, 'day'],
    sq_comte: ['atk', -1, 'day'],
    sq_ombre: ['atk', 1, 'night'],
    sq_chevaliere_spectrale: ['hp', -1, 'day'],
    sq_golem_chair: ['hp', 1, 'day'],
    sq_pretre_mort: ['hp', 1, 'night'],
    sq_spectre_glace: ['atk', -1, 'day'],
    sq_cierge: ['hp', 1, 'day'],
    sq_cavalier_spectral: ['atk', -1, 'day'],
    sq_hurleuse: ['atk', 1, 'night'],
    sq_rat_mort: ['atk', 1, 'night'],
    sq_main: ['atk', 1, 'night'],
    sq_oracle: ['hp', 1, 'night'],
    sq_cavalerie: ['atk', 1, 'night'],
    sq_squelette: ['atk', 1, 'night'],
    sq_guerrier: ['atk', 1, 'night'],
    sq_chien_os: ['atk', 1, 'night'],
    sq_garde_crypte: ['hp', 1, 'night'],
    sq_faucheur: ['atk', 1, 'night'],
    sq_liche_mineure: ['atk', -1, 'day'],
    sq_archer_maudit: ['atk', 1, 'night'],
    // Elfes
    el_chouette: ['atk', 1, 'night'],
    el_chanteur: ['atk', 1, 'night'],
    el_dryade: ['hp', 1, 'day'],
    el_chamane_fleurs: ['hp', 1, 'day'],
    el_cueilleuse: ['hp', 1, 'day'],
    el_licorne: ['atk', 1, 'day'],
    el_cerf_blanc: ['atk', 1, 'day'],
    el_phenix: ['atk', 1, 'day'],
    el_archer_vent: ['atk', -1, 'night'],
    el_sentinelle_chene: ['atk', -1, 'night'],
    el_ours: ['atk', -1, 'day'],
    el_treant: ['hp', 1, 'day'],
    el_pisteur: ['atk', 1, 'day'],
    el_herboriste: ['hp', 1, 'day'],
    el_flutiste: ['atk', 1, 'night'],
    el_rodeur: ['atk', 1, 'night'],
    el_veilleuse: ['hp', 1, 'night'],
    el_chasseresse: ['atk', 1, 'night'],
    el_sanglier_elfe: ['atk', 1, 'day'],
    el_racine: ['hp', 1, 'day'],
    el_gardien: ['hp', 1, 'day'],
    el_meute: ['atk', 1, 'night'],
    // Nains
    na_lanterneuse: ['atk', 1, 'night'],
    na_mineur_chef: ['hp', 1, 'night'],
    na_tunnelier: ['atk', 1, 'night'],
    na_foreur: ['hp', 1, 'night'],
    na_prospecteur: ['atk', 1, 'day'],
    na_forgeron: ['atk', 1, 'day'],
    na_maitre_forgeron: ['atk', 1, 'day'],
    na_arbaletrier_lourd: ['atk', -1, 'night'],
    na_canon_lourd: ['atk', -1, 'night'],
    na_dirigeable: ['atk', 1, 'day'],
    na_brasseur: ['hp', 1, 'night'],
    na_veteran: ['atk', -1, 'night'],
    na_tueur_trolls: ['atk', 1, 'night'],
    na_sapeur: ['atk', 1, 'night'],
    na_garde_fer: ['hp', 1, 'day'],
    na_runiste_feu: ['atk', 1, 'night'],
    na_bijoutier: ['hp', 1, 'day'],
    na_chef_forge: ['atk', 1, 'day'],
    na_mortier: ['atk', -1, 'night'],
    na_cavalerie: ['atk', -1, 'night'],
    na_ours: ['atk', -1, 'day'],
    na_mineur: ['hp', 1, 'night'],
    na_recrue: ['hp', 1, 'day'],
    na_guerrier: ['atk', -1, 'night'],
    na_jeune_hache: ['atk', 1, 'day'],
    na_pousse_wagon: ['hp', 1, 'night'],
    na_fondeur: ['atk', 1, 'day'],
    na_hallebardier: ['hp', 1, 'day'],
    na_golem_fer: ['atk', -1, 'night'],
    // Démons
    de_succube: ['atk', 1, 'night'],
    de_cauchemar: ['atk', 1, 'night'],
    de_chevaucheur_cauchemar: ['atk', 1, 'night'],
    de_harpie: ['atk', 1, 'night'],
    de_espion: ['atk', 1, 'night'],
    de_gargouille: ['atk', -1, 'day'],
    de_lezard: ['atk', 1, 'day'],
    de_golem_magma: ['hp', 1, 'day'],
    de_colosse_soufre: ['hp', 1, 'day'],
    de_chasseur_ames: ['atk', 1, 'night'],
    de_larve: ['atk', 1, 'day'],
    de_bete_gouffre: ['atk', -1, 'day'],
    de_flammeche: ['atk', 1, 'night'],
    de_pyromane: ['atk', 1, 'night'],
    de_ecorcheur: ['atk', 1, 'night'],
    de_tourmenteur: ['atk', 1, 'night'],
    de_garde_lave: ['hp', 1, 'day'],
    de_eventreur: ['atk', -1, 'day'],
    de_molosse: ['atk', 1, 'night'],
    de_faucheur: ['atk', 1, 'night'],
    de_farceur: ['atk', 1, 'night'],
    de_chien: ['atk', 1, 'night'],
    de_demon_mineur: ['atk', 1, 'night'],
    de_cornu: ['atk', 1, 'night'],
    de_cerbere: ['atk', 1, 'night'],
    de_demon_aile: ['atk', -1, 'day'],
    de_enrage: ['atk', 1, 'night'],
    de_brute: ['hp', 1, 'night'],
    de_lanceur_flammes: ['atk', 1, 'day'],
    // extension « 4 »
    ...CYCLE_HUMAINS4,
    ...CYCLE_ORCS4,
    ...CYCLE_SQUELETTES4,
    ...CYCLE_ELFES4,
    ...CYCLE_NAINS4,
    ...CYCLE_DEMONS4,
    // extension « 5 »
    ...CYCLE_HUMAINS5,
    ...CYCLE_ORCS5,
    ...CYCLE_SQUELETTES5,
    ...CYCLE_ELFES5,
    ...CYCLE_NAINS5,
    ...CYCLE_DEMONS5,
    ...CYCLE_FEES2,
    ...CYCLE_SAURIENS2,
    ...CYCLE_PIRATES2,
    ...CYCLE_DRAGONS2,
};

/** Cartes à double effet : un bonus d'un côté du cycle, un malus de l'autre (créatures très liées au soleil ou à la lune). */
export const CARD_CYCLE_2: Record<string, Cyc> = {
    // l'autre moitié de l'effet déjà défini dans CARD_CYCLE
    h_paladin: ['hp', -1, 'night'],
    h_sainte: ['atk', -1, 'night'],
    h_inquisiteur: ['hp', -1, 'night'],
    o_troll: ['hp', 1, 'night'],
    o_assassin: ['atk', -1, 'day'],
    sq_comte: ['atk', 1, 'night'],
    sq_reine_vampire: ['atk', 1, 'night'],
    sq_baron: ['hp', 1, 'night'],
    sq_banshee: ['hp', -1, 'day'],
    sq_ombre: ['hp', -1, 'day'],
    el_chouette: ['atk', -1, 'day'],
    el_phenix: ['hp', -1, 'night'],
    el_dryade: ['hp', -1, 'night'],
    na_lanterneuse: ['hp', -1, 'day'],
    na_forgeron: ['hp', -1, 'night'],
    de_gargouille: ['hp', 1, 'night'],
    de_succube: ['hp', -1, 'day'],
    de_cauchemar: ['hp', -1, 'day'],
    de_golem_magma: ['atk', -1, 'night'],
    // échange attaque / défense selon le moment (+ATQ −PV d'un côté, l'inverse de l'autre)
};

/** Cartes qui échangent attaque et défense : offensives d'un côté du cycle, solides de l'autre. */
export const CARD_SWAP: Record<string, 'day' | 'night'> = {
    // moment où la carte est offensive (+1 ATQ, −1 PV) ; l'autre : −1 ATQ, +1 PV
    h_griffon: 'day',
    h_eclaireuse: 'day',
    o_berserker_ancien: 'night',
    o_saccageur: 'night',
    sq_faucheur: 'night',
    sq_bourreau: 'night',
    el_lame_vent: 'night',
    el_danseuse: 'night',
    na_tueur_trolls: 'day',
    na_jeune_hache: 'day',
    de_eventreur: 'night',
    de_enrage: 'night',
};

/** Cartes emblématiques : leurs effets de Jour / Nuit valent 2 au lieu de 1 (le moment de la partie change leur sort). */
export const CYCLE_X2 = new Set([
    'sq_comte',
    'sq_reine_vampire',
    'el_phenix',
    'el_treant',
    'de_gargouille',
    'de_seigneur_flammes',
    'de_demon_fosses',
    'h_champion',
    'h_sainte',
    'na_canon_lourd',
]);
const EXTRA: Record<string, Cyc> = { de_seigneur_flammes: ['atk', 1, 'night'], de_demon_fosses: ['atk', 1, 'night'] };

export function applyCycle(cards: Card[]) {
    const byId = new Map(cards.map((c) => [c.id, c]));
    for (const [id, [stat, amount, when]] of Object.entries(CARD_CYCLE)) {
        const c = byId.get(id);
        if (!c) throw new Error(`cycle.ts : carte inconnue ${id}`);
        if (c.scaling.some((s) => s.when.c === 'day' || s.when.c === 'night')) continue;
        c.scaling = [...c.scaling, { stat, amount, when: { c: when } }];
        c.text = buildText(c);
    }
    for (const [id, [stat, amount, when]] of Object.entries(EXTRA)) {
        const c = byId.get(id)!;
        if (!c.scaling.some((x) => x.when.c === when && x.stat === stat)) {
            c.scaling = [...c.scaling, { stat, amount, when: { c: when } }];
            c.text = buildText(c);
        }
    }
    for (const [id, off] of Object.entries(CARD_SWAP)) {
        const c = byId.get(id);
        if (!c) throw new Error(`cycle.ts : carte inconnue ${id}`);
        const other = off === 'day' ? 'night' : 'day';
        c.scaling = c.scaling
            .filter((x) => x.when.c !== 'day' && x.when.c !== 'night')
            .concat([
                { stat: 'atk', amount: 1, when: { c: off } },
                { stat: 'hp', amount: -1, when: { c: off } },
                { stat: 'atk', amount: -1, when: { c: other } },
                { stat: 'hp', amount: 1, when: { c: other } },
            ]);
        c.text = buildText(c);
    }
    for (const [id, [stat, amount, when]] of Object.entries(CARD_CYCLE_2)) {
        const c = byId.get(id);
        if (!c) throw new Error(`cycle.ts : carte inconnue ${id}`);
        c.scaling = [...c.scaling, { stat, amount, when: { c: when } }];
        c.text = buildText(c);
    }
    for (const id of CYCLE_X2) {
        const c = byId.get(id);
        if (!c) throw new Error(`cycle.ts : carte inconnue ${id}`);
        c.scaling = c.scaling.map((x) =>
            x.when.c === 'day' || x.when.c === 'night' ? { ...x, amount: x.amount * 2 } : x,
        );
        c.text = buildText(c);
    }
}
