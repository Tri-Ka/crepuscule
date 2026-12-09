// DÉMONS — extension « 4 » (47 cartes : la faction passe de 103 à 150 cartes jouables). Même barème que src/cards/demons.ts.
// Nouvelles mécaniques : diablotins pickpockets et pactes qui font brûler une carte de la main adverse (défausse),
// portails qui renvoient les ennemis chez eux (renvoi en main), et le Souffle des abîmes qui balaie les petits.

import { builder } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';

/** Noms anglais (ids complets). Déclarés avant les cartes : le builder les lit à la construction. */
export const NAMES_EN_DEMONS4: Record<string, string> = {
    de_paillasson: 'Hellish Doormat',
    de_noctambule: 'Night-Owl Imp',
    de_cracheuse: 'Spark Spitter',
    de_tison: 'Grumpy Ember',
    de_pickpocket: 'Pickpocket Imp',
    de_s_pichenette: 'Infernal Flick',
    de_portier: 'Hell Doorman',
    de_jongleur: 'Juggling Imp',
    de_insomniaque: 'Insomniac Warlock',
    de_bouc: 'Scapegoat',
    de_soufflet: 'Bellows Imp',
    de_chauffard: 'Joyriding Imp',
    de_s_fourche: 'Pitchfork Poke',
    de_s_chatouilles: 'Infernal Tickles',
    de_s_bannissement: 'Banishing Portal',
    de_s_pacte_brulant: 'Burning Pact',
    de_allumeuse: 'Pyre Lighter',
    de_baveux: 'Drooling Hound',
    de_videur: 'Hell Bouncer',
    de_cuistot: "Hell's Cook",
    de_tambourineur: 'Abyss Drummer',
    de_tortue: 'Magma Tortoise',
    de_croque_mort: 'Infernal Undertaker',
    de_croupier: 'Infernal Croupier',
    de_s_geyser: 'Lava Geyser',
    de_s_farandole: 'Imp Conga',
    de_s_marche: 'Done Deal',
    de_gueule: 'Hellmouth',
    de_juge: 'Infernal Judge',
    de_scarabee: 'Lava Scarab',
    de_maitre_chanteur: 'The Blackmailer',
    de_cavaliere: 'Ember Rider',
    de_dresseuse: 'Houndmistress',
    de_kerbi: 'Kerby, Cerberus Pup',
    de_zagzag: 'Zagzag, King of Imps',
    de_s_tempete: 'Ash Storm',
    de_avaleur: 'Fire-Eater Demon',
    de_sorciere_volcans: 'Volcano Witch',
    de_mephisto: 'Mephisto, Soul Merchant',
    de_belphegor: 'Belphegor the Slothful',
    de_asmodee: 'Asmodeus, Prince of Pacts',
    de_s_eruption: 'Eruption',
    de_grand_cornu: 'The Great Horned One',
    de_gorgoth: 'Gorgoth, Breath of the Abyss',
    de_leviathan: 'The Lava Leviathan',
    de_vortigern: 'Vortigern, Portal Opener',
    de_lucifuge: 'Lucifuge, the Fallen Star',
};
Object.assign(NAMES_EN, NAMES_EN_DEMONS4);

const { creature: c, spell: s, sid } = builder('demons');

export const DEMONS4 = [
    // ----- 1 -----
    c('paillasson', 'Paillasson des enfers', 1, 0, 2, { tags: ['demon'], kw: ['rempart'] }),
    c('noctambule', 'Diablotin noctambule', 1, 2, 3, { tags: ['diablotin'], sleeps: 'day' }),
    c('cracheuse', 'Cracheuse d’étincelles', 1, 1, 1, {
        tags: ['demoniste'],
        scaling: [{ stat: 'atk', amount: 1, when: { c: 'night' } }],
    }),
    c('tison', 'Tison grognon', 1, 1, 2, { tags: ['demon'] }),
    c('pickpocket', 'Diablotin pickpocket', 1, 0, 1, { tags: ['diablotin'], onPlay: [{ t: 'discardEnemy', n: 1 }] }),
    s('pichenette', 'Pichenette infernale', 1, 'none', [{ t: 'hurtHeart', n: 1 }]),

    // ----- 2 -----
    c('portier', 'Portier des enfers', 2, 2, 2, { tags: ['demon'], kw: ['rempart'] }),
    c('jongleur', 'Diablotin jongleur', 2, 2, 1, {
        tags: ['diablotin'],
        onPlay: [{ t: 'hitEnemy', n: 1 }],
        onDeath: [{ t: 'hitEnemy', n: 1 }],
    }),
    c('insomniaque', 'Démoniste insomniaque', 2, 1, 2, {
        tags: ['demoniste'],
        grow: [{ stat: 'atk', amount: 1, when: 'night' }],
    }),
    c('bouc', 'Bouc émissaire', 2, 0, 2, { tags: ['bete'], kw: ['rempart'], onDeath: [{ t: 'draw', n: 1 }] }),
    c('soufflet', 'Diablotin à soufflet', 2, 0, 1, { tags: ['diablotin'], onPlay: [{ t: 'hitAllEnemies', n: 1 }] }),
    c('chauffard', 'Diablotin chauffard', 2, 2, 1, {
        tags: ['diablotin'],
        kw: ['raid'],
        onDeath: [{ t: 'hitEnemy', n: 1 }],
    }),
    s('fourche', 'Coup de fourche', 2, 'enemy', [
        { t: 'hitTarget', n: 2 },
        { t: 'weakenTarget', atk: 1 },
    ]),
    s('chatouilles', 'Chatouilles infernales', 2, 'enemy', [{ t: 'sleepTarget' }, { t: 'hurtHeart', n: 1 }]),
    s('bannissement', 'Portail de bannissement', 2, 'enemy', [{ t: 'bounceTarget' }]),
    s('pacte_brulant', 'Pacte brûlant', 2, 'none', [
        { t: 'discardEnemy', n: 1 },
        { t: 'draw', n: 1 },
    ]),

    // ----- 3 -----
    c('allumeuse', 'Allumeuse de bûchers', 3, 2, 2, { tags: ['demoniste'], onPlay: [{ t: 'hitAllEnemies', n: 1 }] }),
    c('baveux', 'Molosse baveux', 3, 3, 2, { tags: ['bete'], kw: ['raid'], onDeath: [{ t: 'hitEnemy', n: 1 }] }),
    c('videur', 'Videur infernal', 3, 3, 3, { tags: ['demon'], kw: ['rempart'] }),
    c('cuistot', 'Cuistot des enfers', 3, 2, 2, { tags: ['demon'], onPlay: [{ t: 'buffAdjacent', atk: 1, hp: 1 }] }),
    c('tambourineur', 'Tambourineur des abîmes', 3, 2, 3, {
        tags: ['demon'],
        onPlay: [{ t: 'buffAllies', atk: 1, hp: 0 }],
    }),
    c('tortue', 'Tortue de magma', 3, 1, 3, { tags: ['bete'], kw: ['armure', 'rempart'] }),
    c('croque_mort', 'Croque-mort infernal', 3, 2, 3, {
        tags: ['demon'],
        scaling: [{ stat: 'atk', amount: 1, when: { c: 'dead' } }],
    }),
    c('croupier', 'Croupier infernal', 3, 2, 3, { tags: ['demon'], onPlay: [{ t: 'draw', n: 1 }] }),
    s('geyser', 'Geyser de lave', 3, 'enemy', [
        { t: 'hitTarget', n: 2 },
        { t: 'hitAllEnemies', n: 1 },
    ]),
    s('farandole', 'Farandole des diablotins', 3, 'none', [{ t: 'summon', id: sid('diablotin'), n: 3 }]),
    s('marche', 'Marché conclu', 3, 'none', [
        { t: 'draw', n: 1 },
        { t: 'hurtHeart', n: 1 },
    ]),

    // ----- 4 -----
    c('gueule', 'Gueule de l’enfer', 4, 4, 4, { tags: ['demon'], kw: ['rempart'] }),
    c('juge', 'Juge des enfers', 4, 3, 4, { tags: ['demon'], onPlay: [{ t: 'hitEnemy', n: 2 }] }),
    c('scarabee', 'Scarabée de lave', 4, 3, 4, { tags: ['bete'], kw: ['armure'] }),
    c('maitre_chanteur', 'Maître chanteur', 4, 2, 4, { tags: ['demoniste'], onPlay: [{ t: 'discardEnemy', n: 1 }] }),
    c('cavaliere', 'Cavalière de braise', 4, 4, 3, { tags: ['demon'], kw: ['raid', 'perforant'] }),
    c('dresseuse', 'Dresseuse de molosses', 4, 2, 3, {
        tags: ['demoniste'],
        onPlay: [{ t: 'summon', id: sid('molosse'), n: 1 }],
    }),
    c('kerbi', 'Kerbi, chiot de Cerbère', 4, 3, 2, {
        tags: ['bete'],
        kw: ['raid'],
        onPlay: [{ t: 'summon', id: sid('molosse'), n: 1 }],
    }),
    c('zagzag', 'Zagzag, roi des diablotins', 4, 3, 3, {
        tags: ['diablotin'],
        onDeath: [{ t: 'summon', id: sid('diablotin'), n: 3 }],
    }),
    s('tempete', 'Tempête de cendres', 4, 'none', [
        { t: 'hitAllEnemies', n: 1 },
        { t: 'draw', n: 1 },
    ]),

    // ----- 5 -----
    c('avaleur', 'Démon avaleur de feu', 5, 4, 5, { tags: ['demon'], onPlay: [{ t: 'hitEnemy', n: 2 }] }),
    c('sorciere_volcans', 'Sorcière des volcans', 5, 3, 4, {
        tags: ['sorcier'],
        onPlay: [
            { t: 'hitAllEnemies', n: 1 },
            { t: 'hitEnemy', n: 2 },
        ],
    }),
    c('mephisto', 'Méphisto, marchand d’âmes', 5, 4, 4, { tags: ['demon'], onPlay: [{ t: 'draw', n: 2 }] }),
    c('belphegor', 'Belphégor le Paresseux', 5, 7, 8, { tags: ['demon'], kw: ['rempart'], sleeps: 'day' }),
    c('asmodee', 'Asmodée, prince des pactes', 5, 4, 4, {
        tags: ['demon'],
        onPlay: [
            { t: 'draw', n: 1 },
            { t: 'hurtHeart', n: 1 },
        ],
    }),
    s('eruption', 'Éruption', 6, 'none', [
        { t: 'hitAllEnemies', n: 2 },
        { t: 'hurtHeart', n: 1 },
    ]),

    // ----- 6 -----
    c('grand_cornu', 'Le Grand Cornu', 6, 6, 6, { tags: ['demon'], kw: ['perforant'] }),
    c('gorgoth', 'Gorgoth, Souffle-des-abîmes', 6, 4, 5, {
        tags: ['demon'],
        onPlay: [{ t: 'bounceAllEnemies', maxCost: 2 }],
    }),
    c('leviathan', 'Le Léviathan de lave', 6, 6, 6, {
        tags: ['bete'],
        kw: ['rempart'],
        onPlay: [{ t: 'hitAllEnemies', n: 1 }],
    }),
    c('vortigern', 'Vortigern, l’Ouvreur de portails', 6, 4, 5, {
        tags: ['demoniste'],
        onPlay: [
            { t: 'summon', id: sid('molosse'), n: 1 },
            { t: 'summon', id: sid('diablotin'), n: 1 },
        ],
    }),
    c('lucifuge', 'Lucifuge, l’Étoile déchue', 6, 6, 6, {
        tags: ['demon'],
        kw: ['perforant'],
        onPlay: [{ t: 'hitAllEnemies', n: 1 }],
    }),
];

/** Raretés (les absentes sont classiques). */
export const RARITY_DEMONS4: Record<string, 'rare' | 'legendaire'> = {
    de_pickpocket: 'rare',
    de_soufflet: 'rare',
    de_chauffard: 'rare',
    de_s_bannissement: 'rare',
    de_s_pacte_brulant: 'rare',
    de_tambourineur: 'rare',
    de_tortue: 'rare',
    de_croque_mort: 'rare',
    de_croupier: 'rare',
    de_s_marche: 'rare',
    de_maitre_chanteur: 'rare',
    de_cavaliere: 'rare',
    de_dresseuse: 'rare',
    de_sorciere_volcans: 'rare',
    de_s_eruption: 'rare',
    de_grand_cornu: 'rare',
    de_kerbi: 'legendaire',
    de_zagzag: 'legendaire',
    de_mephisto: 'legendaire',
    de_belphegor: 'legendaire',
    de_gorgoth: 'legendaire',
    de_leviathan: 'legendaire',
    de_vortigern: 'legendaire',
    de_asmodee: 'legendaire',
    de_lucifuge: 'legendaire',
};

/** Légendaires au design pleine illustration (les cartes d'or en font aussi partie). */
export const FULL_ART_DEMONS4 = new Set<string>(['de_leviathan', 'de_vortigern', 'de_asmodee', 'de_lucifuge']);
/** Cartes d'or : illustration gravée dorée. */
export const FULL_GOLD_DEMONS4 = new Set<string>(['de_asmodee', 'de_lucifuge']);

/** Réaction au Jour / à la Nuit (cartes sans effet de cycle propre, voir src/cards/cycle.ts). */
export const CYCLE_DEMONS4: Record<string, ['atk' | 'hp', number, 'day' | 'night']> = {
    de_tison: ['atk', 1, 'night'],
    de_baveux: ['atk', 1, 'night'],
    de_videur: ['hp', 1, 'night'],
    de_juge: ['atk', 1, 'day'],
    de_scarabee: ['hp', 1, 'day'],
    de_gueule: ['hp', 1, 'night'],
};

/** Description de l'illustration (style cartoon comique, voir art/prompts/cartes.mjs). */
export const ART_DEMONS4: [string, string][] = [
    [
        'de_paillasson',
        "Paillasson des enfers : petit démon rouge aplati par terre devant une porte en fer, inscription « BIENVENUE » brodée sur le dos, une botte qui s'essuie sur lui, il sourit quand même.",
    ],
    [
        'de_noctambule',
        'Diablotin noctambule : diablotin violet en pyjama rayé et bonnet de nuit à cornes, qui ronfle en plein soleil sous un parasol noir, une lanterne éteinte à la main.',
    ],
    [
        'de_cracheuse',
        "Cracheuse d'étincelles : petite démoniste encapuchonnée qui crache des gerbes d'étincelles comme un feu d'artifice, joues gonflées, étoiles dans la nuit derrière elle.",
    ],
    [
        'de_tison',
        'Tison grognon : petit morceau de bois incandescent avec des bras, sourcils froncés et bras croisés, une volute de fumée noire au-dessus de la tête comme un nuage de mauvaise humeur.',
    ],
    [
        'de_pickpocket',
        'Diablotin pickpocket : diablotin rouge à masque de voleur qui file sur la pointe des pieds avec une carte à jouer volée qui fume dans sa main, langue tirée.',
    ],
    [
        'de_s_pichenette',
        "Pichenette infernale (sort) : énorme main rouge griffue qui donne une pichenette sur un cœur de pierre, l'étincelle de l'impact et une petite fissure.",
    ],
    [
        'de_portier',
        "Portier des enfers : démon en livrée de portier d'hôtel, casquette entre les cornes, qui tient ouverte une porte d'où sortent des flammes, air très professionnel.",
    ],
    [
        'de_jongleur',
        'Diablotin jongleur : diablotin perché sur un monocycle qui jongle avec trois boules de feu, une qui lui tombe sur la tête.',
    ],
    [
        'de_insomniaque',
        'Démoniste insomniaque : démoniste aux énormes cernes violets, tasse fumante à la main, qui lit un grimoire à la bougie en pleine nuit, les yeux grands ouverts.',
    ],
    [
        'de_bouc',
        "Bouc émissaire : bouc noir aux petites cornes enflammées, l'air résigné, avec une cible peinte sur le flanc et une pancarte « C'EST LUI » accrochée au cou.",
    ],
    [
        'de_soufflet',
        'Diablotin à soufflet : diablotin qui actionne un grand soufflet de forge, souffle de flammes qui balaie le sol, ses propres sourcils roussis.',
    ],
    [
        'de_chauffard',
        "Diablotin chauffard : diablotin en lunettes d'aviateur au volant d'un petit chariot de mine en flammes, à toute vitesse, traînée de feu derrière lui.",
    ],
    [
        'de_s_fourche',
        "Coup de fourche (sort) : fourche rouge à trois dents qui pique le derrière d'un chevalier qui bondit en l'air, casque qui s'envole.",
    ],
    [
        'de_s_chatouilles',
        "Chatouilles infernales (sort) : deux diablotins qui chatouillent un ogre avec des plumes noires, il rit aux larmes, roule par terre et s'endort épuisé.",
    ],
    [
        'de_s_bannissement',
        'Portail de bannissement (sort) : portail tourbillonnant violet qui aspire un guerrier ennemi par les pieds, un diablotin qui lui fait au revoir avec un mouchoir.',
    ],
    [
        'de_s_pacte_brulant',
        "Pacte brûlant (sort) : contrat en parchemin qui s'enflamme entre deux mains griffues, une carte ennemie qui part en fumée au-dessus.",
    ],
    [
        'de_allumeuse',
        'Allumeuse de bûchers : démoniste en robe rouge qui allume une rangée de bûchers avec une longue allumette géante, sourire satisfait.',
    ],
    [
        'de_baveux',
        'Molosse baveux : gros chien infernal noir qui court en bavant des gouttes de lave, langue pendante, flammes sur le dos.',
    ],
    [
        'de_videur',
        'Videur infernal : démon baraqué en tee-shirt noir trop petit, bras croisés devant une corde de velours rouge, oreillette, regard qui dit « pas ce soir ».',
    ],
    [
        'de_cuistot',
        'Cuistot des enfers : démon ventru en toque blanche qui fait sauter des saucisses dans une poêle sur un feu de lave, deux diablotins qui tendent leurs assiettes.',
    ],
    [
        'de_tambourineur',
        'Tambourineur des abîmes : démon qui frappe un énorme tambour en peau de dragon avec des os, ondes de choc rouges, diablotins qui dansent autour.',
    ],
    [
        'de_tortue',
        'Tortue de magma : grosse tortue dont la carapace est un petit volcan qui fume, air placide, des flèches qui rebondissent dessus.',
    ],
    [
        'de_croque_mort',
        "Croque-mort infernal : démon maigre en haut-de-forme et redingote noire qui prend les mesures d'un cercueil avec un mètre ruban, sourire en coin.",
    ],
    [
        'de_croupier',
        'Croupier infernal : démon à visière verte derrière une table de jeu en flammes, qui distribue des cartes à une vitesse folle, dés rouges qui roulent.',
    ],
    [
        'de_s_geyser',
        "Geyser de lave (sort) : jet de lave qui jaillit du sol sous les pieds d'un soldat projeté en l'air, gouttes brûlantes qui pleuvent sur ses camarades.",
    ],
    [
        'de_s_farandole',
        'Farandole des diablotins (sort) : trois diablotins qui dansent en file en se tenant par la queue, sourires béats, petites flammes sous leurs pieds.',
    ],
    [
        'de_s_marche',
        'Marché conclu (sort) : poignée de main entre une main griffue rouge et une main humaine, la main humaine qui prend feu, contrat signé qui flotte au-dessus.',
    ],
    [
        'de_gueule',
        "Gueule de l'enfer : immense bouche de pierre plantée dans le sol, crocs de lave, langue rouge qui sort comme un tapis d'entrée, fumée qui s'échappe.",
    ],
    [
        'de_juge',
        "Juge des enfers : démon en perruque poudrée et robe noire qui abat un marteau enflammé sur son pupitre, une étincelle qui file vers l'accusé.",
    ],
    [
        'de_scarabee',
        'Scarabée de lave : scarabée géant à carapace de roche noire veinée de lave, qui pousse une boule de feu comme un bousier, très fier.',
    ],
    [
        'de_maitre_chanteur',
        'Maître chanteur : démoniste en costume de chef de chœur qui chante à pleins poumons, une carte ennemie qui brûle dans sa main levée, notes de musique enflammées.',
    ],
    [
        'de_cavaliere',
        'Cavalière de braise : démone en armure noire montée sur un cheval fait de braises, lance de feu pointée en avant, crinière de flammes au vent.',
    ],
    [
        'de_dresseuse',
        'Dresseuse de molosses : démoniste en tenue de dompteuse avec un fouet enflammé, un molosse infernal qui saute à travers un cerceau de feu.',
    ],
    [
        'de_kerbi',
        'Kerbi, chiot de Cerbère : chiot infernal à trois têtes, une qui mord une balle, une qui bave, une qui dort, qui court en remuant la queue enflammée.',
    ],
    [
        'de_zagzag',
        'Zagzag, roi des diablotins : diablotin dodu sur un trône trop grand, couronne de travers sur les cornes, des dizaines de diablotins cachés sous sa cape.',
    ],
    [
        'de_s_tempete',
        'Tempête de cendres (sort) : tourbillon de cendres grises et de braises qui balaie un champ de bataille, soldats qui toussent et se cachent les yeux.',
    ],
    [
        'de_avaleur',
        'Démon avaleur de feu : démon de foire musclé qui avale une épée enflammée puis recrache une grande flamme, public de diablotins ébahi.',
    ],
    [
        'de_sorciere_volcans',
        "Sorcière des volcans : sorcière démoniaque perchée au bord d'un cratère, chapeau pointu fumant, qui touille la lave du volcan avec un grand bâton.",
    ],
    [
        'de_mephisto',
        "Méphisto, marchand d'âmes : démon élégant à barbiche et cape rouge derrière un étal de bocaux contenant de petites âmes, étiquettes de prix, sourire commercial.",
    ],
    [
        'de_belphegor',
        "Belphégor le Paresseux : énorme démon affalé dans un fauteuil de lave, télécommande à la main, ventre rond, qui ronfle pendant que des diablotins l'éventent.",
    ],
    [
        'de_asmodee',
        "Asmodée, prince des pactes : prince démon élancé aux cornes recourbées, debout de trois quarts, qui tend un long contrat déroulé d'une main et une plume de l'autre, sourire en coin, cape qui flotte.",
    ],
    [
        'de_s_eruption',
        'Éruption (sort) : volcan qui explose en plein champ de bataille, pluie de rochers en feu, ennemis qui courent dans tous les sens.',
    ],
    [
        'de_grand_cornu',
        "Le Grand Cornu : démon gigantesque aux cornes si longues qu'elles se coincent dans le plafond d'une caverne, qui charge quand même en arrachant la pierre.",
    ],
    [
        'de_gorgoth',
        "Gorgoth, Souffle-des-abîmes : démon colossal aux joues gonflées qui souffle une tempête violette, petites créatures ennemies emportées en l'air comme des feuilles mortes.",
    ],
    [
        'de_leviathan',
        "Le Léviathan de lave : dans la moitié haute, un serpent de mer colossal fait de roche et de lave qui surgit d'un océan de feu, gueule ouverte en rugissant ; en bas, un port en ruines aux bateaux en flammes, ciel rouge strié d'éclairs, minuscules soldats qui fuient sur les quais.",
    ],
    [
        'de_vortigern',
        "Vortigern, l'Ouvreur de portails : dans la moitié haute, un grand démoniste en robe pourpre, bras levés, qui ouvre un immense portail tourbillonnant dans le ciel ; molosses infernaux et diablotins qui en jaillissent en cascade ; en bas, une plaine de roche noire craquelée de lave, cercle runique enflammé au sol.",
    ],
    [
        'de_lucifuge',
        "Lucifuge, l'Étoile déchue : grand démon aux ailes de chauve-souris immenses déployées, qui descend en piqué une épée à la main, cornes en couronne, regard fier, cheveux et cape qui flottent vers le haut.",
    ],
];
