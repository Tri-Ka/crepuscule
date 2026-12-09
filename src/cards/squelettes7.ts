// Extension « Grand Horizon » des Squelettes : 38 cartes, pour atteindre 300 (complétion des peuples).
// Les morts gagnent ce qui leur manquait : malédictions qui frappent le Cœur ennemi, linceuls de plomb (Armure),
// bandelettes qui soignent, oublis qui font défausser, fantômes berceurs, momies qui dorment la nuit, et cloches qui
// rappellent les morts du deck. Peuple fort après la refonte 1–7 : cartes modestes, calées de −0,2 à 0 Lueur au
// barème (outils/bareme.ts).
import { builder, blessNear, grow } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';
import type { Card, Effect } from '../types.ts';

const { creature: c, spell: s } = builder('squelettes');

/**
 * Invoque des jetons des morts (définis dans squelettes.ts : os 1/1, spectre 2/1…).
 *
 * @param {string} jeton nom court du jeton
 * @param {number} n nombre d'exemplaires
 * @returns {Effect}
 */
const invoque = (jeton: string, n = 1): Effect => ({ t: 'summon', id: `sq_x_${jeton}`, n });

Object.assign(NAMES_EN, {
    sq_s_malediction_tombeau: 'Curse of the Tomb',
    sq_s_trait_ombre: 'Shadow Bolt',
    sq_s_linceul_plomb: 'Lead Shroud',
    sq_s_pomme_empoisonnee: 'Poisoned Apple',
    sq_s_sommeil_plomb: 'Leaden Sleep',
    sq_s_oubli: 'Oblivion',
    sq_s_bandelettes: 'Fresh Bandages',
    sq_s_exhumation: 'Exhumation',
    sq_s_claquement_doigts: 'Finger Snap',
    sq_fantome_berceur: 'Lullaby Ghost',
    sq_voleur_ames: 'Soul Thief',
    sq_capitaine_morts: 'Captain of the Dead',
    sq_planteur_croix: 'Cross Planter',
    sq_carillonneur: 'Bell-Ringer of Souls',
    sq_spectre_hurlant: 'Shrieking Specter',
    sq_momie_solaire: 'Sun Mummy',
    sq_momie_pharaon: 'Pharaoh’s Mummy',
    sq_squelette_hallebardier: 'Skeleton Halberdier',
    sq_chevalier_tombes: 'Knight of the Barrows',
    sq_feu_follet_marais: 'Marsh Will-o’-the-Wisp',
    sq_goule_bondissante: 'Leaping Ghoul',
    sq_pirate_squelette: 'Skeleton Pirate',
    sq_roi_hiver: 'King of Eternal Winter',
    sq_croque_mitaine: 'Bogeyman',
    sq_embaumeuse: 'Embalmer',
    sq_squelette_armure: 'Armored Skeleton',
    sq_gardien_sarcophage: 'Sarcophagus Guardian',
    sq_vampire_assoiffe: 'Thirsty Vampire',
    sq_zombie_rampant: 'Crawling Zombie',
    sq_moine_decharne: 'Gaunt Monk',
    sq_necromancien_ruines: 'Necromancer of the Ruins',
    sq_lancier_spectral: 'Spectral Lancer',
    sq_squelette_canonnier: 'Skeleton Gunner',
    sq_spectre_phare: 'Lighthouse Specter',
    sq_faucheuse_apprentie: 'Apprentice Reaper',
    sq_ossuaire_roulant: 'Rolling Ossuary',
    sq_cerbere: 'Skeletal Cerberus',
    sq_roi_morts_montagne: 'King of the Mountain Dead',
});

export const SQUELETTES7: Card[] = [
    // ===== Sorts des tombes =====
    s('malediction_tombeau', 'Malédiction du tombeau', 2, 'none', [{ t: 'hurtHeart', n: 2 }]),
    s('trait_ombre', 'Trait d’ombre', 2, 'none', [{ t: 'hitEnemy', n: 2 }]),
    s('linceul_plomb', 'Linceul de plomb', 1, 'ally', [{ t: 'armorTarget' }]),
    s('pomme_empoisonnee', 'Pomme empoisonnée', 2, 'none', [{ t: 'poisonEnemy' }, { t: 'draw', n: 1 }]),
    s('sommeil_plomb', 'Sommeil de plomb', 1, 'none', [{ t: 'sleepEnemy' }]),
    s('oubli', 'Oubli', 2, 'none', [{ t: 'discardEnemy', n: 1 }]),
    s('bandelettes', 'Bandelettes fraîches', 1, 'ally', [{ t: 'healTarget', n: 3 }]),
    s('exhumation', 'Exhumation', 4, 'none', [{ t: 'reviveFromGrave', n: 1 }, { t: 'draw', n: 1 }]),
    s('claquement_doigts', 'Claquement de doigts', 3, 'enemy', [{ t: 'killTargetIfHpLE', n: 4 }]),

    // ===== Ils hantent encore en tombant =====
    c('fantome_berceur', 'Fantôme berceur', 2, 2, 1, {
        tags: ['esprit'],
        onDeath: [{ t: 'sleepEnemy' }],
        weapon: 'mains',
        figures: [{ kind: 'mort' }],
    }),
    c('voleur_ames', 'Voleur d’âmes', 3, 3, 3, {
        tags: ['esprit'],
        onDeath: [{ t: 'discardEnemy', n: 1 }],
        weapon: 'mains',
        figures: [{ kind: 'mort' }],
    }),
    c('capitaine_morts', 'Capitaine des morts', 5, 5, 5, {
        tags: ['squelette'],
        onDeath: [{ t: 'buffAllies', atk: 1, hp: 1 }],
        weapon: 'lame',
        figures: [{ kind: 'mort' }],
    }),
    c('squelette_canonnier', 'Squelette canonnier', 3, 2, 3, {
        tags: ['squelette'],
        onDeath: [{ t: 'hitEnemy', n: 2 }],
        weapon: 'mains',
        figures: [{ kind: 'mort' }, { kind: 'objet' }],
    }),
    c('spectre_phare', 'Spectre du phare', 4, 3, 5, {
        tags: ['esprit'],
        onDeath: [{ t: 'hurtHeart', n: 2 }],
        weapon: 'mains',
        figures: [{ kind: 'mort' }],
    }),
    c('feu_follet_marais', 'Feu follet des marais', 2, 1, 2, {
        tags: ['esprit'],
        onDeath: [{ t: 'draw', n: 1 }],
        figures: [{ kind: 'mort' }],
    }),

    // ===== Ce qu'ils font en se levant =====
    c('planteur_croix', 'Planteur de croix', 1, 1, 1, {
        tags: ['squelette'],
        onPlay: [blessNear({ atk: 1 })],
        weapon: 'contondant',
        figures: [{ kind: 'mort' }],
    }),
    c('carillonneur', 'Carillonneur des âmes', 4, 3, 3, {
        tags: ['sorcier'],
        onPlay: [{ t: 'summonFromDeck', n: 1 }],
        weapon: 'contondant',
        figures: [{ kind: 'mort' }],
    }),
    c('spectre_hurlant', 'Spectre hurlant', 6, 4, 6, {
        tags: ['esprit'],
        onPlay: [{ t: 'bounceAllEnemies', maxCost: 2 }],
        weapon: 'lame',
        figures: [{ kind: 'mort' }, { kind: 'animal' }],
    }),
    c('pirate_squelette', 'Pirate squelette', 4, 3, 4, {
        tags: ['squelette'],
        onPlay: [{ t: 'bounceEnemy' }],
        weapon: 'lame',
        figures: [{ kind: 'mort' }],
    }),
    c('croque_mitaine', 'Croque-mitaine', 4, 3, 5, {
        tags: ['esprit'],
        onPlay: [{ t: 'discardEnemy', n: 1 }],
        weapon: 'griffes',
        figures: [{ kind: 'monstre' }, { kind: 'enfant' }],
    }),
    c('embaumeuse', 'Embaumeuse', 3, 2, 4, {
        tags: ['sorcier'],
        onPlay: [{ t: 'healHeart', n: 2 }],
        weapon: 'mains',
        figures: [{ kind: 'mort' }, { kind: 'mort' }],
    }),
    c('moine_decharne', 'Moine décharné', 3, 1, 4, {
        tags: ['sorcier'],
        onPlay: [{ t: 'returnFromGrave', n: 1 }],
        weapon: 'contondant',
        figures: [{ kind: 'mort' }],
    }),
    c('necromancien_ruines', 'Nécromancien des ruines', 5, 3, 5, {
        tags: ['sorcier'],
        onPlay: [{ t: 'reviveFromGrave', n: 1 }],
        weapon: 'mains',
        figures: [{ kind: 'mort' }],
    }),
    c('faucheuse_apprentie', 'Faucheuse apprentie', 2, 2, 2, {
        tags: ['esprit'],
        onPlay: [{ t: 'hitEnemy', n: 1 }],
        weapon: 'lame',
        figures: [{ kind: 'mort' }],
    }),
    c('ossuaire_roulant', 'Ossuaire roulant', 5, 4, 5, {
        tags: ['squelette'],
        onPlay: [invoque('os', 2)],
        weapon: 'contondant',
        figures: [{ kind: 'objet' }, { kind: 'mort', n: 3 }],
    }),

    // ===== Os, armures et bandelettes =====
    c('momie_solaire', 'Momie solaire', 3, 5, 5, {
        tags: ['mortvivant'],
        sleeps: 'night',
        weapon: 'mains',
        figures: [{ kind: 'mort' }],
    }),
    c('momie_pharaon', 'Momie du pharaon', 6, 6, 7, {
        tags: ['mortvivant'],
        kw: ['armure'],
        weapon: 'contondant',
        figures: [{ kind: 'mort' }],
    }),
    c('squelette_hallebardier', 'Squelette hallebardier', 2, 2, 2, {
        tags: ['squelette'],
        kw: ['perforant'],
        weapon: 'lance',
        figures: [{ kind: 'mort' }],
    }),
    c('chevalier_tombes', 'Chevalier des tertres', 5, 4, 7, {
        tags: ['squelette'],
        kw: ['rempart'],
        weapon: 'lame',
        figures: [{ kind: 'mort' }],
    }),
    c('goule_bondissante', 'Goule bondissante', 3, 2, 3, {
        tags: ['mortvivant'],
        kw: ['raid'],
        weapon: 'griffes',
        figures: [{ kind: 'mort' }],
    }),
    c('squelette_armure', 'Squelette en armure', 4, 3, 5, {
        tags: ['squelette'],
        kw: ['armure'],
        weapon: 'lame',
        figures: [{ kind: 'mort' }],
    }),
    c('gardien_sarcophage', 'Gardien du sarcophage', 3, 1, 5, {
        tags: ['mortvivant'],
        kw: ['rempart'],
        weapon: 'contondant',
        figures: [{ kind: 'mort' }, { kind: 'objet' }],
    }),
    c('vampire_assoiffe', 'Vampire assoiffé', 4, 4, 4, {
        tags: ['mortvivant'],
        grow: [grow('atk', 1, 'night')],
        weapon: 'crocs',
        figures: [{ kind: 'mort' }],
    }),
    c('zombie_rampant', 'Zombie rampant', 2, 2, 2, {
        tags: ['mortvivant'],
        grow: [grow('hp', 1, 'night')],
        weapon: 'mains',
        figures: [{ kind: 'mort' }],
    }),
    c('lancier_spectral', 'Lancier spectral', 5, 5, 5, {
        tags: ['esprit'],
        kw: ['perforant'],
        weapon: 'lance',
        figures: [{ kind: 'mort' }, { kind: 'animal' }],
    }),
    c('cerbere', 'Cerbère squelette', 6, 7, 6, {
        tags: ['bete'],
        kw: ['raid'],
        weapon: 'crocs',
        figures: [{ kind: 'animal' }],
    }),

    // ===== Les rois des morts =====
    c('roi_morts_montagne', 'Le Roi des morts de la montagne', 6, 4, 5, {
        tags: ['esprit'],
        onPlay: [invoque('spectre', 2)],
        weapon: 'lame',
        figures: [{ kind: 'mort' }, { kind: 'mort', n: 6 }],
    }),
    c('roi_hiver', 'Le Roi de l’hiver éternel', 7, 5, 8, {
        tags: ['mortvivant'],
        onPlay: [{ t: 'sleepAllEnemies' }],
        weapon: 'lame',
        figures: [{ kind: 'mort' }, { kind: 'mort', n: 5 }],
    }),
];

/** Raretés (les autres cartes sont classiques). */
export const RARITY_SQUELETTES7: Record<string, 'rare' | 'legendaire'> = {
    sq_s_malediction_tombeau: 'rare',
    sq_s_exhumation: 'rare',
    sq_s_claquement_doigts: 'rare',
    sq_capitaine_morts: 'rare',
    sq_carillonneur: 'rare',
    sq_spectre_hurlant: 'rare',
    sq_pirate_squelette: 'rare',
    sq_necromancien_ruines: 'rare',
    sq_ossuaire_roulant: 'rare',
    sq_momie_pharaon: 'rare',
    sq_lancier_spectral: 'rare',
    sq_cerbere: 'rare',
    sq_roi_morts_montagne: 'legendaire',
    sq_roi_hiver: 'legendaire',
};

/**
 * Description de chaque illustration (planches Codex). Une dizaine de clins d'œil : Le Roi des morts de la montagne,
 * Spectre hurlant et Chevalier des tertres (Seigneur des Anneaux), Le Roi de l'hiver éternel et Goule bondissante (Game
 * of Thrones), Pirate squelette et Squelette canonnier (Pirates des Caraïbes), Claquement de doigts (Marvel),
 * Capitaine des morts et Nécromancien des ruines (Star Wars).
 */
export const ART_SQUELETTES7: [string, string][] = [
    ['sq_s_malediction_tombeau', 'Malédiction du tombeau : un sceau de cire noire se brise sur une porte de tombeau, une fumée violette s’en échappe en hurlant.'],
    ['sq_s_trait_ombre', 'Trait d’ombre : squelette sorcier qui lance un trait de fumée noire et violette depuis le bout de son doigt osseux.'],
    ['sq_s_linceul_plomb', 'Linceul de plomb : un linceul gris et lourd qui tombe sur les épaules d’un squelette et se change en armure terne.'],
    ['sq_s_pomme_empoisonnee', 'Pomme empoisonnée : main squelettique qui tend une pomme rouge et luisante d’où suinte une goutte verte.'],
    ['sq_s_sommeil_plomb', 'Sommeil de plomb : chevalier ennemi qui s’endort lourdement debout, des lettres « Z » de plomb tombent de sa tête.'],
    ['sq_s_oubli', 'Oubli : spectre qui souffle sur un parchemin ennemi, l’encre s’efface et s’envole en fumée.'],
    ['sq_s_bandelettes', 'Bandelettes fraîches : momie qui refait soigneusement ses bandelettes de lin jauni devant un miroir de bronze poli, en sifflotant ; à ses pieds, un panier d’osier plein de longues bandes de lin pliées (aucun rouleau de papier).'],
    ['sq_s_exhumation', 'Exhumation : deux squelettes tirent un cercueil hors d’une tombe à la lumière d’une lanterne, le couvercle commence à bouger.'],
    ['sq_s_claquement_doigts', 'Claquement de doigts : liche couronnée qui lève sa main GAUCHE, gainée d’un gantelet d’or serti de gemmes (un gantelet de main gauche, pouce du bon côté, dos de la main vers le spectateur), et claque du pouce et du majeur ; sa main droite osseuse est nue ; en face, un ennemi s’effrite en poussière.'],
    ['sq_fantome_berceur', 'Fantôme berceur : petit fantôme en bonnet de nuit qui chante une berceuse, une bougie à la main, un soldat ennemi bâille.'],
    ['sq_voleur_ames', 'Voleur d’âmes : spectre maigre qui aspire une petite lumière bleue de la poitrine d’un ennemi endormi.'],
    ['sq_capitaine_morts', 'Capitaine des morts : vieux capitaine squelette en robe de bure qui disparaît dans une lueur bleutée ; son fantôme serein veille sur ses soldats.'],
    ['sq_squelette_canonnier', 'Squelette canonnier : canonnier squelette sur le pont d’un navire maudit qui allume la mèche d’un canon, sous la lune.'],
    ['sq_spectre_phare', 'Spectre du phare : gardien de phare spectral qui fait tourner sa lanterne, le faisceau vert envoie les navires sur les récifs.'],
    ['sq_feu_follet_marais', 'Feu follet des marais : petite flamme bleue qui danse au-dessus d’un marais la nuit, avec un tout petit visage espiègle.'],
    ['sq_planteur_croix', 'Planteur de croix : petit squelette qui plante des croix de bois de travers dans un cimetière, une pelle sur l’épaule.'],
    ['sq_carillonneur', 'Carillonneur des âmes : squelette suspendu à la corde d’une cloche de chapelle en ruine, des mains sortent de terre au son du glas.'],
    ['sq_spectre_hurlant', 'Spectre hurlant : cavalier spectral en robe noire, sans visage sous sa capuche, qui pousse un cri strident, des soldats ennemis tombent à genoux les mains sur les oreilles.'],
    ['sq_pirate_squelette', 'Pirate squelette : pirate qui devient squelette en passant sous un rayon de lune, il croque une pomme et elle tombe à travers ses côtes.'],
    ['sq_croque_mitaine', 'Croque-mitaine : monstre décharné aux longs doigts qui sort de sous un lit, un enfant ennemi cache ses jouets sous la couverture.'],
    ['sq_embaumeuse', 'Embaumeuse : embaumeuse squelette en tablier qui enroule de longues bandelettes de lin jauni, tirées d’un panier d’osier, autour d’une momie qui se laisse faire, ravie.'],
    ['sq_moine_decharne', 'Moine décharné : moine squelette en robe de bure qui lit à voix basse un grimoire devant une tombe, une main en sort.'],
    ['sq_necromancien_ruines', 'Nécromancien des ruines : vieux nécromancien ridé en robe noire, qui revient d’on ne sait où en ricanant, des éclairs violets dans les mains.'],
    ['sq_faucheuse_apprentie', 'Faucheuse apprentie : petite faucheuse en robe trop grande qui manie maladroitement une faux, en coupant une mèche de cheveux d’un ennemi.'],
    ['sq_ossuaire_roulant', 'Ossuaire roulant : charrette pleine d’os tirée par un cheval squelette, des petits squelettes en sautent en route.'],
    ['sq_momie_solaire', 'Momie solaire : momie qui se dore au soleil dans le désert, allongée sur son sarcophage, les orbites nues sans aucune lunette, un esclave squelette l’évente avec une feuille de palmier.'],
    ['sq_momie_pharaon', 'Momie du pharaon : momie royale en masque d’or et collier de lapis-lazuli qui sort majestueusement de son sarcophage.'],
    ['sq_squelette_hallebardier', 'Squelette hallebardier : squelette en casque rouillé qui pointe une longue hallebarde, l’air très concentré malgré ses orbites vides.'],
    ['sq_chevalier_tombes', 'Chevalier des tertres : spectre en armure antique couronné d’or pâle, qui chante d’une voix glaciale au fond d’un tertre, une épée sur la gorge d’un voyageur.'],
    ['sq_goule_bondissante', 'Goule bondissante : horde de morts aux yeux bleus qui courent à toute vitesse dans la neige et se jettent sur une palissade.'],
    ['sq_squelette_armure', 'Squelette en armure : squelette dans une armure de chevalier bien trop grande pour lui, sa tête dépasse à peine du col.'],
    ['sq_gardien_sarcophage', 'Gardien du sarcophage : squelette assis en tailleur sur un sarcophage de pierre, bras croisés, qui refuse de bouger.'],
    ['sq_vampire_assoiffe', 'Vampire assoiffé : vampire maigre aux yeux rouges qui regarde la lune se lever, ses crocs s’allongent.'],
    ['sq_zombie_rampant', 'Zombie rampant : zombie qui rampe hors de sa tombe sous la pleine lune, il tend la main vers le spectateur.'],
    ['sq_lancier_spectral', 'Lancier spectral : chevalier fantôme sur un cheval spectral qui charge, lance baissée, en traversant un mur.'],
    ['sq_cerbere', 'Cerbère squelette : chien squelette à trois têtes qui aboie, chaque tête dans une direction différente, chaînes rompues.'],
    ['sq_roi_morts_montagne', 'Le Roi des morts de la montagne : roi spectral couronné à la tête d’une armée de morts verts qui sortent d’une montagne, il accepte de combattre une dernière fois.'],
    ['sq_roi_hiver', 'Le Roi de l’hiver éternel : roi des glaces aux yeux bleus brillants et à la couronne de pointes de glace, qui lève lentement les bras dans la neige.'],
];
