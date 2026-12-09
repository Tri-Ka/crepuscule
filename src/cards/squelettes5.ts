// SQUELETTES — extension « 5 » (50 cartes à débloquer dans les packs). Même barème que src/cards/squelettes.ts.
// Thèmes : le Carnaval des morts (fanfares, mariachis et danseurs d'os : bonus aux voisins et aux alliés, invocations
// d'os), l'administration de l'au-delà (greffiers, huissiers, notaires et comptables : défausse adverse, pioche, force
// qui croît avec le nombre de morts), les cauchemars de minuit (sommeil, croissance de Nuit, créatures qui dorment le
// Jour) et les morts qui reviennent toujours (défausse → main ou plateau).

import { atk, builder, grow, hp } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';

/** Noms anglais (ids complets) : enregistrés avant la construction des cartes (le builder les lit). */
export const NAMES_EN_SQUELETTES5: Record<string, string> = {
    sq_tambour: 'Bone Drummer Boy',
    sq_poisson_os: 'Skeleton Fish',
    sq_pleureuse_gages: 'Hired Mourner',
    sq_chouette: 'Moulting Owl',
    sq_s_os_a_ronger: 'Bone to Chew',
    sq_s_sueurs: 'Cold Sweats',
    sq_mariachi: 'Skeleton Mariachi',
    sq_danseuse: 'Calavera Dancer',
    sq_gratte_papier: 'Afterlife Pen-Pusher',
    sq_greffier: 'Clerk of the Departed',
    sq_zombie_lundi: 'Monday Morning Zombie',
    sq_poney: 'Skeleton Pony',
    sq_veuve: 'Merry Widow',
    sq_lanceur_cranes: 'Skull Tosser',
    sq_sarcophage: 'Walking Sarcophagus',
    sq_s_farandole: 'Macabre Conga',
    sq_s_ci_git: 'Here Lies…',
    sq_chef_orchestre: 'Macabre Bandleader',
    sq_pinata: 'Skeleton Piñata',
    sq_pissenlits: 'Daisy Pusher',
    sq_pickpocket: 'Pickpocket Ghost',
    sq_compteur: 'Coffin Counter',
    sq_loup_fantome: 'Ghost Wolf',
    sq_medium: 'Fairground Medium',
    sq_videur: 'Crypt Bouncer',
    sq_ventriloque: 'Spectral Ventriloquist',
    sq_s_jour_morts: 'Day of the Dead',
    sq_s_mauvais_reve: 'Bad Dream',
    sq_fanfare: 'Calavera Brass Band',
    sq_dentiste: 'Vampire Dentist',
    sq_huissier: 'Bailiff of the Beyond',
    sq_troll_os: 'Skeleton Troll',
    sq_operette: 'The Phantom of the Operetta',
    sq_chauve_geante: 'Giant Bat',
    sq_gladiateur: 'Zombie Gladiator',
    sq_sorciere_tisane: 'Sleepy-Tea Witch',
    sq_s_carnaval: 'Carnival of the Dead',
    sq_s_requiem: 'Requiem',
    sq_maitre_ceremonie: 'Bony Master of Ceremonies',
    sq_ossuet: 'Master Ossuet, Notary of the Dead',
    sq_golem_tombes: 'Tombstone Golem',
    sq_loup_garou: 'Zombie Werewolf',
    sq_meme: 'Granny Ghost',
    sq_s_grand_bal: 'Grand Ball of the Dead',
    sq_s_faire_part: 'Death Notice',
    sq_catrina: 'Doña Catrina, Carnival Queen',
    sq_orpheon: 'Orpheon, the Golden Trumpet',
    sq_sepulcre: 'Sepulchre, the Grand Accountant',
    sq_cauchemare: 'Nightmare, the Midnight Mare',
    sq_s_nuit_morts: 'Night of the Living Dead',
};
Object.assign(NAMES_EN, NAMES_EN_SQUELETTES5);

const { creature: c, spell: s, sid } = builder('squelettes');

export const SQUELETTES5 = [
    // ----- 1 -----
    c('tambour', 'Petit tambour d’os', 1, 1, 1, {
        tags: ['squelette'],
        onPlay: [{ t: 'buffAdjacent', atk: 1, hp: 0 }],
    }),
    c('poisson_os', 'Poisson squelette', 1, 2, 1, { tags: ['bete'], kw: ['raid'] }),
    // pleure si bien aux enterrements qu'elle console le Cœur de son camp
    c('pleureuse_gages', 'Pleureuse à gages', 1, 1, 1, { tags: ['mortvivant'], onDeath: [{ t: 'healHeart', n: 1 }] }),
    c('chouette', 'Chouette déplumée', 1, 0, 2, { tags: ['bete'], grow: [grow('atk', 1, 'night')] }),
    s('os_a_ronger', 'Os à ronger', 1, 'ally', [{ t: 'buffTarget', atk: 2, hp: 1 }]),
    s('sueurs', 'Sueurs froides', 1, 'enemy', [
        { t: 'hitTarget', n: 2 },
        { t: 'weakenTarget', atk: 1 },
    ]),

    // ----- 2 -----
    c('mariachi', 'Mariachi squelette', 2, 2, 2, {
        tags: ['squelette'],
        onPlay: [{ t: 'buffAdjacent', atk: 1, hp: 0 }],
    }),
    c('danseuse', 'Danseuse de la Calavera', 2, 2, 2, {
        tags: ['squelette'],
        scaling: [atk(1, { c: 'adjTag', tag: 'squelette' })],
    }),
    c('gratte_papier', 'Gratte-papier d’outre-tombe', 2, 1, 2, { tags: ['sorcier'], scaling: [atk(1, { c: 'dead' })] }),
    // le greffier raye une carte de la main adverse de ses registres
    c('greffier', 'Greffier des trépassés', 2, 2, 1, { tags: ['sorcier'], onPlay: [{ t: 'discardEnemy', n: 1 }] }),
    c('zombie_lundi', 'Zombie du lundi matin', 2, 3, 3, {
        tags: ['mortvivant'],
        sleeps: 'day',
        onDeath: [{ t: 'summon', id: sid('os'), n: 1 }],
    }),
    c('poney', 'Poney squelette', 2, 3, 1, { tags: ['bete'], kw: ['raid'] }),
    c('veuve', 'Veuve joyeuse', 2, 2, 1, { tags: ['esprit'], onDeath: [{ t: 'healHeart', n: 1 }] }),
    c('lanceur_cranes', 'Lanceur de crânes', 3, 1, 2, {
        tags: ['archer', 'squelette'],
        onPlay: [{ t: 'hitAllEnemies', n: 1 }],
    }),
    c('sarcophage', 'Sarcophage ambulant', 2, 0, 4, { tags: ['mortvivant'], kw: ['rempart'] }),
    s('farandole', 'Farandole macabre', 2, 'none', [
        { t: 'summon', id: sid('os'), n: 1 },
        { t: 'buffAllies', atk: 1, hp: 0 },
    ]),
    s('ci_git', 'Ci-gît', 2, 'enemy', [{ t: 'killTargetIfHpLE', n: 2 }]),

    // ----- 3 -----
    c('chef_orchestre', 'Chef d’orchestre macabre', 3, 2, 3, {
        tags: ['squelette'],
        onPlay: [{ t: 'buffAdjacent', atk: 1, hp: 1 }],
    }),
    // on la casse, il en tombe des os… et une carte
    c('pinata', 'Piñata squelette', 3, 2, 2, {
        tags: ['squelette'],
        onDeath: [
            { t: 'summon', id: sid('os'), n: 1 },
            { t: 'draw', n: 1 },
        ],
    }),
    c('pissenlits', 'Mange-pissenlits par la racine', 3, 2, 4, {
        tags: ['mortvivant'],
        grow: [grow('hp', 1, 'night')],
    }),
    c('pickpocket', 'Fantôme pickpocket', 3, 2, 2, {
        tags: ['esprit'],
        kw: ['raid'],
        onPlay: [{ t: 'discardEnemy', n: 1 }],
    }),
    c('compteur', 'Compteur de cercueils', 3, 3, 3, { tags: ['squelette'], scaling: [atk(1, { c: 'dead' })] }),
    c('loup_fantome', 'Loup fantôme', 3, 3, 2, { tags: ['esprit'], kw: ['raid'], scaling: [atk(1, { c: 'night' })] }),
    c('medium', 'Médium de foire', 3, 2, 3, { tags: ['sorcier'], onPlay: [{ t: 'returnFromGrave', n: 1 }] }),
    c('videur', 'Videur du caveau', 3, 2, 4, { tags: ['mortvivant'], kw: ['rempart'] }),
    c('ventriloque', 'Ventriloque spectral', 3, 2, 3, {
        tags: ['esprit'],
        onPlay: [{ t: 'sleepEnemy' }, { t: 'hitEnemy', n: 1 }],
    }),
    s('jour_morts', 'Jour des morts', 3, 'none', [
        { t: 'returnFromGrave', n: 2 },
        { t: 'healHeart', n: 1 },
    ]),
    s('mauvais_reve', 'Mauvais rêve', 3, 'enemy', [
        { t: 'hitTarget', n: 2 },
        { t: 'sleepTarget' },
        { t: 'weakenTarget', atk: 1 },
    ]),

    // ----- 4 -----
    c('fanfare', 'Fanfare de la Calavera', 4, 3, 3, {
        tags: ['squelette'],
        onPlay: [
            { t: 'summon', id: sid('os'), n: 1 },
            { t: 'buffAllies', atk: 1, hp: 0 },
        ],
    }),
    c('dentiste', 'Vampire dentiste', 4, 4, 4, { tags: ['mortvivant'], onPlay: [{ t: 'healHeart', n: 1 }] }),
    // l'huissier saisit une carte et donne un coup de tampon au plus gros ennemi
    c('huissier', 'Huissier de l’au-delà', 4, 3, 3, {
        tags: ['sorcier'],
        onPlay: [
            { t: 'discardEnemy', n: 1 },
            { t: 'hitEnemy', n: 2 },
        ],
    }),
    c('troll_os', 'Troll squelette', 4, 4, 4, { tags: ['squelette'], onDeath: [{ t: 'summon', id: sid('os'), n: 1 }] }),
    // son grand air d'opérette est si long que toute l'armée adverse s'endort
    c('operette', 'Le Fantôme de l’Opérette', 4, 3, 3, { tags: ['esprit'], onPlay: [{ t: 'sleepAllEnemies' }] }),
    c('chauve_geante', 'Chauve-souris géante', 4, 4, 3, {
        tags: ['bete'],
        kw: ['raid'],
        scaling: [atk(1, { c: 'night' })],
    }),
    c('gladiateur', 'Zombie gladiateur', 4, 4, 3, {
        tags: ['mortvivant'],
        kw: ['perforant'],
        scaling: [atk(1, { c: 'dead' })],
    }),
    c('sorciere_tisane', 'Sorcière à la tisane', 4, 3, 3, {
        tags: ['sorcier'],
        onPlay: [{ t: 'poisonEnemy' }, { t: 'sleepEnemy' }],
    }),
    s('carnaval', 'Carnaval des morts', 4, 'none', [
        { t: 'summon', id: sid('os'), n: 2 },
        { t: 'buffAllies', atk: 1, hp: 0 },
    ]),
    s('requiem', 'Requiem', 4, 'none', [
        { t: 'hitAllEnemies', n: 1 },
        { t: 'healHeart', n: 2 },
    ]),

    // ----- 5 -----
    c('maitre_ceremonie', 'Maître de cérémonie osseux', 5, 4, 4, {
        tags: ['squelette'],
        onPlay: [{ t: 'buffAllies', atk: 1, hp: 1 }],
    }),
    // Maître Ossuet lit le testament : tu hérites d'une carte, l'adversaire est déshérité d'une autre
    c('ossuet', 'Maître Ossuet, notaire des morts', 5, 3, 4, {
        tags: ['sorcier'],
        onPlay: [
            { t: 'draw', n: 1 },
            { t: 'discardEnemy', n: 1 },
        ],
    }),
    c('golem_tombes', 'Golem de pierres tombales', 5, 3, 6, {
        tags: ['squelette'],
        kw: ['rempart'],
        scaling: [hp(1, { c: 'dead' })],
    }),
    c('loup_garou', 'Loup-garou zombie', 5, 7, 7, { tags: ['bete'], sleeps: 'day', grow: [grow('atk', 1, 'night')] }),
    c('meme', 'Mémé fantôme', 5, 3, 4, {
        tags: ['esprit'],
        onPlay: [
            { t: 'returnFromGrave', n: 1 },
            { t: 'healHeart', n: 1 },
        ],
    }),
    s('grand_bal', 'Grand bal des morts', 5, 'none', [{ t: 'summon', id: sid('spectre'), n: 2 }]),
    s('faire_part', 'Faire-part de décès', 5, 'enemy', [
        { t: 'killTargetIfHpLE', n: 5 },
        { t: 'draw', n: 1 },
    ]),

    // ----- 6 -----
    c('catrina', 'Doña Catrina, reine du carnaval', 6, 5, 5, {
        tags: ['squelette'],
        onPlay: [
            { t: 'summon', id: sid('os'), n: 2 },
            { t: 'buffAllies', atk: 1, hp: 0 },
        ],
    }),
    // sa trompette d'or sonne le réveil des morts
    c('orpheon', 'Orphéon, la Trompette d’or', 6, 5, 5, {
        tags: ['squelette'],
        kw: ['armure'],
        onPlay: [{ t: 'reviveFromGrave', n: 1 }],
    }),
    c('sepulcre', 'Sépulcre, le Grand Comptable', 6, 4, 5, {
        tags: ['sorcier'],
        scaling: [atk(1, { c: 'dead' })],
        onPlay: [
            { t: 'hitAllEnemies', n: 1 },
            { t: 'healHeart', n: 1 },
        ],
    }),
    c('cauchemare', 'Cauchemare, jument de minuit', 6, 6, 5, {
        tags: ['esprit'],
        kw: ['raid'],
        scaling: [atk(1, { c: 'night' })],
        onPlay: [{ t: 'sleepEnemy' }],
    }),
    s('nuit_morts', 'La Nuit des morts-vivants', 6, 'none', [
        { t: 'reviveFromGrave', n: 2 },
        { t: 'summon', id: sid('os'), n: 2 },
    ]),
];

/** Raretés (les absentes sont classiques). */
export const RARITY_SQUELETTES5: Record<string, 'rare' | 'legendaire'> = {
    sq_danseuse: 'rare',
    sq_greffier: 'rare',
    sq_chef_orchestre: 'rare',
    sq_pinata: 'rare',
    sq_pickpocket: 'rare',
    sq_loup_fantome: 'rare',
    sq_s_jour_morts: 'rare',
    sq_fanfare: 'rare',
    sq_gladiateur: 'rare',
    sq_sorciere_tisane: 'rare',
    sq_s_requiem: 'rare',
    sq_loup_garou: 'rare',
    sq_meme: 'rare',
    sq_s_faire_part: 'rare',
    sq_s_nuit_morts: 'rare',
    sq_operette: 'legendaire',
    sq_ossuet: 'legendaire',
    sq_catrina: 'legendaire',
    sq_orpheon: 'legendaire',
    sq_sepulcre: 'legendaire',
    sq_cauchemare: 'legendaire',
};

/** Légendaires au design pleine illustration (les cartes d'or en font aussi partie). */
export const FULL_ART_SQUELETTES5 = new Set<string>(['sq_catrina', 'sq_orpheon', 'sq_sepulcre', 'sq_cauchemare']);

/** Cartes d'or : illustration gravée dorée, design entièrement or. */
export const FULL_GOLD_SQUELETTES5 = new Set<string>(['sq_catrina', 'sq_orpheon']);

/** Réactions au cycle Jour / Nuit (cartes sans effet de cycle propre), voir src/cards/cycle.ts. */
export const CYCLE_SQUELETTES5: Record<string, ['atk' | 'hp', number, 'day' | 'night']> = {
    sq_mariachi: ['atk', 1, 'night'], // la fiesta ne commence qu'à minuit
    sq_poney: ['atk', 1, 'night'], // galope mieux au clair de lune
    sq_veuve: ['hp', -1, 'day'], // le soleil la fait pâlir à vue d'œil
    sq_dentiste: ['atk', -1, 'day'], // un vampire, même dentiste, déteste le soleil
    sq_videur: ['hp', 1, 'night'], // service de nuit : il est dans son élément
    sq_troll_os: ['hp', -1, 'day'], // les trolls n'aiment pas le jour, même en os
};

/** Description de l'illustration (style cartoon comique, voir art/prompts/cartes.mjs). */
export const ART_SQUELETTES5: [string, string][] = [
    [
        'sq_tambour',
        'Petit tambour d’os : tout petit squelette en chapeau à pompons qui bat un tambour avec deux fémurs, ses voisins squelettes se mettent à marcher au pas en roulant des épaules.',
    ],
    [
        'sq_poisson_os',
        'Poisson squelette : arête de poisson toute nue aux grands yeux violets qui nage dans l’air en claquant des mâchoires, un chat squelette la regarde passer en salivant.',
    ],
    [
        'sq_pleureuse_gages',
        'Pleureuse à gages : vieille zombie en voile noir qui sanglote à grands flots dans un immense mouchoir, une petite pancarte « 2 sous la larme » accrochée au cou.',
    ],
    [
        'sq_chouette',
        'Chouette déplumée : chouette squelettique qui n’a plus que trois plumes, perchée sur une croix de cimetière sous la pleine lune, elle fronce les sourcils d’un air très sérieux.',
    ],
    [
        'sq_s_os_a_ronger',
        'Os à ronger (sort) : main squelettique qui lance un gros os luisant à un chien squelette ravi, qui bondit pour l’attraper et se met à gonfler de muscles.',
    ],
    [
        'sq_s_sueurs',
        'Sueurs froides (sort) : chevalier ennemi tétanisé, une goutte de sueur glacée sur le front, pendant qu’un doigt squelettique lui tapote l’épaule par-derrière, son épée tremble.',
    ],
    [
        'sq_mariachi',
        'Mariachi squelette : squelette en sombrero géant et costume brodé qui gratte une guitare en chantant à tue-tête, ses voisins dansent malgré eux.',
    ],
    [
        'sq_danseuse',
        'Danseuse de la Calavera : squelette en robe à volants violette et orange, une fleur dans les orbites, qui tourbillonne en faisant voler ses jupons et un tibia.',
    ],
    [
        'sq_gratte_papier',
        'Gratte-papier d’outre-tombe : petit sorcier squelette à manchettes de lustrine, derrière un bureau croulant sous les dossiers, qui tamponne « DÉCÉDÉ » sur une pile de fiches en bâillant.',
    ],
    [
        'sq_greffier',
        'Greffier des trépassés : sorcier squelette maigre en toge noire, plume d’oie à la main, qui raye d’un trait rageur une carte dans un énorme registre, un orc pleure à côté.',
    ],
    [
        'sq_zombie_lundi',
        'Zombie du lundi matin : zombie en pyjama qui sort de sa tombe en grognant, une tasse de café à la main, cheveux en pétard, il fusille du regard le soleil levant.',
    ],
    [
        'sq_poney',
        'Poney squelette : petit poney squelette à la crinière violette et ruban rose dans la queue, qui galope tout fou, un crâne d’enfant ravi accroché à son cou.',
    ],
    [
        'sq_veuve',
        'Veuve joyeuse : fantôme de veuve en voile noir qui danse une gigue sur une tombe en agitant son mouchoir, un grand sourire sous la voilette.',
    ],
    [
        'sq_lanceur_cranes',
        'Lanceur de crânes : archer squelette qui lance des crânes comme des boules de bowling, un crâne file vers un casque ennemi avec un « strike ! ».',
    ],
    [
        'sq_sarcophage',
        'Sarcophage ambulant : sarcophage doré debout sur deux petits pieds bandés qui dépassent par-dessous, il bloque l’entrée d’une crypte, des flèches plantées sur son couvercle.',
    ],
    [
        'sq_s_farandole',
        'Farandole macabre (sort) : longue chenille de squelettes qui dansent en se tenant par les hanches autour d’un feu de camp violet, des maracas dans les mains, un petit squelette sort de terre pour s’accrocher au bout de la file.',
    ],
    [
        'sq_s_ci_git',
        'Ci-gît (sort) : pierre tombale qui tombe du ciel pile sur un petit gobelin, l’épitaphe « Ci-gît, il n’a pas vu venir » gravée dessus.',
    ],
    [
        'sq_chef_orchestre',
        'Chef d’orchestre macabre : squelette en queue-de-pie qui agite une baguette en os, ses voisins musiciens jouent plus fort, des notes violettes s’envolent.',
    ],
    [
        'sq_pinata',
        'Piñata squelette : piñata en forme de squelette, couverte de papier crépon orange et violet, éventrée d’un coup de bâton, il en tombe des os, des bonbons et une carte.',
    ],
    [
        'sq_pissenlits',
        'Mange-pissenlits par la racine : zombie enterré jusqu’au cou qui croque goulûment une touffe de pissenlits, une serviette nouée autour du cou.',
    ],
    [
        'sq_pickpocket',
        'Fantôme pickpocket : petit fantôme masqué à béret qui traverse un mur et chipe une carte dans la poche d’un chevalier distrait, un doigt sur les lèvres.',
    ],
    [
        'sq_compteur',
        'Compteur de cercueils : squelette à visière verte et boulier d’os qui compte une montagne de cercueils empilés, plus la pile monte, plus il gonfle les biceps.',
    ],
    [
        'sq_loup_fantome',
        'Loup fantôme : loup translucide bleuté qui hurle à la pleine lune en plein bond, sa queue se dissout en fumée, des chauves-souris s’enfuient.',
    ],
    [
        'sq_medium',
        'Médium de foire : sorcière squelette en turban et grandes boucles d’oreilles, mains sur une boule de cristal d’où sort un squelette qui fait coucou, sous une tente rayée.',
    ],
    [
        'sq_videur',
        'Videur du caveau : énorme zombie en costume noir trop serré et lunettes noires, bras croisés devant la porte d’une crypte, un panneau « Pas de vivants ».',
    ],
    [
        'sq_ventriloque',
        'Ventriloque spectral : fantôme en nœud papillon avec une marionnette de squelette sur les genoux, la marionnette chante une berceuse et l’ennemi en face s’endort en bavant.',
    ],
    [
        'sq_s_jour_morts',
        'Jour des morts (sort) : autel fleuri couvert de bougies et de crânes en sucre, des squelettes ressortent de terre en riant pour récupérer leurs offrandes.',
    ],
    [
        'sq_s_mauvais_reve',
        'Mauvais rêve (sort) : guerrier ennemi qui dort en se tordant, au-dessus de lui une bulle de rêve montre des squelettes qui le poursuivent avec des factures.',
    ],
    [
        'sq_fanfare',
        'Fanfare de la Calavera : trois squelettes en uniforme de fanfare qui soufflent dans un tuba, une trompette et une grosse caisse, un petit squelette sort du pavillon du tuba.',
    ],
    [
        'sq_dentiste',
        'Vampire dentiste : vampire en blouse blanche et cape, miroir sur le front, qui examine les crocs d’une chauve-souris assise dans un fauteuil, une fraise à la main.',
    ],
    [
        'sq_huissier',
        'Huissier de l’au-delà : sorcier squelette en chapeau melon et serviette en cuir, qui colle une étiquette « SAISI » sur la carte d’un chevalier stupéfait.',
    ],
    [
        'sq_troll_os',
        'Troll squelette : énorme troll squelette au crâne minuscule et aux bras immenses qui traîne un tronc d’arbre, quelques os se détachent et repartent tout seuls.',
    ],
    [
        'sq_operette',
        'Le Fantôme de l’Opérette : fantôme masqué en cape d’opéra qui chante une note interminable sous un lustre, toute une salle de chevaliers ennemis ronfle dans ses fauteuils.',
    ],
    [
        'sq_chauve_geante',
        'Chauve-souris géante : immense chauve-souris violette aux oreilles gigantesques qui fond sur sa proie sous la lune, un petit squelette effrayé accroché à sa patte.',
    ],
    [
        'sq_gladiateur',
        'Zombie gladiateur : zombie en casque à crête et filet, trident à la main, qui salue une arène pleine de squelettes qui l’acclament, un bras qui pendouille.',
    ],
    [
        'sq_sorciere_tisane',
        'Sorcière à la tisane : vieille sorcière squelette en châle qui sert une tasse de tisane verte fumante à un ogre, l’ogre s’endort, le teint verdâtre, la tasse à la main.',
    ],
    [
        'sq_s_carnaval',
        'Carnaval des morts (sort) : char de carnaval en forme de crâne géant couvert de fleurs orange, des squelettes masqués dansent dessus et jettent des confettis en os.',
    ],
    [
        'sq_s_requiem',
        'Requiem (sort) : chœur de squelettes en aube noire qui chantent sous des vitraux violets, les notes graves font trembler et tomber les ennemis devant eux.',
    ],
    [
        'sq_maitre_ceremonie',
        'Maître de cérémonie osseux : squelette en haut-de-forme et queue-de-pie à paillettes, micro à la main, qui présente le spectacle, ses alliés se redressent en bombant le torse.',
    ],
    [
        'sq_ossuet',
        'Maître Ossuet, notaire des morts : vieux notaire squelette à lorgnon et col cassé qui lit un testament interminable, il tend une carte à un squelette ravi et en arrache une à un chevalier en larmes.',
    ],
    [
        'sq_golem_tombes',
        'Golem de pierres tombales : golem massif fait de pierres tombales empilées, épitaphes gravées partout, des fleurs fanées dans les fentes, il monte la garde devant un portail rouillé.',
    ],
    [
        'sq_loup_garou',
        'Loup-garou zombie : énorme loup-garou décharné et recousu, qui ronfle roulé en boule au soleil, mais dont l’ombre sous la lune montre des crocs gigantesques.',
    ],
    [
        'sq_meme',
        'Mémé fantôme : petite grand-mère fantôme à chignon qui tricote un pull à un squelette tout juste ressorti de sa tombe, un plateau de biscuits flotte à côté.',
    ],
    [
        'sq_s_grand_bal',
        'Grand bal des morts (sort) : salle de bal gothique sous un lustre de crânes, deux spectres élégants valsent en traversant le parquet, les tableaux aux murs applaudissent.',
    ],
    [
        'sq_s_faire_part',
        'Faire-part de décès (sort) : enveloppe noire à liseré violet scellée d’un crâne qui s’ouvre devant un chevalier ennemi, qui s’évanouit en lisant son propre nom.',
    ],
    [
        'sq_catrina',
        'Doña Catrina, reine du carnaval : élégante squelette en grand chapeau fleuri et robe à volants orange et violette, dans la moitié haute de l’image, debout sur un char de carnaval en forme de crâne, un éventail à la main ; en contrebas, sous un ciel de crépuscule rempli de guirlandes de papier découpé, une foule de squelettes masqués danse, et des os surgissent de terre pour rejoindre la fête.',
    ],
    [
        'sq_orpheon',
        'Orphéon, la Trompette d’or : squelette musicien aux os d’or en uniforme de fanfare et chapeau à plumet, dans la moitié haute de l’image, qui souffle de toutes ses forces dans une immense trompette dorée ; en contrebas, dans un cimetière sous la lune, les pierres tombales se soulèvent et des squelettes ressortent en se bouchant les oreilles.',
    ],
    [
        'sq_sepulcre',
        'Sépulcre, le Grand Comptable : immense liche comptable en robe noire à manchettes, lunettes cerclées d’or, dans la moitié haute de l’image, assise derrière un bureau colossal couvert de registres et d’un boulier d’os ; en contrebas, dans une salle d’archives sans fin, des piles de dossiers « DÉCÉDÉ » montent jusqu’au plafond, et des colonnes de chiffres violets frappent les ennemis.',
    ],
    [
        'sq_cauchemare',
        'Cauchemare, jument de minuit : jument fantôme noire à crinière de flammes violettes et yeux rouges, dans la moitié haute de l’image, cabrée sur une colline sous une énorme pleine lune ; en contrebas, dans un village endormi, des chevaliers ennemis se tordent dans leur sommeil, des bulles de mauvais rêves au-dessus des toits.',
    ],
    [
        'sq_s_nuit_morts',
        'La Nuit des morts-vivants (sort) : cimetière sous un ciel rouge sang où des dizaines de mains et de crânes sortent de terre en même temps, un vieux gardien laisse tomber sa lanterne.',
    ],
];
