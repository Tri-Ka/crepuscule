// FÉES — faction « malice et contrôle » (150 cartes à collectionner + jetons).
// Lutins, farfadets, fées, korrigans, champignons enchantés, papillons et lucioles : elles endorment, renvoient en main,
// maudissent, piochent. Créatures fragiles, tireuses (tag `fee`), nocturnes. Barème de départ : coût c ≈ 2c+1 points de stats.

import type { Card, Effect } from '../types.ts';
import type { Hero } from '../heroes.ts';
import { L } from '../i18n.ts';
import { atk, builder, grow, hp } from './helpers.ts';
import type { CreatureOpts } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';

export const NAMES_EN_FEES: Record<string, string> = { fe_x_garde: 'Guard Sprite' };
export const BASIC_FEES = new Set<string>();
export const RARITY_FEES: Record<string, 'rare' | 'legendaire'> = {};
export const FULL_ART_FEES = new Set<string>();
export const FULL_GOLD_FEES = new Set<string>();
export const ART_FEES: [string, string][] = [];
Object.assign(NAMES_EN, NAMES_EN_FEES);

const { creature, spell, summoned, sid } = builder('fees');

/** Rareté : c classique, b classique de base, r rare, l légendaire. */
type R = 'c' | 'b' | 'r' | 'l';
const reg = (id: string, fr: string, en: string, art: string, r: R = 'c') => {
  NAMES_EN_FEES[id] = en; NAMES_EN[id] = en;
  ART_FEES.push([id, art]);
  if (r === 'b') BASIC_FEES.add(id);
  if (r === 'r') RARITY_FEES[id] = 'rare';
  if (r === 'l') RARITY_FEES[id] = 'legendaire';
};
/** Créature : rareté, id, nom FR, nom EN, coût, ATQ, PV, options, illustration. */
const C = (r: R, id: string, fr: string, en: string, cost: number, a: number, h: number, o: CreatureOpts, art: string): Card => {
  reg(`fe_${id}`, fr, en, `${fr} : ${art}`, r);
  return creature(id, fr, cost, a, h, o);
};
const S = (r: R, id: string, fr: string, en: string, cost: number, target: 'none' | 'enemy' | 'ally', fx: Effect[], art: string): Card => {
  reg(`fe_s_${id}`, fr, en, `${fr} (sort) : ${art}`, r);
  return spell(id, fr, cost, target, fx);
};
const X = (id: string, fr: string, en: string, a: number, h: number, o: CreatureOpts, art: string): Card => {
  reg(`fe_x_${id}`, fr, en, `${fr} : ${art}`);
  return summoned(id, fr, a, h, o);
};
const night = (n: number) => atk(n, { c: 'night' });
const day = (n: number) => atk(n, { c: 'day' });

// ----- jetons (hors deck) : à définir avant les cartes qui les invoquent -----
const LUCIOLE = X('luciole', 'Luciole', 'Firefly', 1, 1, { tags: ['fee'] }, "minuscule luciole ronde aux joues roses, des ailes en vitrail et un derrière qui brille comme une ampoule, qui salue d'un air très sérieux.");
const CHAMPIGNON = X('champignon', 'Champignon farceur', 'Prankster Mushroom', 0, 2, { tags: ['champignon'] }, "petit champignon rouge à pois blancs avec deux yeux et un sourire en coin, dissimulé au milieu d'un rond de mousse, un pied dépassant pour faire trébucher.");
const PAPILLON = X('papillon', 'Papillon lunaire', 'Moon Butterfly', 1, 1, { tags: ['papillon'], scaling: [night(1)] }, 'gros papillon aux ailes turquoise et lilas, deux grands yeux ronds, posé sur une fleur géante qui se balance sous la lune.');
const FARFADET = X('farfadet', 'Farfadet', 'Pixie Imp', 2, 1, { tags: ['farfadet'] }, "farfadet rondouillard en bonnet pointu rose qui court en tirant la langue, un grelot au bout du bonnet qui tinte, un sac de bonbons volés sous le bras.");

export const FEES: Card[] = [
  LUCIOLE, CHAMPIGNON, PAPILLON, FARFADET,

  // ===== COÛT 1 =====
  C('b', 'luciole_lanterne', 'Luciole-lanterne', 'Lantern Firefly', 1, 1, 2, { tags: ['fee'], scaling: [night(1)] }, "petite fée ronde avec une lanterne en forme de fleur, qui s'allume comme un phare dès que la nuit tombe, un papillon de nuit lui fonce dans le dos."),
  C('b', 'lutin_farceur', 'Lutin farceur', 'Prankster Sprite', 1, 2, 2, { tags: ['lutin'] }, "lutin joufflu aux oreilles pointues qui tend un fil de pêche entre deux champignons pour faire trébucher un orc, en se tenant les côtes de rire."),
  C('b', 'bourgeon', 'Champignon bourgeon', 'Mushroom Sprout', 1, 1, 2, { tags: ['champignon'] }, "tout petit champignon beige à bonnet rond qui sort de terre avec une expression endormie, une luciole dort sur son chapeau."),
  C('c', 'fee_fleurs', 'Fée des fleurs', 'Flower Fairy', 1, 1, 1, { tags: ['fee'], onPlay: [{ t: 'healHeart', n: 1 }] }, "petite fée rose aux joues rondes assise dans une tulipe géante, qui souffle un pétale scintillant vers un cœur lumineux."),
  C('c', 'fee_curieuse', 'Fée curieuse', 'Curious Fairy', 1, 0, 1, { tags: ['fee'], onPlay: [{ t: 'draw', n: 1 }] }, "fée minuscule au nez dans un grand parchemin qu'elle déroule, la poussière de ses ailes retombe en étincelles sur les mots."),
  C('r', 'papillon_nuit', 'Papillon de nuit', 'Night Moth', 1, 1, 1, { tags: ['papillon'], grow: [grow('atk', 1, 'night')] }, "papillon de nuit duveteux aux ailes lilas qui grossit à vue d'œil sous la pleine lune, un petit lutin tente de le retenir par la patte."),
  C('c', 'farfadet_ronchon', 'Farfadet ronchon', 'Grumpy Pixie', 1, 1, 1, { tags: ['farfadet'], scaling: [night(2)] }, "farfadet en pyjama et bonnet de nuit qui bâille le jour, les bras croisés, mais se transforme en petit furieux aux yeux brillants dès que la lune se lève."),
  C('r', 'moucheron', 'Moucheron magique', 'Magic Gnat', 1, 1, 1, { tags: ['fee'], scaling: [atk(1, { c: 'allyTag', tag: 'fee' })] }, "fée grosse comme un pouce qui bourdonne en cercles autour de ses amies fées, de la poudre dorée tombe de ses ailes translucides."),
  C('c', 'spore', 'Spore rieuse', 'Giggling Spore', 1, 1, 1, { tags: ['champignon'], onDeath: [{ t: 'summon', id: sid('champignon'), n: 1 }] }, "champignon-boule blanc qui éclate dans un nuage de poussière rose en riant, un petit champignon farceur sort du nuage."),
  C('c', 'pixie_endormie', 'Pixie endormie', 'Sleepy Pixie', 1, 2, 1, { tags: ['fee'], sleeps: 'day' }, "pixie ronde qui dort roulée en boule dans une fleur de nénuphar, un 'Zzz' bleu au-dessus de la tête, une luciole lui sert de veilleuse."),
  C('c', 'lutin_jardinier', 'Lutin jardinier', 'Gardener Sprite', 1, 1, 1, { tags: ['lutin'], onPlay: [{ t: 'buffAdjacent', atk: 0, hp: 1 }] }, "lutin rondouillard en salopette et chapeau de paille qui arrose de très haut deux jeunes pousses avec un arrosoir bien trop grand pour lui."),
  C('r', 'coccinelle', 'Coccinelle porte-bonheur', 'Lucky Ladybug', 1, 1, 1, { tags: ['insecte'], onDeath: [{ t: 'draw', n: 1 }] }, "énorme coccinelle rouge à pois qui porte un trèfle à quatre feuilles en écharpe et sourit béatement, une pièce d'or tombe de ses pois."),
  C('c', 'feu_follet', 'Feu follet', 'Will-o-the-Wisp', 1, 1, 1, { tags: ['esprit'], onPlay: [{ t: 'hitEnemy', n: 1 }] }, "petite flamme bleue avec des yeux malicieux et deux petits bras qui lance une étincelle sur le casque d'un gobelin sans défense, qui sursaute."),
  C('c', 'grillon', 'Grillon chanteur', 'Singing Cricket', 1, 1, 1, { tags: ['insecte'], grow: [grow('hp', 1, 'night')] }, "grillon en queue-de-pie qui joue du violon sous la lune, ses antennes battent la mesure, une fleur géante lui sert de scène."),
  C('c', 'lutin_voleur', 'Lutin chapardeur', 'Thieving Sprite', 1, 1, 1, { tags: ['lutin'], kw: ['raid'] }, "lutin au sourire en coin qui détale avec la bourse d'un chevalier presque plus grosse que lui, la bourse tinte à chaque pas."),
  C('r', 'abeille', 'Abeille piqueuse', 'Stinging Bee', 1, 1, 1, { tags: ['insecte'], kw: ['venin'] }, "grosse abeille ronde en casque doré qui plonge le dard en avant, les yeux plissés, avec un petit pot de miel accroché à la patte."),
  C('c', 'fee_mares', 'Fée des mares', 'Pond Fairy', 1, 1, 2, { tags: ['fee'] }, "fée bleu turquoise en robe de nénuphar posée sur une grenouille amusée, un têtard lui tient l'ombrelle."),

  // sorts 1
  S('b', 'mauvais_oeil', 'Mauvais œil', 'Evil Eye', 1, 'enemy', [{ t: 'weakenTarget', atk: 1 }], "vieille fée au nez crochu qui plisse un œil immense, un rayon violet fait fondre l'épée d'un orc ébahi, il tient le manche mou."),
  S('c', 'conte_du_soir', 'Conte du soir', 'Bedtime Tale', 1, 'none', [{ t: 'draw', n: 2 }], "petite fée en bonnet de nuit qui lit un gros livre à la lueur d'une luciole, deux cartes lumineuses s'envolent des pages."),
  S('c', 'saupoudrage', 'Saupoudrage', 'Dusting', 1, 'ally', [{ t: 'buffTarget', atk: 1, hp: 1 }], "fée qui secoue un saupoudroir de poussière dorée sur un lutin, qui éternue et gonfle d'un seul coup en écarquillant les yeux."),
  S('r', 'pied_de_nez', 'Pied de nez', 'Thumb Your Nose', 1, 'enemy', [{ t: 'weakenTarget', atk: 2 }], "farfadet qui fait un pied de nez monumental à un troll vexé, dont la massue se met à pendre comme une saucisse molle."),

  // ===== COÛT 2 =====
  C('b', 'fee_rosee', 'Fée de la rosée', 'Dew Fairy', 2, 2, 3, { tags: ['fee'] }, "fée rose aux ailes translucides qui se balance sur une feuille chargée de gouttes de rosée, elle en boit une avec une petite paille."),
  C('b', 'farfadet_bondissant', 'Farfadet bondissant', 'Bouncing Pixie', 2, 3, 2, { tags: ['farfadet'] }, "farfadet à bonnet pointu qui rebondit sur un champignon-trampoline les bras en l'air, les bottes pointées, hilare."),
  C('b', 'champignon_dodu', 'Champignon dodu', 'Plump Mushroom', 2, 1, 4, { tags: ['champignon'] }, "gros champignon beige et rond comme un ballon qui se tient les côtes de rire, un petit lutin lui chatouille le pied."),
  C('b', 'korrigan', 'Korrigan', 'Korrigan', 2, 3, 3, { tags: ['korrigan'], scaling: [night(1)] }, "petit korrigan barbu à bonnet rouge qui danse autour d'une pierre dressée sous la lune, une main dans la barbe, l'œil pétillant."),
  C('c', 'lutin_cuisinier', 'Lutin cuisinier', 'Cook Sprite', 2, 2, 2, { tags: ['lutin'], onPlay: [{ t: 'healHeart', n: 1 }] }, "lutin en toque démesurée qui sert une soupe de champignons dans une coquille de noix, la vapeur dessine un cœur."),
  C('c', 'fee_marraine', 'Petite marraine', 'Little Godmother', 2, 1, 2, { tags: ['fee'], onPlay: [{ t: 'buffAdjacent', atk: 1, hp: 0 }] }, "fée en robe de bal qui touche avec sa baguette en forme d'étoile deux lutins voisins qui se gonflent de fierté."),
  C('c', 'papillon_azur', 'Papillon azur', 'Azure Butterfly', 2, 1, 2, { tags: ['papillon'], grow: [grow('hp', 1, 'night')] }, "papillon bleu azur aux ailes ornées de motifs lunaires, posé sur le nez d'un chevalier endormi qui ronfle."),
  C('r', 'sylphide', 'Sylphide', 'Sylph', 2, 2, 2, { tags: ['fee'], scaling: [night(1)] }, "sylphide ronde aux longs cheveux lilas qui flotte au-dessus d'un étang, un reflet de lune dans chaque aile, un poisson la regarde d'un air béat."),
  C('r', 'lutin_cordonnier', 'Lutin cordonnier', 'Cobbler Sprite', 2, 2, 2, { tags: ['lutin'], onPlay: [{ t: 'summon', id: sid('luciole'), n: 1 }] }, "lutin cordonnier à lunettes qui coud un minuscule soulier à la lueur d'une luciole qu'il vient de sortir de sa poche."),
  C('c', 'fee_noctambule', 'Fée noctambule', 'Night Owl Fairy', 2, 3, 3, { tags: ['fee'], sleeps: 'day' }, "fée aux cernes immenses qui dort à l'envers accrochée à une branche comme une chauve-souris, ses ailes repliées comme un manteau."),
  C('r', 'chapelier_fou', 'Chapelier fou', 'Mad Hatter', 2, 2, 2, { tags: ['lutin'], onPlay: [{ t: 'draw', n: 1 }] }, "lutin au chapeau haut-de-forme rempli de cartes et de tasses qui lui sort une carte de la manche en riant, une tasse de thé en équilibre sur le nez."),
  C('r', 'gnome_champignons', 'Gnome des champignons', 'Mushroom Gnome', 2, 1, 3, { tags: ['lutin'], onPlay: [{ t: 'summon', id: sid('champignon'), n: 1 }] }, "gnome barbu qui plante un champignon farceur dans la terre en le tapotant comme un bébé, le champignon lui tire la langue."),
  C('c', 'mouche_lumineuse', 'Mouche lumineuse', 'Glow Fly', 2, 1, 2, { tags: ['fee'], onDeath: [{ t: 'draw', n: 1 }] }, "fée-mouche aux grandes ailes rondes qui s'éteint dans un petit 'pouf' lumineux en laissant une carte flotter dans l'air."),
  C('c', 'fee_brumes', 'Fée des brumes', 'Mist Fairy', 2, 1, 3, { tags: ['fee'], scaling: [hp(1, { c: 'night' })] }, "fée turquoise qui danse dans une brume lilas au ras du sol, ses ailes laissent des traînées de lumière, une grenouille la contemple."),
  C('c', 'hanneton', 'Hanneton fonceur', 'Charging Cockchafer', 2, 2, 2, { tags: ['insecte'], kw: ['raid'] }, "hanneton en casque de soldat qui fonce tête baissée dans un champignon, un petit lutin en selle s'accroche en hurlant de joie."),
  C('c', 'renardeau', 'Renardeau-lutin', 'Fox-Sprite Cub', 2, 2, 3, { tags: ['bete'], scaling: [night(1)] }, "renardeau roux aux oreilles de lutin et bonnet pointu qui guette un lapin de ses grands yeux malicieux, queue en panache dorée."),
  C('r', 'luciole_reine', 'Reine des lucioles', 'Firefly Queen', 2, 1, 2, { tags: ['fee'], onPlay: [{ t: 'summon', id: sid('luciole'), n: 1 }] }, "petite fée couronnée d'une fleur qui lâche une luciole de sa lanterne, qui s'envole en gloussant, trois autres lucioles la suivent en rang."),
  C('c', 'chauve_souris', 'Chauve-souris farceuse', 'Prankster Bat', 2, 2, 1, { tags: ['bete'], kw: ['raid'] }, "chauve-souris ronde aux oreilles de lapin qui pique un coup de tête dans le casque d'un chevalier, en tirant la langue."),
  C('c', 'escargot', 'Escargot arc-en-ciel', 'Rainbow Snail', 2, 0, 4, { tags: ['bete'], kw: ['rempart'] }, "escargot géant à coquille arc-en-ciel, tout rond, qui avance avec un lutin accroché au toit comme un chef de gare, une bave scintillante derrière lui."),
  C('c', 'fee_guerisseuse', 'Fée guérisseuse', 'Healer Fairy', 2, 1, 2, { tags: ['fee'], onPlay: [{ t: 'healHeart', n: 2 }] }, "fée en tablier avec une croix rose qui pose des pansements en forme de fleur sur un soldat tout ronchon, une libellule lui tend le sparadrap."),
  C('c', 'lutin_grincheux', 'Lutin grincheux', 'Grumpy Sprite', 2, 3, 3, { tags: ['lutin'], scaling: [day(-1)] }, "lutin barbu aux sourcils froncés qui se bouche les oreilles sous le soleil, la lune se lève derrière lui et son sourire revient."),
  C('r', 'chrysalide', 'Chrysalide', 'Chrysalis', 2, 0, 3, { tags: ['papillon'], grow: [grow('atk', 1, 'night'), grow('hp', 1, 'day')] }, "grosse chrysalide dorée suspendue à une branche, deux petits yeux inquiets à travers la soie, une aile lilas qui dépasse déjà."),
  C('r', 'fee_marais', 'Fée des marais', 'Marsh Fairy', 2, 1, 2, { tags: ['fee'], onPlay: [{ t: 'hitEnemy', n: 1 }] }, "fée verdâtre juchée sur un nénuphar qui crache une bulle de marais lumineuse sur le museau d'un orc, il fait des yeux ronds."),
  C('r', 'korrigane_danseuse', 'Korrigane danseuse', 'Dancing Korrigan', 2, 2, 2, { tags: ['korrigan'], scaling: [atk(1, { c: 'adjTag', tag: 'korrigan' })] }, "korrigane en jupe de feuilles qui tourne sur un pied autour d'un menhir, son voisin korrigan tape dans les mains, le sol s'illumine."),
  C('c', 'vieux_farfadet', 'Vieux farfadet', 'Old Pixie', 2, 1, 2, { tags: ['farfadet'], onDeath: [{ t: 'summon', id: sid('farfadet'), n: 1 }] }, "vieux farfadet à longue barbe et canne tordue qui se transforme en jeune farfadet dans un nuage de confettis, la barbe reste accrochée au bonnet."),
  C('c', 'fee_argent', 'Fée d’argent', 'Silver Fairy', 2, 2, 2, { tags: ['fee'] }, "fée aux ailes d'argent qui tient une pièce de lune plus grande qu'elle, elle la fait tourner sur le bout d'un doigt."),
  C('c', 'lutin_endormi', 'Lutin endormi', 'Slumbering Sprite', 2, 4, 3, { tags: ['lutin'], sleeps: 'day' }, "lutin géant et rond qui ronfle dans un lit de mousse, une grosse bulle de morve sort de son nez à chaque ronflement."),

  // sorts 2
  S('b', 'rosee', 'Rosée de soin', 'Healing Dew', 2, 'ally', [{ t: 'healTarget', n: 3 }, { t: 'buffTarget', atk: 0, hp: 1 }], "fée qui verse une goutte de rosée dorée sur un lutin amoché, ses bandages se transforment en fleurs, il sourit béatement."),
  S('c', 'lanterne', 'Lueur de lanterne', 'Lantern Glow', 2, 'none', [{ t: 'draw', n: 1 }, { t: 'healHeart', n: 1 }], "fée qui lève une lanterne tiède dont la lumière dessine une carte dans la brume, et un petit cœur rose qui palpite."),
  S('c', 'sentier_enchante', 'Sentier enchanté', 'Enchanted Path', 2, 'none', [{ t: 'summon', id: sid('luciole'), n: 2 }], "deux lucioles aux yeux ronds qui sortent d'une fleur-lanterne et s'alignent le long d'un sentier de pétales, une troisième ferme la marche."),
  S('c', 'ronde_lutins', 'Ronde des lutins', 'Sprite Round', 2, 'none', [{ t: 'buffAllies', atk: 1, hp: 0 }], "ronde de lutins et de fées qui se tiennent par la main autour d'un champignon géant, leurs bonnets scintillent d'une lueur dorée."),
  S('r', 'malefice', 'Maléfice', 'Hex', 2, 'enemy', [{ t: 'weakenTarget', atk: 2 }, { t: 'healHeart', n: 1 }], "sorcière-fée au chapeau pointu qui jette un sort verdâtre qui dégonfle un ogre comme un ballon, il tient son gourdin tout mou."),
  S('c', 'cercle_champignons', 'Cercle de champignons', 'Mushroom Ring', 2, 'none', [{ t: 'summon', id: sid('champignon'), n: 2 }, { t: 'healHeart', n: 1 }], "champignons rouges à pois qui poussent d'un coup en cercle autour d'un orc ahuri, il lève les bras en voyant deux petits yeux dans chacun."),

  // ===== COÛT 3 =====
  C('b', 'fee_lune', 'Fée de la lune', 'Moon Fairy', 3, 3, 3, { tags: ['fee'], scaling: [night(1)] }, "fée ronde aux ailes argentées assise sur un croissant de lune qui lui sert de balançoire, un rayon de lune lui fait un spot."),
  C('b', 'farfadet_rieur', 'Farfadet rieur', 'Laughing Pixie', 3, 4, 3, { tags: ['farfadet'] }, "farfadet hilare qui se roule par terre de rire à côté d'un orc complètement déconcerté, des larmes de rire lui coulent sur les joues."),
  C('b', 'gros_champignon', 'Gros champignon', 'Big Mushroom', 3, 2, 5, { tags: ['champignon'] }, "champignon massif à chapeau rouge à pois blancs, bras croisés, avec une petite maison de lutin dans le pied et un panache de fumée qui sort de la cheminée."),
  C('c', 'papillon_geant', 'Papillon géant', 'Giant Butterfly', 3, 2, 3, { tags: ['papillon'], grow: [grow('atk', 1, 'night')] }, "papillon géant aux ailes tissées d'étoiles qui emporte dans les airs un chevalier épinglé par le casque, qui lâche son épée."),
  C('r', 'fee_sommeil', 'Fée du sommeil', 'Sleep Fairy', 3, 2, 2, { tags: ['fee'], onPlay: [{ t: 'sleepEnemy' }] }, "fée en pyjama rayé qui souffle de la poudre bleue dans le nez d'un ogre qui tombe comme une masse en serrant son ours en peluche."),
  C('r', 'fee_conteuse', 'Fée conteuse', 'Storyteller Fairy', 3, 2, 2, { tags: ['fee'], onPlay: [{ t: 'draw', n: 1 }] }, "fée en lunettes qui raconte une histoire à des lucioles assises en rang, chaque page du livre s'illumine d'une scène dorée."),
  C('c', 'lutin_fetard', 'Lutin fêtard', 'Party Sprite', 3, 2, 3, { tags: ['lutin'], onPlay: [{ t: 'buffAdjacent', atk: 1, hp: 0 }] }, "lutin au bonnet de travers qui danse sur un tonneau avec une chope de nectar, les deux voisins applaudissent et gonflent les muscles."),
  C('r', 'dresseuse_papillons', 'Dresseuse de papillons', 'Butterfly Tamer', 3, 2, 2, { tags: ['fee'], onPlay: [{ t: 'summon', id: sid('papillon'), n: 2 }] }, "fée avec un fouet en pétale qui fait sauter deux papillons dans un cerceau de fleurs, comme au cirque."),
  C('r', 'fee_meneuse', 'Fée meneuse', 'Leader Fairy', 3, 2, 3, { tags: ['fee'], scaling: [atk(1, { c: 'allyTag', tag: 'fee' })] }, "fée en cape rose qui mène un essaim de petites fées à la baguette, comme un chef d'orchestre, ses ailes scintillent."),
  C('c', 'korrigan_forge', 'Korrigan forgeron', 'Smith Korrigan', 3, 5, 4, { tags: ['korrigan'], sleeps: 'day' }, "korrigan trapu et barbu qui dort sur son enclume en plein jour, une marmite de métal en guise de bonnet, un marteau serré dans les bras."),
  C('c', 'lutin_chapardeur', 'Lutin pickpocket', 'Pickpocket Sprite', 3, 3, 2, { tags: ['lutin'], kw: ['raid'] }, "lutin fin comme une lame qui chipe l'épée d'un garde en plein sommeil, il la porte à deux mains comme un trésor."),
  C('c', 'danseuse_lunaire', 'Danseuse lunaire', 'Lunar Dancer', 3, 2, 3, { tags: ['fee'], scaling: [night(1), hp(1, { c: 'night' })] }, "fée dansante sur un nénuphar géant en un grand jeté, ses ailes dessinent un cercle lumineux dans l'ombre."),
  C('c', 'fee_cristal', 'Fée de cristal', 'Crystal Fairy', 3, 2, 3, { tags: ['fee'], onPlay: [{ t: 'healHeart', n: 2 }] }, "fée aux ailes de cristal taillé qui brillent comme des vitraux, un rayon de lune la traverse et dessine un arc-en-ciel sur un soldat."),
  C('r', 'amanite', 'Amanite tue-mouches', 'Fly Agaric', 3, 3, 2, { tags: ['champignon'], kw: ['venin'] }, "champignon rouge à pois blancs qui crache un nuage de spores vertes, une mouche tout étourdie tourne autour de sa tête."),
  C('c', 'spore_enchantee', 'Spore enchantée', 'Enchanted Spore', 3, 1, 3, { tags: ['champignon'], onDeath: [{ t: 'summon', id: sid('champignon'), n: 2 }] }, "gros champignon qui éclate en lâchant deux petits champignons farceurs qui se tapent dans les mains en rigolant."),
  C('c', 'farfadet_acrobate', 'Farfadet acrobate', 'Acrobat Pixie', 3, 2, 2, { tags: ['farfadet'], kw: ['raid'], onPlay: [{ t: 'hitEnemy', n: 1 }] }, "farfadet en collants rayés qui fait une cabriole en lançant un caillou sur un casque, il retombe sur la tête d'un champignon."),
  C('c', 'libellule', 'Libellule frondeuse', 'Slingshot Dragonfly', 3, 3, 2, { tags: ['insecte'], scaling: [night(1)] }, "libellule bleue qui bourdonne en tenant une fronde, un caillou-étoile lui échappe et cabosse un casque d'orc."),
  C('c', 'luciole_ancienne', 'Luciole ancienne', 'Ancient Firefly', 3, 2, 3, { tags: ['fee'], onPlay: [{ t: 'summon', id: sid('luciole'), n: 1 }] }, "vieille luciole à lunettes qui secoue sa lanterne, un petit enfant luciole en sort en piaillant, les yeux brillants."),
  C('r', 'nuee_lucioles', 'Nuée de lucioles', 'Firefly Swarm', 3, 1, 2, { tags: ['fee'], onPlay: [{ t: 'summon', id: sid('luciole'), n: 2 }] }, "essaim de petites lucioles rondes aux yeux écarquillés qui sortent d'une clairière en désordre, une veilleuse se cogne dans une autre."),
  C('c', 'fee_guetteuse', 'Fée guetteuse', 'Lookout Fairy', 3, 2, 3, { tags: ['fee'], onPlay: [{ t: 'hitEnemy', n: 1 }] }, "fée en casque de pétale qui guette depuis un haut champignon et décoche une épine, un lutin en bas tient une longue-vue à l'envers."),
  C('r', 'lutin_tambour', 'Lutin tambour', 'Drummer Sprite', 3, 2, 3, { tags: ['lutin'], onPlay: [{ t: 'buffAllies', atk: 1, hp: 0 }] }, "lutin qui bat un tambour fait d'un gland géant, les autres créatures de la clairière sautillent au rythme, bonnets au vent."),
  C('c', 'fee_sylve', 'Fée de la sylve', 'Woodland Fairy', 3, 1, 3, { tags: ['fee'], scaling: [hp(1, { c: 'adjTag', tag: 'fee' })] }, "fée en robe de feuilles qui chuchote un secret à l'oreille d'une fée voisine, un rouge-gorge écoute avec attention."),
  C('c', 'lutin_aubergiste', 'Lutin aubergiste', 'Innkeeper Sprite', 3, 2, 3, { tags: ['lutin'], grow: [grow('atk', 1, 'night')] }, "lutin tablier et moustache qui sert du nectar à la lanterne, la taverne est creusée dans un tronc, les clients sont des champignons."),
  C('r', 'pixie_ivre', 'Pixie ivre', 'Tipsy Pixie', 3, 4, 2, { tags: ['fee'], sleeps: 'day' }, "pixie rougeaude qui zigzague en tenant une bouteille de nectar, ses ailes en éventail, elle tombe tête la première dans un lit de mousse."),
  C('c', 'vieille_fee', 'Vieille fée', 'Old Fairy', 3, 1, 4, { tags: ['fee'], onPlay: [{ t: 'healHeart', n: 2 }] }, "vieille fée voûtée à longue canne et châle de pétales qui tricote une écharpe pour un lutin enrhumé, ses lunettes tombent du nez."),
  C('c', 'feu_follet_joyeux', 'Feu follet joyeux', 'Merry Wisp', 3, 3, 2, { tags: ['esprit'], scaling: [night(1)] }, "grosse flamme bleue aux yeux de dessin animé qui danse au-dessus d'un marais, un voyageur la suit les yeux ronds."),
  C('c', 'princesse_grenouille', 'Princesse grenouille', 'Frog Princess', 3, 2, 3, { tags: ['bete'], onPlay: [{ t: 'buffAdjacent', atk: 0, hp: 1 }] }, "grenouille verte en couronne dorée sur son nénuphar, qui lève les yeux au ciel, un prince s'enfuit derrière elle en courant."),
  C('r', 'hibou_sage', 'Hibou sage', 'Wise Owl', 3, 2, 3, { tags: ['bete'], onPlay: [{ t: 'draw', n: 1 }] }, "hibou à lunettes rondes et toque de professeur qui consulte un grimoire sous la lune, un lutin attentif prend des notes sur sa patte."),
  C('l', 'clochette', 'Clochette, porte-bonheur', 'Tinker, the Lucky Fairy', 3, 2, 3, { tags: ['fee'], scaling: [atk(1, { c: 'allyTag', tag: 'fee' })], onPlay: [{ t: 'draw', n: 1 }] }, "fée blonde à nœud dans les cheveux qui tourne en pirouette et laisse une traînée d'étoiles dorées, une main sur la hanche, un clin d'œil."),

  // sorts 3
  S('b', 'poudre_dormir', 'Poudre de sommeil', 'Sleeping Powder', 3, 'enemy', [{ t: 'sleepTarget' }], "fée qui souffle une poignée de poudre bleue dans la figure d'un ogre qui bâille, ses yeux se ferment tout seuls, un bonnet de nuit lui pousse."),
  S('r', 'grand_malefice', 'Grand maléfice', 'Greater Hex', 3, 'enemy', [{ t: 'weakenTarget', atk: 3 }], "vieille sorcière-fée sur un champignon qui lève les bras en lançant un grand éclair violet sur un troll, sa massue rapetisse d'un coup."),
  S('r', 'nuee_fees', 'Nuée de fées', 'Fairy Swarm', 3, 'none', [{ t: 'summon', id: sid('luciole'), n: 3 }], "trois lucioles sortent d'un chapeau de magicien dans un tourbillon d'étincelles, comme des lapins, le magicien-lutin salue en riant."),
  S('r', 'bal_lutins', 'Bal des lutins', 'Sprite Ball', 3, 'none', [{ t: 'buffAllies', atk: 1, hp: 1 }], "grand bal sous la lune avec des lutins en habits de soirée qui tournent sur des champignons, leurs bonnets brillent d'une lueur dorée."),
  S('r', 'tourbillon', 'Tourbillon de pétales', 'Petal Whirl', 3, 'none', [{ t: 'draw', n: 2 }, { t: 'healHeart', n: 1 }], "tourbillon de pétales roses porté par une fée qui virevolte, chaque pétale est une petite carte lumineuse."),
  S('c', 'soupcon_magie', 'Soupçon de magie', 'Hint of Magic', 3, 'ally', [{ t: 'buffTarget', atk: 2, hp: 2 }], "fée qui laisse tomber une pincée de poussière de fée sur un farfadet qui double de volume, ses yeux deviennent des soucoupes."),

  // ===== COÛT 4 =====
  C('b', 'fee_grande', 'Grande fée', 'Great Fairy', 4, 4, 5, { tags: ['fee'] }, "grande fée aux ailes de libellule qui plane au-dessus de la clairière, sa baguette dessine un tourbillon de lumière, deux lutins la regardent bouche bée."),
  C('b', 'lutin_chef', 'Chef des lutins', 'Sprite Chief', 4, 5, 4, { tags: ['lutin'], scaling: [night(1)] }, "lutin à chapeau à plume et ceinturon de baies qui brandit une épée de brindille sur un trône de champignon, sa cape rose flotte."),
  C('b', 'geant_mousses', 'Géant des mousses', 'Moss Giant', 4, 5, 5, { tags: ['geant'] }, "géant bonhomme recouvert de mousse et de fleurs, un nid d'oiseau sur la tête, qui se gratte le nez, un lutin lui perché sur l'épaule rit."),
  C('r', 'marraine_bonne', 'Bonne marraine', 'Fairy Godmother', 4, 2, 4, { tags: ['fee'], onPlay: [{ t: 'buffAllies', atk: 1, hp: 1 }] }, "bonne marraine ronde en robe lilas à baguette étoilée, qui transforme une citrouille en carrosse d'un coup de baguette, les souris en cochers."),
  C('r', 'papillon_hypnotique', 'Papillon hypnotique', 'Hypnotic Butterfly', 4, 2, 3, { tags: ['papillon'], onPlay: [{ t: 'sleepEnemy' }] }, "gros papillon aux ailes en forme de spirale hypnotique qui bat des ailes devant un chevalier aux yeux en spirale qui s'endort debout."),
  C('r', 'lutin_passe_passe', 'Lutin passe-passe', 'Sleight Sprite', 4, 3, 3, { tags: ['lutin'], onPlay: [{ t: 'bounceEnemy' }] }, "lutin illusionniste en haut-de-forme qui sort un troll ahuri de son chapeau et le renvoie dans le chapeau d'un coup de baguette."),
  C('c', 'sorciere_lutins', 'Sorcière aux lutins', 'Sprite Witch', 4, 2, 3, { tags: ['fee'], onPlay: [{ t: 'summon', id: sid('farfadet'), n: 2 }] }, "petite sorcière-fée dont le chaudron déborde de deux farfadets joyeux qui en sortent comme des diables à ressort."),
  C('r', 'reine_champignons', 'Reine des champignons', 'Mushroom Queen', 4, 2, 5, { tags: ['champignon'], onPlay: [{ t: 'summon', id: sid('champignon'), n: 2 }] }, "reine-champignon à couronne de bolet et grande robe de lamelles qui accueille deux petits sujets-champignons qui font la révérence."),
  C('r', 'korrigan_ancien', 'Korrigan ancien', 'Elder Korrigan', 4, 5, 5, { tags: ['korrigan'], sleeps: 'day' }, "vieux korrigan à très longue barbe de lichen qui dort adossé à un menhir moussu, avec un bonnet de nuit à pompon, des fleurs poussent sur son ventre."),
  C('r', 'fee_lunaire', 'Fée lunaire', 'Lunar Fairy', 4, 3, 3, { tags: ['fee'], scaling: [night(2)] }, "fée majestueuse sur un nuage lilas qui lève sa baguette face à la pleine lune, un halo argenté l'entoure comme une bulle."),
  C('r', 'fee_pioche', 'Fée des cartes', 'Card Fairy', 4, 2, 3, { tags: ['fee'], onPlay: [{ t: 'draw', n: 2 }] }, "fée en gilet de croupier qui bat un jeu de cartes lumineuses en l'air, plusieurs cartes s'envolent comme des papillons."),
  C('r', 'luciole_geante', 'Luciole géante', 'Giant Firefly', 4, 3, 3, { tags: ['fee'], onPlay: [{ t: 'summon', id: sid('luciole'), n: 2 }] }, "luciole grosse comme un cheval, à lanterne en fleur, qui éclaire une clairière pendant que ses deux petits dorment dans son ombre."),
  C('r', 'farfadet_tonnerre', 'Farfadet-tonnerre', 'Thunder Pixie', 4, 4, 3, { tags: ['farfadet'], kw: ['raid'] }, "farfadet furieux monté sur un nuage-orage qui crache de petits éclairs, ses cheveux dressés en l'air comme une brosse."),
  C('r', 'fee_vengeresse', 'Fée vengeresse', 'Avenging Fairy', 4, 3, 3, { tags: ['fee'], onPlay: [{ t: 'hitEnemy', n: 1 }] }, "fée furieuse, sourcils froncés, qui lance un éclair de poudre noire sur le casque d'un orc, ses ailes crépitent."),
  C('c', 'lutin_marchand', 'Marchand de rêves', 'Dream Merchant', 4, 3, 4, { tags: ['lutin'], scaling: [night(1)] }, "lutin marchand qui vend des fioles de rêves étoilés sur un étal en forme de champignon, un client orc les yeux dans le vague."),
  C('r', 'papillon_empereur', 'Papillon empereur', 'Emperor Butterfly', 4, 3, 3, { tags: ['papillon'], grow: [grow('atk', 1, 'night'), grow('hp', 1, 'night')] }, "énorme papillon à couronne de pétales, fier, qui bat des ailes pailletées d'or à la nuit tombée, une cour de petits papillons le suit."),
  C('r', 'libellule_geante', 'Libellule géante', 'Giant Dragonfly', 4, 4, 3, { tags: ['insecte'], scaling: [night(1)] }, "libellule monumentale en monture d'un lutin cavalier qui la dirige avec une bride de fil de soie, des gouttes de rosée volent derrière eux."),
  C('r', 'vieux_lutin_sage', 'Vieux lutin sage', 'Wise Old Sprite', 4, 3, 3, { tags: ['lutin'], onDeath: [{ t: 'draw', n: 2 }] }, "vieux lutin à barbe lilas qui tient un bâton de coude et feuillette un livre en le tendant à un jeune lutin émerveillé."),
  C('c', 'fee_archere', 'Fée archère', 'Archer Fairy', 4, 3, 3, { tags: ['fee'], scaling: [atk(1, { c: 'back' })] }, "fée archère cachée derrière un champignon, tendant un arc en brin d'herbe, un clin d'œil, une flèche-étoile prête à partir."),
  C('l', 'puck', 'Puck, le roi des farces', 'Puck, King of Pranks', 4, 3, 3, { tags: ['lutin'], kw: ['raid'], onPlay: [{ t: 'bounceEnemy' }] }, "Puck : lutin à cornes de bouc et pieds de fée, accroupi sur un champignon dans la moitié haute de l'image, sourire carnassier, qui tire un troll par le nez d'un fil invisible ; en bas, des créatures ennemies tombent les unes sur les autres dans une pluie de poussière dorée."),
  C('l', 'chat_rieur', 'Le Chat rieur', 'The Grinning Cat', 4, 3, 3, { tags: ['bete'], onPlay: [{ t: 'sleepEnemy' }], onDeath: [{ t: 'draw', n: 1 }] }, "grand chat rayé rose et violet au sourire immense qui flotte sur une branche, sa queue s'enroule autour d'une lune en forme de sourire."),

  // sorts 4
  S('r', 'retour_maison', 'Retour à la maison', 'Back Home', 4, 'enemy', [{ t: 'bounceTarget' }], "un orc se retrouve aspiré par un trou de lapin dans le sol, un petit lutin lui fait au revoir de la main avec un parapluie."),
  S('c', 'envol_papillons', 'Envol de papillons', 'Butterfly Flight', 4, 'none', [{ t: 'summon', id: sid('papillon'), n: 2 }, { t: 'draw', n: 1 }], "nuée de papillons colorés qui s'élève d'un buisson de fleurs, chaque papillon porte une carte lumineuse sur le dos."),
  S('r', 'cauchemar', 'Cauchemar', 'Nightmare', 4, 'enemy', [{ t: 'hitTarget', n: 2 }, { t: 'weakenTarget', atk: 2 }], "un orc dort dans un lit, un nuage violet au-dessus de sa tête où un petit lutin déguisé en monstre lui fait peur, ses cheveux se dressent."),
  S('r', 'banquet_fees', 'Banquet des fées', 'Fairy Feast', 4, 'none', [{ t: 'buffAllies', atk: 1, hp: 1 }, { t: 'healHeart', n: 2 }], "grande table de champignons garnie de gâteaux et de fruits, des fées et des lutins trinquent avec des glands, un convive est tombé dans la tarte."),
  S('r', 'cent_ans', 'Cent ans de sommeil', 'A Hundred Years’ Sleep', 4, 'enemy', [{ t: 'sleepTarget' }, { t: 'weakenTarget', atk: 2 }, { t: 'draw', n: 1 }], "un chevalier endormi sur un lit couvert de roses et de toiles d'araignée, une barbe qui lui descend jusqu'aux pieds, une fée sur la pointe des pieds lui borde le drap."),

  // ===== COÛT 5 =====
  C('b', 'licorne', 'Licorne des clairières', 'Glade Unicorn', 5, 5, 6, { tags: ['bete'] }, "licorne rose à crinière de nuages qui galope sur un arc-en-ciel, un lutin en selle tient la corne comme un guidon."),
  C('b', 'fee_orages', 'Fée des orages', 'Storm Fairy', 5, 5, 4, { tags: ['fee'], scaling: [night(1)] }, "fée aux cheveux hérissés d'électricité qui chevauche un nuage noir, éclairs entre les doigts, sourire de petite peste."),
  C('b', 'sorcier_lutin', 'Sorcier lutin', 'Sprite Sorcerer', 5, 3, 5, { tags: ['lutin'], onPlay: [{ t: 'healHeart', n: 2 }] }, "lutin sorcier à longue barbe lilas et chapeau étoilé qui touche son bâton à un cœur rose qui pulse doucement, des étoiles lui sortent des manches."),
  C('r', 'fee_cauchemar', 'Fée des cauchemars', 'Nightmare Fairy', 5, 3, 4, { tags: ['fee'], onPlay: [{ t: 'sleepEnemy' }] }, "fée noire aux ailes de chauve-souris qui murmure dans l'oreille d'un orc, des cauchemars-lutins sortent de sa baguette et l'effraient en riant."),
  C('l', 'prestidigitateur', 'Le Prestidigitateur', 'The Conjurer', 5, 3, 4, { tags: ['lutin'], onPlay: [{ t: 'bounceAllEnemies', maxCost: 2 }] }, "lutin en habit à queue-de-pie et cape étoilée qui tire une grande nappe d'un coup sec, tous les gobelins sur la table disparaissent dans un nuage de confettis."),
  C('l', 'reine_papillons', 'La Reine des papillons', 'The Butterfly Queen', 5, 3, 4, { tags: ['fee'], onPlay: [{ t: 'summon', id: sid('papillon'), n: 3 }] }, "reine fée aux grandes ailes de papillon monarque, couronne de fleurs, qui lève la main pour libérer trois papillons lumineux d'une cage de lierre."),
  C('r', 'marraine_reine', 'Marraine des fées', 'Matron of Fairies', 5, 3, 5, { tags: ['fee'], onPlay: [{ t: 'buffAllies', atk: 1, hp: 1 }] }, "vieille fée ronde en grande robe à froufrous, qui distribue des baguettes à de petites fées en uniforme, la queue de sa robe est une traîne de pétales."),
  C('r', 'champion_champignon', 'Champion champignon', 'Mushroom Champion', 5, 4, 6, { tags: ['champignon'], scaling: [night(1)] }, "champignon-chevalier en armure de bolet qui brandit une épée de brindille géante, un petit champignon écuyer tient son bouclier de feuille."),
  C('r', 'roi_voleurs', 'Roi des chapardeurs', 'King of Thieves', 5, 4, 4, { tags: ['lutin'], kw: ['raid'] }, "lutin couronné qui détale avec le trésor du roi sur le dos, sa cape d'hermine traîne par terre, un garde court derrière lui en sueur."),
  C('r', 'grand_hibou', 'Grand-duc des brumes', 'Mist Owl', 5, 3, 5, { tags: ['bete'], onPlay: [{ t: 'draw', n: 2 }] }, "énorme hibou aux plumes duveteuses qui bat des ailes sous la lune, une toque de professeur sur la tête, des lucioles lui servent de lampes."),
  C('r', 'chef_bande', 'Chef de bande', 'Gang Leader', 5, 3, 4, { tags: ['farfadet'], onPlay: [{ t: 'summon', id: sid('farfadet'), n: 2 }] }, "farfadet en veste de cuir avec deux petits farfadets dans son dos qui se tiennent bras croisés, le regard fier, tous trois font la même grimace."),
  C('r', 'dame_blanche', 'Dame blanche', 'White Lady', 5, 7, 5, { tags: ['esprit'], sleeps: 'day' }, "dame fantomatique aux voiles blancs qui dort dans un cercueil de fleurs en plein jour, avec un masque de sommeil sur les yeux."),
  C('r', 'chevaucheur_cerf', 'Chevaucheur de cerf', 'Stag Rider', 5, 4, 5, { tags: ['lutin'], kw: ['raid'] }, "lutin casqué à cheval sur un grand cerf aux bois en fleurs, lance de brindille en avant, une fée l'encourage depuis un bois."),
  C('r', 'troupeau_lucioles', 'Troupeau de lucioles', 'Firefly Herd', 5, 3, 4, { tags: ['fee'], onPlay: [{ t: 'summon', id: sid('luciole'), n: 2 }] }, "grande luciole bergère qui garde un troupeau de petites lucioles-moutons dans un pré de nuit, un chien-papillon rassemble les égarées."),
  C('l', 'lutin_roi', 'Le Roi des lutins', 'The Sprite King', 5, 4, 4, { tags: ['lutin'], onPlay: [{ t: 'buffAllies', atk: 1, hp: 0 }, { t: 'draw', n: 1 }] }, "roi lutin à couronne de champignon et sceptre de brindille qui trône sur un nénuphar géant, entouré de sujets qui lui apportent des baies."),
  C('l', 'loup_lune', 'Le Loup de lune', 'The Moon Wolf', 5, 4, 4, { tags: ['bete'], scaling: [night(2)], kw: ['raid'] }, "grand loup argenté aux yeux dorés qui hurle devant la pleine lune, des étoiles tombent comme des pétales sur son pelage."),
  C('l', 'reine_abeilles', 'La Reine des abeilles', 'The Bee Queen', 5, 3, 4, { tags: ['insecte'], kw: ['venin'], onPlay: [{ t: 'summon', id: sid('luciole'), n: 2 }] }, "reine abeille rondelette en couronne de miel, assise sur un rayon géant, des abeilles-servantes lui apportent du nectar dans de petites coupes."),

  // sorts 5
  S('r', 'ronde_enchantee', 'Ronde enchantée', 'Enchanted Round', 5, 'none', [{ t: 'summon', id: sid('farfadet'), n: 3 }], "ronde de trois farfadets aux bonnets pointus qui tournent autour d'un menhir en riant, la lune s'allume au-dessus d'eux."),
  S('r', 'cercle_fees', 'Cercle de fées', 'Fairy Circle', 5, 'none', [{ t: 'buffAllies', atk: 2, hp: 1 }], "cercle de fées qui dansent main dans la main autour d'une flamme rose, leur lumière monte en colonne vers les étoiles."),
  S('l', 'jour_envers', 'Le Jour à l’envers', 'Topsy-Turvy Day', 5, 'none', [{ t: 'bounceAllEnemies', maxCost: 3 }], "toute la clairière se retourne comme une crêpe, les orcs et les chevaliers tombent la tête en bas dans un tourbillon de feuilles, une fée rit aux éclats."),
  S('r', 'lanterne_magique', 'Lanterne magique', 'Magic Lantern', 5, 'none', [{ t: 'draw', n: 3 }], "grande lanterne en forme de lune qui projette des cartes dorées sur un mur de feuilles, un petit lutin les ramasse en dansant."),

  // ===== COÛT 6 =====
  C('b', 'geant_collines', 'Géant des collines', 'Hill Giant', 6, 5, 7, { tags: ['geant'] }, "géant bonhomme à barbe de lierre qui s'allonge sur une colline comme une couette, les lutins lui font des tresses, un oiseau lui chante dans l'oreille."),
  C('l', 'reine_clairiere', 'La Reine de la Clairière', 'The Queen of the Glade', 6, 3, 4, { tags: ['fee'], onPlay: [{ t: 'sleepAllEnemies' }] }, "reine fée sur un trône de fleurs, bras écartés, qui laisse tomber une pluie de poussière bleue, toute une armée ennemie s'écroule en ronflant à ses pieds."),
  C('l', 'oberon', 'Obéron, roi des fées', 'Oberon, King of the Fairies', 6, 5, 5, { tags: ['fee'], onPlay: [{ t: 'buffAllies', atk: 1, hp: 1 }] }, "Obéron : roi des fées majestueux à ailes de libellule et couronne de feuilles d'or, dans la moitié haute de l'image, debout au sommet d'un champignon géant, sceptre levé vers la lune ; en bas, une armée de fées, de lutins et de farfadets l'acclame dans une clairière illuminée de lucioles."),
  C('l', 'mab', 'Mab, reine des songes', 'Mab, Queen of Dreams', 6, 4, 4, { tags: ['fee'], onPlay: [{ t: 'sleepEnemy' }, { t: 'hitAllEnemies', n: 1 }] }, "Mab : reine fée en robe de nuit étoilée et ailes de papillon de nuit, dans la moitié haute de l'image, qui souffle un nuage de rêves lilas au-dessus d'un champ de bataille ; en bas, des soldats ennemis s'endorment en pleine charge, certains avec un doudou."),
  C('l', 'mere_champignons', 'La Mère des champignons', 'The Mushroom Mother', 6, 3, 8, { tags: ['champignon'], onPlay: [{ t: 'summon', id: sid('champignon'), n: 3 }] }, "La Mère des champignons : énorme champignon-femme à chapeau pourpre et grand tablier de lamelles, dans la moitié haute de l'image, penchée avec tendresse sur sa couvée ; en bas, une marée de petits champignons farceurs sortent de terre et envahissent le camp ennemi."),
  C('l', 'roi_korrigans', 'Le Roi des korrigans', 'The Korrigan King', 6, 5, 5, { tags: ['korrigan'], scaling: [night(2), hp(1, { c: 'night' })] }, "roi korrigan trapu, barbu, couronne de pierre moussue, debout de face, bras croisés, un petit sourire en coin, une torche allumée sur chaque épaule."),
  C('l', 'grand_papillon', 'Le Grand Papillon', 'The Great Butterfly', 6, 4, 5, { tags: ['papillon'], grow: [grow('atk', 1, 'night'), grow('hp', 1, 'night')] }, "grand papillon aux ailes déployées en motif d'étoiles, posé de face sur une fleur, deux grands yeux doux, antennes en spirale, ailes frémissantes."),
  C('l', 'licorne_astrale', 'La Licorne astrale', 'The Astral Unicorn', 6, 5, 6, { tags: ['bete'], onPlay: [{ t: 'healHeart', n: 2 }, { t: 'draw', n: 1 }] }, "licorne bleu nuit à crinière d'étoiles qui galope sur la Voie lactée, un lutin cramponné à la corne tient une carte lumineuse."),
  C('l', 'dame_lac', 'La Dame du lac', 'The Lady of the Lake', 6, 4, 6, { tags: ['fee'], onPlay: [{ t: 'healHeart', n: 3 }, { t: 'reviveFromGrave', n: 1 }] }, "dame du lac en robe d'eau, longs cheveux tressés de nénuphars, debout de face, une main tendue paume ouverte, l'autre tenant une épée dorée qui dépasse d'un lac."),
  C('l', 'marchand_sable', 'Le Marchand de sable', 'The Sandman', 6, 4, 5, { tags: ['lutin'], onPlay: [{ t: 'sleepEnemy' }, { t: 'draw', n: 1 }] }, "petit bonhomme rond en bonnet de nuit à pompon, un sac de sable doré à l'épaule, une poignée de sable entre les doigts, un sourire doux et un bâillement."),
  C('l', 'dame_saisons', 'Dame des saisons', 'Lady of the Seasons', 6, 4, 5, { tags: ['fee'], onPlay: [{ t: 'buffAllies', atk: 0, hp: 2 }, { t: 'healHeart', n: 2 }] }, "fée aux quatre ailes, une par saison, au centre d'un rond de fleurs, de neige, de feuilles et de blé qui tourne autour d'elle, un sourire apaisant."),
  C('l', 'dragon_lucioles', 'Dragon des lucioles', 'Firefly Dragon', 6, 5, 5, { tags: ['fee'], onPlay: [{ t: 'summon', id: sid('luciole'), n: 3 }] }, "petit dragon rondouillard dont les écailles s'allument comme des ampoules, qui souffle trois lucioles en guise de flammes, ravi de lui-même."),

  // sorts 6
  S('l', 'voile_nuit', 'Voile de nuit', 'Veil of Night', 6, 'none', [{ t: 'sleepAllEnemies' }, { t: 'healHeart', n: 3 }], "immense voile bleu nuit tissé d'étoiles qui descend du ciel sur tout un champ de bataille, des soldats ronflent en rond autour d'un feu, un lutin les borde."),
  S('l', 'grande_farce', 'La Grande Farce', 'The Great Prank', 6, 'none', [{ t: 'summon', id: sid('farfadet'), n: 3 }, { t: 'buffAllies', atk: 1, hp: 1 }], "toute la bande de lutins et de farfadets qui sort de partout en même temps, serpentins, confettis et ballons, un orc sursaute au milieu."),
];

/** Légendaires au design pleine illustration (les cartes d'or en font aussi partie). */
for (const id of ['fe_oberon', 'fe_mab', 'fe_puck', 'fe_mere_champignons', 'fe_roi_korrigans', 'fe_grand_papillon', 'fe_dame_lac']) FULL_ART_FEES.add(id);
/** Cartes d'or : illustration gravée dorée. */
for (const id of ['fe_roi_korrigans', 'fe_grand_papillon', 'fe_dame_lac']) FULL_GOLD_FEES.add(id);

// ===== Héros =====
export const HEROES_FEES: Hero[] = [
  { id: 'fe_morgane', faction: 'fees', name: L('Morgane', 'Morgan'), title: L('Fée du mauvais œil', 'Evil Eye Fairy'),
    power: { name: L('Mauvais œil', 'Evil Eye'), text: L('−1 ATQ à une créature ennemie', '−1 ATK to an enemy creature'), cost: 1, target: 'enemy', effects: [{ t: 'weakenTarget', atk: 1 }], fx: 'curse' } },
  { id: 'fe_titania', faction: 'fees', name: L('Titania', 'Titania'), title: L('Reine des fées', 'Queen of the Fairies'),
    power: { name: L('Poudre de fée', 'Fairy Dust'), text: L('Endort une créature ennemie', 'Put an enemy creature to sleep'), cost: 3, target: 'enemy', effects: [{ t: 'sleepTarget' }], fx: 'curse' } },
  { id: 'fe_pic', faction: 'fees', name: L('Pic', 'Pic'), title: L('Lutin illusionniste', 'Illusionist Sprite'),
    power: { name: L('Tour de passe-passe', 'Sleight of Hand'), text: L('Renvoie une créature ennemie dans la main adverse', "Return an enemy creature to its owner's hand"), cost: 5, target: 'enemy', effects: [{ t: 'bounceTarget' }], fx: 'summon' } },
];
