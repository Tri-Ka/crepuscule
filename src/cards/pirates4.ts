// Extension « Grand Horizon » des Pirates : 44 cartes, pour atteindre 300 (complétion des peuples).
// Comble toutes les mécaniques que les Pirates n'avaient pas : Venin et poisons (lames enduites, rhum frelaté,
// bestioles des récifs), soins (chirurgien de bord, citrons contre le scorbut), Armure et Rempart (cuirasses,
// tonneaux, coques), équipage maudit qui revient des profondeurs, renforts tirés du deck (cloche, fanal), effets à la
// mort (tricorne laissé sur le pont, dernier chant de sirène) et renvoi en main par la houle.
// Les Pirates étant le peuple le plus faible après la refonte 1–7, ces cartes sont calées un peu au-dessus du barème
// (outils/bareme.ts, de 0 à +0,5 Lueur).
import { builder, bless, blessAll, blessOwn, blessNear, grow } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';
import type { Card, Effect } from '../types.ts';

const { creature: c, spell: s, sid } = builder('pirates');

/**
 * Invoque des Moussaillons (jeton défini dans pirates.ts).
 *
 * @param {number} n nombre de Moussaillons
 * @returns {Effect}
 */
const mousses = (n: number): Effect => ({ t: 'summon', id: sid('moussaillon'), n });

Object.assign(NAMES_EN, {
    pi_lame_enduite: 'Coated-Blade Cutthroat',
    pi_serpent_recifs: 'Reef Sea Serpent',
    pi_apothicaire_tortuga: 'Tortuga Apothecary',
    pi_s_flechette: 'Blowgun Dart',
    pi_s_rhum_frelate: 'Tainted Rum',
    pi_cuisinier_empoisonneur: 'Poisoner Cook',
    pi_s_grog_verdatre: 'Greenish Grog',
    pi_poisson_globe: 'Bilge Pufferfish',
    pi_s_citrons: 'Crate of Limes',
    pi_chirurgien_bord: 'Ship’s Surgeon',
    pi_s_pansement_rhum: 'Rum Bandage',
    pi_s_cuirasse: 'Captain’s Iron Cuirass',
    pi_garde_cuirasse: 'Armored Chest Guard',
    pi_mur_tonneaux: 'Wall of Barrels',
    pi_matelot_ancre: 'Anchor-Bearer',
    pi_tortue_flanc: 'Hull Turtle',
    pi_s_serment_noyes: 'Oath of the Drowned',
    pi_roi_noyes: 'King of the Drowned',
    pi_repecheur: 'Drowned-Men Fisher',
    pi_aumonier_bord: 'Ship’s Chaplain',
    pi_loup_jambe_bois: 'Peg-Leg Sea Dog',
    pi_contremaitre_mousses: 'Cabin Boys’ Foreman',
    pi_artilleur_meche: 'Short-Fuse Gunner',
    pi_sirene_dernier_chant: 'Siren of the Last Song',
    pi_capitaine_tombe: 'Fallen Captain',
    pi_s_berceuse_sirene: 'Siren’s Lullaby',
    pi_s_drapeau_plante: 'Planted Flag',
    pi_vigie_aube: 'Dawn Lookout',
    pi_s_branle_bas: 'All Hands on Deck!',
    pi_gardien_fanal: 'Beacon Keeper',
    pi_tambour_abordage: 'Boarding Drummer',
    pi_mousse_galon: 'Rising Cabin Boy',
    pi_gabier_tempetes: 'Storm Topman',
    pi_harponneur_baleine: 'Whale Harpooner',
    pi_bombarde_pont: 'Deck Bombard',
    pi_s_pistolets_jumeaux: 'Twin Pistols',
    pi_s_duel_couchant: 'Sunset Duel',
    pi_corsaire_cape: 'Black-Cloak Privateer',
    pi_galion_couronne: 'Crown Galleon',
    pi_s_boussole_maudite: 'Cursed Compass',
    pi_cartographe_monde: 'Edge-of-the-World Cartographer',
    pi_receleur_tortuga: 'Tortuga Fence',
    pi_baleine_blanche: 'The White Whale',
    pi_mains_kraken: 'Captain Kraken-Hands',
});

export const PIRATES4: Card[] = [
    // ===== Venin et poisons =====
    c('lame_enduite', 'Coupe-jarret à la lame enduite', 2, 2, 1, {
        tags: ['pirate'],
        kw: ['venin'],
        weapon: 'lame',
        figures: [{ kind: 'homme' }],
    }),
    c('serpent_recifs', 'Serpent de mer des récifs', 4, 4, 5, {
        tags: ['bete'],
        kw: ['venin'],
        weapon: 'crocs',
        figures: [{ kind: 'reptile' }],
    }),
    c('apothicaire_tortuga', 'Apothicaire de Tortuga', 3, 3, 3, {
        tags: ['pirate'],
        onPlay: [{ t: 'poisonEnemy' }],
        weapon: 'mains',
        figures: [{ kind: 'femme' }],
    }),
    s('flechette', 'Fléchette de sarbacane', 1, 'enemy', [{ t: 'poisonTarget' }]),
    s('rhum_frelate', 'Rhum frelaté', 3, 'none', [{ t: 'poisonAllEnemies' }]),
    c('cuisinier_empoisonneur', 'Cuisinier empoisonneur', 5, 4, 6, {
        tags: ['pirate', 'cuisinier'],
        onPlay: [{ t: 'poisonAllEnemies' }],
        weapon: 'contondant',
        figures: [{ kind: 'homme' }, { kind: 'homme', n: 3 }],
    }),
    s('grog_verdatre', 'Grog verdâtre', 1, 'none', [{ t: 'poisonEnemy' }, { t: 'draw', n: 1 }]),
    c('poisson_globe', 'Poisson-globe de cale', 2, 1, 3, {
        tags: ['bete'],
        onDeath: [{ t: 'poisonEnemy' }],
        weapon: 'crocs',
        figures: [{ kind: 'poisson' }],
    }),

    // ===== Soins =====
    s('citrons', 'Caisse de citrons', 1, 'none', [
        { t: 'healHeart', n: 2 },
        { t: 'draw', n: 1 },
    ]),
    c('chirurgien_bord', 'Chirurgien de bord', 3, 3, 4, {
        tags: ['pirate'],
        onPlay: [{ t: 'healHeart', n: 2 }],
        weapon: 'lame',
        figures: [{ kind: 'homme' }, { kind: 'homme' }],
    }),
    s('pansement_rhum', 'Pansement au rhum', 1, 'ally', [
        { t: 'healTarget', n: 3 },
        { t: 'buffTarget', atk: 1, hp: 0 },
    ]),

    // ===== Armure et Rempart =====
    s('cuirasse', 'Cuirasse de fer du capitaine', 2, 'ally', [
        { t: 'armorTarget' },
        { t: 'buffTarget', atk: 1, hp: 1 },
    ]),
    c('garde_cuirasse', 'Garde du coffre cuirassé', 4, 3, 6, {
        tags: ['pirate'],
        kw: ['armure'],
        weapon: 'lance',
        figures: [{ kind: 'homme' }],
    }),
    c('mur_tonneaux', 'Mur de tonneaux', 2, 0, 5, {
        tags: ['objet'],
        kw: ['rempart'],
        figures: [{ kind: 'objet' }],
    }),
    c('matelot_ancre', 'Matelot à l’ancre', 5, 3, 8, {
        tags: ['pirate'],
        kw: ['rempart'],
        weapon: 'contondant',
        figures: [{ kind: 'homme' }],
    }),
    c('tortue_flanc', 'Tortue de flanc', 4, 3, 7, {
        tags: ['bete'],
        kw: ['rempart'],
        weapon: 'crocs',
        figures: [{ kind: 'reptile', n: 2 }, { kind: 'homme' }],
    }),

    // ===== L'équipage maudit revient des profondeurs =====
    s('serment_noyes', 'Serment des noyés', 5, 'none', [{ t: 'reviveFromGrave', n: 2 }]),
    c('roi_noyes', 'Le Roi des noyés', 5, 4, 4, {
        tags: ['pirate', 'fantome', 'capitaine'],
        onPlay: [{ t: 'reviveFromGrave', n: 2 }],
        weapon: 'lame',
        figures: [{ kind: 'mort' }, { kind: 'mort', n: 6 }],
    }),
    c('repecheur', 'Repêcheur de noyés', 3, 3, 3, {
        tags: ['pirate'],
        onPlay: [{ t: 'returnFromGrave', n: 1 }],
        weapon: 'mains',
        figures: [{ kind: 'homme' }, { kind: 'homme' }],
    }),
    c('aumonier_bord', 'Aumônier de bord', 2, 2, 2, {
        tags: ['pirate'],
        onDeath: [{ t: 'returnFromGrave', n: 1 }],
        weapon: 'contondant',
        figures: [{ kind: 'homme' }, { kind: 'enfant' }],
    }),

    // ===== Ce qu'on laisse en tombant =====
    c('loup_jambe_bois', 'Vieux loup de mer à la jambe de bois', 3, 4, 4, {
        tags: ['pirate'],
        onDeath: [blessOwn({ atk: 1, hp: 1, raid: true })],
        weapon: 'lame',
        figures: [{ kind: 'homme' }],
    }),
    c('contremaitre_mousses', 'Contremaître des mousses', 3, 3, 3, {
        tags: ['pirate'],
        onDeath: [mousses(2)],
        weapon: 'contondant',
        figures: [{ kind: 'homme' }, { kind: 'enfant', n: 2 }],
    }),
    c('artilleur_meche', 'Artilleur à la mèche courte', 2, 2, 1, {
        tags: ['pirate', 'canonnier'],
        onDeath: [{ t: 'hitEnemy', n: 2 }],
        weapon: 'mains',
        figures: [{ kind: 'homme' }],
    }),
    c('sirene_dernier_chant', 'Sirène au dernier chant', 3, 3, 5, {
        tags: ['sirene'],
        onDeath: [{ t: 'sleepEnemy' }],
        weapon: 'mains',
        figures: [{ kind: 'femme' }, { kind: 'homme', n: 2 }],
    }),
    c('capitaine_tombe', 'Capitaine tombé au champ d’honneur', 5, 6, 6, {
        tags: ['pirate', 'capitaine'],
        onDeath: [blessAll({ atk: 1, hp: 1 })],
        weapon: 'lame',
        figures: [{ kind: 'homme' }, { kind: 'homme', n: 4 }],
    }),

    // ===== Sommeil, bénédictions, renforts =====
    s('berceuse_sirene', 'Berceuse de la sirène', 2, 'none', [
        { t: 'sleepEnemy' },
        { t: 'healHeart', n: 1 },
    ]),
    s('drapeau_plante', 'Drapeau planté', 1, 'allySlot', [bless({ atk: 1, hp: 1 })]),
    c('vigie_aube', 'Vigie de l’aube', 1, 1, 1, {
        tags: ['pirate', 'vigie'],
        onPlay: [blessNear({ hp: 1 })],
        weapon: 'mains',
        figures: [{ kind: 'enfant' }],
    }),
    s('branle_bas', 'Branle-bas de combat !', 4, 'none', [{ t: 'summonFromDeck', n: 2 }]),
    c('gardien_fanal', 'Gardien du fanal', 5, 5, 5, {
        tags: ['pirate', 'vigie'],
        onPlay: [{ t: 'summonFromDeck', n: 1 }],
        weapon: 'contondant',
        figures: [{ kind: 'homme' }],
    }),
    c('tambour_abordage', 'Tambour de l’abordage', 4, 3, 4, {
        tags: ['pirate'],
        onPlay: [{ t: 'buffAllies', atk: 1, hp: 1 }],
        weapon: 'contondant',
        figures: [{ kind: 'femme' }],
    }),

    // ===== Croissance : les mousses prennent du galon =====
    c('mousse_galon', 'Mousse qui prend du galon', 2, 1, 2, {
        tags: ['pirate', 'moussaillon'],
        grow: [grow('atk', 1, 'night'), grow('hp', 1, 'day')],
        weapon: 'lame',
        figures: [{ kind: 'enfant' }],
    }),
    c('gabier_tempetes', 'Gabier des tempêtes', 3, 2, 4, {
        tags: ['pirate'],
        grow: [grow('atk', 1, 'day')],
        weapon: 'lame',
        figures: [{ kind: 'femme' }],
    }),

    // ===== Les armes et les grands coups =====
    c('harponneur_baleine', 'Harponneur de baleine', 5, 5, 5, {
        tags: ['pirate'],
        kw: ['perforant'],
        onPlay: [{ t: 'hitEnemy', n: 1 }],
        weapon: 'lance',
        figures: [{ kind: 'homme' }],
    }),
    c('bombarde_pont', 'Bombarde de pont', 6, 3, 6, {
        tags: ['objet', 'canonnier'],
        onPlay: [{ t: 'hitAllEnemies', n: 2 }],
        figures: [{ kind: 'objet' }, { kind: 'homme', n: 2 }],
    }),
    s('pistolets_jumeaux', 'Pistolets jumeaux', 2, 'enemy', [
        { t: 'hitTarget', n: 2 },
        { t: 'hitEnemy', n: 1 },
    ]),
    s('duel_couchant', 'Duel au soleil couchant', 5, 'enemy', [{ t: 'killTargetIfHpLE', n: 6 }]),
    c('corsaire_cape', 'Corsaire à la cape noire', 5, 6, 5, {
        tags: ['pirate'],
        kw: ['raid'],
        onDeath: [{ t: 'draw', n: 1 }],
        weapon: 'lame',
        figures: [{ kind: 'homme' }],
    }),

    // ===== Navires, butin et cartes =====
    c('galion_couronne', 'Galion de la Couronne', 6, 6, 8, {
        tags: ['navire'],
        kw: ['rempart'],
        onPlay: [mousses(1)],
        figures: [{ kind: 'objet' }],
    }),
    s('boussole_maudite', 'Boussole maudite', 2, 'none', [
        { t: 'draw', n: 2 },
        { t: 'hurtHeart', n: 1 },
    ]),
    c('cartographe_monde', 'Cartographe du bout du monde', 5, 4, 5, {
        tags: ['pirate'],
        onPlay: [{ t: 'draw', n: 3 }],
        weapon: 'mains',
        figures: [{ kind: 'homme' }],
    }),
    c('receleur_tortuga', 'Receleur de Tortuga', 4, 3, 4, {
        tags: ['pirate'],
        onPlay: [
            { t: 'discardEnemy', n: 1 },
            { t: 'healHeart', n: 2 },
        ],
        weapon: 'mains',
        figures: [{ kind: 'homme' }],
    }),

    // ===== Les légendes de la houle =====
    c('baleine_blanche', 'La Baleine blanche', 6, 5, 6, {
        tags: ['bete'],
        onPlay: [{ t: 'bounceAllEnemies', maxCost: 2 }],
        weapon: 'crocs',
        figures: [{ kind: 'animal' }, { kind: 'homme', n: 4 }],
    }),
    c('mains_kraken', 'Capitaine Mains-de-Kraken', 6, 5, 6, {
        tags: ['pirate', 'capitaine'],
        onPlay: [{ t: 'bounceEnemy' }, { t: 'draw', n: 1 }],
        weapon: 'contondant',
        figures: [{ kind: 'homme' }, { kind: 'homme' }],
    }),
];

/** Raretés (les autres cartes sont classiques). */
export const RARITY_PIRATES4: Record<string, 'rare' | 'legendaire'> = {
    pi_serpent_recifs: 'rare',
    pi_s_rhum_frelate: 'rare',
    pi_cuisinier_empoisonneur: 'rare',
    pi_s_serment_noyes: 'rare',
    pi_s_branle_bas: 'rare',
    pi_gardien_fanal: 'rare',
    pi_capitaine_tombe: 'rare',
    pi_tambour_abordage: 'rare',
    pi_harponneur_baleine: 'rare',
    pi_bombarde_pont: 'rare',
    pi_s_duel_couchant: 'rare',
    pi_galion_couronne: 'rare',
    pi_s_boussole_maudite: 'rare',
    pi_cartographe_monde: 'rare',
    pi_roi_noyes: 'legendaire',
    pi_baleine_blanche: 'legendaire',
    pi_mains_kraken: 'legendaire',
};

/**
 * Description de chaque illustration (planches Codex). Quelques clins d'œil pop culture, par petites touches :
 * Boussole maudite et Serment des noyés (Pirates des Caraïbes), Le Roi des noyés et Gardien du fanal (Seigneur des
 * Anneaux), Pistolets jumeaux et Duel au soleil couchant (Star Wars), Mains-de-Kraken et Cuirasse (Marvel).
 */
export const ART_PIRATES4: [string, string][] = [
    ['pi_lame_enduite', 'Coupe-jarret à la lame enduite : pirate maigre qui trempe sa dague dans une fiole verte fumante, sourire en coin, il souffle sur la lame.'],
    ['pi_serpent_recifs', 'Serpent de mer des récifs : serpent de mer rayé jaune et noir enroulé autour d’un récif de corail, crochets dégoulinants de venin, une chaloupe recule en arrière-plan.'],
    ['pi_apothicaire_tortuga', 'Apothicaire de Tortuga : vieille apothicaire borgne derrière un comptoir couvert de bocaux, elle tend une fiole verte avec un clin d’œil inquiétant.'],
    ['pi_s_flechette', 'Fléchette de sarbacane : pirate accroupie dans les cordages, un genou posé, qui souffle dans une sarbacane, la fléchette file vers un officier ennemi.'],
    ['pi_s_rhum_frelate', 'Rhum frelaté : tonneau marqué « RHUM — CADEAU » sur un quai, des soldats ennemis trinquent ; un pirate caché derrière une caisse se retient de rire.'],
    ['pi_cuisinier_empoisonneur', 'Cuisinier empoisonneur : cuisinier ventru qui sert une soupe verte bouillonnante à une file de soldats ennemis, toque de travers, sourire angélique.'],
    ['pi_s_grog_verdatre', 'Grog verdâtre : chope de grog qui fume vert sur une table de taverne, un gros bras ennemi tend la main vers elle, des pirates guettent derrière.'],
    ['pi_poisson_globe', 'Poisson-globe de cale : poisson-globe gonflé à bloc dans un seau d’eau de cale, piquants dressés, regard furieux.'],
    ['pi_s_citrons', 'Caisse de citrons : matelots édentés qui croquent des citrons à pleines dents autour d’une caisse éventrée, grimaces acides.'],
    ['pi_chirurgien_bord', 'Chirurgien de bord : chirurgien à jambe de bois, foulard noué sur la tête et tablier de cuir taché, scie dans une main, bouteille de rhum dans l’autre, un matelot terrifié allongé sur la table.'],
    ['pi_s_pansement_rhum', 'Pansement au rhum : pirate qui verse du rhum sur son bras blessé en serrant les dents, la bouteille déjà à moitié vide.'],
    ['pi_s_cuirasse', 'Cuirasse de fer du capitaine : cuirasse de fer rivetée rouge et or posée sur un mannequin dans une cabine, un hublot rond au milieu de la poitrine brille d’une lumière bleue.'],
    ['pi_garde_cuirasse', 'Garde du coffre cuirassé : pirate massif en cuirasse cabossée assis sur un coffre au trésor, bras croisés, une hallebarde posée à côté, regard méfiant.'],
    ['pi_mur_tonneaux', 'Mur de tonneaux : pile de tonneaux cerclés de fer empilés en barricade sur le pont, des balles plantées dedans, une tête de mort peinte sur celui du milieu.'],
    ['pi_matelot_ancre', 'Matelot à l’ancre : colosse tatoué qui porte une énorme ancre sur l’épaule et la plante sur le pont devant lui comme un bouclier.'],
    ['pi_tortue_flanc', 'Tortue de flanc : deux tortues de mer géantes attachées ensemble par des cordes comme un radeau, un pirate ébouriffé debout dessus qui garde l’équilibre.'],
    ['pi_s_serment_noyes', 'Serment des noyés : sous la pleine lune, l’équipage d’un navire devient squelette là où la lumière le touche ; au centre, le capitaine reste un pirate humain bien vivant (visage de chair, barbe, aucun os visible), il lève sa lanterne en criant le serment.'],
    ['pi_roi_noyes', 'Le Roi des noyés : roi spectral à couronne de corail brisée, à la tête d’une armée de marins fantômes verts qui sortent d’une grotte marine, regard implacable.'],
    ['pi_repecheur', 'Repêcheur de noyés : pêcheur maigre et voûté accroupi au bord de l’eau, yeux énormes, il tire un filet où pend un pirate trempé mais vivant.'],
    ['pi_aumonier_bord', 'Aumônier de bord : aumônier pirate en soutane rapiécée, chapelet de doublons autour du cou, il bénit un mousse allongé sur le pont.'],
    ['pi_loup_jambe_bois', 'Vieux loup de mer à la jambe de bois : vieux pirate à jambe de bois et barbe grise qui pose son tricorne sur le pont, sabre à la main, regard résigné et fier.'],
    ['pi_contremaitre_mousses', 'Contremaître des mousses : contremaître bourru avec un sifflet, deux mousses qui se cachent derrière ses jambes et passent la tête, il gronde.'],
    ['pi_artilleur_meche', 'Artilleur à la mèche courte : canonnier aux sourcils roussis qui regarde, horrifié, la mèche trop courte d’un baril qu’il tient dans les bras.'],
    ['pi_sirene_dernier_chant', 'Sirène au dernier chant : sirène blessée allongée sur un rocher, elle chante une dernière fois, deux marins ennemis s’effondrent de sommeil.'],
    ['pi_capitaine_tombe', 'Capitaine tombé au champ d’honneur : capitaine à genoux sur le pont, sabre planté devant lui, il lève le poing vers son équipage qui hurle de rage derrière.'],
    ['pi_s_berceuse_sirene', 'Berceuse de la sirène : sirène qui joue d’une harpe en coquillage sous la lune, un énorme guerrier ennemi s’endort debout, la tête qui tombe.'],
    ['pi_s_drapeau_plante', 'Drapeau planté : pirate qui plante un pavillon noir dans le sable d’une plage, le vent fait claquer le drapeau, il pose fièrement.'],
    ['pi_vigie_aube', 'Vigie de l’aube : jeune vigie en haut du mât au lever du soleil, elle bâille et s’étire, une longue-vue coincée sous le bras.'],
    ['pi_s_branle_bas', 'Branle-bas de combat ! : capitaine debout sur le bastingage, sabre levé vers le ciel, qui hurle ; l’équipage jaillit des écoutilles derrière lui.'],
    ['pi_gardien_fanal', 'Gardien du fanal : vieux gardien qui allume un grand fanal au sommet d’une falaise, au loin d’autres feux s’allument un à un sur les sommets de la côte.'],
    ['pi_tambour_abordage', 'Tambour de l’abordage : pirate qui frappe un grand tambour de guerre sur le pont, baguettes levées, cheveux au vent, l’équipage se met en rang.'],
    ['pi_mousse_galon', 'Mousse qui prend du galon : jeune mousse qui se regarde dans un miroir de cabine avec un tricorne trop grand, sabre de bois à la ceinture, air très sérieux.'],
    ['pi_gabier_tempetes', 'Gabier des tempêtes : gabière accrochée aux cordages en pleine tempête, pluie battante, elle rit en défiant l’orage, sabre entre les dents.'],
    ['pi_harponneur_baleine', 'Harponneur de baleine : harponneur barbu debout à la proue d’une chaloupe, harpon levé, il vise une queue de baleine géante qui sort de l’eau.'],
    ['pi_bombarde_pont', 'Bombarde de pont : énorme mortier de bronze sur le pont qui crache une gerbe de feu vers le ciel, deux pirates se bouchent les oreilles.'],
    ['pi_s_pistolets_jumeaux', 'Pistolets jumeaux : contrebandier en gilet, assis à une table de taverne enfumée, qui tire le premier sous la table avec un pistolet, un second pistolet levé, air nonchalant.'],
    ['pi_s_duel_couchant', 'Duel au soleil couchant : deux duellistes face à face sur une plage de sable, pistolets levés, deux soleils se couchent à l’horizon derrière eux.'],
    ['pi_corsaire_cape', 'Corsaire à la cape noire : corsaire masqué qui saute d’un mât à l’autre en se balançant à une corde, cape noire déployée, rapière à la main.'],
    ['pi_galion_couronne', 'Galion de la Couronne : galion massif aux voiles frappées d’une couronne d’or, flanc hérissé de canons, qui fend les vagues vers le spectateur.'],
    ['pi_s_boussole_maudite', 'Boussole maudite : boussole ouverte dans une main tatouée, l’aiguille refuse d’indiquer le nord et pointe vers un coffre au loin, lueur rouge, marins perplexes.'],
    ['pi_cartographe_monde', 'Cartographe du bout du monde : vieux cartographe penché sur une carte immense déroulée sur toute une table, plume à la main, la carte se termine par une chute d’eau dans le vide.'],
    ['pi_receleur_tortuga', 'Receleur de Tortuga : receleur rondouillard dans une arrière-boutique pleine de butin volé, il pèse des bijoux sur une balance, sourire mielleux.'],
    ['pi_baleine_blanche', 'La Baleine blanche : immense baleine blanche couverte de cicatrices et de harpons cassés, elle surgit sous des chaloupes ennemies qui volent en l’air.'],
    ['pi_mains_kraken', 'Capitaine Mains-de-Kraken : capitaine pirate au dos équipé de quatre longs bras mécaniques en cuivre terminés en pinces, il soulève un soldat ennemi du pont, rire dément.'],
];
