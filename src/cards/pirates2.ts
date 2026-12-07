// PIRATES — extension « 2 » (50 cartes à débloquer dans les packs). Même barème que src/cards/pirates.ts
// (créature de coût c ≈ 2c+1 points de stats, mots-clés et effets payés en points ; stats déjà finales ici).
// Thèmes : la taverne de Tortuga (rhum, bagarres, recrutement de moussaillons, buffs d'équipage), la chasse au
// trésor et les épaves (pioche, butin à la mort, coffres), la contrebande au clair de lune (dormeurs de Jour
// aux grosses stats, pillage de la main adverse, canonnades nocturnes) et les bêtes des mers apprivoisées
// (requins, pieuvre, tortue-île, sirènes qui endorment, et la Grand-Mère Kraken).

import { atk, builder } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';
import './pirates.ts'; // jetons (Moussaillon, Singe de bord) déclarés avant les cartes qui les invoquent

/** Noms anglais (ids complets) : enregistrés avant la construction des cartes (le builder les lit). */
export const NAMES_EN_PIRATES2: Record<string, string> = {
    pi_bourse_sauteuse: 'Hopping Purse',
    pi_bernard_ermite: 'Hermit Crab',
    pi_passeur_rhum: 'Rum Runner',
    pi_perroquet_bavard: 'Blabbermouth Parrot',
    pi_recrue_tortuga: 'Tortuga Recruit',
    pi_s_coup_bouteille: 'Bottle Smash',
    pi_s_sifflet_bosco: "Bosun's Whistle",
    pi_creuseur_ile: 'Island Digger',
    pi_barman_tortuga: 'Tortuga Barkeep',
    pi_bagarreur_taverne: 'Barroom Brawler',
    pi_canonnier_poche: 'Pocket Gunner',
    pi_requin_apprivoise: 'Tame Shark',
    pi_contrebandiere_minuit: 'Midnight Smuggler',
    pi_mousquetaire_borgne: 'One-Eyed Musketeer',
    pi_sirene_lagons: 'Lagoon Mermaid',
    pi_s_fouille_plage: 'Beach Dig',
    pi_s_pot_de_vin: 'Bribe',
    pi_plongeuse_epaves: 'Wreck Diver',
    pi_videur: 'Tavern Bouncer',
    pi_canonniere_minuit: 'Moonlight Gunner',
    pi_pieuvre_cales: 'Bilge Octopus',
    pi_chanteur_shanty: 'Shanty Singer',
    pi_taverniere: 'Burly Barmaid',
    pi_requin_marteau: 'Hammerhead Shark',
    pi_perle: 'Pearl, the Pickpocket Mermaid',
    pi_s_bagarre: 'Tavern Brawl',
    pi_s_requins_affames: 'Hungry Sharks',
    pi_s_tresor_enfoui: 'Buried Treasure',
    pi_tenancier: 'Tortuga Innkeeper',
    pi_murene: 'Reef Moray',
    pi_ecumeur_brumes: 'Fog Reaver',
    pi_perceur_coffres: 'Safecracker',
    pi_bombardier_baie: 'Bay Bombardier',
    pi_sirene_epaves: 'Shipwreck Siren',
    pi_jojo: 'Jojo, the Monkey Captain',
    pi_s_tournee_generale: 'Drinks on the House!',
    pi_s_boulets_rames: 'Chain Shot',
    pi_mama_rhum: 'Mama Rum, Queen of Tortuga',
    pi_tortue_ile: 'Island Turtle',
    pi_maitre_artificier: 'Master Pyrotechnist',
    pi_contrebandier_chef: 'Smuggler Boss',
    pi_baleinier: 'Whaler',
    pi_coffre_mort: "Dead Man's Chest",
    pi_s_maree_haute: 'High Tide',
    pi_grand_mere_kraken: 'Granny Kraken',
    pi_doublon: 'Captain Doubloon',
    pi_galion_contrebande: 'Smuggling Galleon',
    pi_taverne_flottante: 'Floating Tavern',
    pi_s_bordee_minuit: 'Midnight Broadside',
    pi_bartholome: 'Bartholomew Bigginhat, Terror of the Seas',
};
Object.assign(NAMES_EN, NAMES_EN_PIRATES2);

const { creature: c, spell: s, sid } = builder('pirates');
const P = 'pirate';
const mouss = (n = 1) => ({ t: 'summon' as const, id: sid('moussaillon'), n });

export const PIRATES2 = [
    // ----- 1 -----
    c('bourse_sauteuse', 'Bourse sauteuse', 1, 1, 1, { tags: ['objet'], onDeath: [{ t: 'draw', n: 1 }] }),
    c('bernard_ermite', "Bernard-l'ermite", 1, 0, 2, { tags: ['bete'], scaling: [atk(1, { c: 'front' })] }),
    c('passeur_rhum', 'Passeur de rhum', 1, 3, 3, { tags: [P], sleeps: 'day' }),
    // il répète à tue-tête tous les secrets de l'adversaire en mourant
    c('perroquet_bavard', 'Perroquet bavard', 1, 1, 1, {
        tags: ['bete', 'perroquet'],
        onDeath: [{ t: 'discardEnemy', n: 1 }],
    }),
    c('recrue_tortuga', 'Recrue de Tortuga', 1, 1, 1, {
        tags: [P, 'moussaillon'],
        scaling: [atk(1, { c: 'allyTag', tag: 'moussaillon' })],
    }),
    s('coup_bouteille', 'Coup de bouteille', 1, 'enemy', [
        { t: 'hitTarget', n: 1 },
        { t: 'weakenTarget', atk: 1 },
    ]),
    s('sifflet_bosco', 'Sifflet du bosco', 1, 'none', [mouss()]),

    // ----- 2 -----
    c('creuseur_ile', "Creuseur de l'île", 2, 2, 2, { tags: [P], onDeath: [{ t: 'draw', n: 1 }] }),
    c('barman_tortuga', 'Barman de Tortuga', 2, 1, 2, {
        tags: [P, 'cuisinier'],
        onPlay: [{ t: 'buffAdjacent', atk: 1, hp: 1 }],
    }),
    c('bagarreur_taverne', 'Bagarreur de taverne', 2, 3, 2, { tags: [P], scaling: [atk(1, { c: 'enemies' })] }),
    c('canonnier_poche', 'Canonnier de poche', 2, 1, 1, { tags: [P, 'canonnier'], onPlay: [{ t: 'hurtHeart', n: 1 }] }),
    c('requin_apprivoise', 'Requin apprivoisé', 2, 3, 2, { tags: ['bete'], kw: ['raid'] }),
    c('contrebandiere_minuit', 'Contrebandière de minuit', 2, 3, 3, {
        tags: [P],
        sleeps: 'day',
        onPlay: [{ t: 'discardEnemy', n: 1 }],
    }),
    c('mousquetaire_borgne', 'Mousquetaire borgne', 2, 2, 3, {
        tags: [P, 'mousquetaire'],
        scaling: [atk(1, { c: 'night' })],
    }),
    c('sirene_lagons', 'Sirène des lagons', 2, 2, 3, { tags: ['sirene'], onPlay: [{ t: 'sleepEnemy' }] }),
    s('fouille_plage', 'Fouille de la plage', 2, 'none', [{ t: 'draw', n: 1 }, mouss()]),
    // un sac de doublons glissé dans la poche : l'ennemi fait la sieste… et vend la mèche
    s('pot_de_vin', 'Pot-de-vin', 2, 'enemy', [{ t: 'sleepTarget' }, { t: 'draw', n: 1 }]),

    // ----- 3 -----
    c('plongeuse_epaves', "Plongeuse d'épaves", 3, 2, 2, {
        tags: [P],
        onPlay: [{ t: 'draw', n: 1 }],
        onDeath: [{ t: 'draw', n: 1 }],
    }),
    // le videur jette dehors le plus gros client de la taverne
    c('videur', 'Videur de la taverne', 3, 2, 3, { tags: [P], onPlay: [{ t: 'bounceEnemy' }] }),
    c('canonniere_minuit', 'Canonnière du clair de lune', 3, 5, 4, {
        tags: [P, 'canonnier'],
        sleeps: 'day',
        onPlay: [{ t: 'hitEnemy', n: 2 }],
    }),
    c('pieuvre_cales', 'Pieuvre des cales', 3, 2, 4, { tags: ['bete'], scaling: [atk(1, { c: 'adjAlly' })] }),
    c('chanteur_shanty', 'Chanteur de shanties', 3, 2, 4, { tags: [P], onPlay: [{ t: 'buffAllies', atk: 1, hp: 0 }] }),
    c('taverniere', 'Tavernière aux gros bras', 3, 3, 3, {
        tags: [P, 'cuisinier'],
        onPlay: [{ t: 'buffAdjacent', atk: 0, hp: 1 }],
    }),
    c('requin_marteau', 'Requin-marteau', 3, 4, 3, { tags: ['bete'], kw: ['raid'] }),
    c('perle', 'Perle, la sirène pickpocket', 3, 2, 3, {
        tags: ['sirene'],
        onPlay: [{ t: 'sleepEnemy' }, { t: 'discardEnemy', n: 1 }],
    }),
    s('bagarre', 'Bagarre de taverne', 3, 'none', [
        { t: 'hitAllEnemies', n: 1 },
        { t: 'buffAllies', atk: 1, hp: 0 },
    ]),
    s('requins_affames', 'Requins affamés', 3, 'enemy', [{ t: 'killTargetIfHpLE', n: 4 }]),
    s('tresor_enfoui', 'Trésor enfoui', 3, 'none', [
        { t: 'returnFromGrave', n: 1 },
        { t: 'draw', n: 1 },
    ]),

    // ----- 4 -----
    c('tenancier', 'Tenancier de Tortuga', 4, 3, 4, { tags: [P, 'cuisinier'], onPlay: [mouss(2)] }),
    c('murene', 'Murène des récifs', 4, 5, 4, { tags: ['bete'], kw: ['raid'], onPlay: [{ t: 'hitEnemy', n: 1 }] }),
    c('ecumeur_brumes', 'Écumeur des brumes', 4, 7, 7, { tags: [P], kw: ['raid'], sleeps: 'day' }),
    c('perceur_coffres', 'Perceur de coffres', 4, 3, 4, {
        tags: [P],
        onPlay: [
            { t: 'discardEnemy', n: 1 },
            { t: 'draw', n: 1 },
        ],
    }),
    c('bombardier_baie', 'Bombardier de la baie', 4, 3, 5, {
        tags: [P, 'canonnier'],
        scaling: [atk(1, { c: 'back' })],
        onPlay: [{ t: 'hitAllEnemies', n: 1 }],
    }),
    c('sirene_epaves', 'Sirène des épaves', 4, 3, 4, {
        tags: ['sirene'],
        onPlay: [{ t: 'sleepEnemy' }, { t: 'draw', n: 1 }],
    }),
    c('jojo', 'Jojo, le Singe-Capitaine', 4, 3, 3, {
        tags: ['bete', 'capitaine'],
        onPlay: [{ t: 'summon', id: sid('singe'), n: 2 }],
    }),
    s('tournee_generale', 'Tournée générale !', 4, 'none', [{ t: 'buffAllies', atk: 1, hp: 1 }, mouss()]),
    s('boulets_rames', 'Boulets ramés', 4, 'enemy', [
        { t: 'hitTarget', n: 3 },
        { t: 'weakenTarget', atk: 2 },
    ]),

    // ----- 5 -----
    c('mama_rhum', 'Mama Rhum, reine de Tortuga', 5, 4, 5, {
        tags: [P, 'cuisinier', 'capitaine'],
        onPlay: [{ t: 'buffAllies', atk: 1, hp: 1 }, mouss()],
    }),
    c('tortue_ile', 'Tortue-île', 5, 3, 8, { tags: ['bete'], onPlay: [{ t: 'draw', n: 1 }] }),
    c('maitre_artificier', 'Maître artificier', 5, 4, 4, {
        tags: [P, 'canonnier'],
        onPlay: [
            { t: 'hitAllEnemies', n: 1 },
            { t: 'hurtHeart', n: 1 },
        ],
    }),
    c('contrebandier_chef', 'Parrain de la contrebande', 5, 7, 7, {
        tags: [P],
        sleeps: 'day',
        onPlay: [{ t: 'discardEnemy', n: 2 }],
    }),
    c('baleinier', 'Baleinier', 5, 5, 5, { tags: [P], onPlay: [{ t: 'hitEnemy', n: 3 }] }),
    c('coffre_mort', 'Coffre du mort', 5, 3, 6, { tags: ['objet'], onDeath: [{ t: 'draw', n: 2 }] }),
    // la marée remonte et emporte toute la petite friture adverse
    s('maree_haute', 'Marée haute', 5, 'none', [
        { t: 'bounceAllEnemies', maxCost: 2 },
        { t: 'draw', n: 1 },
    ]),

    // ----- 6 -----
    c('grand_mere_kraken', 'Grand-Mère Kraken', 6, 6, 8, { tags: ['bete'], onPlay: [{ t: 'sleepAllEnemies' }] }),
    c('doublon', 'Capitaine Doublon', 6, 5, 6, {
        tags: [P, 'capitaine'],
        onPlay: [
            { t: 'draw', n: 2 },
            { t: 'discardEnemy', n: 1 },
        ],
    }),
    c('galion_contrebande', 'Galion de contrebande', 6, 10, 9, { tags: ['navire'], sleeps: 'day', onPlay: [mouss(2)] }),
    c('taverne_flottante', 'Taverne flottante', 6, 4, 7, {
        tags: ['navire', 'cuisinier'],
        onPlay: [{ t: 'buffAllies', atk: 1, hp: 1 }, mouss()],
    }),
    s('bordee_minuit', 'Bordée de minuit', 6, 'none', [
        { t: 'hitAllEnemies', n: 2 },
        { t: 'hurtHeart', n: 2 },
    ]),

    // ----- 7 -----
    c('bartholome', 'Bartholomé Grand-Chapeau, terreur des mers', 6, 5, 6, {
        tags: [P, 'capitaine'],
        kw: ['raid'],
        onPlay: [{ t: 'buffAllies', atk: 1, hp: 1 }, mouss()],
    }),
];

/** Raretés (les absentes sont classiques). */
export const RARITY_PIRATES2: Record<string, 'rare' | 'legendaire'> = {
    pi_contrebandiere_minuit: 'rare',
    pi_sirene_lagons: 'rare',
    pi_s_pot_de_vin: 'rare',
    pi_plongeuse_epaves: 'rare',
    pi_videur: 'rare',
    pi_canonniere_minuit: 'rare',
    pi_s_bagarre: 'rare',
    pi_perceur_coffres: 'rare',
    pi_bombardier_baie: 'rare',
    pi_s_tournee_generale: 'rare',
    pi_maitre_artificier: 'rare',
    pi_contrebandier_chef: 'rare',
    pi_s_maree_haute: 'rare',
    pi_galion_contrebande: 'rare',
    pi_s_bordee_minuit: 'rare',
    pi_perle: 'legendaire',
    pi_jojo: 'legendaire',
    pi_mama_rhum: 'legendaire',
    pi_grand_mere_kraken: 'legendaire',
    pi_doublon: 'legendaire',
    pi_bartholome: 'legendaire',
};

/** Légendaires au design pleine illustration (les cartes d'or en font aussi partie). */
export const FULL_ART_PIRATES2 = new Set<string>([
    'pi_mama_rhum',
    'pi_grand_mere_kraken',
    'pi_doublon',
    'pi_bartholome',
]);

/** Cartes d'or : illustration gravée dorée. */
export const FULL_GOLD_PIRATES2 = new Set<string>(['pi_doublon', 'pi_bartholome']);

/** Effets de Jour / Nuit à ajouter (voir src/cards/cycle.ts) : cartes sans effet de cycle propre. */
export const CYCLE_PIRATES2: Record<string, ['atk' | 'hp', number, 'day' | 'night']> = {
    pi_requin_apprivoise: ['atk', 1, 'night'], // chasse à la nuit tombée
    pi_sirene_lagons: ['atk', 1, 'night'], // chante au clair de lune
    pi_chanteur_shanty: ['hp', 1, 'night'], // la veillée lui donne de la voix
    pi_bombardier_baie: ['atk', 1, 'day'], // vise bien en plein jour
    pi_tortue_ile: ['hp', 1, 'day'], // se chauffe la carapace au soleil
    pi_baleinier: ['atk', -1, 'night'], // ne voit plus les baleines dans le noir
};

/** Description de l'illustration (style cartoon comique, voir art/prompts/cartes.mjs). */
export const ART_PIRATES2: [string, string][] = [
    [
        'pi_bourse_sauteuse',
        "Bourse sauteuse : petite bourse de cuir à grosses pattes de grenouille qui bondit sur le pont en semant des pièces d'or, un mousse plonge pour la rattraper.",
    ],
    [
        'pi_bernard_ermite',
        "Bernard-l'ermite : bernard-l'ermite qui a pris pour coquille une vieille théière cabossée, pinces levées et sourcils froncés, prêt à pincer le premier orteil qui passe.",
    ],
    [
        'pi_passeur_rhum',
        'Passeur de rhum : contrebandier pirate costaud qui ronfle en plein soleil dans une barque remplie de tonneaux de rhum, un chapeau de paille sur le visage, une mouette lui vole sa chaussette.',
    ],
    [
        'pi_perroquet_bavard',
        "Perroquet bavard : perroquet vert et jaune perché sur un tonneau, le bec grand ouvert, qui récite à tue-tête une carte à jouer qu'il lit par-dessus l'épaule d'un orc furieux.",
    ],
    [
        'pi_recrue_tortuga',
        "Recrue de Tortuga : jeune pirate au foulard trop grand qui signe le registre de l'équipage avec une plume, la langue entre les dents, deux moussaillons l'applaudissent derrière.",
    ],
    [
        'pi_s_coup_bouteille',
        "Coup de bouteille (sort) : bouteille de rhum qui vole en tournoyant et éclate sur le casque d'un orc, des étoiles et des oiseaux tournent autour de sa tête.",
    ],
    [
        'pi_s_sifflet_bosco',
        "Sifflet du bosco (sort) : énorme bosco qui souffle dans un petit sifflet d'argent, un moussaillon jaillit d'une écoutille comme un diable de sa boîte, serpillière à la main.",
    ],
    [
        'pi_creuseur_ile',
        "Creuseur de l'île : pirate maigre en sueur qui creuse un trou sous un palmier, une carte au trésor coincée entre les dents, il ne reste plus que son chapeau qui dépasse du trou.",
    ],
    [
        'pi_barman_tortuga',
        'Barman de Tortuga : barman pirate à moustache en guidon qui fait glisser deux chopes de rhum mousseuses le long du comptoir vers ses voisins, un perroquet essuie les verres.',
    ],
    [
        'pi_bagarreur_taverne',
        "Bagarreur de taverne : pirate trapu aux poings bandés qui retrousse ses manches au milieu d'une taverne en désordre, une chaise cassée sur l'épaule et un œil au beurre noir.",
    ],
    [
        'pi_canonnier_poche',
        "Canonnier de poche : tout petit canonnier pirate qui allume un canon minuscule posé dans sa main, le boulet de la taille d'une bille file droit vers un château lointain.",
    ],
    [
        'pi_requin_apprivoise',
        'Requin apprivoisé : requin bleu au collier clouté et au bandeau de pirate qui rapporte une rame dans sa gueule comme un chien, en remuant joyeusement la queue.',
    ],
    [
        'pi_contrebandiere_minuit',
        "Contrebandière de minuit : contrebandière pirate en cape sombre qui pousse une barque sous la lune, un doigt sur les lèvres, un sac rempli de cartes volées sur l'épaule.",
    ],
    [
        'pi_mousquetaire_borgne',
        "Mousquetaire borgne : mousquetaire pirate au bandeau sur l'œil qui vise avec le mauvais œil, son mousquet pointé de travers, une chouette le corrige du bout de l'aile.",
    ],
    [
        'pi_sirene_lagons',
        "Sirène des lagons : petite sirène à queue turquoise allongée sur un rocher d'un lagon, qui fredonne une berceuse, un orc s'endort debout avec son pouce dans la bouche.",
    ],
    [
        'pi_s_fouille_plage',
        "Fouille de la plage (sort) : carte au trésor plantée dans le sable avec une grande croix rouge, un moussaillon qui saute de joie à côté d'un coffre à moitié déterré, une pelle à la main.",
    ],
    [
        'pi_s_pot_de_vin',
        "Pot-de-vin (sort) : main gantée de pirate qui glisse un sac de doublons dans la poche d'un orc garde, l'orc pose sa hache et s'allonge pour faire la sieste avec un grand sourire.",
    ],
    [
        'pi_plongeuse_epaves',
        "Plongeuse d'épaves : plongeuse pirate en scaphandre de cuivre trop grand qui remonte d'une épave avec un coffret sous le bras, un poisson coincé dans son hublot.",
    ],
    [
        'pi_videur',
        "Videur de la taverne : énorme videur pirate tatoué, bras croisés, qui jette un troll par la porte de la taverne d'un seul coup de pied, un écriteau « complet » au-dessus de la porte.",
    ],
    [
        'pi_canonniere_minuit',
        'Canonnière du clair de lune : canonnière pirate en bonnet de nuit qui tire un canon sous la pleine lune, le boulet trace une traînée argentée, un hibou se bouche les oreilles.',
    ],
    [
        'pi_pieuvre_cales',
        "Pieuvre des cales : grosse pieuvre violette qui sort d'une cale et serre affectueusement trois pirates dans ses tentacules, l'un d'eux tient encore son gobelet de rhum.",
    ],
    [
        'pi_chanteur_shanty',
        "Chanteur de shanties : pirate barbu debout sur un tonneau qui chante à pleins poumons en tapant du pied, tout l'équipage derrière lui reprend le refrain bras dessus bras dessous.",
    ],
    [
        'pi_taverniere',
        'Tavernière aux gros bras : tavernière pirate musclée qui porte huit chopes de rhum dans chaque main, un orc qui a renversé sa bière se fait tout petit devant elle.',
    ],
    [
        'pi_requin_marteau',
        "Requin-marteau : requin-marteau en bandana rouge qui cloue des planches sur la coque d'un navire en tapant avec sa propre tête, des clous plein la bouche.",
    ],
    [
        'pi_perle',
        "Perle, la sirène pickpocket : sirène espiègle aux cheveux roses ornés de perles qui chante pour endormir un orc, tout en lui chipant les cartes de la poche d'un coup de queue.",
    ],
    [
        'pi_s_bagarre',
        "Bagarre de taverne (sort) : nuage de poussière d'où dépassent des poings, des chaises et des bottes au milieu d'une taverne, les pirates en sortent bien plus remontés que les orcs.",
    ],
    [
        'pi_s_requins_affames',
        'Requins affamés (sort) : trois requins avec des serviettes nouées autour du cou et des couverts à la main qui attendent sous une planche, un gobelin terrifié au bout.',
    ],
    [
        'pi_s_tresor_enfoui',
        "Trésor enfoui (sort) : pelle qui heurte un coffre dans le sable, le couvercle s'ouvre et un vieux pirate tout ensablé en sort en se frottant les yeux, des pièces plein la barbe.",
    ],
    [
        'pi_tenancier',
        'Tenancier de Tortuga : gros tenancier pirate à tablier taché qui ouvre grand la porte de sa taverne, deux moussaillons en sortent en courant avec des chopes à la main.',
    ],
    [
        'pi_murene',
        "Murène des récifs : longue murène verte aux dents pointues qui jaillit d'un trou dans le récif, un tricorne volé sur la tête, et mord le derrière d'un orc qui se baignait.",
    ],
    [
        'pi_ecumeur_brumes',
        'Écumeur des brumes : colosse pirate en manteau gris qui dort debout dans un épais brouillard, une lanterne à la main, seul son énorme nez rouge dépasse de la brume.',
    ],
    [
        'pi_perceur_coffres',
        'Perceur de coffres : pirate à lunettes rondes collé à un coffre-fort, un stéthoscope sur la serrure, qui en sort déjà une pile de cartes avec un sourire satisfait.',
    ],
    [
        'pi_bombardier_baie',
        "Bombardier de la baie : canonnier pirate perché sur une tour de guet de la baie qui fait pleuvoir des boulets sur une plage pleine d'ennemis, sa pipe fume autant que son canon.",
    ],
    [
        'pi_sirene_epaves',
        "Sirène des épaves : sirène aux cheveux pleins d'algues assise sur la proue d'une épave, qui chante une chanson triste, un crabe lui tend un mouchoir, un ennemi s'endort sur la plage.",
    ],
    [
        'pi_jojo',
        'Jojo, le Singe-Capitaine : singe en grand tricorne de capitaine et manteau rouge trop long qui donne des ordres avec une banane en guise de longue-vue, deux petits singes de bord lui obéissent au garde-à-vous.',
    ],
    [
        'pi_s_tournee_generale',
        'Tournée générale ! (sort) : tavernier qui fait rouler un énorme tonneau ouvert au milieu du pont, tous les pirates tendent leur chope en hurlant de joie, un moussaillon arrive en courant.',
    ],
    [
        'pi_s_boulets_rames',
        'Boulets ramés (sort) : deux boulets reliés par une chaîne qui tournoient dans les airs et ligotent un ogre comme un saucisson, son gourdin tombe au sol.',
    ],
    [
        'pi_mama_rhum',
        "Mama Rhum, reine de Tortuga : grosse reine pirate en robe à volants rouge et or, foulard à pois et grand chapeau à plumes, dans la moitié haute de l'image, debout sur le comptoir de sa taverne, une chope géante levée vers le ciel ; en bas, toute une salle pleine de pirates, de moussaillons et de perroquets trinque en chantant, des tonneaux et des lanternes partout, la mer et le port au crépuscule par les fenêtres.",
    ],
    [
        'pi_tortue_ile',
        "Tortue-île : tortue de mer géante avec un petit palmier et un hamac sur la carapace, des pirates y ont planté leur drapeau et y pique-niquent sans se douter que l'île nage.",
    ],
    [
        'pi_maitre_artificier',
        "Maître artificier : pirate aux sourcils roussis et au visage noirci qui allume une rangée de fusées multicolores, le feu d'artifice explose sur toute l'armée ennemie et sur un château au loin.",
    ],
    [
        'pi_contrebandier_chef',
        "Parrain de la contrebande : gros parrain pirate en fourrure, bagues à tous les doigts, qui somnole dans un fauteuil au fond d'une grotte remplie de tonneaux et de caisses volées.",
    ],
    [
        'pi_baleinier',
        "Baleinier : vieux baleinier pirate en ciré jaune qui lance un harpon géant depuis une barque, une baleine amusée lui souffle un jet d'eau en pleine figure.",
    ],
    [
        'pi_coffre_mort',
        "Coffre du mort : vieux coffre au trésor sur pattes de crabe, un crâne à tricorne posé sur le couvercle, qui crache des pièces d'or et des cartes en claquant des dents.",
    ],
    [
        'pi_s_maree_haute',
        'Marée haute (sort) : vague gigantesque qui déferle sur la plage et emporte une foule de petits gobelins sur des bouées, un pirate sirote son rhum, les pieds au sec sur un rocher.',
    ],
    [
        'pi_grand_mere_kraken',
        "Grand-Mère Kraken : kraken gigantesque et ridé en bonnet de dentelle et lunettes rondes, dans la moitié haute de l'image, qui émerge d'une mer calme au crépuscule et tricote avec quatre aiguilles tenues par ses tentacules ; en bas, toute une flotte ennemie est bordée dans des couvertures tricotées et ronfle à poings fermés, des pirates rament sur la pointe des pieds en chuchotant.",
    ],
    [
        'pi_doublon',
        "Capitaine Doublon : capitaine pirate élégant en manteau bleu brodé d'or et tricorne orné d'une énorme pièce d'or, dans la moitié haute de l'image, debout sur une montagne de trésors au fond d'une grotte illuminée, faisant pleuvoir des doublons et des cartes à jouer d'une main ; en bas, des coffres débordants, des moussaillons qui ramassent les pièces et un orc qui fouille ses poches vides, l'entrée de la grotte s'ouvre sur la mer au crépuscule.",
    ],
    [
        'pi_galion_contrebande',
        "Galion de contrebande : galion noir aux voiles rapiécées ancré dans une crique au clair de lune, des moussaillons font passer des tonneaux de main en main jusqu'à la plage, le navire ronfle avec sa figure de proue.",
    ],
    [
        'pi_taverne_flottante',
        'Taverne flottante : taverne de bois à enseigne de perroquet construite sur une coque de navire, avec cheminée fumante et linge qui sèche sur le mât, des pirates font la fête à toutes les fenêtres.',
    ],
    [
        'pi_s_bordee_minuit',
        'Bordée de minuit (sort) : navire pirate qui tire toutes ses bordées sous une lune géante, les boulets illuminent la nuit comme des étoiles filantes et tombent sur une forteresse ennemie.',
    ],
    [
        'pi_bartholome',
        "Bartholomé Grand-Chapeau, terreur des mers : capitaine pirate à la barbe noire tressée et au tricorne gigantesque orné de plumes, dans la moitié haute de l'image, debout à la proue d'un immense galion qui fend une vague géante, sabre levé vers un ciel de tempête au crépuscule ; en bas, l'équipage et des moussaillons se lancent à l'abordage sur des cordes, un perroquet hurle sur son chapeau, une flotte ennemie s'enfuit à l'horizon.",
    ],
];
