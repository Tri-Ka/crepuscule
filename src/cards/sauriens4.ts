// Extension « Grand Horizon » des Sauriens : 36 cartes, pour atteindre 300 (complétion des peuples).
// Les Sauriens gagnent tout ce qui leur manquait : chasseurs nocturnes, griffes et cornes qui percent (Perforant),
// cris primitifs qui font lâcher prise (défausse), coups de queue et crues qui renvoient l'ennemi, rites de mue et
// prêtresses du Dieu-Crocodile qui ramènent les morts, œufs et bestioles qui frappent encore en mourant.
// Peuple un peu faible après la refonte 1–7 : cartes calées de 0 à +0,5 Lueur au barème (outils/bareme.ts).
import { builder, blessAll, trapAll, grow } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';
import type { Card } from '../types.ts';

const { creature: c, spell: s } = builder('sauriens');

Object.assign(NAMES_EN, {
    sa_gecko_minuit: 'Midnight Gecko',
    sa_cracheur_nuit: 'Night Spitter',
    sa_raptor_faucille: 'Sickle-Claw Raptor',
    sa_cornu_sables: 'Sand Horned Beast',
    sa_s_gueule_sables: 'Maw of the Sands',
    sa_s_oeil_temple: 'Eye of the Temple',
    sa_s_nids_chauds: 'Warm Nests',
    sa_s_langue_empoisonnee: 'Poisoned Tongue',
    sa_s_choeur_grenouilles: 'Frog Chorus',
    sa_s_cri_primitif: 'Primal Shriek',
    sa_s_eclosion_masse: 'Mass Hatching',
    sa_s_crue_soudaine: 'Sudden Flood',
    sa_s_coup_queue: 'Tail Swipe',
    sa_s_retour_anciens: 'Return of the Ancients',
    sa_s_souvenir_ecailles: 'Memory of Scales',
    sa_grenouille_bombe: 'Bomb Frog',
    sa_crapaud_explosif: 'Bursting Toad',
    sa_vieille_couveuse: 'Old Brooder',
    sa_lezard_encens: 'Incense Lizard',
    sa_cameleon_voleur: 'Thief Chameleon',
    sa_oeufs_sangsues: 'Leech Eggs',
    sa_patriarche_crocos: 'Crocodile Patriarch',
    sa_tortue_memoire: 'Memory Tortoise',
    sa_cracheur_portee: 'Long-Range Spitter',
    sa_serpent_hypnotique: 'Hypnotic Great Serpent',
    sa_hurleur_mangroves: 'Mangrove Howler',
    sa_sonneur_conque: 'Conch Blower',
    sa_tortue_tsunami: 'Tsunami Turtle',
    sa_varan_marees: 'Tide Monitor',
    sa_pretresse_ombok: 'Priestess of Ombok',
    sa_savant_marais: 'Swamp Scientist',
    sa_mere_tortue: 'Beach Mother Turtle',
    sa_alligator_albinos: 'Albino Alligator',
    sa_serpent_plumes: 'Feathered Serpent, Sun’s Herald',
    sa_lezard_coureur: 'Runner Lizard',
    sa_roi_tyran: 'Tyrant Lizard King',
});

export const SAURIENS4: Card[] = [
    // ===== Chasseurs nocturnes, griffes et cornes =====
    c('gecko_minuit', 'Gecko de minuit', 2, 3, 4, {
        tags: ['lezard'],
        sleeps: 'day',
        weapon: 'griffes',
        figures: [{ kind: 'reptile' }],
    }),
    c('cracheur_nuit', 'Cracheur de nuit', 4, 6, 6, {
        tags: ['lezard', 'cracheur'],
        kw: ['venin'],
        sleeps: 'day',
        weapon: 'crocs',
        figures: [{ kind: 'reptile' }],
    }),
    c('raptor_faucille', 'Raptor à griffe-faucille', 3, 3, 3, {
        tags: ['lezard'],
        kw: ['perforant'],
        weapon: 'griffes',
        figures: [{ kind: 'reptile' }],
    }),
    c('cornu_sables', 'Cornu des sables', 5, 5, 6, {
        tags: ['bete'],
        kw: ['perforant', 'rempart'],
        weapon: 'contondant',
        figures: [{ kind: 'reptile' }],
    }),
    c('lezard_coureur', 'Lézard coureur', 1, 1, 2, {
        tags: ['lezard'],
        kw: ['raid'],
        weapon: 'griffes',
        figures: [{ kind: 'reptile' }],
    }),

    // ===== Sorts du marais =====
    s('gueule_sables', 'Gueule des sables', 3, 'enemy', [{ t: 'killTargetIfHpLE', n: 4 }]),
    s('oeil_temple', 'Œil du temple', 3, 'none', [{ t: 'hurtHeart', n: 2 }, { t: 'draw', n: 1 }]),
    s('nids_chauds', 'Nids chauds', 3, 'none', [blessAll({ atk: 1, hp: 2 })]),
    s('langue_empoisonnee', 'Langue empoisonnée', 2, 'none', [{ t: 'poisonEnemy' }, { t: 'healHeart', n: 2 }]),
    s('choeur_grenouilles', 'Chœur des grenouilles', 2, 'none', [{ t: 'sleepEnemy' }, { t: 'draw', n: 1 }]),
    s('cri_primitif', 'Cri primitif', 2, 'none', [{ t: 'discardEnemy', n: 1 }, { t: 'healHeart', n: 1 }]),
    s('eclosion_masse', 'Grande éclosion de la plage', 4, 'none', [{ t: 'summonFromDeck', n: 2 }]),
    s('crue_soudaine', 'Crue soudaine', 4, 'none', [{ t: 'bounceAllEnemies', maxCost: 2 }]),
    s('coup_queue', 'Coup de queue', 2, 'enemy', [{ t: 'bounceTarget' }]),
    s('retour_anciens', 'Retour des Anciens', 5, 'none', [{ t: 'reviveFromGrave', n: 2 }]),
    s('souvenir_ecailles', 'Souvenir des écailles', 2, 'none', [{ t: 'returnFromGrave', n: 2 }]),

    // ===== Ils frappent encore en mourant =====
    c('grenouille_bombe', 'Grenouille-bombe', 2, 1, 2, {
        tags: ['grenouille'],
        onDeath: [{ t: 'hitEnemy', n: 2 }],
        figures: [{ kind: 'animal' }],
    }),
    c('crapaud_explosif', 'Crapaud explosif', 3, 2, 3, {
        tags: ['grenouille'],
        onDeath: [{ t: 'hitAllEnemies', n: 1 }],
        figures: [{ kind: 'animal' }],
    }),
    c('vieille_couveuse', 'Vieille couveuse', 4, 4, 5, {
        tags: ['lezard'],
        onDeath: [blessAll({ atk: 1, hp: 1 })],
        weapon: 'griffes',
        figures: [{ kind: 'reptile' }],
    }),
    c('lezard_encens', 'Lézard-encensoir', 2, 2, 2, {
        tags: ['lezard', 'chaman'],
        onDeath: [{ t: 'sleepEnemy' }],
        weapon: 'contondant',
        figures: [{ kind: 'reptile' }],
    }),
    c('cameleon_voleur', 'Caméléon voleur', 3, 3, 4, {
        tags: ['cameleon'],
        onDeath: [{ t: 'discardEnemy', n: 1 }],
        weapon: 'mains',
        figures: [{ kind: 'reptile' }],
    }),
    c('oeufs_sangsues', 'Œufs de sangsues', 2, 0, 3, {
        tags: ['oeuf'],
        onDeath: [trapAll({ poison: true })],
        figures: [{ kind: 'objet' }],
    }),
    c('patriarche_crocos', 'Patriarche des crocos', 5, 5, 5, {
        tags: ['crocodile'],
        onDeath: [{ t: 'buffAllies', atk: 1, hp: 1 }],
        weapon: 'crocs',
        figures: [{ kind: 'reptile' }, { kind: 'reptile', n: 3 }],
    }),
    c('tortue_memoire', 'Tortue-mémoire', 3, 2, 5, {
        tags: ['tortue'],
        onDeath: [{ t: 'returnFromGrave', n: 1 }],
        weapon: 'crocs',
        figures: [{ kind: 'reptile' }],
    }),

    // ===== Ce qu'ils font en arrivant =====
    c('cracheur_portee', 'Cracheur à longue portée', 3, 2, 4, {
        tags: ['lezard', 'cracheur'],
        onPlay: [{ t: 'hurtHeart', n: 1 }],
        weapon: 'crocs',
        figures: [{ kind: 'reptile' }],
    }),
    c('serpent_hypnotique', 'Grand serpent hypnotique', 6, 4, 6, {
        tags: ['serpent'],
        onPlay: [{ t: 'sleepAllEnemies' }],
        weapon: 'crocs',
        figures: [{ kind: 'reptile' }, { kind: 'homme', n: 2 }],
    }),
    c('hurleur_mangroves', 'Hurleur des mangroves', 3, 3, 3, {
        tags: ['lezard'],
        onPlay: [{ t: 'discardEnemy', n: 1 }],
        weapon: 'griffes',
        figures: [{ kind: 'reptile' }],
    }),
    c('sonneur_conque', 'Sonneur de conque', 4, 3, 3, {
        tags: ['lezard'],
        onPlay: [{ t: 'summonFromDeck', n: 1 }],
        weapon: 'mains',
        figures: [{ kind: 'reptile' }],
    }),
    c('tortue_tsunami', 'Tortue-tsunami', 6, 5, 6, {
        tags: ['tortue'],
        onPlay: [{ t: 'bounceAllEnemies', maxCost: 2 }],
        weapon: 'crocs',
        figures: [{ kind: 'reptile' }],
    }),
    c('varan_marees', 'Varan des marées', 4, 3, 4, {
        tags: ['lezard'],
        onPlay: [{ t: 'bounceEnemy' }],
        weapon: 'crocs',
        figures: [{ kind: 'reptile' }],
    }),
    c('pretresse_ombok', 'Prêtresse d’Ombok', 5, 3, 6, {
        tags: ['chaman'],
        onPlay: [{ t: 'reviveFromGrave', n: 1 }],
        weapon: 'contondant',
        figures: [{ kind: 'reptile' }],
    }),
    c('savant_marais', 'Savant du marais', 3, 2, 3, {
        tags: ['chaman'],
        onPlay: [{ t: 'returnFromGrave', n: 1 }],
        weapon: 'mains',
        figures: [{ kind: 'reptile' }],
    }),

    // ===== Grands du marais =====
    c('mere_tortue', 'Mère-tortue de la plage', 4, 2, 6, {
        tags: ['tortue'],
        kw: ['rempart'],
        onPlay: [{ t: 'healHeart', n: 2 }],
        weapon: 'crocs',
        figures: [{ kind: 'reptile' }],
    }),
    c('alligator_albinos', 'Alligator albinos', 5, 5, 6, {
        tags: ['crocodile'],
        kw: ['rempart'],
        grow: [grow('hp', 1, 'day')],
        weapon: 'crocs',
        figures: [{ kind: 'reptile' }],
    }),
    c('serpent_plumes', 'Serpent à plumes, Messager du soleil', 6, 5, 5, {
        tags: ['serpent'],
        onPlay: [
            { t: 'buffAllies', atk: 1, hp: 1 },
            { t: 'healHeart', n: 2 },
        ],
        weapon: 'crocs',
        figures: [{ kind: 'reptile' }],
    }),
    c('roi_tyran', 'Roi-lézard tyran', 6, 7, 7, {
        tags: ['lezard'],
        kw: ['raid'],
        weapon: 'crocs',
        figures: [{ kind: 'reptile' }],
    }),
];

/** Raretés (les autres cartes sont classiques). */
export const RARITY_SAURIENS4: Record<string, 'rare' | 'legendaire'> = {
    sa_cracheur_nuit: 'rare',
    sa_cornu_sables: 'rare',
    sa_s_gueule_sables: 'rare',
    sa_s_oeil_temple: 'rare',
    sa_s_eclosion_masse: 'rare',
    sa_s_crue_soudaine: 'rare',
    sa_s_retour_anciens: 'rare',
    sa_vieille_couveuse: 'rare',
    sa_patriarche_crocos: 'rare',
    sa_tortue_tsunami: 'rare',
    sa_pretresse_ombok: 'rare',
    sa_alligator_albinos: 'rare',
    sa_roi_tyran: 'rare',
    sa_serpent_hypnotique: 'legendaire',
    sa_serpent_plumes: 'legendaire',
};

/**
 * Description de chaque illustration (planches Codex). Une dizaine de clins d'œil : Gueule des sables et Cornu des
 * sables (Star Wars), Œil du temple, Tortue-mémoire et Crue soudaine (Seigneur des Anneaux), Savant du marais, Caméléon
 * voleur, Coup de queue et Langue empoisonnée (Marvel), Vieille couveuse (Game of Thrones).
 */
export const ART_SAURIENS4: [string, string][] = [
    ['sa_gecko_minuit', 'Gecko de minuit : gecko aux yeux immenses et lumineux collé la tête en bas sous une branche, au clair de lune, prêt à bondir.'],
    ['sa_cracheur_nuit', 'Cracheur de nuit : homme-lézard noir aux écailles bleutées qui crache un jet de venin luminescent dans l’obscurité du marais.'],
    ['sa_raptor_faucille', 'Raptor à griffe-faucille : raptor à plumes vertes en plein saut, grande griffe recourbée levée, gueule ouverte.'],
    ['sa_cornu_sables', 'Cornu des sables : énorme bête à trois cornes et collerette osseuse qui charge dans une tempête de sable, montée par un petit nomade emmitouflé de bandelettes qui brandit un bâton crochu.'],
    ['sa_lezard_coureur', 'Lézard coureur : petit lézard qui court debout sur ses pattes arrière à toute vitesse sur l’eau, éclaboussures derrière lui.'],
    ['sa_s_gueule_sables', 'Gueule des sables : immense gueule dentée ouverte au fond d’une fosse de sable, des tentacules en sortent et agrippent un soldat ennemi qui glisse.'],
    ['sa_s_oeil_temple', 'Œil du temple : au sommet d’une pyramide de pierre dans la jungle, un œil de feu immense et sans paupière brille entre deux pointes, rayon de flammes.'],
    ['sa_s_nids_chauds', 'Nids chauds : nids d’œufs mouchetés posés sur des pierres chaudes au soleil, une vapeur douce monte, des bébés lézards pointent le museau.'],
    ['sa_s_langue_empoisonnee', 'Langue empoisonnée : caméléon noir et luisant aux crocs blancs démesurés qui déroule une immense langue verte vers un guerrier ennemi terrifié.'],
    ['sa_s_choeur_grenouilles', 'Chœur des grenouilles : grenouilles alignées sur des nénuphars qui coassent en chœur sous la lune, un soldat ennemi s’endort, appuyé sur sa lance.'],
    ['sa_s_cri_primitif', 'Cri primitif : homme-lézard debout sur un rocher qui pousse un cri terrible, gueule grande ouverte, des ennemis lâchent leurs armes de terreur.'],
    ['sa_s_eclosion_masse', 'Grande éclosion de la plage : des dizaines d’œufs qui éclosent en même temps sur une plage, bébés lézards et crocodileaux qui se précipitent vers l’eau.'],
    ['sa_s_crue_soudaine', 'Crue soudaine : des palétuviers géants et vivants brisent une digue de pierre, la vague de boue emporte une tour ennemie et ses petits soldats.'],
    ['sa_s_coup_queue', 'Coup de queue : crocodile géant qui attrape un chevalier ennemi par la cape et le fracasse de gauche à droite sur le sol, en grognant « minable ».'],
    ['sa_s_retour_anciens', 'Retour des Anciens : momies d’hommes-lézards bandelées qui se relèvent de leurs sarcophages de pierre dans un temple, yeux qui s’allument en vert.'],
    ['sa_s_souvenir_ecailles', 'Souvenir des écailles : vieille chamane qui étale sur une pierre des mues d’écailles, chacune laisse apparaître l’image lumineuse d’un guerrier tombé.'],
    ['sa_grenouille_bombe', 'Grenouille-bombe : grosse grenouille rouge gonflée comme un ballon, qui tremble et rougit, sur le point d’éclater.'],
    ['sa_crapaud_explosif', 'Crapaud explosif : crapaud pustuleux qui explose en nuage de bave verte, des gouttes partent dans tous les sens.'],
    ['sa_vieille_couveuse', 'Vieille couveuse : femelle lézard aux écailles d’argent qui sort indemne d’un bûcher en flammes, trois bébés lézards à collerette accrochés à elle, au lever du jour.'],
    ['sa_lezard_encens', 'Lézard-encensoir : homme-lézard qui balance un encensoir d’où sort une épaisse fumée violette soporifique, regard ensommeillé.'],
    ['sa_cameleon_voleur', 'Caméléon voleur : caméléon à moitié invisible coiffé d’un casque doré à longues cornes recourbées, qui file avec un sac de butin, sourire narquois.'],
    ['sa_oeufs_sangsues', 'Œufs de sangsues : grappe d’œufs gluants et translucides accrochés à une racine, des petites sangsues remuent à l’intérieur.'],
    ['sa_patriarche_crocos', 'Patriarche des crocos : vieux crocodile énorme aux dents ébréchées allongé sur une berge, entouré de jeunes crocodiles qui l’écoutent.'],
    ['sa_tortue_memoire', 'Tortue-mémoire : très vieille tortue immense couverte de mousse et de jeunes arbres, aux yeux lents et sages, qui parle très lentement à deux petits lézards impatients.'],
    ['sa_cracheur_portee', 'Cracheur à longue portée : homme-lézard maigre qui crache un long jet de venin par-dessus un mur de pierre, en visant de loin.'],
    ['sa_serpent_hypnotique', 'Grand serpent hypnotique : serpent géant dressé, yeux en spirales colorées, deux soldats humains à peau claire, en casque de fer et cotte de mailles, le fixent, bouche ouverte, complètement hypnotisés.'],
    ['sa_hurleur_mangroves', 'Hurleur des mangroves : homme-lézard accroupi sur une racine de palétuvier qui hurle, crête dressée, oiseaux qui s’envolent paniqués.'],
    ['sa_sonneur_conque', 'Sonneur de conque : homme-lézard qui souffle dans une grande conque au bord du lac, des silhouettes de guerriers sauriens émergent de l’eau.'],
    ['sa_tortue_tsunami', 'Tortue-tsunami : tortue colossale qui sort de la mer en soulevant une vague géante, de petits bateaux ennemis glissent sur sa carapace.'],
    ['sa_varan_marees', 'Varan des marées : grand varan qui attrape un ennemi par le pied et le traîne vers la mer, sable qui vole.'],
    ['sa_pretresse_ombok', 'Prêtresse d’Ombok : prêtresse lézarde en coiffe de crocodile doré qui lève les bras devant un autel, une silhouette de guerrier mort se relève dans la lumière.'],
    ['sa_savant_marais', 'Savant du marais : homme-lézard en tablier de cuir taché, lunettes rondes sur le museau, penché sur des fioles bouillonnantes, une manche vide de tunique pend à son côté.'],
    ['sa_mere_tortue', 'Mère-tortue de la plage : grande tortue de mer qui protège ses œufs enterrés dans le sable, carapace en bouclier face à des mouettes qui piquent.'],
    ['sa_alligator_albinos', 'Alligator albinos : alligator entièrement blanc aux yeux rouges qui prend le soleil sur un rocher, impassible, d’autres crocodiles gardent leurs distances.'],
    ['sa_serpent_plumes', 'Serpent à plumes, Messager du soleil : immense serpent couvert de plumes vertes et dorées qui s’enroule autour d’une pyramide au lever du soleil, rayons dorés.'],
    ['sa_roi_tyran', 'Roi-lézard tyran : énorme lézard bipède à grosse tête et petits bras, couronne de pierre de travers, il rugit au milieu de la jungle.'],
];
