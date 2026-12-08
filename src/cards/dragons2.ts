// DRAGONS — extension « 2 » (50 cartes à débloquer dans les packs). Même barème que src/cards/dragons.ts.
// Thèmes : le magot et la cupidité (kobolds chapardeurs, coffres vivants, l'adversaire défausse, pioche),
// les éclosions en chaîne (œufs gigognes, œufs de wyverne, nounous et éleveurs), les souffles élémentaires
// (givre qui endort, haleine qui empoisonne, foudre, acide), et les grands solitaires bougons avec leurs
// dragonniers tireurs de 2e ligne.
import type { SpellTarget } from '../types.ts';
import type { Card, Effect, Scaling } from '../types.ts';
import { atk, builder, grow, hp, type CreatureOpts } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';
import './dragons.ts'; // jetons (Kobold, Dragonnet, Œuf, Wyverneau, Coffre vivant) : leurs noms servent au texte des cartes

/** Noms anglais (ids complets) : enregistrés avant la construction des cartes (le builder les lit). */
export const NAMES_EN_DRAGONS2: Record<string, string> = {};
/** Raretés (les absentes sont classiques). */
export const RARITY_DRAGONS2: Record<string, 'rare' | 'legendaire'> = {};
/** Description de l'illustration (style cartoon comique, voir art/prompts/cartes.mjs). */
export const ART_DRAGONS2: [string, string][] = [];

const { creature, spell, sid } = builder('dragons');

type R = 'R' | 'L' | undefined;
const reg = (full: string, en: string, art: string, r?: R) => {
    NAMES_EN_DRAGONS2[full] = en;
    NAMES_EN[full] = en;
    ART_DRAGONS2.push([full, art]);
    if (r) RARITY_DRAGONS2[full] = r === 'L' ? 'legendaire' : 'rare';
};
// Les noms anglais doivent être connus avant la construction (le builder les lit) : on enregistre d'abord.
const c = (
    id: string,
    fr: string,
    en: string,
    cost: number,
    a: number,
    h: number,
    o: CreatureOpts,
    art: string,
    r?: R,
): Card => {
    reg(`dr_${id}`, en, `${fr} : ${art}`, r);
    return creature(id, fr, cost, a, h, o);
};
const s = (
    id: string,
    fr: string,
    en: string,
    cost: number,
    target: SpellTarget,
    fx: Effect[],
    art: string,
    r?: R,
): Card => {
    reg(`dr_s_${id}`, en, `${fr} (sort) : ${art}`, r);
    return spell(id, fr, cost, target, fx);
};

const hit = (n: number): Effect => ({ t: 'hitEnemy', n });
const hitAll = (n: number): Effect => ({ t: 'hitAllEnemies', n });
const draw = (n: number): Effect => ({ t: 'draw', n });
const sum = (id: string, n = 1): Effect => ({ t: 'summon', id: sid(id), n });
const buffAdj = (a: number, h: number): Effect => ({ t: 'buffAdjacent', atk: a, hp: h });
const buffAll = (a: number, h: number): Effect => ({ t: 'buffAllies', atk: a, hp: h });
const discard: Effect = { t: 'discardEnemy', n: 1 };
const alone = (a: number, h = 0): Scaling[] => [atk(a, { c: 'alone' }), ...(h ? [hp(h, { c: 'alone' })] : [])];
const KOB = ['kobold'],
    DRA = ['dragon'],
    DRN = ['dragonnier'],
    OEUF = ['oeuf'],
    WYV = ['wyverne', 'dragon'];

export const DRAGONS2: Card[] = [
    // ===== 1 =====
    c(
        'kobold_tire_laine',
        'Kobold tire-laine',
        'Kobold Cutpurse',
        1,
        1,
        1,
        { tags: KOB, onPlay: [discard] },
        'kobold en cagoule noire trop grande qui file sur la pointe des pieds avec une carte brillante entre les dents, un chevalier fouille ses poches vides derrière lui.',
        'R',
    ),
    // œuf dans l'œuf : il éclot… en un autre œuf
    c(
        'oeuf_gigogne',
        'Œuf gigogne',
        'Nesting Egg',
        1,
        0,
        2,
        { tags: OEUF, onDeath: [sum('oeuf')] },
        'œuf rayé ouvert en deux comme une poupée russe, un œuf plus petit dedans, et encore un plus petit dedans, un kobold se gratte la tête, perplexe.',
    ),
    c(
        'dragonnet_glouton',
        'Dragonnet glouton',
        'Greedy Dragonlet',
        1,
        1,
        1,
        { tags: DRA, grow: [grow('hp', 1, 'night')] },
        'dragonnet rond comme un ballon qui dévore un poulet rôti en cachette au clair de lune, le ventre qui déborde, des miettes plein le museau.',
    ),
    c(
        'ecuyer_dragon',
        'Écuyer de dragon',
        'Dragon Squire',
        1,
        1,
        1,
        { tags: DRN, scaling: [atk(1, { c: 'back' })] },
        "tout jeune écuyer dragonnier qui porte la selle d'un dragon trois fois plus grosse que lui, il vise à la fronde par-dessus, casque à cornes sur les yeux.",
    ),
    // on soudoie l'ennemi avec une pièce d'or : il baisse son arme
    s(
        'pot_de_vin',
        'Pot-de-vin',
        'Bribe',
        1,
        'enemy',
        [{ t: 'weakenTarget', atk: 2 }],
        "kobold qui glisse une grosse pièce d'or dans la main d'un orc, l'orc lâche sa hache et mord la pièce, les yeux en forme de pièces.",
    ),
    s(
        'ecailles_neuves',
        'Écailles neuves',
        'Fresh Scales',
        1,
        'ally',
        [{ t: 'buffTarget', atk: 0, hp: 3 }],
        "petit dragon qui sort de sa vieille peau comme d'un pyjama trop serré, tout brillant et tout neuf, la vieille peau reste debout à côté.",
    ),

    // ===== 2 =====
    c(
        'kobold_nounou',
        'Kobold nounou',
        'Kobold Nanny',
        2,
        1,
        2,
        { tags: KOB, onPlay: [sum('oeuf')] },
        'kobold en tablier à fleurs et bonnet de nounou qui pousse un landau où trône un gros œuf rouge, une tétine coincée dans la coquille.',
    ),
    c(
        'kobold_preteur',
        'Kobold prêteur sur gages',
        'Kobold Pawnbroker',
        2,
        2,
        2,
        { tags: KOB, onDeath: [draw(1)] },
        "kobold à monocle derrière un comptoir encombré d'épées, de couronnes et de casseroles, qui examine une bague à la loupe avec un air de grand connaisseur.",
    ),
    c(
        'oeuf_wyverne',
        'Œuf de wyverne',
        'Wyvern Egg',
        2,
        0,
        1,
        { tags: OEUF, onDeath: [sum('wyverneau')] },
        "œuf vert à écailles accroché à une falaise dans un nid de brindilles, une petite tête de wyverne aux yeux plissés perce déjà la coquille d'un coup de bec.",
        'R',
    ),
    c(
        'drakeau_givre',
        'Drakeau de givre',
        'Frost Drakeling',
        2,
        2,
        2,
        { tags: DRA, onPlay: [{ t: 'sleepEnemy' }] },
        "petit drake bleu pâle qui éternue un nuage de flocons sur un ogre, l'ogre s'endort debout avec des glaçons au nez, le drakeau a un cache-nez.",
    ),
    c(
        'messagere',
        'Dragonnière messagère',
        'Dragonrider Courier',
        2,
        1,
        2,
        { tags: DRN, onPlay: [draw(1)] },
        'dragonnière en casquette de facteur sur un dragonnet essoufflé, une sacoche de lettres déborde, elle lance un rouleau par-dessus son épaule sans regarder.',
    ),
    c(
        'wyverne_sauvage',
        'Wyverne sauvage',
        'Feral Wyvern',
        2,
        2,
        3,
        { tags: WYV, scaling: alone(1) },
        "wyverne ébouriffée qui grogne seule sur un rocher, toutes ses plumes de crête hérissées, elle a chassé tous les oiseaux du coin et a l'air ravie.",
    ),
    c(
        'coffre_bavard',
        'Coffre bavard',
        'Chatty Chest',
        2,
        1,
        2,
        { tags: ['tresor'], kw: ['rempart'], onDeath: [draw(1)] },
        "coffre au trésor à grande bouche qui ne s'arrête pas de parler, couvercle qui claque, un chevalier se bouche les oreilles, une carte dépasse de ses lèvres.",
        'R',
    ),
    c(
        'kobold_obus',
        'Kobold-obus',
        'Cannonball Kobold',
        2,
        2,
        1,
        { tags: KOB, kw: ['raid'], onDeath: [hit(2)] },
        "kobold casqué roulé en boule qui sort d'un canon en hurlant de joie, lunettes d'aviateur sur le museau, il fonce droit sur un mur de boucliers.",
    ),
    // haleine de dragon : si mauvaise qu'elle sonne l'ennemi et lui fait lâcher son arme
    s(
        'haleine',
        'Haleine de dragon',
        'Dragon Breath',
        2,
        'enemy',
        [
            { t: 'hitTarget', n: 2 },
            { t: 'weakenTarget', atk: 1 },
        ],
        "dragon qui bâille au nez d'un chevalier, un nuage vert jaillit, le chevalier tourne au vert et lâche son épée, des mouches tombent raides autour de lui.",
    ),
    s(
        'appel_nid',
        'Appel du nid',
        'Call of the Nest',
        2,
        'none',
        [sum('oeuf'), sum('kobold')],
        "kobold qui souffle dans une coquille comme dans un cor, un œuf roule jusqu'à lui et un autre kobold accourt en pyjama, encore ensommeillé.",
    ),

    // ===== 3 =====
    c(
        'dragon_avare',
        'Dragon avare',
        'Miserly Dragon',
        3,
        3,
        4,
        { tags: DRA, onPlay: [discard] },
        "dragon vert maigrichon couché sur un petit tas d'or qu'il serre dans ses pattes, qui arrache une carte de la main d'un elfe en grognant « c'est à moi ! ».",
        'R',
    ),
    c(
        'dragonnet_coquille',
        'Dragonnet en coquille',
        'Shell-Clad Dragonlet',
        3,
        2,
        4,
        { tags: DRA, kw: ['armure'] },
        'dragonnet têtu qui refuse de sortir de sa coquille et la porte comme une armure, seuls sa tête et ses pattes dépassent, des flèches rebondissent dessus.',
    ),
    c(
        'dragon_marais',
        'Dragon des marais',
        'Swamp Dragon',
        3,
        2,
        4,
        { tags: DRA, onPlay: [{ t: 'poisonEnemy' }] },
        "dragon brun-vert couvert de vase et de nénuphars qui rote une bulle verdâtre au-dessus d'un troll, des grenouilles s'enfuient en se pinçant le nez.",
    ),
    c(
        'drake_orageux',
        'Drake orageux',
        'Storm Drake',
        3,
        3,
        3,
        { tags: DRA, onPlay: [hit(2)] },
        'drake gris-bleu au poil électrique tout hérissé qui lance un petit éclair du bout de la queue sur un ennemi, son propre nuage de pluie le suit partout.',
    ),
    c(
        'dragonnier_lancier',
        'Dragonnier lancier',
        'Dragonrider Lancer',
        3,
        3,
        4,
        { tags: DRN, kw: ['perforant'] },
        'dragonnier en armure de bronze qui lance un long javelot depuis le dos de son dragon, le javelot traverse trois boucliers empilés, un soldat louche derrière.',
    ),
    c(
        'dragon_ermite',
        'Dragon ermite',
        'Hermit Dragon',
        3,
        3,
        4,
        { tags: DRA, scaling: alone(1, 1) },
        "dragon barbu en robe de bure qui médite seul au fond d'une grotte, une pancarte « pas de visites » plantée devant, une bougie fond sur sa tête.",
        'R',
    ),
    c(
        'kobold_gouteur',
        'Kobold goûteur',
        'Kobold Food Taster',
        3,
        2,
        3,
        { tags: KOB, onDeath: [{ t: 'healHeart', n: 2 }] },
        "kobold à serviette nouée autour du cou qui goûte chaque plat du festin d'un dragon avec une mine sérieuse, le dragon attend, fourchette en main.",
        'R',
    ),
    // ne vole que la nuit, et en piqué
    c(
        'wyverne_noctambule',
        'Wyverne noctambule',
        'Night-Owl Wyvern',
        3,
        5,
        4,
        { tags: WYV, kw: ['raid'], sleeps: 'day' },
        'wyverne violette pendue la tête en bas comme une chauve-souris sous un pont, masque de nuit sur les yeux en plein jour, un bonnet à pompon qui pend.',
    ),
    c(
        'zigouille',
        'Zigouille, prince des cambrioleurs',
        'Swipe, Prince of Burglars',
        3,
        3,
        4,
        { tags: KOB, kw: ['raid'], onPlay: [discard], onDeath: [draw(1)] },
        "kobold en loup noir et cape de velours qui fait une révérence sur le rebord d'une fenêtre de château, une couronne sur la tête, un sac « BUTIN » sur l'épaule et une carte entre les doigts.",
        'L',
    ),
    s(
        'eclosion_hative',
        'Éclosion hâtive',
        'Early Hatching',
        3,
        'none',
        [sum('dragonnet'), draw(1)],
        'kobold qui tapote un œuf avec un petit marteau, le dragonnet sort trop tôt en pyjama, encore à moitié endormi, une carte collée sur la tête.',
    ),
    s(
        'souffle_foudre',
        'Souffle de foudre',
        'Lightning Breath',
        3,
        'enemy',
        [{ t: 'hitTarget', n: 3 }, hitAll(1)],
        "dragon bleu qui crache un éclair en zigzag sur un ogre, l'éclair rebondit sur tous ses voisins, cheveux dressés et squelettes visibles.",
    ),
    // la rançon : l'adversaire paie, on encaisse
    s(
        'rancon',
        'Rançon',
        'Ransom',
        3,
        'none',
        [discard, draw(1)],
        'dragon qui tient un chevalier par la cape au-dessus de sa grotte et tend une lettre de rançon au roi, qui vide ses poches en pleurant.',
    ),

    // ===== 4 =====
    c(
        'kobold_notaire',
        'Kobold notaire',
        'Kobold Notary',
        4,
        2,
        3,
        { tags: KOB, onPlay: [sum('tresor_vivant')] },
        'kobold en robe noire et perruque qui tamponne un acte de propriété, un coffre vivant signe le registre avec sa langue en remuant la queue.',
    ),
    c(
        'wyverne_couveuse',
        'Wyverne couveuse',
        'Brooding Wyvern',
        4,
        3,
        3,
        { tags: WYV, onDeath: [sum('wyverneau')] },
        "wyverne verte assise sur un nid tout en haut d'un pic, qui menace d'une griffe un aigle trop curieux, un petit wyverneau dépasse sous son aile.",
        'R',
    ),
    c(
        'dragon_glaciers',
        'Dragon des glaciers',
        'Glacier Dragon',
        4,
        4,
        5,
        { tags: DRA, onPlay: [{ t: 'sleepEnemy' }] },
        'dragon blanc et bleu en écharpe de laine qui souffle doucement sur un ennemi, celui-ci se retrouve dans un bloc de glace, figé en plein bâillement.',
    ),
    c(
        'guetteuse',
        'Guetteuse dragonnière',
        'Dragonrider Spotter',
        4,
        3,
        4,
        { tags: DRN, scaling: [atk(1, { c: 'back' })], onPlay: [hit(1)] },
        'dragonnière perchée sur la tête de son dragon avec une longue-vue, qui lance un caillou sur un orc, le dragon regarde dans la mauvaise direction.',
    ),
    c(
        'dragon_bougon',
        'Dragon bougon',
        'Grumpy Dragon',
        4,
        4,
        5,
        { tags: DRA, scaling: alone(2) },
        "gros dragon rouge en robe de chambre qui chasse à coups de balai une bande de kobolds de sa grotte, une tasse fumante dans l'autre patte.",
        'R',
    ),
    c(
        'drake_epineux',
        'Drake épineux',
        'Thorny Drake',
        4,
        3,
        6,
        { tags: DRA, kw: ['rempart'] },
        "drake trapu couvert de piquants comme un hérisson, roulé devant l'entrée de la grotte, un gobelin s'est piqué le doigt et le suce en pleurnichant.",
    ),
    // la pie-dragon fond sur tout ce qui brille… y compris tes cartes
    c(
        'dragon_pie',
        'Dragon-pie',
        'Magpie Dragon',
        4,
        4,
        4,
        { tags: DRA, kw: ['raid'], onPlay: [discard] },
        'dragon noir et blanc à longue queue qui fond en piqué sur un elfe et lui arrache une carte brillante, son nid derrière lui déborde de cuillères et de bagues.',
        'R',
    ),
    c(
        'kobold_porte_banniere',
        'Kobold porte-bannière',
        'Kobold Bannerman',
        4,
        3,
        4,
        { tags: KOB, onPlay: [buffAdj(1, 1)] },
        'kobold minuscule qui brandit une immense bannière à tête de dragon, le vent le soulève du sol, ses deux voisins le retiennent par la queue.',
    ),
    s(
        'inventaire',
        'Inventaire du magot',
        'Hoard Inventory',
        4,
        'none',
        [sum('tresor_vivant'), draw(1)],
        "kobold à lunettes qui coche une liste interminable devant un tas d'or, un coffre se met à marcher tout seul et vient se ranger à côté de lui.",
    ),
    s(
        'blizzard',
        'Blizzard draconique',
        'Draconic Blizzard',
        4,
        'none',
        [{ t: 'sleepAllEnemies' }, hitAll(1)],
        "dragon de glace qui bat des ailes au-dessus d'une armée, une tempête de neige recouvre tout, les soldats deviennent des bonshommes de neige ronflants.",
        'R',
    ),

    // ===== 5 =====
    c(
        'dragonnier_eleveur',
        'Éleveur de dragons',
        'Dragon Breeder',
        5,
        3,
        5,
        { tags: DRN, onPlay: [sum('oeuf', 2)] },
        "dragonnier barbu en salopette et chapeau de paille qui pousse une brouette pleine d'œufs vers la couveuse, un dragonnet lui mâchonne le chapeau.",
    ),
    c(
        'dragon_acide',
        "Dragon d'acide",
        'Acid Dragon',
        5,
        5,
        6,
        { tags: DRA, kw: ['perforant'], onPlay: [{ t: 'poisonEnemy' }] },
        "dragon jaune-vert qui bave un acide fumant sur l'armure d'un chevalier, l'armure fond comme du beurre et le chevalier se retrouve en caleçon à cœurs.",
        'R',
    ),
    c(
        'cheffe_escadrille',
        "Cheffe d'escadrille",
        'Squadron Leader',
        5,
        3,
        5,
        { tags: DRN, onPlay: [sum('wyverneau')] },
        "dragonnière à lunettes d'aviatrice et longue écharpe qui siffle dans ses doigts, une petite wyverne surgit des nuages en formation derrière elle.",
        'R',
    ),
    c(
        'wyrm_grincheux',
        'Wyrm grincheux',
        'Cranky Wyrm',
        5,
        5,
        6,
        { tags: DRA, scaling: alone(1) },
        "long wyrm écarlate enroulé autour d'une tour en ruine, qui fronce les sourcils devant un panneau « défense de déranger » qu'il a écrit lui-même.",
    ),
    c(
        'dragon_collectionneur',
        'Dragon collectionneur',
        'Collector Dragon',
        5,
        5,
        6,
        { tags: DRA, onPlay: [draw(1), discard] },
        "dragon à monocle qui range des cartes dans un immense album sous une loupe, il en arrache une des mains d'un nain qui proteste, très satisfait.",
        'R',
    ),
    c(
        'selene',
        'Sélène, Lance-Comète',
        'Selene Cometlance',
        5,
        5,
        5,
        { tags: DRN, scaling: [atk(1, { c: 'back' })], onPlay: [hit(3), buffAll(1, 0)] },
        "dragonnière légendaire aux longs cheveux argentés et armure bleu nuit, dans la moitié haute de l'image, debout sur le dos d'un grand dragon d'argent en plein vol, qui lance une lance de feu comme une comète ; en dessous, un ciel de crépuscule où toute une escadrille de dragonniers la suit en formation, au-dessus de montagnes et d'un château minuscule.",
        'L',
    ),
    s(
        'envol_wyverneaux',
        'Envol de wyverneaux',
        'Wyvernling Flight',
        5,
        'none',
        [sum('wyverneau', 2)],
        "deux petites wyvernes qui s'élancent d'une falaise pour leur premier vol, l'une parfaitement, l'autre en battant des ailes comme une folle, maman wyverne se cache les yeux.",
        'R',
    ),

    // ===== 6 =====
    c(
        'pactole',
        'Pactole, le Dragon-Banquier',
        'Jackpot, the Banker Dragon',
        6,
        5,
        7,
        { tags: DRA, onPlay: [draw(1), sum('tresor_vivant')] },
        "énorme dragon d'or en gilet, monocle et haut-de-forme, dans la moitié haute de l'image, assis derrière un immense comptoir de banque sculpté dans une montagne de pièces ; en dessous, une salle des coffres gigantesque où des kobolds en costume comptent l'or et où des coffres vivants font la queue au guichet.",
        'L',
    ),
    c(
        'vermifax',
        "Vermifax, l'Ermite du pic",
        'Vermifax, Hermit of the Peak',
        6,
        7,
        8,
        { tags: DRA, kw: ['armure'], scaling: alone(2) },
        "vieux dragon gigantesque gris et pourpre à barbe interminable, dans la moitié haute de l'image, lové seul au sommet d'un pic enneigé, regard sévère et ailes repliées comme une cape ; en contrebas, des nuages, des vallées désertes et un panneau minuscule « PAS DE VISITES » planté dans la neige.",
        'L',
    ),
    c(
        'grand_mere_coquille',
        'Grand-mère Coquille',
        'Grandma Eggshell',
        6,
        4,
        6,
        { tags: DRN, onPlay: [sum('oeuf', 2), sum('dragonnet')] },
        "vieille dragonnière en châle et lunettes rondes qui tricote un bonnet dans un rocking-chair, assise sur un nid d'œufs, un dragonnet joue avec sa pelote de laine.",
        'L',
    ),
    s(
        'eboulement_magot',
        'Éboulement du magot',
        'Hoard Avalanche',
        6,
        'none',
        [hitAll(2), sum('tresor_vivant', 2)],
        "montagne de pièces d'or qui s'écroule sur une armée ennemie, deux coffres vivants en sortent en se secouant, un kobold surfe sur la vague d'or.",
        'R',
    ),

    // ===== 7 =====
    // trois têtes, trois souffles : feu sur tout le monde, givre et poison sur la même proie
    c(
        'tricephale',
        'Tricéphale, le Dragon aux trois souffles',
        'Tricephalus, Dragon of Three Breaths',
        6,
        6,
        7,
        { tags: DRA, onPlay: [hitAll(1), { t: 'sleepEnemy' }, { t: 'poisonEnemy' }] },
        "colossal dragon à trois têtes, dans la moitié haute de l'image, ailes déployées sur un ciel de crépuscule : la tête rouge crache du feu, la bleue du givre, la verte un nuage de poison, les trois se disputent la vedette ; en dessous, un champ de bataille où une armée minuscule fuit dans tous les sens.",
        'L',
    ),
];

/** Légendaires au design pleine illustration (les cartes d'or en font aussi partie). */
export const FULL_ART_DRAGONS2 = new Set<string>(['dr_selene', 'dr_pactole', 'dr_vermifax', 'dr_tricephale']);

/** Cartes d'or : illustration gravée dorée. */
export const FULL_GOLD_DRAGONS2 = new Set<string>(['dr_pactole', 'dr_tricephale']);

/** Effets de Jour / Nuit à ajouter (voir src/cards/cycle.ts) : cartes sans effet de cycle propre. */
export const CYCLE_DRAGONS2: Record<string, ['atk' | 'hp', number, 'day' | 'night']> = {
    dr_drakeau_givre: ['atk', 1, 'night'], // le givre prend mieux dans la fraîcheur de la nuit
    dr_dragon_glaciers: ['hp', 1, 'night'], // ne fond pas la nuit
    dr_messagere: ['atk', -1, 'night'], // se perd dans le noir avec son courrier
    dr_kobold_preteur: ['atk', 1, 'night'], // les affaires louches se font à la nuit tombée
    dr_wyverne_sauvage: ['atk', 1, 'day'], // chasse à vue, en plein soleil
    dr_cheffe_escadrille: ['atk', -1, 'night'], // la formation se disloque dans l'obscurité
};
