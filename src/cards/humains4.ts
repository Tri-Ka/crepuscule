// HUMAINS — extension « 4 » (47 cartes à débloquer dans les packs). Même barème que src/cards/humains.ts.
// Thèmes : diplomatie et justice du royaume (renvoi en main, saisie des cartes adverses), archers des
// créneaux et mages de garnison (tir à distance), remparts vivants, recrues qui s'aguerrissent au Jour,
// trêves et berceuses (sommeil), cavalerie de joute et grands personnages de la cour.

import { atk, builder, grow, hp } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';

/** Noms anglais (ids complets) : enregistrés avant la construction des cartes (le builder les lit). */
export const NAMES_EN_HUMAINS4: Record<string, string> = {
    h_cuistot: 'Barracks Cook',
    h_fronde: 'Slingshot Urchin',
    h_moinillon: 'Little Monk',
    h_mascotte: 'Regimental Goat',
    h_s_desarmement: 'Disarm',
    h_s_garde_a_vous: 'Attention!',
    h_percepteur: 'Tax Collector',
    h_sonneur_cor: 'Horn Blower',
    h_archere_creneaux: 'Battlement Archer',
    h_hallebardier: 'Halberdier',
    h_bibliothecaire: 'Battle Librarian',
    h_chevalier_insomniaque: 'Insomniac Knight',
    h_colombophile: 'Pigeon Keeper',
    h_bretteur: 'Swaggering Duelist',
    h_s_retraite: 'Sound the Retreat!',
    h_s_serment: 'Knightly Oath',
    h_diplomate: 'Diplomat',
    h_garde_corps: 'Bodyguard',
    h_chasseuse_primes: 'Bounty Hunter',
    h_archer_cheval: 'Horse Archer',
    h_astrologue: 'Court Astrologer',
    h_pretresse_aurore: 'Priestess of Dawn',
    h_porte_pavois: 'Pavise Bearer',
    h_bleu: 'Barracks Rookie',
    h_fou_roi: "The King's Jester",
    h_s_fortification: 'Fortification',
    h_s_salve: 'Rampart Volley',
    h_s_triage: 'Triage',
    h_lancier_joute: 'Jousting Lancer',
    h_mage_garnison: 'Garrison Mage',
    h_aumonier: 'Army Chaplain',
    h_bourreau: "The King's Executioner",
    h_maitre_archer: 'Master Archer',
    h_trebuchet: 'Trebuchet',
    h_grande_archere: 'Ysolde Hawkeye',
    h_s_releve: 'Changing of the Guard',
    h_s_treve: 'Truce of God',
    h_capitaine_cavalerie: 'Cavalry Captain',
    h_connetable: 'The Constable',
    h_grand_veneur: 'The Master of the Hunt',
    h_odon: 'Odo, Archmage of the Tower',
    h_aurore: 'Saint Aurora, the Golden Hand',
    h_s_ordre_bataille: 'Order of Battle',
    h_prieure: 'Prioress of Miracles',
    h_grand_juge: 'The High Judge',
    h_brunehilde: 'Brunhilda, the Banner-Bearer',
    h_theodric: 'Theodric, the Sun King',
};
Object.assign(NAMES_EN, NAMES_EN_HUMAINS4);

const { creature: c, spell: s, sid } = builder('humains');

export const HUMAINS4 = [
    // ----- 1 -----
    c('cuistot', 'Cuistot de caserne', 1, 1, 1, { tags: ['paysan'], onPlay: [{ t: 'buffAdjacent', atk: 0, hp: 1 }] }),
    c('fronde', 'Gamin à la fronde', 1, 1, 1, { tags: ['archer'], scaling: [atk(1, { c: 'day' })] }),
    c('moinillon', 'Moinillon', 1, 1, 1, { tags: ['clerc'], onDeath: [{ t: 'healHeart', n: 1 }] }),
    c('mascotte', 'Bouc du régiment', 1, 1, 1, { tags: ['bete'], onDeath: [{ t: 'buffAllies', atk: 0, hp: 1 }] }),
    s('desarmement', 'Désarmement', 1, 'enemy', [{ t: 'weakenTarget', atk: 2 }]),
    s('garde_a_vous', 'Garde-à-vous !', 1, 'ally', [
        { t: 'buffTarget', atk: 1, hp: 1 },
        { t: 'healTarget', n: 2 },
    ]),

    // ----- 2 -----
    // le percepteur saisit la dernière carte piochée par l'adversaire
    c('percepteur', 'Percepteur des tailles', 2, 1, 2, { tags: ['paysan'], onPlay: [{ t: 'discardEnemy', n: 1 }] }),
    c('sonneur_cor', 'Sonneur de cor', 2, 1, 2, { tags: ['soldat'], onPlay: [{ t: 'buffAllies', atk: 1, hp: 0 }] }),
    c('archere_creneaux', 'Archère des créneaux', 2, 1, 3, { tags: ['archer'], scaling: [atk(1, { c: 'back' })] }),
    c('hallebardier', 'Hallebardier', 2, 2, 2, { tags: ['soldat'], kw: ['rempart'] }),
    c('bibliothecaire', 'Bibliothécaire de combat', 2, 2, 1, {
        tags: ['mage'],
        weapon: 'contondant',
        onPlay: [{ t: 'hitEnemy', n: 2 }],
    }),
    c('chevalier_insomniaque', 'Chevalier insomniaque', 2, 4, 4, { tags: ['chevalier'], sleeps: 'day' }),
    c('colombophile', 'Colombophile', 2, 0, 2, { tags: ['paysan'], onPlay: [{ t: 'draw', n: 1 }] }),
    c('bretteur', 'Bretteur fanfaron', 2, 2, 1, { tags: ['soldat'], kw: ['raid'], onPlay: [{ t: 'hitEnemy', n: 1 }] }),
    // le héraut ordonne la retraite : la créature ciblée retourne dans la main de son propriétaire
    s('retraite', 'Sonnez la retraite !', 2, 'enemy', [{ t: 'bounceTarget' }]),
    s('serment', 'Serment de chevalerie', 2, 'ally', [{ t: 'armorTarget' }, { t: 'buffTarget', atk: 1, hp: 1 }]),

    // ----- 3 -----
    // le diplomate renvoie poliment chez lui le plus gros ennemi
    c('diplomate', 'Diplomate', 3, 2, 2, { tags: ['paysan'], onPlay: [{ t: 'bounceEnemy' }] }),
    c('garde_corps', 'Garde du corps', 3, 1, 3, { tags: ['soldat'], kw: ['rempart', 'armure'] }),
    c('chasseuse_primes', 'Chasseuse de primes', 3, 3, 2, { tags: ['archer'], onPlay: [{ t: 'hitEnemy', n: 2 }] }),
    c('archer_cheval', 'Archer à cheval', 3, 2, 3, { tags: ['archer'], kw: ['raid'] }),
    c('astrologue', 'Astrologue de la cour', 3, 2, 2, {
        tags: ['mage'],
        scaling: [atk(1, { c: 'night' })],
        onPlay: [{ t: 'sleepEnemy' }],
    }),
    c('pretresse_aurore', "Prêtresse de l'aurore", 3, 2, 2, {
        tags: ['clerc'],
        scaling: [hp(1, { c: 'day' })],
        onPlay: [{ t: 'healHeart', n: 1 }],
    }),
    c('porte_pavois', 'Porte-pavois', 3, 1, 5, { tags: ['soldat'], kw: ['rempart'] }),
    c('bleu', 'Bleu de la caserne', 3, 1, 2, { tags: ['soldat'], grow: [grow('atk', 1, 'day'), grow('hp', 1, 'day')] }),
    c('fou_roi', 'Le Fou du roi', 3, 2, 2, { tags: ['paysan'], onPlay: [{ t: 'sleepAllEnemies' }] }),
    s('fortification', 'Fortification', 3, 'none', [{ t: 'buffAllies', atk: 0, hp: 2 }]),
    s('salve', 'Salve des remparts', 3, 'enemy', [{ t: 'hitTarget', n: 4 }]),
    s('triage', 'Tri des blessés', 3, 'none', [
        { t: 'returnFromGrave', n: 1 },
        { t: 'healHeart', n: 2 },
    ]),

    // ----- 4 -----
    c('lancier_joute', 'Lancier de joute', 4, 3, 4, { tags: ['chevalier'], kw: ['raid', 'perforant'] }),
    c('mage_garnison', 'Mage de garnison', 4, 3, 3, {
        tags: ['mage'],
        scaling: [hp(-1, { c: 'front' })],
        onPlay: [{ t: 'hitAllEnemies', n: 1 }],
    }),
    c('aumonier', 'Aumônier des armées', 4, 2, 3, {
        tags: ['clerc'],
        onPlay: [{ t: 'summon', id: sid('esprit'), n: 1 }],
    }),
    c('bourreau', 'Bourreau du roi', 4, 4, 4, { tags: ['soldat'], scaling: [atk(1, { c: 'enemies' })] }),
    c('maitre_archer', 'Maître archer', 4, 3, 3, {
        tags: ['archer'],
        scaling: [atk(1, { c: 'back' })],
        onPlay: [{ t: 'hitEnemy', n: 2 }],
    }),
    c('trebuchet', 'Trébuchet', 4, 3, 4, { tags: ['archer'], kw: ['perforant'], scaling: [atk(1, { c: 'back' })] }),
    c('grande_archere', "Ysolde l'Œil-de-faucon", 4, 3, 3, {
        tags: ['archer'],
        onPlay: [
            { t: 'hitEnemy', n: 2 },
            { t: 'hitAllEnemies', n: 1 },
        ],
    }),
    s('releve', 'Relève de la garde', 4, 'none', [
        { t: 'summon', id: sid('recrue'), n: 2 },
        { t: 'draw', n: 1 },
    ]),
    s('treve', 'Trêve de Dieu', 4, 'none', [{ t: 'sleepAllEnemies' }, { t: 'healHeart', n: 2 }]),

    // ----- 5 -----
    c('capitaine_cavalerie', 'Capitaine de cavalerie', 5, 4, 4, {
        tags: ['chevalier'],
        kw: ['raid'],
        onPlay: [{ t: 'buffAdjacent', atk: 1, hp: 0 }],
    }),
    c('connetable', 'Le Connétable', 5, 4, 5, {
        tags: ['soldat'],
        kw: ['rempart'],
        onPlay: [{ t: 'buffAllies', atk: 1, hp: 0 }],
    }),
    c('grand_veneur', 'Le Grand Veneur', 5, 4, 3, {
        tags: ['soldat'],
        kw: ['raid'],
        onPlay: [{ t: 'summon', id: sid('chien'), n: 1 }],
    }),
    c('odon', 'Odon, archimage de la Tour', 5, 3, 4, {
        tags: ['mage'],
        onPlay: [{ t: 'hitAllEnemies', n: 1 }, { t: 'sleepAllEnemies' }],
    }),
    c('aurore', "Sainte Aurore, la Main d'or", 5, 3, 4, {
        tags: ['clerc'],
        onPlay: [
            { t: 'healHeart', n: 1 },
            { t: 'reviveFromGrave', n: 1 },
        ],
    }),
    s('ordre_bataille', 'Ordre de bataille', 5, 'none', [
        { t: 'summon', id: sid('recrue'), n: 2 },
        { t: 'buffAllies', atk: 1, hp: 1 },
    ]),

    // ----- 6 -----
    c('prieure', 'Prieure des miracles', 6, 4, 5, { tags: ['clerc'], onPlay: [{ t: 'reviveFromGrave', n: 1 }] }),
    // le Grand Juge expulse du tribunal toute la petite racaille adverse
    c('grand_juge', 'Le Grand Juge', 6, 3, 5, {
        tags: ['clerc'],
        kw: ['rempart'],
        onPlay: [{ t: 'bounceAllEnemies', maxCost: 2 }],
    }),
    c('brunehilde', 'Brunehilde, la Porte-Bannière', 6, 5, 5, {
        tags: ['chevalier'],
        kw: ['rempart'],
        onPlay: [{ t: 'buffAllies', atk: 1, hp: 1 }],
    }),
    c('theodric', 'Théodric, le Roi-Soleil', 6, 5, 5, {
        tags: ['roi'],
        kw: ['armure'],
        grow: [grow('atk', 1, 'day'), grow('hp', 1, 'day')],
    }),
];

/** Raretés (les absentes sont classiques). */
export const RARITY_HUMAINS4: Record<string, 'rare' | 'legendaire'> = {
    h_mascotte: 'rare',
    h_percepteur: 'rare',
    h_sonneur_cor: 'rare',
    h_bretteur: 'rare',
    h_s_serment: 'rare',
    h_diplomate: 'rare',
    h_garde_corps: 'rare',
    h_chasseuse_primes: 'rare',
    h_astrologue: 'rare',
    h_s_triage: 'rare',
    h_maitre_archer: 'rare',
    h_trebuchet: 'rare',
    h_s_treve: 'rare',
    h_capitaine_cavalerie: 'rare',
    h_s_ordre_bataille: 'rare',
    h_prieure: 'rare',
    h_fou_roi: 'legendaire',
    h_grande_archere: 'legendaire',
    h_connetable: 'legendaire',
    h_grand_veneur: 'legendaire',
    h_grand_juge: 'legendaire',
    h_odon: 'legendaire',
    h_brunehilde: 'legendaire',
    h_aurore: 'legendaire',
    h_theodric: 'legendaire',
};

/** Légendaires au design pleine illustration (les cartes d'or en font aussi partie). */
export const FULL_ART_HUMAINS4 = new Set<string>(['h_odon', 'h_brunehilde', 'h_aurore', 'h_theodric']);

/** Cartes d'or : illustration gravée dorée. */
export const FULL_GOLD_HUMAINS4 = new Set<string>(['h_aurore', 'h_theodric']);

/** Effets de Jour / Nuit à ajouter (voir src/cards/cycle.ts) : cartes sans effet de cycle propre. */
export const CYCLE_HUMAINS4: Record<string, ['atk' | 'hp', number, 'day' | 'night']> = {
    h_colombophile: ['atk', 1, 'day'], // les pigeons ne volent pas dans le noir
    h_sonneur_cor: ['hp', 1, 'day'],
    h_bibliothecaire: ['atk', 1, 'night'], // lit à la chandelle, tape plus fort la nuit
    h_chevalier_insomniaque: ['atk', 1, 'night'], // enfin réveillé
    h_capitaine_cavalerie: ['atk', -1, 'night'], // les chevaux trébuchent dans le noir
};

/** Description de l'illustration (style cartoon comique, voir art/prompts/cartes.mjs). */
export const ART_HUMAINS4: [string, string][] = [
    [
        'h_cuistot',
        "Cuistot de caserne : gros cuistot humain en tablier taché et toque de travers qui verse une louche de soupe fumante dans les casques tendus de deux petits soldats, une carotte coincée derrière l'oreille.",
    ],
    [
        'h_fronde',
        "Gamin à la fronde : gamin des rues humain en culottes rapiécées, langue tirée, qui vise au lance-pierre depuis un tonneau, un caillou qui file vers un casque d'orc.",
    ],
    [
        'h_moinillon',
        "Moinillon : tout petit moine humain tonsuré dans une bure trop grande qui traîne par terre, mains jointes, qui prie si fort qu'il en devient tout rouge.",
    ],
    [
        'h_mascotte',
        "Bouc du régiment : bouc mascotte de l'armée humaine avec un petit casque à plumet et une médaille au cou, qui mâchonne le drapeau bleu nuit et or du régiment.",
    ],
    [
        'h_s_desarmement',
        "Désarmement (sort) : épée d'un orc qui s'envole en tournoyant d'un coup de rapière bien placé, l'orc regarde ses mains vides, bouche bée.",
    ],
    [
        'h_s_garde_a_vous',
        "Garde-à-vous ! (sort) : petit soldat humain qui se redresse d'un coup, raide comme un piquet, les yeux exorbités, un pansement sur le front et une étoile dorée qui brille sur son plastron.",
    ],
    [
        'h_percepteur',
        "Percepteur des tailles : percepteur humain maigre en chapeau noir et lunettes pincées sur le nez, qui arrache une carte des mains d'un orc en larmes et la range dans un gros coffre.",
    ],
    [
        'h_sonneur_cor',
        'Sonneur de cor : soldat humain aux joues gonflées comme des ballons qui souffle dans un immense cor de guerre, les plumets des casques voisins se dressent tous droits.',
    ],
    [
        'h_archere_creneaux',
        "Archère des créneaux : archère humaine accroupie entre deux créneaux de pierre, un œil fermé, qui décoche une flèche par la meurtrière, un pigeon effrayé s'envole.",
    ],
    [
        'h_hallebardier',
        "Hallebardier : hallebardier humain moustachu planté devant une porte, hallebarde géante en travers du passage, avec un panneau « défense d'entrer ».",
    ],
    [
        'h_bibliothecaire',
        "Bibliothécaire de combat : bibliothécaire humaine en chignon et lunettes, robe bleue de mage, qui lance un énorme grimoire volant qui fait « chut ! » sur la tête d'un ennemi.",
    ],
    [
        'h_chevalier_insomniaque',
        'Chevalier insomniaque : chevalier humain aux énormes cernes sous la visière levée, une tasse fumante à la main, assis droit sous la lune pendant que tout le campement ronfle.',
    ],
    [
        'h_colombophile',
        "Colombophile : vieux colombophile humain couvert de pigeons sur les bras, les épaules et la tête, qui lit un petit message déroulé, un pigeon lui picore l'oreille.",
    ],
    [
        'h_bretteur',
        "Bretteur fanfaron : bretteur humain à grand chapeau à plume qui fait des moulinets de rapière en bombant le torse, une mèche parfaite, un clin d'œil au spectateur.",
    ],
    [
        'h_s_retraite',
        'Sonnez la retraite ! (sort) : héraut humain qui souffle dans une trompette dorée, un ogre penaud fait demi-tour et rentre chez lui les mains dans les poches.',
    ],
    [
        'h_s_serment',
        "Serment de chevalerie (sort) : jeune chevalier humain agenouillé, main sur le cœur, qu'un vieux roi adoube d'un coup d'épée sur l'épaule, une armure brillante se referme sur lui.",
    ],
    [
        'h_diplomate',
        "Diplomate : diplomate humain en perruque poudrée et habit bleu brodé d'or qui tend poliment un parchemin à un troll et lui montre la sortie avec un sourire forcé.",
    ],
    [
        'h_garde_corps',
        "Garde du corps : garde du corps humain massif en armure d'acier, bras croisés, qui se jette devant une flèche avec son bouclier, ses lunettes noires glissent du nez.",
    ],
    [
        'h_chasseuse_primes',
        "Chasseuse de primes : chasseuse de primes humaine en cape de cuir, arbalète à l'épaule, qui brandit une affiche « RECHERCHÉ » avec la tête d'un orc grimaçant.",
    ],
    [
        'h_archer_cheval',
        "Archer à cheval : archer humain au galop sur un petit cheval au regard affolé, qui tire une flèche en arrière par-dessus son épaule, chapeau qui s'envole.",
    ],
    [
        'h_astrologue',
        "Astrologue de la cour : astrologue humain à chapeau pointu étoilé qui regarde dans une longue lunette, des étoiles bleues tombent sur un ennemi qui s'endort en ronflant.",
    ],
    [
        'h_pretresse_aurore',
        "Prêtresse de l'aurore : prêtresse humaine en robe blanche et or qui lève une lanterne-soleil au lever du jour, un coq perché sur sa tête chante à tue-tête.",
    ],
    [
        'h_porte_pavois',
        'Porte-pavois : petit soldat humain presque entièrement caché derrière un immense bouclier pavois peint aux couleurs du royaume, seules ses bottes dépassent, des flèches plantées partout.',
    ],
    [
        'h_bleu',
        "Bleu de la caserne : jeune recrue humaine tout maigrichonne au soleil du matin qui soulève une épée trop lourde, ses muscles gonflent à vue d'œil, casque tombé sur les yeux.",
    ],
    [
        'h_fou_roi',
        "Le Fou du roi : bouffon humain en costume losangé bleu nuit et or, bonnet à grelots, qui jongle avec des torches et fait une grimace si drôle que toute l'armée ennemie s'écroule de sommeil en riant.",
    ],
    [
        'h_s_fortification',
        'Fortification (sort) : maçons humains qui bâtissent à toute vitesse un rempart de pierre autour de soldats étonnés, une truelle vole dans les airs.',
    ],
    [
        'h_s_salve',
        "Salve des remparts (sort) : rangée d'archers humains sur un rempart qui tirent tous ensemble, une pluie de flèches transforme un ogre en pelote d'épingles.",
    ],
    [
        'h_s_triage',
        "Tri des blessés (sort) : clerc humaine affairée sous une tente d'infirmerie qui distribue des étiquettes « à soigner » à des soldats couverts de bandages qui font la queue.",
    ],
    [
        'h_lancier_joute',
        'Lancier de joute : chevalier humain en armure de tournoi bleu et or, lance géante baissée, qui charge sur un destrier caparaçonné, la lance trop longue renverse un panneau.',
    ],
    [
        'h_mage_garnison',
        "Mage de garnison : mage humain en robe militaire bleue qui fait pleuvoir des étincelles depuis le haut d'une tour de guet, son chapeau a pris feu.",
    ],
    [
        'h_aumonier',
        'Aumônier des armées : aumônier humain à barbe blanche, casque de soldat sur la tonsure, qui bénit le champ de bataille, un petit esprit lumineux en armure sort de son encensoir.',
    ],
    [
        'h_bourreau',
        'Bourreau du roi : bourreau humain baraqué en cagoule noire qui aiguise une hache énorme sur une meule, il fredonne joyeusement, des petits cœurs dessinés sur sa cagoule.',
    ],
    [
        'h_maitre_archer',
        "Maître archer : vieil archer humain à longue barbe tressée qui fend une flèche plantée en plein cœur d'une cible, sans même regarder, en buvant son thé.",
    ],
    [
        'h_trebuchet',
        'Trébuchet : énorme trébuchet de bois aux couleurs du royaume, deux petits soldats humains suspendus au contrepoids, qui lance une vache affolée par-dessus les remparts.',
    ],
    [
        'h_grande_archere',
        "Ysolde l'Œil-de-faucon : archère humaine légendaire en cape bleu nuit, un faucon sur l'épaule, qui tire trois flèches en même temps d'un arc doré, une mèche lui barre l'œil.",
    ],
    [
        'h_s_releve',
        'Relève de la garde (sort) : deux petites recrues humaines toutes fraîches qui arrivent au pas devant une guérite, le vieux garde endormi tombe de sa chaise.',
    ],
    [
        'h_s_treve',
        "Trêve de Dieu (sort) : grande cloche d'église qui sonne au-dessus du champ de bataille, orcs et soldats humains posent les armes et piquent du nez autour d'un feu de camp.",
    ],
    [
        'h_capitaine_cavalerie',
        'Capitaine de cavalerie : capitaine humain à grande moustache cirée qui charge sabre au clair sur un cheval cabré, deux cavaliers derrière lui crient en chœur.',
    ],
    [
        'h_connetable',
        "Le Connétable : vieux connétable humain en armure d'acier et cape d'or, bâton de commandement levé, qui hurle un ordre si fort que les drapeaux claquent derrière lui.",
    ],
    [
        'h_grand_veneur',
        "Le Grand Veneur : grand veneur humain en habit de chasse bleu et or qui souffle dans un cor, un chien de guerre bondit devant lui, tiré par sa laisse qui l'emporte presque.",
    ],
    [
        'h_odon',
        "Odon, archimage de la Tour : vieil archimage humain à barbe immense en robe bleu nuit constellée d'étoiles d'or, dans la moitié haute de l'image, debout au sommet d'une haute tour de pierre, bras levés vers un ciel d'orage ; d'en haut tombent des éclairs et des étoiles, et en bas, dans la plaine, toute une armée d'orcs s'endort sur place en ronflant, casques de travers.",
    ],
    [
        'h_aurore',
        "Sainte Aurore, la Main d'or : sainte humaine en longue robe et voile, grand halo derrière la tête, debout, une main levée paume ouverte d'où rayonne la lumière, l'autre tendue vers le bas comme pour relever quelqu'un, sourire doux et serein.",
    ],
    [
        'h_s_ordre_bataille',
        'Ordre de bataille (sort) : général humain qui déplace des figurines sur une grande carte de campagne, et sur le champ de bataille les vrais soldats suivent ses mouvements, deux recrues courent rejoindre les rangs.',
    ],
    [
        'h_prieure',
        'Prieure des miracles : prieure humaine austère en robe blanche et bleue qui frappe le sol de sa crosse dorée, un soldat tombé se relève de sa tombe en se grattant la tête.',
    ],
    [
        'h_grand_juge',
        'Le Grand Juge : grand juge humain en robe rouge et perruque frisée immense qui frappe son marteau sur un pupitre, une nuée de petits gobelins est expulsée du tribunal par la fenêtre.',
    ],
    [
        'h_brunehilde',
        "Brunehilde, la Porte-Bannière : guerrière humaine en armure d'acier et or, tresses blondes au vent, dans la moitié haute de l'image, debout sur un éperon rocheux, plantant un immense étendard bleu nuit frappé d'un soleil d'or ; en contrebas, sous un ciel de crépuscule, toute une armée de chevaliers et de soldats lève les épées en l'acclamant, les bannières flottent sur un château au loin.",
    ],
    [
        'h_theodric',
        'Théodric, le Roi-Soleil : roi humain majestueux en armure de plates, couronne rayonnante en forme de soleil, longue cape, debout de face, une épée tenue pointe en bas devant lui à deux mains, menton levé, regard fier.',
    ],
];
