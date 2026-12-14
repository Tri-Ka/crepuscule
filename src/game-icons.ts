// Icônes du jeu remplaçables depuis l'espace admin (page Visuels) : clé d'image (art/<clé>.webp) → nom affiché.
// Les emblèmes des peuples n'y sont pas : ils se règlent dans la fiche de chaque peuple.
// Ce fichier ne dépend de rien (lu par le jeu, l'admin et le serveur).

/** Icônes rangées par usage, pour la page Visuels. */
export const GAME_ICON_GROUPS: { label: string; icons: Record<string, string> }[] = [
    {
        label: 'Mots-clés et valeurs des cartes',
        icons: {
            i_atq: 'Attaque',
            i_pv: 'Points de vie',
            i_lueur: 'Lueur',
            i_coeur: 'Cœur',
            i_raid: 'Raid',
            i_venin: 'Venin',
            i_perforant: 'Perforant',
            i_armure: 'Armure',
            i_rempart: 'Rempart',
            i_tir: 'Tir',
            i_melee: 'Mêlée',
            i_sort: 'Sort',
            i_mort: 'Mort',
            i_sommeil: 'Sommeil',
            i_renvoi: 'Renvoi en main',
            i_defausse: 'Défausse',
        },
    },
    {
        label: 'Partie et plateau',
        icons: {
            i_jour: 'Jour',
            i_nuit: 'Nuit',
            i_eclipse: 'Éclipse',
            i_brouillard: 'Brouillard',
            i_terre_brulee: 'Terre brûlée',
            i_marche_noir: 'Marché noir',
            i_danger: 'Danger',
            i_sablier: 'Sablier',
            i_sablier_rouge: 'Sablier (temps presque écoulé)',
            i_baguette: 'Baguette (pouvoir)',
            i_combat: 'Combat',
            i_vaincu: 'Vaincu',
            i_soleil_noir: 'Soleil noir',
        },
    },
    {
        label: 'Menus et récompenses',
        icons: {
            i_retour_a: 'Retour',
            i_reglages: 'Réglages',
            i_quitter: 'Quitter',
            i_accueil: 'Accueil',
            i_parchemin: 'Parchemin (récits, lexique)',
            i_chronique: 'Chronique',
            i_verrou: 'Verrou',
            i_bloque: 'Bloqué',
            i_etoile: 'Étoile',
            i_trophee: 'Trophée',
            i_trophee_perdu: 'Trophée perdu',
            i_classement: 'Classement',
            i_haut_fait: 'Haut fait',
            i_titre: 'Titre de profil',
            i_recompense: 'Récompense',
            i_cadeau: 'Cadeau',
            i_sac_gemmes: 'Sac de gemmes',
            i_chopes: 'Chopes (taverne)',
        },
    },
    {
        label: 'Amis et parties en ligne',
        icons: {
            i_amis: 'Amis',
            i_ami_ajout: 'Ajouter un ami',
            i_ami_attente: 'Demande en attente',
            i_ami_duel: 'Défier un ami',
            i_jouer_bot: 'Jouer contre l’ordinateur',
            i_jouer_creer: 'Créer une partie',
            i_jouer_rejoindre: 'Rejoindre une partie',
        },
    },
];

/** Toutes les icônes remplaçables : clé → nom. */
export const GAME_ICONS: Record<string, string> = Object.assign({}, ...GAME_ICON_GROUPS.map((g) => g.icons));

/** Icônes de l'application (onglet du navigateur, écran d'accueil du téléphone) : nom du fichier → taille en px. */
export const SITE_ICONS: Record<string, number> = {
    'favicon-32': 32,
    'favicon-180': 180,
    'favicon-512': 512,
    'icon-192': 192,
    'icon-maskable-512': 512,
};
