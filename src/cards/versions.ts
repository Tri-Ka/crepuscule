// FICHIER GÉNÉRÉ par outils/versions-cartes.ts : version du code de chaque carte (le « x » de « x.y »).
// Une carte absente est en version 1.

/** id → version des règles de la carte dans le code (au-delà de 1). */
const VERSIONS: Record<string, number> = {
    de_noctambule: 2,
    dr_dragon_nuit: 2,
    dr_wyverne_neiges: 2,
    dr_wyverne_noctambule: 2,
    fe_cepe: 2,
    fe_korrigan_tumulus: 2,
    fe_oisillon_falaises: 2,
    fe_pixie_ivre: 2,
    fe_sphinx_nuit: 2,
    h_alexis: 2,
    o_gobelin_leve_tot: 2,
    o_troll_pierre: 2,
    pi_contrebandier_chef: 2,
    pi_contrebandiere_minuit: 2,
    pi_ecumeur_brumes: 2,
    pi_galion_maudit: 2,
    pi_matelot_spectral: 2,
    pi_noye_gouffre: 2,
    pi_pirate_noctambule: 2,
    pi_pirate_nuit: 2,
    sa_crocodile_eaux_noires: 2,
    sa_crocodile_roi: 2,
    sa_dormeur_ancien: 2,
    sa_dormeur_colosse: 2,
    sq_loup_garou: 2,
    sq_momie_solaire: 2,
    sq_taupe: 2,
};

/**
 * Version des règles d'une carte dans le code.
 *
 * @param {string} id
 * @returns {number}
 */
export function codeVersion(id: string): number {
    return VERSIONS[id] ?? 1;
}
