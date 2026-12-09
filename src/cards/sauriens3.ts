// Extension « Marais engloutissant » des Sauriens : 30 cartes. Le marais avale l'ennemi (vase, sables, brume
// empoisonnée) et réchauffe les pontes des siens ; venin et grands crocodiles.
import { builder, atk, grow, trap, bless, trapAll, blessAll, blessNear, blessOwn } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';
import type { Card } from '../types.ts';

const { creature: c, spell: s } = builder('sauriens');

Object.assign(NAMES_EN, {
    sa_s_vase_marais: 'Marsh Ooze',
    sa_s_ponte_soleil: 'Sun Clutch',
    sa_s_brume_marais: 'Swamp Fog',
    sa_s_morsure_croco: 'Croc Bite',
    sa_s_jet_venin: 'Venom Jet',
    sa_s_peau_neuve: 'Fresh Skin',
    sa_s_chaleur_rochers: 'Basking Rocks',
    sa_s_marais_engloutissant: 'Engulfing Swamp',
    sa_tetard_geant: 'Giant Tadpole',
    sa_rainette_mortelle: 'Deadly Tree Frog',
    sa_lezard_sentinelle: 'Sentinel Lizard',
    sa_jeune_cracheur: 'Young Spitter',
    sa_tortue_moussue: 'Mossy Turtle',
    sa_caiman_embusque: 'Ambushing Caiman',
    sa_chaman_bourbier: 'Bog Shaman',
    sa_croco_vase: 'Mud Croc',
    sa_guerrier_ecailles: 'Scaled Warrior',
    sa_iguane_soleil: 'Sun Iguana',
    sa_grenouille_taureau: 'Bullfrog',
    sa_tortue_epines: 'Spiked-Shell Turtle',
    sa_cracheur_ancien: 'Elder Spitter',
    sa_chaman_crues: 'Flood Shaman',
    sa_varan_dunes: 'Dune Monitor',
    sa_dresseur_crocos: 'Croc Tamer',
    sa_crocodile_fleuves: 'Great River Crocodile',
    sa_basilic_ruines: 'Ruins Basilisk',
    sa_xoth: 'Xoth, Lord of the Sands',
    sa_grand_mere_ecaille: 'Grandmother Scale, Elder of the Marsh',
    sa_ssyrak: 'Ssyrak, Venom-Fang',
    sa_crocodile_roi: 'The Crocodile King',
});

export const SAURIENS3: Card[] = [
    // --- sorts ---
    s('vase_marais', 'Vase du marais', 1, 'enemySlot', [trap({ atk: -1, sleep: true })]),
    s('ponte_soleil', 'Ponte au soleil', 2, 'allySlot', [bless({ atk: 2, hp: 2 })]),
    s('brume_marais', 'Brume du marais', 3, 'none', [trapAll({ poison: true })]),
    s('morsure_croco', 'Morsure de croco', 2, 'enemy', [{ t: 'hitTarget', n: 2 }]),
    s('jet_venin', 'Jet de venin', 1, 'enemy', [{ t: 'poisonTarget' }, { t: 'hitTarget', n: 1 }]),
    s('peau_neuve', 'Peau neuve', 2, 'ally', [{ t: 'healTarget', n: 4 }, { t: 'armorTarget' }]),
    s('chaleur_rochers', 'Chaleur des rochers', 3, 'none', [{ t: 'buffAllies', atk: 1, hp: 1 }]),
    s('marais_engloutissant', 'Marais engloutissant', 4, 'none', [trapAll({ dmg: 2, sleep: true })]),

    // --- créatures ---
    c('tetard_geant', 'Têtard géant', 1, 1, 2, { tags: ['grenouille'], onDeath: [blessOwn({ atk: 1, hp: 1 })] }),
    c('rainette_mortelle', 'Rainette mortelle', 1, 0, 2, { tags: ['grenouille'], kw: ['venin'] }),
    c('lezard_sentinelle', 'Lézard sentinelle', 2, 3, 3, { tags: ['saurien'], sleeps: 'night' }),
    c('jeune_cracheur', 'Jeune cracheur', 2, 2, 2, { tags: ['saurien', 'cracheur'], onPlay: [{ t: 'poisonEnemy' }] }),
    c('tortue_moussue', 'Tortue moussue', 2, 0, 5, { tags: ['tortue'], kw: ['rempart'] }),
    c('caiman_embusque', 'Caïman embusqué', 2, 3, 2, { tags: ['croco'], onDeath: [blessOwn({ atk: 2 })] }),
    c('chaman_bourbier', 'Chaman du bourbier', 3, 2, 3, {
        tags: ['saurien', 'chaman'],
        onPlay: [blessNear({ atk: 1, hp: 1 })],
    }),
    c('croco_vase', 'Croco de la vase', 3, 4, 3, { tags: ['croco'], kw: ['venin'] }),
    c('guerrier_ecailles', 'Guerrier aux écailles', 3, 3, 4, { tags: ['saurien'], scaling: [atk(1, { c: 'day' })] }),
    c('iguane_soleil', 'Iguane du soleil', 3, 3, 3, { tags: ['saurien'], grow: [grow('atk', 1, 'day')] }),
    c('grenouille_taureau', 'Grenouille-taureau', 3, 3, 3, { tags: ['grenouille'], onPlay: [{ t: 'sleepEnemy' }] }),
    c('tortue_epines', 'Tortue à carapace d’épines', 4, 2, 7, { tags: ['tortue'], kw: ['rempart', 'armure'] }),
    c('cracheur_ancien', 'Cracheur ancien', 4, 3, 4, {
        tags: ['saurien', 'cracheur'],
        onPlay: [{ t: 'poisonAllEnemies' }],
    }),
    c('chaman_crues', 'Chaman des crues', 4, 3, 4, {
        tags: ['saurien', 'chaman'],
        onPlay: [trapAll({ dmg: 1, poison: true })],
    }),
    c('varan_dunes', 'Varan des dunes', 4, 5, 4, { tags: ['saurien'], kw: ['raid'] }),
    c('dresseur_crocos', 'Dresseur de crocos', 4, 3, 5, { tags: ['saurien'], onPlay: [blessNear({ atk: 2 })] }),
    c('crocodile_fleuves', 'Crocodile des grands fleuves', 5, 6, 6, { tags: ['croco'], kw: ['raid'] }),
    c('basilic_ruines', 'Basilic des ruines', 5, 5, 6, {
        tags: ['saurien'],
        onPlay: [{ t: 'sleepEnemy' }, { t: 'poisonEnemy' }],
    }),

    // --- légendaires ---
    c('xoth', 'Xoth, Seigneur des sables', 6, 7, 8, {
        tags: ['saurien'],
        onPlay: [trapAll({ dmg: 2, sleep: true })],
    }),
    c('grand_mere_ecaille', 'Grand-Mère Écaille, Doyenne du marais', 4, 2, 6, {
        tags: ['tortue'],
        kw: ['rempart'],
        onPlay: [blessAll({ hp: 2, armor: true })],
    }),
    c('ssyrak', 'Ssyrak, Croc-de-Venin', 5, 4, 5, {
        tags: ['saurien', 'cracheur'],
        kw: ['venin', 'raid'],
        onPlay: [{ t: 'poisonAllEnemies' }],
    }),
    c('crocodile_roi', 'Le Crocodile-Roi', 6, 9, 9, { tags: ['croco'], kw: ['raid'], sleeps: 'night' }),
];

export const RARITY_SAURIENS3: Record<string, 'rare' | 'legendaire'> = {
    sa_s_brume_marais: 'rare',
    sa_s_chaleur_rochers: 'rare',
    sa_s_marais_engloutissant: 'rare',
    sa_grenouille_taureau: 'rare',
    sa_tortue_epines: 'rare',
    sa_cracheur_ancien: 'rare',
    sa_chaman_crues: 'rare',
    sa_dresseur_crocos: 'rare',
    sa_crocodile_fleuves: 'rare',
    sa_basilic_ruines: 'rare',
    sa_xoth: 'legendaire',
    sa_grand_mere_ecaille: 'legendaire',
    sa_ssyrak: 'legendaire',
    sa_crocodile_roi: 'legendaire',
};

export const ART_SAURIENS3: [string, string][] = [
    ['sa_s_vase_marais', 'Vase du marais : un chevalier humain ennemi enlisé jusqu’à la taille dans une vase brune, il bâille malgré lui, des bulles éclatent autour.'],
    ['sa_s_ponte_soleil', 'Ponte au soleil : nid de sable chaud au bord d’un marais, cinq œufs tachetés au soleil, une mère saurienne les couve d’un œil attentif.'],
    ['sa_s_brume_marais', 'Brume du marais : brume verte et lourde au-dessus de l’eau noire, des silhouettes d’ennemis toussent au loin, des yeux de crocodile dépassent de l’eau.'],
    ['sa_s_morsure_croco', 'Morsure de croco : gueule de crocodile jaillissant de l’eau qui referme ses mâchoires sur le bouclier d’un orc ennemi, éclaboussures partout.'],
    ['sa_s_jet_venin', 'Jet de venin : gros plan sur un saurien cracheur de profil qui projette un jet de venin vert, la collerette déployée, regard concentré.'],
    ['sa_s_peau_neuve', 'Peau neuve : un guerrier saurien sort de son ancienne peau comme d’un vêtement, les nouvelles écailles brillantes et dures, il s’étire.'],
    ['sa_s_chaleur_rochers', 'Chaleur des rochers : des sauriens allongés sur des rochers plats au soleil de midi, yeux mi-clos, ils lèvent la tête pour absorber la chaleur.'],
    ['sa_s_marais_engloutissant', 'Marais engloutissant : un tourbillon de boue noire avale une colonne de soldats ennemis qui s’enfoncent en criant, mains tendues vers le ciel.'],
    ['sa_tetard_geant', 'Têtard géant : têtard énorme et gélatineux aux yeux globuleux, il nage dans une mare claire, des petites pattes commencent à pousser.'],
    ['sa_rainette_mortelle', 'Rainette mortelle : petite grenouille bleu électrique et noire posée sur une feuille, sa peau suinte d’un poison brillant, regard fixe.'],
    ['sa_lezard_sentinelle', 'Lézard sentinelle : saurien dressé sur une souche, lance en main, il surveille l’horizon au crépuscule, sa langue goûte l’air.'],
    ['sa_jeune_cracheur', 'Jeune cracheur : jeune saurien maladroit qui essaie de cracher du venin, une goutte lui coule sur le menton, il prend l’air vexé.'],
    ['sa_tortue_moussue', 'Tortue moussue : vieille tortue couverte de mousse et de petites fleurs, elle rentre la tête à moitié dans sa carapace, l’air grognon.'],
    ['sa_caiman_embusque', 'Caïman embusqué : caïman immobile caché sous des lentilles d’eau, seuls ses yeux et ses narines dépassent, il fixe une proie.'],
    ['sa_chaman_bourbier', 'Chaman du bourbier : chaman saurien couvert de boue séchée qui trace des symboles avec la queue dans la vase, des lueurs vertes en montent.'],
    ['sa_croco_vase', 'Croco de la vase : crocodile brun aux crocs dégoulinants de venin vert, il sort lentement de la boue, regard sournois.'],
    ['sa_guerrier_ecailles', 'Guerrier aux écailles : guerrier saurien musclé en pagne, bouclier de carapace et lance d’os, il pousse un cri de guerre au soleil.'],
    ['sa_iguane_soleil', 'Iguane du soleil : grand iguane orange à crête dorée qui se chauffe sur une pierre, il ouvre la gueule en direction du soleil.'],
    ['sa_grenouille_taureau', 'Grenouille-taureau : énorme grenouille aux joues gonflées comme des ballons, elle coasse si fort qu’un ennemi devant elle s’effondre assommé.'],
    ['sa_tortue_epines', 'Tortue à carapace d’épines : tortue massive dont la carapace est hérissée de longues épines d’os, une flèche ennemie y reste plantée, imperturbable.'],
    ['sa_cracheur_ancien', 'Cracheur ancien : vieux saurien ridé à la collerette déchirée, il crache un nuage de venin vert qui s’étale sur tout un champ de bataille.'],
    ['sa_chaman_crues', 'Chaman des crues : chamane saurienne debout dans l’eau qui monte, bras levés, le marais déborde et recouvre le terrain ennemi de vase toxique.'],
    ['sa_varan_dunes', 'Varan des dunes : grand varan sable et brun qui court sur une dune, la queue fouettant le sable, la gueule ouverte, féroce.'],
    ['sa_dresseur_crocos', 'Dresseur de crocos : saurien costaud qui tient deux crocodiles en laisse avec des cordes, il les retient de justesse, l’air ravi.'],
    ['sa_crocodile_fleuves', 'Crocodile des grands fleuves : crocodile colossal qui charge hors du fleuve en renversant des pirogues, gueule grande ouverte, éclaboussures géantes.'],
    ['sa_basilic_ruines', 'Basilic des ruines : basilic à crête royale enroulé autour d’une colonne de temple en ruine, ses yeux jaunes hypnotiques fixent le spectateur.'],
    ['sa_xoth', 'Xoth, Seigneur des sables : saurien géant couronné d’or et paré de bijoux anciens, il se dresse sur une pyramide de sable, les sables mouvants tourbillonnent à ses pieds.'],
    ['sa_grand_mere_ecaille', 'Grand-Mère Écaille, Doyenne du marais : tortue immense et très vieille, couverte de lichens, un village de sauriens vit sur sa carapace, regard sage.'],
    ['sa_ssyrak', 'Ssyrak, Croc-de-Venin : saurien cracheur légendaire aux écailles noires et vertes, crocs immenses dégoulinants, collerette déployée comme une couronne.'],
    ['sa_crocodile_roi', 'Le Crocodile-Roi : crocodile gigantesque couronné de fer rouillé, il émerge de la brume d’un fleuve, un trône de pierre sur le dos, regard impitoyable.'],
];
