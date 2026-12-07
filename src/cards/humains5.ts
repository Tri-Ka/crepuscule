// HUMAINS — extension « 5 » (50 cartes à débloquer dans les packs). Même barème que src/cards/humains.ts.
// Thèmes : la grande foire du royaume (bateleurs, charlatans et coupe-bourses : sommeil, défausse, pioche, paysans
// qui se soutiennent), le guet de nuit (veilleurs qui dorment le Jour, frappent et grandissent la Nuit), le chantier
// de la cathédrale (maçons, échafaudages, remparts et gargouilles) et les pèlerins hospitaliers (soins, reliques).

import { atk, builder, grow, hp } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';

/** Noms anglais (ids complets) : enregistrés avant la construction des cartes (le builder les lit). */
export const NAMES_EN_HUMAINS5: Record<string, string> = {
    h_bateleur: 'Fairground Tumbler',
    h_ramoneur: 'Little Chimney Sweep',
    h_coupe_bourse: 'Cutpurse',
    h_apprenti_macon: "Mason's Apprentice",
    h_s_croc_en_jambe: 'Trip Up',
    h_s_tocsin: 'Alarm Bell',
    h_cracheur_feu: 'Fire-Breather',
    h_avaleur_sabres: 'Sword Swallower',
    h_allumeur: 'Streetlamp Lighter',
    h_guet: 'Watchman on Duty',
    h_tailleur_pierre: 'Stonecutter',
    h_porteur_reliques: 'Relic Bearer',
    h_chien_guet: 'Watch Hound',
    h_diseuse: 'Fortune Teller',
    h_s_elixir: "Quack's Elixir",
    h_s_ronde: 'Night Patrol',
    h_hercule: 'Fairground Strongman',
    h_jongleur: 'Knife Juggler',
    h_champion_tir: 'Archery Contest Champion',
    h_sergent_guet: 'Watch Sergeant',
    h_charpentier: 'Scaffold Carpenter',
    h_verrier: 'Master Glazier',
    h_frere_hospitalier: 'Hospitaller Brother',
    h_ours_danseur: 'Dancing Bear',
    h_architecte: 'Cathedral Architect',
    h_s_mat_cocagne: 'Greasy Pole',
    h_s_echafaudages: 'Scaffolding',
    h_s_pilori: 'The Pillory',
    h_capitaine_guet: 'Captain of the Watch',
    h_maitre_oeuvre: 'Master Builder',
    h_gargouille: 'Cathedral Gargoyle',
    h_marchande: 'Market Greengrocer',
    h_arbaletriere_guet: 'Watch Crossbowwoman',
    h_sonneur_bourdon: 'Great Bell Ringer',
    h_pelerine: 'Weary Pilgrim',
    h_s_foire: 'Fair Day',
    h_s_benediction: "Pilgrims' Blessing",
    h_pancrace: 'Master Pancrace, the Charlatan',
    h_chevalier_guet: 'Knight of the Watch',
    h_belier: 'Battering Ram Crew',
    h_dompteuse: 'Menagerie Tamer',
    h_eveque: 'Builder Bishop',
    h_s_procession: 'Grand Procession',
    h_anselme: 'Anselm, Builder of Cathedrals',
    h_margot: 'Margot, Queen of the Fair',
    h_gaspard: 'Gaspard, the Midnight Watch',
    h_clemence: 'Mother Clemence, the Hospitaller',
    h_s_jubile: 'Great Jubilee',
    h_tour_siege: 'Siege Tower',
    h_grand_prevot: 'The Grand Provost',
};
Object.assign(NAMES_EN, NAMES_EN_HUMAINS5);

const { creature: c, spell: s, sid } = builder('humains');

export const HUMAINS5 = [
    // ----- 1 -----
    c('bateleur', 'Bateleur de foire', 1, 1, 1, { tags: ['paysan'], onPlay: [{ t: 'sleepEnemy' }] }),
    c('ramoneur', 'Petit ramoneur', 1, 1, 1, { tags: ['paysan'], grow: [grow('atk', 1, 'night')] }),
    // le coupe-bourse chipe une carte dans la main adverse
    c('coupe_bourse', 'Coupe-bourse', 1, 1, 1, { tags: ['paysan'], onPlay: [{ t: 'discardEnemy', n: 1 }] }),
    c('apprenti_macon', 'Apprenti maçon', 1, 0, 3, { tags: ['paysan'], kw: ['rempart'] }),
    s('croc_en_jambe', 'Croc-en-jambe', 1, 'enemy', [
        { t: 'hitTarget', n: 1 },
        { t: 'weakenTarget', atk: 2 },
    ]),
    s('tocsin', 'Tocsin', 1, 'none', [
        { t: 'buffAllies', atk: 0, hp: 1 },
        { t: 'healHeart', n: 1 },
    ]),

    // ----- 2 -----
    c('cracheur_feu', 'Souffleur de flammes', 2, 1, 3, {
        tags: ['mage'],
        scaling: [atk(1, { c: 'night' })],
        onPlay: [{ t: 'hitEnemy', n: 1 }],
    }),
    c('avaleur_sabres', 'Avaleur de sabres', 2, 2, 3, { tags: ['paysan'], kw: ['perforant'] }),
    c('allumeur', 'Allumeur de réverbères', 2, 1, 3, {
        tags: ['paysan'],
        onPlay: [{ t: 'buffAdjacent', atk: 0, hp: 1 }],
    }),
    // l'homme du guet veille toute la nuit… et ronfle toute la journée
    c('guet', 'Homme du guet', 2, 3, 4, { tags: ['soldat'], kw: ['rempart'], sleeps: 'day' }),
    c('tailleur_pierre', 'Tailleur de pierre', 2, 2, 3, {
        tags: ['paysan'],
        scaling: [atk(1, { c: 'adjTag', tag: 'paysan' })],
    }),
    c('porteur_reliques', 'Porteur de reliques', 2, 1, 3, {
        tags: ['clerc'],
        onDeath: [{ t: 'returnFromGrave', n: 1 }],
    }),
    c('chien_guet', 'Chien du guet', 2, 2, 1, { tags: ['bete'], kw: ['raid'], scaling: [atk(1, { c: 'night' })] }),
    c('diseuse', 'Diseuse de bonne aventure', 2, 1, 1, {
        tags: ['paysan'],
        onPlay: [{ t: 'draw', n: 1 }, { t: 'sleepEnemy' }],
    }),
    s('elixir', 'Élixir du charlatan', 2, 'ally', [{ t: 'buffTarget', atk: 2, hp: 2 }]),
    s('ronde', 'Ronde de nuit', 2, 'none', [
        { t: 'summon', id: sid('recrue'), n: 1 },
        { t: 'draw', n: 1 },
    ]),

    // ----- 3 -----
    c('hercule', 'Hercule de foire', 3, 3, 3, { tags: ['paysan'], scaling: [atk(1, { c: 'adjTag', tag: 'paysan' })] }),
    c('jongleur', 'Jongleur de couteaux', 3, 2, 3, { tags: ['archer'], onPlay: [{ t: 'hitAllEnemies', n: 1 }] }),
    c('champion_tir', 'Champion du concours de tir', 3, 2, 3, {
        tags: ['archer'],
        scaling: [atk(1, { c: 'back' })],
        onPlay: [{ t: 'hitEnemy', n: 1 }],
    }),
    c('sergent_guet', 'Sergent du guet', 3, 1, 2, {
        tags: ['soldat'],
        onPlay: [{ t: 'summon', id: sid('chien'), n: 1 }],
    }),
    c('charpentier', "Charpentier d'échafaudage", 3, 2, 2, {
        tags: ['paysan'],
        onPlay: [{ t: 'buffAdjacent', atk: 0, hp: 2 }],
    }),
    // ses vitraux éblouissent la plus grosse brute d'en face
    c('verrier', 'Maître verrier', 3, 3, 3, { tags: ['clerc'], onPlay: [{ t: 'sleepEnemy' }] }),
    c('frere_hospitalier', 'Frère hospitalier', 3, 1, 3, {
        tags: ['clerc'],
        kw: ['rempart'],
        onDeath: [{ t: 'healHeart', n: 1 }],
    }),
    c('ours_danseur', 'Ours danseur', 3, 6, 5, { tags: ['bete'], sleeps: 'night' }),
    c('architecte', 'Architecte de la cathédrale', 3, 1, 3, {
        tags: ['paysan'],
        kw: ['rempart'],
        onPlay: [{ t: 'draw', n: 1 }],
    }),
    s('mat_cocagne', 'Mât de cocagne', 3, 'ally', [
        { t: 'buffTarget', atk: 2, hp: 2 },
        { t: 'draw', n: 1 },
    ]),
    s('echafaudages', 'Échafaudages', 3, 'none', [
        { t: 'summon', id: sid('recrue'), n: 2 },
        { t: 'buffAllies', atk: 0, hp: 1 },
    ]),
    s('pilori', 'Le Pilori', 3, 'enemy', [
        { t: 'hitTarget', n: 3 },
        { t: 'weakenTarget', atk: 2 },
    ]),

    // ----- 4 -----
    c('capitaine_guet', 'Capitaine du guet', 4, 3, 4, {
        tags: ['soldat'],
        scaling: [atk(1, { c: 'night' })],
        onPlay: [{ t: 'sleepEnemy' }],
    }),
    c('maitre_oeuvre', "Maître d'œuvre", 4, 2, 4, {
        tags: ['paysan'],
        kw: ['rempart'],
        onPlay: [{ t: 'buffAllies', atk: 0, hp: 1 }],
    }),
    // statue de pierre le Jour, elle se réveille la Nuit
    c('gargouille', 'Gargouille de la cathédrale', 4, 3, 6, {
        tags: ['esprit'],
        kw: ['rempart', 'armure'],
        sleeps: 'day',
    }),
    c('marchande', 'Marchande de quatre-saisons', 4, 2, 4, {
        tags: ['paysan'],
        onPlay: [
            { t: 'healHeart', n: 1 },
            { t: 'buffAdjacent', atk: 0, hp: 1 },
        ],
    }),
    c('arbaletriere_guet', 'Arbalétrière du guet', 4, 3, 4, {
        tags: ['archer'],
        kw: ['perforant'],
        scaling: [atk(1, { c: 'night' })],
    }),
    c('sonneur_bourdon', 'Sonneur de bourdon', 4, 2, 3, { tags: ['clerc'], onPlay: [{ t: 'sleepAllEnemies' }] }),
    c('pelerine', 'Pèlerine fourbue', 4, 3, 4, { tags: ['clerc'], onPlay: [{ t: 'healHeart', n: 1 }] }),
    s('foire', 'Jour de foire', 4, 'none', [
        { t: 'draw', n: 2 },
        { t: 'healHeart', n: 1 },
    ]),
    s('benediction', 'Bénédiction des pèlerins', 4, 'none', [
        { t: 'buffAllies', atk: 1, hp: 1 },
        { t: 'healHeart', n: 1 },
    ]),

    // ----- 5 -----
    // le charlatan rachète une carte à l'adversaire… contre une fiole d'eau colorée
    c('pancrace', 'Maître Pancrace, le Charlatan', 5, 3, 4, {
        tags: ['paysan'],
        onPlay: [
            { t: 'discardEnemy', n: 1 },
            { t: 'draw', n: 1 },
        ],
    }),
    c('chevalier_guet', 'Chevalier du guet', 5, 4, 5, {
        tags: ['chevalier'],
        kw: ['armure'],
        scaling: [atk(1, { c: 'night' })],
    }),
    c('belier', 'Équipe du bélier', 5, 5, 6, { tags: ['soldat'], kw: ['perforant'] }),
    c('dompteuse', 'Dompteuse de la ménagerie', 5, 3, 5, {
        tags: ['paysan'],
        onPlay: [{ t: 'summon', id: sid('chien'), n: 1 }],
    }),
    c('eveque', 'Évêque bâtisseur', 5, 3, 5, { tags: ['clerc'], onPlay: [{ t: 'buffAllies', atk: 0, hp: 2 }] }),
    s('procession', 'Grande procession', 5, 'none', [
        { t: 'summon', id: sid('esprit'), n: 1 },
        { t: 'buffAllies', atk: 0, hp: 1 },
        { t: 'healHeart', n: 1 },
    ]),

    // ----- 6 -----
    c('anselme', 'Anselme, bâtisseur de cathédrales', 6, 5, 6, {
        tags: ['paysan'],
        kw: ['rempart'],
        onPlay: [{ t: 'buffAllies', atk: 0, hp: 1 }],
    }),
    c('margot', 'Margot, reine de la foire', 6, 3, 5, {
        tags: ['paysan'],
        onPlay: [{ t: 'sleepAllEnemies' }, { t: 'draw', n: 1 }],
    }),
    // le guet de minuit ronfle tout le Jour, mais chaque Nuit le rend plus redoutable
    c('gaspard', 'Gaspard, le Guet-de-minuit', 6, 7, 7, {
        tags: ['soldat'],
        sleeps: 'day',
        grow: [grow('atk', 1, 'night'), grow('hp', 1, 'night')],
    }),
    c('clemence', "Mère Clémence, l'Hospitalière", 6, 3, 4, {
        tags: ['clerc'],
        onPlay: [
            { t: 'returnFromGrave', n: 2 },
            { t: 'healHeart', n: 1 },
        ],
    }),
    s('jubile', 'Grand Jubilé', 6, 'none', [
        { t: 'summon', id: sid('recrue'), n: 2 },
        { t: 'buffAllies', atk: 1, hp: 1 },
        { t: 'draw', n: 1 },
    ]),

    // ----- 7 -----
    c('tour_siege', 'Tour de siège', 6, 4, 7, { tags: ['soldat'], kw: ['rempart', 'armure'] }),
    c('grand_prevot', 'Le Grand Prévôt', 6, 4, 4, {
        tags: ['soldat'],
        onPlay: [{ t: 'sleepAllEnemies' }, { t: 'summon', id: sid('recrue'), n: 1 }],
    }),
];

/** Raretés (les absentes sont classiques). */
export const RARITY_HUMAINS5: Record<string, 'rare' | 'legendaire'> = {
    h_coupe_bourse: 'rare',
    h_s_elixir: 'rare',
    h_hercule: 'rare',
    h_verrier: 'rare',
    h_architecte: 'rare',
    h_s_mat_cocagne: 'rare',
    h_capitaine_guet: 'rare',
    h_maitre_oeuvre: 'rare',
    h_gargouille: 'rare',
    h_sonneur_bourdon: 'rare',
    h_s_foire: 'rare',
    h_dompteuse: 'rare',
    h_eveque: 'rare',
    h_s_jubile: 'rare',
    h_tour_siege: 'rare',
    h_pancrace: 'legendaire',
    h_anselme: 'legendaire',
    h_margot: 'legendaire',
    h_gaspard: 'legendaire',
    h_clemence: 'legendaire',
    h_grand_prevot: 'legendaire',
};

/** Légendaires au design pleine illustration (les cartes d'or en font aussi partie). */
export const FULL_ART_HUMAINS5 = new Set<string>(['h_anselme', 'h_margot', 'h_gaspard', 'h_clemence']);

/** Cartes d'or : illustration gravée dorée. */
export const FULL_GOLD_HUMAINS5 = new Set<string>(['h_anselme', 'h_clemence']);

/** Effets de Jour / Nuit à ajouter (voir src/cards/cycle.ts) : cartes sans effet de cycle propre. */
export const CYCLE_HUMAINS5: Record<string, ['atk' | 'hp', number, 'day' | 'night']> = {
    h_bateleur: ['atk', 1, 'day'], // la foire n'ouvre qu'en plein jour
    h_allumeur: ['atk', 1, 'night'], // c'est quand il fait noir qu'il a du travail
    h_diseuse: ['atk', 1, 'night'], // lit l'avenir à la lueur des chandelles
    h_tailleur_pierre: ['hp', 1, 'day'], // le chantier ne travaille qu'à la lumière du jour
    h_verrier: ['atk', 1, 'day'], // le soleil traverse ses vitraux et éblouit l'ennemi
    h_hercule: ['hp', -1, 'night'], // épuisé après les spectacles de la journée
    h_dompteuse: ['atk', -1, 'night'], // les bêtes n'obéissent plus dans le noir
};

/** Description de l'illustration (style cartoon comique, voir art/prompts/cartes.mjs). */
export const ART_HUMAINS5: [string, string][] = [
    [
        'h_bateleur',
        "Bateleur de foire : bateleur humain en collant rayé bleu et or qui fait la roue sur une estrade de foire, un orc spectateur bâille si fort qu'il s'endort debout, la bouche ouverte.",
    ],
    [
        'h_ramoneur',
        "Petit ramoneur : tout petit ramoneur humain couvert de suie qui sort la tête d'une cheminée sous la lune, hérisson de ramonage sur l'épaule, seuls ses yeux et ses dents brillent dans le noir.",
    ],
    [
        'h_coupe_bourse',
        "Coupe-bourse : voleur humain maigrichon en capuche rapiécée qui file sur la pointe des pieds avec une carte chipée dans la poche d'un ogre distrait, un doigt sur les lèvres.",
    ],
    [
        'h_apprenti_macon',
        'Apprenti maçon : jeune apprenti humain tout fluet en tablier de cuir qui tient à bout de bras un mur de briques encore frais qui penche dangereusement, truelle entre les dents.',
    ],
    [
        'h_s_croc_en_jambe',
        "Croc-en-jambe (sort) : pied de paysan humain qui dépasse d'un tonneau et fait trébucher un orc qui s'étale de tout son long, sa hache s'envole et des étoiles tournent autour de sa tête.",
    ],
    [
        'h_s_tocsin',
        "Tocsin (sort) : petit sacristain humain pendu à la corde d'une grosse cloche qui sonne à toute volée, en bas tous les soldats du village se réveillent et enfilent leur casque à l'envers.",
    ],
    [
        'h_cracheur_feu',
        "Souffleur de flammes : saltimbanque humain moustachu en gilet rouge qui crache une énorme gerbe de flammes dans la nuit, les sourcils d'un gobelin au premier rang partent en fumée.",
    ],
    [
        'h_avaleur_sabres',
        "Avaleur de sabres : avaleur de sabres humain très sérieux, tête renversée, qui avale une épée immense jusqu'à la garde pendant que des enfants se cachent les yeux en hurlant.",
    ],
    [
        'h_allumeur',
        'Allumeur de réverbères : vieil allumeur humain en redingote et bonnet de laine, perché sur une échelle branlante, qui allume un réverbère avec une longue perche, un chat noir sur son épaule.',
    ],
    [
        'h_guet',
        'Homme du guet : gros veilleur humain en casque et cape bleu nuit qui ronfle debout, appuyé sur sa hallebarde en plein soleil, un oiseau a fait son nid dans son casque.',
    ],
    [
        'h_tailleur_pierre',
        'Tailleur de pierre : tailleur de pierre humain musclé et poussiéreux qui sculpte au burin une statue de saint, le nez de la statue vient de tomber et il le regarde, catastrophé.',
    ],
    [
        'h_porteur_reliques',
        'Porteur de reliques : petit moine humain qui porte un reliquaire doré bien trop lourd sur le dos, un os de saint dépasse du couvercle et lui gratte la tonsure.',
    ],
    [
        'h_chien_guet',
        'Chien du guet : gros chien de garde humain au collier clouté et lanterne accrochée au cou, qui aboie à la lune en courant, babines retroussées, le guet essoufflé loin derrière.',
    ],
    [
        'h_diseuse',
        "Diseuse de bonne aventure : diseuse humaine en foulard à sequins penchée sur une boule de cristal sous une tente de foire, la boule montre un orc qui ronfle, elle sourit d'un air entendu.",
    ],
    [
        'h_s_elixir',
        "Élixir du charlatan (sort) : petit soldat humain qui avale une fiole fumante verte et gonfle d'un coup comme un ballon de muscles, son armure craque aux coutures.",
    ],
    [
        'h_s_ronde',
        'Ronde de nuit (sort) : deux soldats humains du guet qui font leur ronde dans une ruelle à la lanterne, une recrue toute neuve court les rejoindre en enfilant sa botte.',
    ],
    [
        'h_hercule',
        'Hercule de foire : hercule humain moustachu en maillot de bain rayé qui soulève un énorme haltère avec deux paysans assis dessus, la foule applaudit, une veine palpite sur son front.',
    ],
    [
        'h_jongleur',
        "Jongleur de couteaux : jongleur humain en costume d'arlequin bleu nuit et or qui jongle avec une dizaine de couteaux, plusieurs partent dans tous les sens vers les ennemis qui plongent à terre.",
    ],
    [
        'h_champion_tir',
        "Champion du concours de tir : archer humain coiffé d'une couronne de lauriers qui tire depuis le fond d'une foire, la flèche traverse trois pommes alignées sur la tête d'un pauvre bouffon.",
    ],
    [
        'h_sergent_guet',
        "Sergent du guet : sergent humain trapu à la lanterne qui siffle dans un sifflet de bronze, un chien de guerre bondit hors d'une ruelle sombre, crocs dehors.",
    ],
    [
        'h_charpentier',
        "Charpentier d'échafaudage : charpentier humain en équilibre sur un échafaudage de bois branlant qui cloue des planches autour de deux soldats, un marteau lui tombe des mains.",
    ],
    [
        'h_verrier',
        "Maître verrier : verrier humain à grosses lunettes qui lève un vitrail coloré au soleil, un rayon multicolore aveugle un troll qui s'endort ébloui en vacillant.",
    ],
    [
        'h_frere_hospitalier',
        "Frère hospitalier : frère humain en robe noire à croix blanche, bras écartés devant une tente d'infirmerie, une flèche plantée dans son bonnet, il sourit quand même.",
    ],
    [
        'h_ours_danseur',
        "Ours danseur : gros ours brun en tutu rose et chapeau de paille qui danse sur une patte au son d'un tambourin, un dresseur humain affolé tient la laisse.",
    ],
    [
        'h_architecte',
        "Architecte de la cathédrale : architecte humain en toque de velours qui déroule un plan immense, il ne voit pas qu'il le tient à l'envers pendant que les maçons se grattent la tête.",
    ],
    [
        'h_s_mat_cocagne',
        "Mât de cocagne (sort) : soldat humain qui grimpe en haut d'un mât graissé et décroche un jambon doré, il brille de fierté pendant que d'autres glissent en bas.",
    ],
    [
        'h_s_echafaudages',
        "Échafaudages (sort) : échafaudages de bois qui poussent à toute vitesse autour de soldats humains étonnés, une recrue toute neuve descend d'une échelle en saluant.",
    ],
    [
        'h_s_pilori',
        'Le Pilori (sort) : orc coincé tête et mains dans un pilori de bois sur la place du marché, des paysans humains lui lancent des tomates pourries, il boude.',
    ],
    [
        'h_capitaine_guet',
        "Capitaine du guet : capitaine humain à grande cape bleu nuit et lanterne levée, qui pointe sa canne sur un brigand sous la lune, le brigand s'endort de peur sur place.",
    ],
    [
        'h_maitre_oeuvre',
        "Maître d'œuvre : maître d'œuvre humain barbu au compas géant qui dirige le chantier en criant, derrière lui des murs de pierre montent tout seuls autour de ses ouvriers.",
    ],
    [
        'h_gargouille',
        "Gargouille de la cathédrale : gargouille de pierre grimaçante perchée sur une gouttière de cathédrale, qui ouvre un œil sous la lune et s'étire, des pigeons s'enfuient.",
    ],
    [
        'h_marchande',
        'Marchande de quatre-saisons : grosse marchande humaine en tablier qui pousse une charrette de légumes, elle lance des choux aux soldats affamés, une carotte dans chaque poing.',
    ],
    [
        'h_arbaletriere_guet',
        'Arbalétrière du guet : arbalétrière humaine en capuche bleu nuit qui vise depuis un toit sous la lune, son carreau traverse un bouclier de troll de part en part.',
    ],
    [
        'h_sonneur_bourdon',
        "Sonneur de bourdon : sonneur humain minuscule qui frappe un gigantesque bourdon de cathédrale, l'onde de son fait tomber tous les ennemis endormis comme des quilles.",
    ],
    [
        'h_pelerine',
        "Pèlerine fourbue : pèlerine humaine au grand chapeau à coquille et bâton noueux, pieds pleins d'ampoules dans des sandales, qui avance quand même avec un sourire têtu.",
    ],
    [
        'h_s_foire',
        'Jour de foire (sort) : place de village en fête sous le soleil, guirlandes, étals et manège en bois, un marchand humain distribue des cartes à la volée à une foule ravie.',
    ],
    [
        'h_s_benediction',
        'Bénédiction des pèlerins (sort) : vieux prêtre humain qui bénit une file de pèlerins et de soldats, une pluie de lumière dorée les fait tous se redresser, bâtons levés.',
    ],
    [
        'h_pancrace',
        "Maître Pancrace, le Charlatan : charlatan humain en haut-de-forme et habit à carreaux sur une estrade, qui vend une fiole fumante à un orc et lui chipe sa carte en même temps, clin d'œil au spectateur.",
    ],
    [
        'h_chevalier_guet',
        "Chevalier du guet : chevalier humain en armure sombre et cape bleu nuit sur un cheval noir, lanterne au bout de sa lance, qui patrouille sous la pleine lune, l'air très sérieux.",
    ],
    [
        'h_belier',
        "Équipe du bélier : six soldats humains en file qui portent un énorme bélier à tête de mouton en bronze, ils enfoncent une porte de forteresse dans un nuage d'échardes.",
    ],
    [
        'h_dompteuse',
        'Dompteuse de la ménagerie : dompteuse humaine en veste rouge à brandebourgs qui fait claquer son fouet, un chien de guerre saute dans un cerceau enflammé, un lion bâille derrière.',
    ],
    [
        'h_eveque',
        "Évêque bâtisseur : évêque humain en mitre dorée qui pose la première pierre d'une cathédrale avec une truelle bénie, de la lumière sort des fondations et fortifie les soldats autour.",
    ],
    [
        'h_s_procession',
        'Grande procession (sort) : longue procession de pèlerins humains en robes blanches derrière une statue dorée portée à bout de bras, un petit esprit lumineux en armure ouvre la marche.',
    ],
    [
        'h_anselme',
        "Anselme, bâtisseur de cathédrales : vieux maître bâtisseur humain à barbe blanche, tablier de cuir et grand compas d'or, dans la moitié haute de l'image, debout au sommet d'un immense échafaudage de bois ; derrière lui s'élève une cathédrale gothique inachevée sous un ciel de crépuscule, des grues en bois hissent des pierres et des dizaines d'ouvriers s'affairent en bas.",
    ],
    [
        'h_margot',
        "Margot, reine de la foire : reine de la foire humaine rousse et rieuse en robe à rubans et couronne de fleurs, dans la moitié haute de l'image, debout sur un manège de bois peint, bras grands ouverts ; en bas, une foire illuminée de lampions sous la nuit tombante, des orcs ronflent assis dans la sciure et des saltimbanques font la fête.",
    ],
    [
        'h_gaspard',
        "Gaspard, le Guet-de-minuit : immense veilleur humain à barbe noire en armure sombre et longue cape bleu nuit, lanterne et hallebarde levées, dans la moitié haute de l'image, debout sur les remparts d'une ville endormie ; derrière lui une pleine lune énorme, en bas les toits pointus et les ruelles où des brigands détalent à la lueur de sa lanterne.",
    ],
    [
        'h_clemence',
        "Mère Clémence, l'Hospitalière : vieille religieuse humaine au visage doux en robe noire à croix blanche et grand voile, dans la moitié haute de l'image, debout à l'entrée d'un hospice de pierre, mains tendues d'où coule une lumière dorée ; en bas, des soldats en bandages se relèvent de leurs lits de camp et reprennent leurs armes sous un ciel de crépuscule.",
    ],
    [
        'h_s_jubile',
        "Grand Jubilé (sort) : cloches qui sonnent, confettis dorés et bannières bleu nuit au-dessus d'une ville en liesse, deux recrues humaines toutes neuves dansent avec des soldats ravis.",
    ],
    [
        'h_tour_siege',
        'Tour de siège : immense tour de siège en bois aux couleurs du royaume qui avance sur des roues grinçantes, des soldats humains penchés à chaque étage, un petit soldat pousse tout seul en bas, tout rouge.',
    ],
    [
        'h_grand_prevot',
        "Le Grand Prévôt : grand prévôt humain sévère en robe d'hermine et chapeau à plume, qui lit un décret de couvre-feu sur un parchemin interminable, toute l'armée ennemie s'endort d'ennui, une recrue se met au garde-à-vous.",
    ],
];
