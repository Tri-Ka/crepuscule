import { RARITY_PIOCHE2_HUMAINS } from './humains-pioche2.ts';
import { RARITY_PIOCHE2_ORCS } from './orcs-pioche2.ts';
import { RARITY_PIOCHE2_SQUELETTES } from './squelettes-pioche2.ts';
import { RARITY_PIOCHE2_ELFES } from './elfes-pioche2.ts';
import { RARITY_PIOCHE2_NAINS } from './nains-pioche2.ts';
import { RARITY_PIOCHE2_DEMONS } from './demons-pioche2.ts';
import { RARITY_PIOCHE2_FEES } from './fees-pioche2.ts';
import { RARITY_PIOCHE2_SAURIENS } from './sauriens-pioche2.ts';
import { RARITY_PIOCHE2_PIRATES } from './pirates-pioche2.ts';
import { RARITY_PIOCHE2_DRAGONS } from './dragons-pioche2.ts';
import { RARITY_MARQUES } from './marques.ts';
import { RARITY_TERRES } from './terres.ts';
import { RARITY_HORIZON } from './horizon.ts';
import { RARITY_PIOCHE_HUMAINS } from './humains-pioche.ts';
import { RARITY_PIOCHE_ORCS } from './orcs-pioche.ts';
import { RARITY_PIOCHE_SQUELETTES } from './squelettes-pioche.ts';
import { RARITY_PIOCHE_ELFES } from './elfes-pioche.ts';
import { RARITY_PIOCHE_NAINS } from './nains-pioche.ts';
import { RARITY_PIOCHE_DEMONS } from './demons-pioche.ts';
import { RARITY_PIOCHE_FEES } from './fees-pioche.ts';
import { RARITY_PIOCHE_SAURIENS } from './sauriens-pioche.ts';
import { RARITY_PIOCHE_PIRATES } from './pirates-pioche.ts';
import { RARITY_PIOCHE_DRAGONS } from './dragons-pioche.ts';
// Raretés (3 niveaux : classique, rare, légendaire) et cartes de base. Les cartes de base (20 par faction) sont débloquées d'office, en 2 exemplaires ;
// les autres s'obtiennent dans les packs. Exemplaires par deck : classiques : autant qu'on en possède ; rares : 2 ; légendaires : 1.

import type { Rarity } from '../types.ts';
import { FULL_ART, FULL_GOLD, FULL_PRISM } from './legendes.ts';
import { L } from '../i18n.ts';
import { RARITY_HUMAINS3 } from './humains3.ts';
import { RARITY_ORCS3 } from './orcs3.ts';
import { RARITY_SQUELETTES3 } from './squelettes3.ts';
import { RARITY_ELFES3 } from './elfes3.ts';
import { RARITY_NAINS3 } from './nains3.ts';
import { RARITY_DEMONS3 } from './demons3.ts';
import { RARITY_HUMAINS4 } from './humains4.ts';
import { RARITY_ORCS4 } from './orcs4.ts';
import { RARITY_SQUELETTES4 } from './squelettes4.ts';
import { RARITY_ELFES4 } from './elfes4.ts';
import { RARITY_NAINS4 } from './nains4.ts';
import { RARITY_DEMONS4 } from './demons4.ts';
import { RARITY_FEES } from './fees.ts';
import { RARITY_HUMAINS5 } from './humains5.ts';
import { RARITY_ORCS5 } from './orcs5.ts';
import { RARITY_SQUELETTES5 } from './squelettes5.ts';
import { RARITY_ELFES5 } from './elfes5.ts';
import { RARITY_NAINS5 } from './nains5.ts';
import { RARITY_DEMONS5 } from './demons5.ts';
import { RARITY_FEES2 } from './fees2.ts';
import { RARITY_SAURIENS2 } from './sauriens2.ts';
import { RARITY_PIRATES2 } from './pirates2.ts';
import { RARITY_DRAGONS2 } from './dragons2.ts';
import { RARITY_SAURIENS } from './sauriens.ts';
import { RARITY_PIRATES } from './pirates.ts';
import { RARITY_DRAGONS } from './dragons.ts';
import { RARITY_DEFIS } from './defis.ts';

export const BASIC = new Set([
    // Humains
    'h_milicien',
    'h_novice',
    'h_archer_novice',
    'h_eclaireur',
    'h_fantassin',
    'h_garde',
    'h_clerc',
    'h_ecuyer',
    'h_fermier',
    'h_vieux_soldat',
    'h_infirmier',
    'h_chevalier',
    'h_cavalier',
    'h_phalange',
    'h_capitaine',
    'h_garde_royal',
    'h_paladin',
    'h_s_soin',
    'h_s_javelot',
    'h_s_depeche',
    // Orcs
    'o_gobelin',
    'o_grouillot',
    'o_charognard',
    'o_aboyeur',
    'o_petard',
    'o_grunt',
    'o_pillard',
    'o_loup',
    'o_enrage',
    'o_chaman',
    'o_lanceur',
    'o_jeune_brute',
    'o_brute',
    'o_cavalier',
    'o_chef',
    'o_hurleur',
    'o_ogre',
    'o_troll',
    'o_s_butin',
    'o_s_hache',
    // Squelettes
    'sq_squelette',
    'sq_rampant',
    'sq_apprenti',
    'sq_vampire',
    'sq_crane',
    'sq_guerrier',
    'sq_archer',
    'sq_fossoyeur',
    'sq_goule',
    'sq_porte_tombe',
    'sq_zombie',
    'sq_chevalier_noir',
    'sq_sorcier',
    'sq_banshee',
    'sq_cavalier_mort',
    'sq_golem_os',
    'sq_ombre',
    'sq_s_malediction',
    'sq_s_grimoire',
    'sq_s_drain',
    // Elfes
    'el_eclaireuse',
    'el_apprentie_archere',
    'el_pousse',
    'el_lutin',
    'el_archere',
    'el_rodeur',
    'el_druidesse',
    'el_gardien',
    'el_danseuse',
    'el_dresseuse',
    'el_sylvain',
    'el_chevaucheur_cerf',
    'el_lame_lune',
    'el_veilleuse',
    'el_ancien',
    'el_sentinelle',
    'el_chasseresse',
    'el_s_seve',
    'el_s_fleche_lune',
    'el_s_presage',
    // Nains
    'na_mineur',
    'na_recrue',
    'na_arbaletrier_novice',
    'na_bouclier',
    'na_s_biere',
    'na_guerrier',
    'na_arbaletrier',
    'na_forgeron',
    'na_garde_pierre',
    'na_brasseur',
    'na_s_marteau',
    'na_gardien_porte',
    'na_arbaletrier_lourd',
    'na_runiste',
    'na_canon_leger',
    'na_champion',
    'na_gardien_clan',
    'na_golem_runique',
    'na_thane',
    'na_s_eboulement',
    // Démons
    'de_farceur',
    'de_cultiste',
    'de_larve',
    'de_chien',
    'de_s_brasier',
    'de_demon_mineur',
    'de_demoniste_novice',
    'de_gardien_flammes',
    'de_molosse',
    'de_s_boule_feu',
    'de_cornu',
    'de_demoniste',
    'de_garde_infernal',
    'de_ecorcheur',
    'de_demon_fosses',
    'de_cerbere',
    'de_gargouille',
    'de_demon_aile',
    'de_colosse_soufre',
    'de_s_flammes_enfer',
]);

const R: Record<string, Rarity> = {
    // Humains
    h_archer: 'rare',
    h_heraut: 'rare',
    h_templier: 'rare',
    h_mage: 'rare',
    h_invocatrice: 'rare',
    h_tireur: 'rare',
    h_capitaine_garde: 'rare',
    h_s_edit: 'rare',
    h_archimage: 'rare',
    h_heros: 'rare',
    h_baliste: 'rare',
    h_champion: 'rare',
    h_archipretre: 'rare',
    h_s_jugement: 'rare',
    h_dragon: 'legendaire',
    h_roi: 'legendaire',
    h_general: 'legendaire',
    // Orcs
    o_nid: 'rare',
    o_assassin: 'rare',
    o_necro: 'rare',
    o_berserker: 'rare',
    o_ecraseur: 'rare',
    o_dresseur: 'rare',
    o_s_poison: 'rare',
    o_s_pillage: 'rare',
    o_boucher: 'rare',
    o_maitre_poison: 'rare',
    o_wyvern: 'rare',
    o_bombardier: 'rare',
    o_matriarche: 'rare',
    o_s_massacre: 'rare',
    o_seigneur_horde: 'legendaire',
    o_chef_meute: 'legendaire',
    o_devoreur: 'legendaire',
    // Extension Humains (communes : toutes les autres)
    h_arbaletrier: 'rare',
    h_soeur: 'rare',
    h_s_fleches: 'rare',
    h_sergent: 'rare',
    h_eclaireuse: 'rare',
    h_arquebusier: 'rare',
    h_s_lumiere: 'rare',
    h_inquisiteur: 'rare',
    h_pyromancienne: 'rare',
    h_espion: 'rare',
    h_catapulte: 'rare',
    h_s_levee: 'rare',
    h_forgeron: 'rare',
    h_s_charge: 'rare',
    h_bastion: 'rare',
    h_guerisseuse: 'rare',
    h_s_pluie: 'rare',
    h_griffon: 'rare',
    h_commandant: 'rare',
    h_sainte: 'rare',
    h_paladine: 'legendaire',
    h_reine: 'legendaire',
    h_grand_maitre: 'legendaire',
    h_archange: 'legendaire',
    h_mage_supreme: 'legendaire',
    // Extension Orcs
    o_sorciere: 'rare',
    o_porte_crane: 'rare',
    o_chaman_sang: 'rare',
    o_s_cri: 'rare',
    o_sanglier: 'rare',
    o_totem: 'rare',
    o_artificier: 'rare',
    o_s_fureur: 'rare',
    o_chasseur_tetes: 'rare',
    o_necromancienne: 'rare',
    o_s_embuscade: 'rare',
    o_s_horde: 'rare',
    o_s_rage_noire: 'rare',
    o_chamane_tempete: 'rare',
    o_alpha: 'rare',
    o_mammouth: 'rare',
    o_berserker_ancien: 'rare',
    o_tyran: 'rare',
    o_wyrm: 'rare',
    sq_acolyte: 'rare',
    sq_ossuaire: 'rare',
    sq_necrophage: 'rare',
    sq_maitre_chauves: 'rare',
    sq_liche_mineure: 'rare',
    sq_faucheur: 'rare',
    sq_chevaliere_spectrale: 'rare',
    sq_embaumeur: 'rare',
    sq_s_relever: 'rare',
    sq_s_peste: 'rare',
    sq_s_moisson: 'rare',
    sq_necromancienne: 'rare',
    sq_s_armee: 'rare',
    sq_dragon_os: 'legendaire',
    sq_chevalier_mort: 'legendaire',
    sq_abomination: 'legendaire',
    sq_liche: 'legendaire',
    sq_roi_squelette: 'legendaire',
    sq_faucheuse: 'legendaire',
    sq_titan_os: 'legendaire',
    el_fauconniere: 'rare',
    el_chanteur: 'rare',
    el_tireuse: 'rare',
    el_druide: 'rare',
    el_enchanteresse: 'rare',
    el_maitre_archer: 'rare',
    el_grande_druidesse: 'rare',
    el_s_ronces: 'rare',
    el_s_benediction: 'rare',
    el_s_pluie_fleches: 'rare',
    el_licorne: 'rare',
    el_treant: 'rare',
    el_s_appel_foret: 'rare',
    el_gardien_lune: 'legendaire',
    el_archimage_elfe: 'legendaire',
    el_cavaliere_aigle: 'legendaire',
    el_reine_elfe: 'legendaire',
    el_coeur_foret: 'legendaire',
    el_archere_legendaire: 'legendaire',
    el_dragon_vert: 'legendaire',
    sq_feu_fatuel: 'rare',
    sq_croque_mort: 'rare',
    sq_archer_maudit: 'rare',
    sq_s_cercueil: 'rare',
    sq_s_affaiblir: 'rare',
    sq_sorciere_os: 'rare',
    sq_vampire_noble: 'rare',
    sq_cavalier_spectral: 'rare',
    sq_pretre_mort: 'rare',
    sq_marionnettiste: 'rare',
    sq_s_cimetiere: 'rare',
    sq_baron: 'rare',
    sq_hurleuse: 'rare',
    sq_oracle: 'rare',
    sq_s_tempete_os: 'rare',
    sq_spectre_glace: 'rare',
    sq_archiliche: 'rare',
    sq_wyrm_spectral: 'rare',
    sq_reine_vampire: 'rare',
    sq_dracoliche: 'legendaire',
    sq_comte: 'rare',
    sq_esprit_ancien: 'rare',
    el_cueilleuse: 'rare',
    el_archer_vent: 'rare',
    el_dryade: 'rare',
    el_panthere: 'rare',
    el_herboriste: 'rare',
    el_s_lierre: 'rare',
    el_archere_lune: 'rare',
    el_maitre_bete: 'rare',
    el_chamane_fleurs: 'rare',
    el_lame_vent: 'rare',
    el_s_epines: 'rare',
    el_s_vent: 'rare',
    el_tireuse_elite: 'rare',
    el_cerf_blanc: 'rare',
    el_chantelame: 'rare',
    el_s_lune_pleine: 'rare',
    el_tempete: 'rare',
    el_griffon_elfe: 'rare',
    el_phenix: 'rare',
    el_roi_cerf: 'rare',
    el_maitresse_arc: 'rare',
    el_dragon_lune: 'legendaire',
    o_lame_ombre: 'legendaire',
    o_roi_orc: 'legendaire',
    o_dragon_noir: 'legendaire',
    o_grand_mere_os: 'legendaire',
    o_titan: 'legendaire',
    // Nains
    na_maitre_forgeron: 'rare',
    na_prospecteur: 'rare',
    na_s_boucliers_runiques: 'rare',
    na_tonnelier: 'rare',
    na_brise_fer: 'rare',
    na_baliste: 'rare',
    na_maitre_runes: 'rare',
    na_eleveuse: 'rare',
    na_ingenieur: 'rare',
    na_canonniere: 'rare',
    na_s_chant_forge: 'rare',
    na_ancetre_pierre: 'rare',
    na_barde: 'rare',
    na_fondeur: 'rare',
    na_tunnelier: 'rare',
    na_porte_etendard: 'rare',
    na_s_poudre: 'rare',
    na_s_tournee: 'rare',
    na_arbaletrier_repetition: 'rare',
    na_runiste_feu: 'rare',
    na_bijoutier: 'rare',
    na_tueur_trolls: 'rare',
    na_s_mithril: 'rare',
    na_s_grisou: 'rare',
    na_gardienne_runes: 'rare',
    na_chef_forge: 'rare',
    na_canon_lourd: 'rare',
    na_mineur_chef: 'rare',
    na_s_mur_boucliers: 'rare',
    na_golem_fer: 'rare',
    na_dirigeable: 'rare',
    na_maitre_brasseur: 'rare',
    na_garde_ancien: 'rare',
    na_s_forge_ancestrale: 'rare',
    na_gyrocoptere: 'legendaire',
    na_roi_montagne: 'legendaire',
    na_machine_siege: 'legendaire',
    na_brunhilde: 'legendaire',
    na_durgan: 'legendaire',
    na_colosse: 'legendaire',
    na_reine_runes: 'legendaire',
    na_grand_canon: 'legendaire',
    // Démons
    de_pyromane: 'rare',
    de_explosif: 'rare',
    de_maitre_diablotins: 'rare',
    de_chevaucheur: 'rare',
    de_s_pluie_feu: 'rare',
    de_s_rage: 'rare',
    de_seigneur_diablotin: 'rare',
    de_sorciere_chaos: 'rare',
    de_bourreau: 'rare',
    de_archidemoniste: 'rare',
    de_mere_diablotins: 'rare',
    de_s_portail: 'rare',
    de_pretresse: 'rare',
    de_artificier: 'rare',
    de_enrage: 'rare',
    de_s_soufre: 'rare',
    de_s_offrande: 'rare',
    de_lanceur_flammes: 'rare',
    de_diablotin_geant: 'rare',
    de_chasseur_ames: 'rare',
    de_invocateur: 'rare',
    de_s_fournaise: 'rare',
    de_s_contrat: 'rare',
    de_eventreur: 'rare',
    de_sorcier_abysses: 'rare',
    de_faucheur: 'rare',
    de_geolier: 'rare',
    de_prince_diablotin: 'rare',
    de_s_rituel: 'rare',
    de_seigneur_flammes: 'rare',
    de_quatre_bras: 'rare',
    de_haute_demoniste: 'rare',
    de_chevaucheur_cauchemar: 'rare',
    de_s_invasion: 'rare',
    de_seigneur_abimes: 'legendaire',
    de_titan_lave: 'legendaire',
    de_reine_succube: 'legendaire',
    de_dragon_infernal: 'legendaire',
    de_prince_tenebres: 'legendaire',
    de_devoreur: 'legendaire',
    de_malva: 'legendaire',
    de_wyrm_feu: 'legendaire',
    // Légendes pleine illustration
    h_valeria: 'legendaire',
    o_urzag: 'legendaire',
    sq_pharaon: 'legendaire',
    el_aurelia: 'legendaire',
    na_roi_tresors: 'legendaire',
    de_mammon: 'legendaire',
    h_aldric: 'legendaire',
    h_alexis: 'legendaire',
    sq_trika: 'legendaire',
    h_griffon_royal: 'legendaire',
    o_krag: 'legendaire',
    o_shaka: 'legendaire',
    sq_necromant: 'legendaire',
    sq_reine_banshee: 'legendaire',
    el_sylvaine: 'legendaire',
    el_faucon_tempete: 'legendaire',
    na_ignar: 'legendaire',
    na_thordin: 'legendaire',
    de_baal: 'legendaire',
    de_nyx: 'legendaire',
};

// extension « 3 » (decks de 30) : raretés déclarées dans chaque fichier de faction
Object.assign(R, RARITY_HUMAINS3, RARITY_ORCS3, RARITY_SQUELETTES3, RARITY_ELFES3, RARITY_NAINS3, RARITY_DEMONS3);
// extension « 4 » (150 cartes par faction)
Object.assign(R, RARITY_HUMAINS4, RARITY_ORCS4, RARITY_SQUELETTES4, RARITY_ELFES4, RARITY_NAINS4, RARITY_DEMONS4);
// nouvelles factions (fichier unique chacune)
Object.assign(R, RARITY_FEES, RARITY_SAURIENS, RARITY_PIRATES, RARITY_DRAGONS);
// extension « 5 » (50 cartes de plus par faction)
Object.assign(
    R,
    RARITY_HUMAINS5,
    RARITY_ORCS5,
    RARITY_SQUELETTES5,
    RARITY_ELFES5,
    RARITY_NAINS5,
    RARITY_DEMONS5,
    RARITY_FEES2,
    RARITY_SAURIENS2,
    RARITY_PIRATES2,
    RARITY_DRAGONS2,
);
Object.assign(
    R,
    RARITY_PIOCHE_HUMAINS,
    RARITY_PIOCHE_ORCS,
    RARITY_PIOCHE_SQUELETTES,
    RARITY_PIOCHE_ELFES,
    RARITY_PIOCHE_NAINS,
    RARITY_PIOCHE_DEMONS,
    RARITY_PIOCHE_FEES,
    RARITY_PIOCHE_SAURIENS,
    RARITY_PIOCHE_PIRATES,
    RARITY_PIOCHE_DRAGONS,
);
// extension « Pioche 2 » (20 cartes de plus par faction, surtout de la pioche)
Object.assign(
    R,
    RARITY_PIOCHE2_HUMAINS,
    RARITY_PIOCHE2_ORCS,
    RARITY_PIOCHE2_SQUELETTES,
    RARITY_PIOCHE2_ELFES,
    RARITY_PIOCHE2_NAINS,
    RARITY_PIOCHE2_DEMONS,
    RARITY_PIOCHE2_FEES,
    RARITY_PIOCHE2_SAURIENS,
    RARITY_PIOCHE2_PIRATES,
    RARITY_PIOCHE2_DRAGONS,
);
// extension « Marques » (pièges et bénédictions d'emplacement)
Object.assign(R, RARITY_MARQUES);
// extension « Terres marquées » (30 cartes par peuple)
Object.assign(R, RARITY_TERRES);
Object.assign(R, RARITY_HORIZON);
// cartes exclusives du mode Défi
Object.assign(R, RARITY_DEFIS);

export const rarityOf = (id: string): Rarity => R[id] ?? 'commune';

/** Change la rareté d'une carte (modifications faites dans l'espace admin : src/cards/overrides.ts). */
export function setRarity(id: string, rarity: Rarity): void {
    R[id] = rarity;
}
export const RARITY_NAME: Record<Rarity, string> = {
    commune: L('Classique', 'Classic'),
    rare: 'Rare',
    legendaire: L('Légendaire', 'Legendary'),
};
export const RARITY_COLOR: Record<Rarity, number> = { commune: 0xd8d0c0, rare: 0x4a9cff, legendaire: 0xffcc33 };
/** Gemme de rareté (art/web/gemme_*.webp). */
export const RARITY_GEM: Record<Rarity, string> = {
    commune: 'gemme_commune',
    rare: 'gemme_rare',
    legendaire: 'gemme_legendaire',
};
/** Exemplaires autorisés dans un deck. */
export const maxCopies = (id: string) => (rarityOf(id) === 'legendaire' ? 1 : rarityOf(id) === 'rare' ? 2 : Infinity);

/** Édition d'une légendaire : standard, pleine illustration (plus rare), or, puis prismatique (la plus rare). Même limite de deck (1). */
export type Edition = 'standard' | 'illustree' | 'or' | 'prisme';
export const editionOf = (id: string): Edition =>
    FULL_PRISM.has(id) ? 'prisme' : FULL_GOLD.has(id) ? 'or' : FULL_ART.has(id) ? 'illustree' : 'standard';
export const EDITIONS: readonly Edition[] = ['standard', 'illustree', 'or', 'prisme'];
/** Noms des éditions (l'admin les montre dans le menu de rareté). */
export const EDITION_NAME: Record<Edition, string> = {
    standard: L('Légendaire', 'Legendary'),
    illustree: L('Légendaire pleine illustration', 'Full-art Legendary'),
    or: L('Légendaire d’or', 'Golden Legendary'),
    prisme: L('Prismatique', 'Prismatic'),
};

/**
 * Change l'édition d'une carte (cadre pleine illustration, d'or ou de diamant), comme si elle était écrite ainsi dans
 * le code : l'or et le prisme sont des pleines illustrations.
 */
export function setEdition(id: string, edition: Edition): void {
    for (const set of [FULL_ART, FULL_GOLD, FULL_PRISM]) set.delete(id);
    if (edition !== 'standard') FULL_ART.add(id);
    if (edition === 'or') FULL_GOLD.add(id);
    if (edition === 'prisme') FULL_PRISM.add(id);
}
/** Rang de rareté complet : classique 0, rare 1, légendaire 2, légende illustrée 3, légende d'or 4, prismatique 5. */
export const rarityRank = (id: string) => {
    const r = rarityOf(id);
    return r === 'commune' ? 0 : r === 'rare' ? 1 : 2 + { standard: 0, illustree: 1, or: 2, prisme: 3 }[editionOf(id)];
};
export const RANK_NAME = L(
    ['Classique', 'Rare', 'Légendaire', 'Légende illustrée', 'Légende d’or', 'Prismatique'],
    ['Classic', 'Rare', 'Legendary', 'Full-art legend', 'Golden legend', 'Prismatic'],
);
export const rarityLabel = (id: string) => RANK_NAME[rarityRank(id)];
