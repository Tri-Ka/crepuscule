// DRAGONS — faction complète (150 cartes à collectionner + jetons). Solitaires : peu de créatures mais énormes,
// plus fortes SEULES ({ c: 'alone' }), souffle (dégâts directs), œufs qui éclosent, kobolds sacrifiables, dragonniers.
import type { Card, Effect, Scaling } from '../types.ts';
import type { Hero } from '../heroes.ts';
import { L } from '../i18n.ts';
import { atk, builder, grow, hp, type CreatureOpts } from './helpers.ts';
import { NAMES_EN } from './names-en.ts';

export const NAMES_EN_DRAGONS: Record<string, string> = { dr_x_garde: 'Kobold Guard' };
Object.assign(NAMES_EN, NAMES_EN_DRAGONS);

const { creature, spell, summoned, sid } = builder('dragons');
export const RARITY_DRAGONS: Record<string, 'rare' | 'legendaire'> = {};
export const ART_DRAGONS: [string, string][] = [];

type R = 'R' | 'L' | undefined;
const reg = (full: string, en: string, art: string, r?: R) => {
  NAMES_EN_DRAGONS[full] = en; NAMES_EN[full] = en; ART_DRAGONS.push([full, art]);
  if (r) RARITY_DRAGONS[full] = r === 'L' ? 'legendaire' : 'rare';
};
// Les noms anglais doivent être connus avant la construction (le builder les lit) : on enregistre d'abord.
const c = (id: string, fr: string, en: string, cost: number, a: number, h: number, o: CreatureOpts, art: string, r?: R): Card => {
  reg(`dr_${id}`, en, `${fr} : ${art}`, r); return creature(id, fr, cost, a, h, o);
};
const s = (id: string, fr: string, en: string, cost: number, target: 'none' | 'enemy' | 'ally', fx: Effect[], art: string, r?: R): Card => {
  reg(`dr_s_${id}`, en, `${fr} (sort) : ${art}`, r); return spell(id, fr, cost, target, fx);
};
const x = (id: string, fr: string, en: string, a: number, h: number, o: CreatureOpts, art: string): Card => {
  reg(`dr_x_${id}`, en, `${fr} : ${art}`); return summoned(id, fr, a, h, o);
};

const hit = (n: number): Effect => ({ t: 'hitEnemy', n });
const hitAll = (n: number): Effect => ({ t: 'hitAllEnemies', n });
const draw = (n: number): Effect => ({ t: 'draw', n });
const sum = (id: string, n = 1): Effect => ({ t: 'summon', id: sid(id), n });
const buffAdj = (a: number, h: number): Effect => ({ t: 'buffAdjacent', atk: a, hp: h });
const buffAll = (a: number, h: number): Effect => ({ t: 'buffAllies', atk: a, hp: h });
const alone = (a: number, h = 0): Scaling[] => [atk(a, { c: 'alone' }), ...(h ? [hp(h, { c: 'alone' })] : [])];
const KOB = ['kobold'], DRA = ['dragon'], DRN = ['dragonnier'], OEUF = ['oeuf'], WYV = ['wyverne', 'dragon'];

// ----- Jetons (hors deck) -----
const KOBOLD_T = x('kobold', 'Kobold', 'Kobold', 1, 1, { tags: KOB },
  "tout petit kobold à museau de lézard et casque trop grand qui lui retombe sur les yeux, une petite lance plus haute que lui.");
const DRAGONNET_T = x('dragonnet', 'Dragonnet', 'Dragonlet', 2, 2, { tags: DRA, grow: [grow('atk', 1, 'day')] },
  "dragonnet rouge rubis trapu à grosse tête ronde, coquille d'œuf encore sur la tête comme un chapeau, petites ailes qui battent, une volute de fumée sort de ses naseaux.");
const OEUF_T = x('oeuf', 'Œuf de dragon', "Dragon Egg", 0, 2, { tags: OEUF, onDeath: [sum('dragonnet')] },
  "gros œuf moucheté rouge et or posé sur un nid de pièces d'or, fissuré, une petite patte griffue en sort et un œil curieux regarde par le trou.");
const WYVERNEAU_T = x('wyverneau', 'Wyverneau', 'Wyvernling', 3, 2, { tags: WYV, kw: ['raid'] },
  "petite wyverne verte émeraude toute ronde, ailes de chauve-souris trop grandes, qui plonge en piqué, les yeux plissés et la langue sortie.");
const TRESOR_T = x('tresor_vivant', 'Coffre vivant', 'Living Chest', 1, 3, { tags: ['tresor'], kw: ['rempart'] },
  "coffre au trésor en bois cerclé de bronze qui a poussé deux petites jambes et une grande langue, couvercle qui claque, pièces d'or qui débordent.");

export const DRAGONS: Card[] = [
  KOBOLD_T, DRAGONNET_T, OEUF_T, WYVERNEAU_T, TRESOR_T,

  // ===== 1 =====
  c('kobold', 'Kobold serviteur', 'Kobold Servant', 1, 1, 2, { tags: KOB }, "kobold minuscule qui astique une immense écaille de dragon avec un chiffon, casque tombé sur le nez, la langue sortie par l'effort."),
  c('kobold_pilleur', 'Kobold pilleur', 'Kobold Looter', 1, 1, 1, { tags: KOB, kw: ['raid'] }, "kobold qui détale avec un sac de pièces plus gros que lui, une pièce d'or coincée entre les dents, la queue en l'air."),
  c('kobold_torche', 'Kobold porte-torche', 'Torch Kobold', 1, 1, 1, { tags: KOB, onDeath: [hit(1)] }, "kobold qui brandit une torche crépitante au bout d'une longue perche, il la tient à bout de bras en fermant les yeux, une étincelle file vers l'ennemi.", 'R'),
  c('kobold_comptable', 'Kobold comptable', 'Kobold Accountant', 1, 0, 1, { tags: KOB, onPlay: [draw(1)] }, "kobold à lunettes rondes assis sur une pile de pièces, qui compte sur un boulier plus grand que lui, une plume derrière l'oreille et un livre de comptes ouvert."),
  c('kobold_kamikaze', 'Kobold dévoué', 'Devoted Kobold', 1, 1, 1, { tags: KOB, onDeath: [buffAll(1, 0)] }, "kobold au regard larmoyant qui salue le drapeau d'un dragon d'une main et tient une petite mèche allumée de l'autre, d'autres kobolds applaudissent.", 'R'),
  c('kobold_pyromane', 'Kobold pyromane', 'Pyromaniac Kobold', 1, 1, 1, { tags: KOB, onDeath: [{ t: 'hurtHeart', n: 1 }] }, "kobold aux joues noircies de suie qui rit à pleines dents devant un tonneau de poudre, le casque fumant, une allumette dans chaque main.", 'R'),
  c('oeuf_fele', 'Œuf fêlé', 'Cracked Egg', 1, 0, 1, { tags: OEUF, onDeath: [sum('kobold')] }, "petit œuf fêlé en zigzag d'où sort un kobold ébouriffé qui s'est trompé de coquille, un morceau de coque sur la tête."),
  c('dragonneau', 'Dragonneau', 'Hatchling', 1, 1, 1, { tags: DRA, grow: [grow('atk', 1, 'day')] }, "tout petit dragon rubis rond comme une boule, grosse tête, deux minuscules ailes, qui essaie de cracher du feu et ne produit qu'un hoquet de fumée."),
  c('dragonnier_novice', 'Dragonnier novice', 'Novice Dragonrider', 1, 1, 1, { tags: DRN, onPlay: [hit(1)] }, "jeune dragonnier en casque à cornes trop grand, sur le dos d'un dragonneau gros comme un chat, qui vise avec une petite arbalète en tirant la langue."),
  c('kobold_veilleur', 'Kobold veilleur', 'Kobold Watchman', 1, 0, 3, { tags: KOB, kw: ['rempart'] }, "kobold endormi debout derrière un énorme bouclier doré en forme de pièce, un filet de bave coule de son museau, un bonnet de nuit sous le casque."),
  c('kobold_mineur', 'Kobold mineur', 'Kobold Miner', 1, 1, 1, { tags: KOB, onPlay: [buffAdj(0, 1)] }, "kobold en casque de mineur à lampe qui étaye le plafond de la grotte avec une planche, un petit tas de gemmes brille à ses pieds."),
  c('kobold_trouillard', 'Kobold lève-tard', 'Late-Rising Kobold', 1, 3, 2, { tags: KOB, sleeps: 'day' }, "kobold en pyjama rayé dans un hamac de pièces d'or qui ronfle bruyamment en plein jour, un panneau « ne pas réveiller » accroché au casque.", 'R'),
  c('kobold_empoisonneur', 'Kobold empoisonneur', 'Poisoner Kobold', 1, 1, 1, { tags: KOB, kw: ['venin'] }, "kobold sournois en capuchon qui trempe la pointe de sa dague dans une fiole verte qui fume, un sourire en coin et un bouchon dans la bouche.", 'R'),
  c('kobold_eclaireur', 'Kobold éclaireur', 'Kobold Scout', 1, 1, 2, { tags: KOB, scaling: [atk(1, { c: 'night' })] }, "kobold à lunette de poche qui guette depuis un rocher, ses yeux brillent comme ceux d'un chat dans le crépuscule, casque en équilibre sur le front."),
  c('salamandre', 'Salamandre', 'Salamander', 1, 2, 1, { tags: ['bete'] }, "salamandre rouge trapue au dos tout en flammes qui court sur une braise, un petit nuage de fumée derrière elle, les yeux écarquillés."),
  c('kobold_tambour', 'Kobold tambourineur', 'Drummer Kobold', 1, 0, 2, { tags: KOB, onPlay: [buffAdj(1, 0)] }, "kobold qui bat tambour sur un chaudron renversé avec deux os, casque qui vibre, les gros dragons derrière lui se redressent en rythme."),
  c('kobold_chaudron', 'Kobold du chaudron', 'Cauldron Kobold', 1, 1, 1, { tags: KOB, onDeath: [draw(1)] }, "kobold qui remue un chaudron de soupe de pièces et en sort, étonné, une carte brillante au bout de sa cuillère, vapeur colorée tout autour.", 'R'),
  c('kobold_solitaire', 'Kobold solitaire', 'Lone Kobold', 1, 1, 1, { tags: KOB, scaling: alone(2) }, "kobold en haillons assis seul dans un coin sur un tabouret, une unique pièce d'or serrée dans la main, la mine fière et menaçante malgré sa taille."),
  s('braise', 'Braise', 'Ember', 1, 'enemy', [{ t: 'hitTarget', n: 2 }], "petit dragon rond qui crache une boule de braise sur un orc qui saute en l'air en se tenant les fesses.", 'R'),
  s('butin', 'Butin', 'Loot', 1, 'none', [draw(2)], "deux kobolds qui tirent un sac de butin de la grotte et le renversent, des pièces d'or, une couronne et des cartes brillantes s'en échappent."),
  s('ecailles', 'Écailles blindées', 'Armored Scales', 1, 'ally', [{ t: 'armorTarget' }, { t: 'buffTarget', atk: 1, hp: 0 }], "petit dragon qui se frotte contre un rocher, de brillantes écailles de bronze se superposent sur son dos pendant qu'il gratte son ventre avec plaisir."),

  // ===== 2 =====
  c('kobold_bouclier', 'Kobold à bouclier', 'Shield Kobold', 2, 1, 3, { tags: KOB, kw: ['rempart'] }, "kobold planté derrière un énorme couvercle de marmite qui lui sert de bouclier, son casque dépasse à peine, des flèches vibrent dans le couvercle."),
  c('dragonnier_apprenti', 'Dragonnier apprenti', 'Apprentice Dragonrider', 2, 1, 2, { tags: DRN, onPlay: [hit(2)] }, "apprenti dragonnier maigrichon agrippé à la queue d'un dragonnet rouge qui crache du feu droit devant lui, ses lunettes de vol embuées."),
  c('oeuf_dragon', 'Œuf de dragon', 'Dragon Egg', 2, 0, 3, { tags: OEUF, onDeath: [sum('dragonnet')] }, "gros œuf rouge à pois dorés qui vibre doucement sur un coussin de velours, un kobold collé dessus pour le tenir au chaud, le museau serré contre la coquille."),
  c('dragonnet', 'Dragonnet rubis', 'Ruby Dragonlet', 2, 2, 2, { tags: DRA, grow: [grow('atk', 1, 'day')] }, "dragonnet trapu écailles rubis et ventre doré qui gonfle les joues, grosse tête ronde et petites ailes, deux fumerolles sortent de ses naseaux."),
  c('wyvernette', 'Wyvernette', 'Little Wyvern', 2, 2, 2, { tags: WYV, kw: ['raid'] }, "petite wyverne émeraude qui plonge sur un tas de pièces, serres en avant, ailes en parachute, l'air terriblement sérieux."),
  c('kobold_forgeron', 'Kobold forgeron', 'Kobold Smith', 2, 1, 2, { tags: KOB, onPlay: [buffAdj(1, 1)] }, "kobold qui frappe sur une enclume avec un énorme marteau, des étincelles dorées jaillissent et tombent sur deux écailles qui brillent à côté de lui.", 'R'),
  c('kobold_voleur', 'Kobold chapardeur', 'Pilfering Kobold', 2, 1, 2, { tags: KOB, onPlay: [{ t: 'discardEnemy', n: 1 }] }, "kobold qui s'enfuit par la fenêtre d'une tour avec une carte brillante dans la gueule, un humain en chemise de nuit crie derrière lui.", 'R'),
  c('kobold_bombardier', 'Kobold bombardier', 'Bomber Kobold', 2, 1, 1, { tags: KOB, onPlay: [hit(1)], onDeath: [hit(1)] }, "kobold accroché à une chauve-souris qui lâche une petite bombe ronde à mèche sur un camp ennemi, lunettes d'aviateur de travers."),
  c('kobold_chef', 'Chef de meute', 'Pack Leader', 2, 1, 2, { tags: KOB, scaling: [atk(1, { c: 'allyTag', tag: 'kobold' })] }, "kobold à plumet sur le casque debout sur un tonneau qui hurle des ordres à une dizaine de kobolds, une patte sur le cœur, très sûr de lui.", 'R'),
  c('drakeau_solitaire', 'Drakeau solitaire', 'Lone Drakeling', 2, 2, 3, { tags: DRA, scaling: alone(2) }, "jeune drake rouge et or qui boude seul au sommet d'un rocher, bras croisés, une volute de fumée au-dessus de sa tête, pas un ami en vue.", 'R'),
  c('dragonnier_affut', "Dragonnier à l'affût", 'Lurking Dragonrider', 2, 2, 2, { tags: DRN, scaling: [atk(1, { c: 'back' })] }, "dragonnier accroupi derrière son dragon qui sert de rocher, arbalète sur l'épaule, un seul œil ouvert, une feuille sur le casque pour se camoufler.", 'R'),
  c('kobold_alchimiste', 'Kobold alchimiste', 'Kobold Alchemist', 2, 1, 2, { tags: KOB, onPlay: [{ t: 'poisonEnemy' }] }, "kobold en blouse trop longue qui verse une fiole verte fumante dans la gamelle d'un ennemi, bouchon de liège dans l'autre main, grand sourire.", 'R'),
  c('kobold_chapardeur', 'Kobold chaparde-braise', 'Ember Snatcher', 2, 2, 1, { tags: KOB, kw: ['raid'] }, "kobold qui bondit d'un rocher les deux pattes en avant en tenant un tison brûlant, queue en tire-bouchon, l'ennemi regarde, médusé."),
  c('lezard_geant', 'Lézard géant', 'Giant Lizard', 2, 2, 3, { tags: ['bete'] }, "gros lézard des volcans qui se prélasse sur une dalle brûlante en tirant la langue, un kobold lui gratte le dos avec un râteau."),
  c('kobold_ecrivain', 'Kobold archiviste', 'Archivist Kobold', 2, 1, 2, { tags: KOB, onPlay: [draw(1)] }, "kobold perché sur une échelle devant une étagère de rouleaux couverts de poussière, qui en tire un si vite que des parchemins s'envolent."),
  c('oeuf_dore', 'Œuf doré', 'Golden Egg', 2, 0, 2, { tags: OEUF, onDeath: [sum('dragonnet'), draw(1)] }, "œuf brillant comme de l'or massif posé sur un petit trône, un kobold essaie de le polir et se voit dedans en grand, un parchemin sort de la fissure.", 'R'),
  c('wyverne_venimeuse', 'Wyverne venimeuse', 'Venomous Wyvern', 2, 2, 2, { tags: WYV, kw: ['venin'] }, "wyverne verte à queue en dard dégoulinante de poison jaune, qui se pend la tête en bas à une branche et ricane, une goutte tombe sur un casque.", 'R'),
  c('kobold_somnambule', 'Kobold somnambule', 'Sleepwalking Kobold', 2, 3, 3, { tags: KOB, sleeps: 'day' }, "kobold en chemise de nuit qui marche les yeux fermés et les bras tendus en tenant une énorme hache, il ronfle debout, un bonnet à pompon sous le casque.", 'R'),
  c('jeune_drake', 'Jeune drake', 'Young Drake', 2, 2, 2, { tags: DRA, scaling: alone(1, 1) }, "jeune drake bronze qui bombe le torse devant un miroir de pièces d'or, grosse tête, minuscules ailes qu'il essaie de gonfler, très fier de lui."),
  c('kobold_cuisinier', 'Kobold cuisinier', 'Kobold Cook', 2, 1, 2, { tags: KOB, onPlay: [buffAdj(0, 2)] }, "kobold en toque trop haute qui remue une immense marmite fumante de ragoût de chauves-souris, il goûte la louche et ses yeux sortent de leurs orbites."),
  c('kobold_galerie', 'Kobold de galerie', 'Gallery Kobold', 2, 2, 2, { tags: KOB, scaling: [hp(1, { c: 'front' })] }, "kobold cuirassé de casseroles qui avance en tête d'une galerie de mine, pioche en avant, une lampe frontale éclaire un tas d'os de chevaliers."),
  c('couveuse', 'Dragonnière couveuse', 'Brooding Dragonrider', 2, 1, 1, { tags: DRN, onPlay: [sum('oeuf')] }, "dragonnière assise sur un nid de paille avec un œuf dans les bras, une écharpe de laine autour du cou, elle fredonne une berceuse en le berçant.", 'R'),
  c('kobold_feu_follet', 'Kobold feu follet', 'Wisp Kobold', 2, 1, 1, { tags: KOB, onDeath: [hitAll(1)] }, "kobold tout rond de feux d'artifice qui explose en gerbes de braises dorées, son casque s'envole, une étincelle roussit chaque ennemi.", 'R'),
  c('dragonnier_tireur', 'Tireur de wyverne', 'Wyvern Gunner', 2, 2, 2, { tags: DRN, scaling: [atk(1, { c: 'night' })] }, "dragonnier à cheval sur une wyverne qui vise la lune avec une grande arbalète à trois flèches, sa cape claque au vent du soir.", 'R'),
  c('kobold_endormeur', 'Kobold endormeur', 'Lullaby Kobold', 2, 1, 2, { tags: KOB, onPlay: [{ t: 'sleepEnemy' }] }, "kobold qui souffle sur un pissenlit de poussière magique devant le nez d'un troll, un petit nuage violet l'enveloppe, le troll s'écroule.", 'R'),
  c('kobold_blinde', 'Kobold blindé', 'Armored Kobold', 2, 1, 2, { tags: KOB, kw: ['armure'] }, "kobold emballé dans une armure faite de casseroles et de couvercles, qui avance en cliquetant, seuls ses yeux ronds dépassent d'une fente."),
  c('pipo', 'Pipo le Malin', 'Pipo the Cunning', 2, 2, 3, { tags: KOB, onPlay: [draw(1)], onDeath: [draw(1)] }, "kobold à gilet pailleté et casque à plume qui sort un lapin d'un chapeau en riant, il a aussi une pièce derrière l'oreille et une carte dans chaque manche.", 'L'),
  s('souffle_ardent', 'Souffle ardent', 'Fiery Breath', 2, 'enemy', [{ t: 'hitTarget', n: 3 }], "dragon rond à grosse tête qui souffle un grand jet de flammes sur un chevalier qui court en rond, son cimier en feu."),
  s('couvee', 'Couvée', 'Brood', 2, 'ally', [{ t: 'buffTarget', atk: 2, hp: 1 }], "dragonne trapue qui couve un dragonnet avec ses ailes, qui gonfle d'un coup et gagne des cornes, un kobold applaudit à côté."),
  s('oeuf_surprise', 'Œuf-surprise', 'Surprise Egg', 2, 'none', [sum('oeuf'), draw(1)], "kobold qui découvre un œuf surprise dans un tas de paille, il le tend à un autre kobold dont les yeux s'illuminent, une carte tombe de la coquille."),
  s('fumee', 'Fumée soporifique', 'Sleepy Smoke', 2, 'enemy', [{ t: 'sleepTarget' }, { t: 'hitTarget', n: 1 }], "dragon qui souffle des ronds de fumée mauve en forme de lune sur un ogre, l'ogre bâille, ses paupières tombent, son gourdin lui glisse des mains."),
  s('rugissement', 'Rugissement', 'Roar', 2, 'none', [hitAll(1)], "dragon rouge qui ouvre une gueule immense et rugit si fort que les casques volent, des ennemis tombent à la renverse, le sol tremble."),
  s('fouille', 'Fouille de la grotte', 'Cave Search', 2, 'none', [draw(2), { t: 'healHeart', n: 1 }], "kobolds qui fouillent à quatre pattes la grotte au trésor, ils sortent des cartes, un heaume et une pomme, l'un d'eux croque dans la pomme."),

  // ===== 3 =====
  c('dragonnet_ecarlate', 'Dragonnet écarlate', 'Scarlet Dragonlet', 3, 3, 4, { tags: DRA, grow: [grow('atk', 1, 'day')] }, "dragonnet écarlate qui se dresse fièrement sur un rocher, ailes ouvertes pour faire plus grand, une petite flamme dorée au bout de la queue."),
  c('wyverne', 'Wyverne', 'Wyvern', 3, 3, 4, { tags: WYV, kw: ['raid'] }, "wyverne verte aux ailes de chauve-souris et à queue en harpon qui fond sur un orc, griffes en avant, l'orc écarquille les yeux."),
  c('dragonnier', 'Dragonnier', 'Dragonrider', 3, 3, 3, { tags: DRN, onPlay: [hit(2)] }, "dragonnier en armure de bronze à cornes, assis sur la selle d'un dragon rouge, qui lance une lance enflammée, son casque à plumes de travers."),
  c('chef_meute', 'Chef de meute kobold', 'Kobold Packmaster', 3, 2, 4, { tags: KOB, scaling: [atk(1, { c: 'allyTag', tag: 'kobold' })] }, "kobold à cape rouge perché sur un énorme kobold plus costaud, qui commande une meute de petits kobolds du bout de sa lance, plume au casque.", 'R'),
  c('oeuf_geant', 'Œuf géant', 'Giant Egg', 3, 0, 5, { tags: OEUF, onDeath: [sum('dragonnet')] }, "énorme œuf vert et or aussi haut qu'un kobold sur un fauteuil, dix kobolds qui le poussent avec des cordes, la coquille commence à se fendre."),
  c('drake_cuivre', 'Drake de cuivre', 'Copper Drake', 3, 3, 4, { tags: DRA, kw: ['perforant'] }, "drake de cuivre brillant aux dents pointues qui mord un bouclier d'acier à travers, éclats de métal partout, les yeux louchent vers le museau.", 'R'),
  c('kobold_demolisseur', 'Kobold démolisseur', 'Demolition Kobold', 3, 3, 4, { tags: KOB, onDeath: [hitAll(1)] }, "kobold à lunettes de soudeur qui emporte un tonnelet de poudre vers un rempart, la mèche fume déjà, il cherche où la poser.", 'R'),
  c('dragonnier_veteran', 'Dragonnier vétéran', 'Veteran Dragonrider', 3, 2, 4, { tags: DRN, scaling: [atk(1, { c: 'back' })], onPlay: [hit(1)] }, "vieux dragonnier couturé de cicatrices à moustache de morse qui polit sa lance en regardant la bataille depuis le fond, un dragon dort sur ses genoux."),
  c('wyverne_venin', 'Wyverne vipérine', 'Viper Wyvern', 3, 2, 4, { tags: WYV, kw: ['venin'] }, "wyverne verte à tête de vipère qui tire une langue fourchue, sa queue porte un dard qui goutte, un papillon s'écroule en plein vol.", 'R'),
  c('drake_solitaire', 'Drake solitaire', 'Lone Drake', 3, 3, 4, { tags: DRA, scaling: alone(2) }, "drake bronze en cape de voyageur qui avance seul dans une plaine volcanique, sac de pièces sur le dos, regard dur, cheminée de fumée derrière lui."),
  c('kobold_marchand', 'Kobold marchand', 'Kobold Merchant', 3, 2, 3, { tags: KOB, onPlay: [draw(1)] }, "kobold marchand ambulant au chapeau pointu, étal chargé de gemmes et de parchemins, qui montre une carte à un client avec un sourire de vendeur.", 'R'),
  c('kobold_tresorier', 'Kobold trésorier', 'Kobold Treasurer', 3, 2, 3, { tags: KOB, onPlay: [draw(1)], onDeath: [draw(1)] }, "kobold en grosses lunettes assis sur un coffre ouvert, un tas de pièces plus haut que lui, qui les range une par une en comptant à voix haute.", 'R'),
  c('couveuse_royale', 'Couveuse royale', 'Royal Brooder', 3, 2, 4, { tags: DRN, onPlay: [sum('oeuf')] }, "dragonnière à couronne d'or dans un fauteuil tapissé de paille, qui berce un œuf dans un lange brodé, un dragon géant monte la garde derrière.", 'R'),
  c('drake_gardien', 'Drake gardien', 'Guardian Drake', 3, 2, 5, { tags: DRA, kw: ['rempart'] }, "drake massif couché en travers de l'entrée de la grotte, ventre au sol, paupières lourdes, un œil ouvert qui surveille un kobold qui sort en cachette."),
  c('salamandre_ardente', 'Salamandre ardente', 'Blazing Salamander', 3, 3, 4, { tags: ['bete'], scaling: [atk(1, { c: 'day' })] }, "salamandre rouge enflammée qui se prélasse en plein soleil et brille comme un charbon, sa queue allume une torche, un kobold y fait cuire une saucisse."),
  c('dragonnier_cracheur', 'Dragonnier cracheur', 'Fire-Spitting Rider', 3, 3, 4, { tags: DRN, scaling: [atk(1, { c: 'night' })] }, "dragonnier qui crache lui-même une petite flamme en imitant son dragon, joues gonflées, tandis que le vrai dragon lève un sourcil, gêné."),
  c('kobold_infiltre', 'Kobold infiltré', 'Sneaky Kobold', 3, 2, 3, { tags: KOB, kw: ['raid'], onPlay: [{ t: 'hurtHeart', n: 1 }] }, "kobold déguisé en moine avec une fausse barbe de coton, qui plante une petite dague dans le fauteuil d'un roi qui sursaute, la barbe se décolle.", 'R'),
  c('dragon_cendre', 'Dragon de cendre', 'Ash Dragon', 3, 3, 5, { tags: DRA, grow: [grow('hp', 1, 'night')] }, "dragon gris cendre et rouge, trapu, qui dort sur un tas de braises dans une caverne, sa grosse tête posée sur ses pattes, de la fumée sort de ses narines.", 'R'),
  c('kobold_dynamiteur', 'Kobold dynamiteur', 'Dynamite Kobold', 3, 2, 3, { tags: KOB, onDeath: [hit(3)] }, "kobold qui s'enfuit en tenant un bâton de dynamite allumé et réalise qu'il tient le mauvais bout, ses yeux s'agrandissent, le casque lui monte au-dessus de la tête.", 'R'),
  c('wyverne_neiges', 'Wyverne des neiges', 'Snow Wyvern', 3, 5, 4, { tags: WYV, sleeps: 'day' }, "wyverne blanche couchée dans la neige d'un pic, enroulée dans sa queue, paupières closes en plein jour, un oiseau a fait son nid sur sa tête."),
  c('drake_etincelles', "Drake d'étincelles", 'Spark Drake', 3, 2, 3, { tags: DRA, onPlay: [hitAll(1)] }, "drake bleu et or qui éternue une pluie d'étincelles sur toute une rangée d'ennemis, qui sautent en se tenant les fesses, il se frotte le nez.", 'R'),
  c('couvee_kobolds', 'Couvée de kobolds', 'Kobold Brood', 3, 1, 3, { tags: KOB, onPlay: [sum('kobold', 2)] }, "kobold mère-poule en tablier qui tient par la main deux petits kobolds en casquettes, ils se tiennent en rang d'oignons, bouches ouvertes."),
  c('dragonne_farouche', 'Dragonne farouche', 'Fierce Dragoness', 3, 3, 4, { tags: DRA, scaling: alone(1, 1) }, "dragonne rouge à grosse mâchoire qui garde un petit tas d'or en grognant, les écailles hérissées, un kobold essaie de lui voler une pièce sur la pointe des pieds.", 'R'),
  c('kobold_ensorceleur', 'Kobold ensorceleur', 'Kobold Sorcerer', 3, 3, 3, { tags: KOB, onPlay: [{ t: 'sleepEnemy' }] }, "kobold en robe étoilée et chapeau pointu qui agite une baguette trop grande, des étoiles filent vers un troll qui piquent du nez, assis sur son gourdin."),
  c('coffre_piege', 'Coffre piégé', 'Trapped Chest', 3, 1, 5, { tags: ['tresor'], kw: ['rempart'], onDeath: [hit(2)] }, "coffre débordant de pièces posé en évidence, dont le couvercle découvre une rangée de dents et une langue, un chevalier hésite, tout tremblant."),
  c('dragonnier_chevaucheur', 'Chevaucheur de braise', 'Ember Rider', 3, 3, 4, { tags: DRN, kw: ['raid'] }, "dragonnier couché à plat ventre sur un dragonnet au galop, cheveux en arrière, les deux filent comme des flèches laissant une traînée de braises."),
  c('petit_dragon_vert', 'Dragon émeraude', 'Emerald Dragon', 3, 3, 5, { tags: DRA, scaling: [hp(1, { c: 'night' })] }, "petit dragon vert émeraude rond comme une pomme qui brille sous la lune, lueur verte autour de lui, il lève la tête pour hurler à la lune en couinant."),
  c('oeuf_ancestral', 'Œuf ancestral', 'Ancestral Egg', 3, 0, 7, { tags: OEUF, onDeath: [sum('wyverneau', 2)] }, "énorme œuf couvert de mousse et de runes dorées au milieu d'une caverne, dix kobolds en prière autour de lui, la coquille se fissure et deux yeux verts brillent à travers.", 'L'),
  s('pluie_de_feu', 'Pluie de feu', 'Rain of Fire', 3, 'none', [hitAll(1), { t: 'hurtHeart', n: 1 }], "dragon qui vole en cercles dans le ciel de crépuscule en crachant une pluie de boules de feu, les soldats courent en tous sens avec leurs boucliers sur la tête.", 'R'),
  s('vol_de_tresor', 'Vol de trésor', 'Treasure Heist', 3, 'none', [draw(2), { t: 'buffAllies', atk: 0, hp: 1 }], "bande de kobolds qui s'enfuit avec le trésor d'un roi en traîneau de pièces, la couronne sur la tête du plus petit, le roi court derrière en robe de chambre.", 'R'),
  s('ecailles_acier', "Écailles d'acier", 'Steel Scales', 3, 'ally', [{ t: 'armorTarget' }, { t: 'buffTarget', atk: 2, hp: 2 }], "dragon qui se roule dans un tas de pièces de métal brillant qui se collent à ses écailles, il en ressort étincelant, un kobold lui tend un miroir."),
  s('incendie', 'Incendie', 'Wildfire', 3, 'enemy', [{ t: 'hitTarget', n: 4 }], "dragon qui souffle un énorme panache de flammes rouges et dorées sur une tour de guet qui s'embrase, l'archer saute dans un tonneau d'eau.", 'R'),
  s('couvaison', 'Couvaison', 'Brooding', 3, 'none', [sum('oeuf', 2)], "dragonne géante qui s'assoit sur un nid d'or et dépose délicatement deux œufs, ses yeux se plissent de tendresse, un kobold lui offre un coussin."),
  s('reveil', 'Réveil du dragon', 'Dragon Awakening', 3, 'ally', [{ t: 'buffTarget', atk: 2, hp: 2 }], "dragon endormi qui ouvre un œil jaune et se redresse en s'étirant, ses écailles scintillent, un kobold sonne une petite cloche à son oreille."),
  s('cri_du_dragon', 'Cri du dragon', "Dragon's Cry", 3, 'enemy', [{ t: 'weakenTarget', atk: 2 }, { t: 'hitTarget', n: 1 }], "dragon qui hurle dans la figure d'un chevalier dont l'épée devient toute molle, ses cheveux se couchent en arrière, son panache s'enroule."),

  // ===== 4 =====
  c('dragonnier_maitre', 'Maître dragonnier', 'Master Dragonrider', 4, 3, 4, { tags: DRN, scaling: [atk(1, { c: 'back' })], onPlay: [hit(2)] }, "maître dragonnier à longue barbe tressée d'or, debout sur son dragon endormi, qui fait tournoyer une lance enflammée sans même regarder, une pipe dans la bouche.", 'R'),
  c('drake_pourpre', 'Drake pourpre', 'Crimson Drake', 4, 4, 6, { tags: DRA }, "drake pourpre trapu aux écailles brillantes qui gonfle sa poitrine et lève la tête en grognant, ailes en éventail, un petit nuage de fumée sur chaque narine."),
  c('wyverne_guerre', 'Wyverne de guerre', 'War Wyvern', 4, 4, 5, { tags: WYV, kw: ['raid'] }, "wyverne caparaçonnée d'une selle et de plaques de bronze qui attaque en piqué, bouche ouverte, un dragonnier accroché à son cou à deux mains."),
  c('drake_cendres', 'Drake des cendres', 'Cinder Drake', 4, 4, 4, { tags: DRA, kw: ['perforant', 'raid'] }, "drake gris couvert de braises qui traverse un mur de boucliers comme du papier, ses crocs enflammés, une pluie de cendres derrière lui.", 'R'),
  c('gardien_couvee', 'Gardienne de la couvée', 'Brood Guardian', 4, 3, 5, { tags: DRN, onPlay: [sum('oeuf')] }, "grande dragonnière en armure de bronze qui garde un nid avec trois œufs, lance baissée, un petit dragonneau passe la tête sous son bras.", 'R'),
  c('oeuf_dore_geant', 'Œuf doré géant', 'Giant Golden Egg', 4, 0, 7, { tags: OEUF, onDeath: [sum('dragonnet', 2)] }, "immense œuf d'or sur un piédestal de pièces, des kobolds en tenue de gala qui lui font la cour avec des bouquets, la coquille craque et deux petites têtes apparaissent.", 'R'),
  c('drake_alpha', 'Drake alpha', 'Alpha Drake', 4, 4, 5, { tags: DRA, scaling: alone(2, 1) }, "grand drake bronze et rouge qui se dresse seul sur une falaise, ailes déployées, un éclair derrière lui, regard fier, ses amis kobolds sont cachés derrière un rocher.", 'L'),
  c('kobold_roi_mine', 'Roi de la mine', 'Mine King', 4, 3, 4, { tags: KOB, onPlay: [sum('kobold', 2)] }, "kobold couronné de gemmes sur un trône de rochers qui lève un sceptre en pioche d'or, deux petits kobolds l'acclament en agitant leurs casques."),
  c('dragon_rubis', 'Dragon rubis', 'Ruby Dragon', 4, 5, 5, { tags: DRA }, "dragon rubis aux écailles qui scintillent comme des gemmes, ailes repliées, il fait la roue devant un tas de pièces, un kobold lui tient un miroir."),
  c('dragon_emeraude', 'Dragon émeraude ancien', 'Ancient Emerald Dragon', 4, 4, 6, { tags: DRA, grow: [grow('hp', 1, 'night')] }, "ancien dragon émeraude à longue barbe de mousse qui dort dans une forêt de cristaux, mousse et champignons poussent sur son dos, une luciole se pose sur son nez.", 'L'),
  c('dragon_bronze', 'Dragon de bronze', 'Bronze Dragon', 4, 4, 6, { tags: DRA, kw: ['rempart'] }, "dragon bronze massif qui bouche à lui seul le tunnel d'une grotte, des flèches rebondissent sur ses écailles, il baille largement en regardant ailleurs.", 'R'),
  c('dragon_or', "Dragon d'or", 'Gold Dragon', 4, 4, 4, { tags: DRA, onPlay: [draw(1)] }, "dragon d'or brillant qui se pavane sur un tas de pièces en laissant tomber un parchemin enluminé de sa gueule, un kobold éberlué le ramasse.", 'L'),
  c('ysmene', 'Ysmène, Chevaucheuse de braise', 'Ysmene, Ember Rider', 4, 4, 4, { tags: DRN, onPlay: [hit(2)], scaling: [atk(1, { c: 'back' })] }, "dragonnière à cheveux de flammes, casque à cornes, qui se tient debout sur le dos d'un dragon en piqué, bras écartés, une lance de feu à la main, un sourire éclatant.", 'L'),
  c('wyverne_ancienne', 'Wyverne ancienne', 'Old Wyvern', 4, 5, 5, { tags: WYV, kw: ['perforant'] }, "vieille wyverne tachetée de cicatrices avec un seul œil ouvert et une dent cassée qui plonge sur un chevalier, serres en avant, une bannière arrachée dans les griffes.", 'R'),
  c('drake_incandescent', 'Drake incandescent', 'Blazing Drake', 4, 4, 5, { tags: DRA, onPlay: [hitAll(1)] }, "drake chauffé à blanc qui répand une onde de braises, les soldats secouent leurs capes qui fument, ses écailles passent du rouge à l'orange.", 'R'),
  c('kobold_chef_guerre', 'Kobold chef de guerre', 'Kobold Warchief', 4, 2, 4, { tags: KOB, onPlay: [buffAll(1, 0)] }, "kobold sur un tonneau avec un casque à cornes hurlant dans un porte-voix en corne, une cape trop longue traîne par terre, ses troupes lèvent leurs lances."),
  c('dragon_ombre', "Dragon d'ombre", 'Shadow Dragon', 4, 4, 3, { tags: DRA, onPlay: [{ t: 'sleepEnemy' }] }, "dragon violet aux yeux jaunes qui sort de l'ombre d'un rocher, ses yeux brillent, un soldat s'endort au pied d'un arbre au son de sa voix grave.", 'R'),
  c('drake_brume', 'Drake de brume', 'Mist Drake', 4, 3, 4, { tags: DRA, kw: ['raid'], onPlay: [hit(2)] }, "drake gris bleu qui surgit d'un banc de brume en crachant une flèche de glace, ses ailes laissent des volutes blanches, un soldat a le nez gelé."),
  c('dragonne_mere', 'Dragonne mère', 'Mother Dragoness', 4, 3, 6, { tags: DRA, grow: [grow('atk', 1, 'day')], onPlay: [sum('oeuf')] }, "grande dragonne rouge et or dans un nid de paille avec deux œufs et un dragonnet endormi sur la tête, elle fredonne en fermant à moitié les yeux.", 'L'),
  c('kobold_canonnier', 'Kobold canonnier', 'Cannon Kobold', 4, 2, 4, { tags: KOB, onPlay: [hit(3)] }, "kobold qui tire d'un canon de fortune fait d'une marmite, recul qui le fait basculer en arrière, la mèche fume, le boulet file vers l'ennemi."),
  s('boule_de_feu', 'Boule de feu', 'Fireball', 4, 'enemy', [{ t: 'hitTarget', n: 5 }], "dragon qui crache une boule de feu aussi grosse que lui sur une catapulte, qui part en morceaux, les artilleurs s'enfuient les bras en l'air.", 'R'),
  s('tempete_flammes', 'Tempête de flammes', 'Firestorm', 4, 'none', [hitAll(2), { t: 'hurtHeart', n: 1 }], "deux dragons qui volent en spirale et crachent une tornade de flammes sur tout un champ de bataille, drapeaux ennemis en cendres, tentes envolées."),
  s('ruee_grotte', 'Ruée dans la grotte', 'Cave Rush', 4, 'none', [sum('kobold', 3), buffAll(1, 0)], "horde de kobolds qui jaillissent d'un trou dans la grotte en brandissant des chaudrons et des cuillères, le premier trébuche, les autres lui marchent dessus.", 'R'),
  s('chasse_tresor', 'Chasse au trésor', 'Treasure Hunt', 4, 'none', [draw(3)], "kobolds en lunettes de plongée qui creusent à la pelle, un coffre apparaît, une pluie de cartes dorées, un kobold se jette dessus en criant « à moi ! »."),
  s('ecaille_dragon', 'Écaille de dragon', 'Dragon Scale', 4, 'ally', [{ t: 'armorTarget' }, { t: 'buffTarget', atk: 2, hp: 2 }], "forgeron nain en tablier qui donne un coup de marteau sur une écaille de dragon, qui brille comme un miroir, le dragon bombe le torse devant un kobold admiratif.", 'R'),
  s('eveil_couvee', 'Éclosion en masse', 'Mass Hatching', 4, 'none', [sum('dragonnet', 2), { t: 'healHeart', n: 2 }], "dix œufs qui éclosent en même temps dans une couveuse, des têtes de dragonnets ébouriffées jaillissent des coquilles, le kobold gardien affolé court partout."),

  // ===== 5 =====
  c('grand_drake', 'Grand drake', 'Great Drake', 5, 5, 7, { tags: DRA }, "grand drake rouge et or à grosse tête ronde qui s'étire en bâillant largement, ses ailes frottent le plafond de la caverne, un kobold lui nettoie une dent."),
  c('dragon_ecarlate', 'Dragon écarlate', 'Scarlet Dragon', 5, 5, 6, { tags: DRA, onPlay: [hit(2)] }, "dragon écarlate qui lève la patte en brandissant une pièce d'or et crache un petit trait de feu sur un ennemi qui l'avait touchée, mine offensée."),
  c('wyverne_reine', 'Wyverne reine', 'Wyvern Queen', 5, 5, 5, { tags: WYV, kw: ['raid', 'perforant'] }, "wyverne reine couronnée d'émeraudes qui fond sur un champ de bataille en rase-mottes, ses griffes ouvertes, ses sujettes wyvernes derrière elle.", 'L'),
  c('vieux_dragon', 'Vieux dragon solitaire', 'Old Lone Dragon', 5, 6, 7, { tags: DRA, scaling: alone(2, 2) }, "très vieux dragon à barbe grise et grosses lunettes, assis seul au sommet d'un pic enneigé, un bol de thé fumant dans la patte, une tonne d'or derrière lui.", 'L'),
  c('dragon_cristal', 'Dragon de cristal', 'Crystal Dragon', 5, 4, 7, { tags: DRA, kw: ['armure'] }, "dragon aux écailles de cristal qui reflète tout en arc-en-ciel, un kobold se mire dedans et se fait des grimaces, les flèches ricochent dans tous les sens.", 'R'),
  c('mere_des_dragons', 'Mère des dragons', 'Dragon Mother', 5, 4, 7, { tags: DRA, onPlay: [sum('dragonnet', 2)] }, "grande dragonne rouge aux ailes déployées sur un nid immense, un dragonnet sur chaque aile et un autre qui sort de sa gueule, un regard doux et un petit sourire.", 'L'),
  c('dragon_tresor', 'Dragon du trésor', 'Treasure Dragon', 5, 5, 6, { tags: DRA, onPlay: [draw(2)] }, "dragon couché sur un tas de trésors, une couronne de travers, qui offre un coffre débordant de cartes à un kobold avec un clin d'œil, des pièces plein les écailles.", 'R'),
  c('dragon_nuit', 'Dragon de la nuit', 'Night Dragon', 5, 8, 6, { tags: DRA, sleeps: 'day' }, "énorme dragon violet qui dort en boule sous un ciel de plein jour, la tête sur ses pattes, un petit oiseau a bâti un nid sur son front, ses ronflements font tomber des cailloux."),
  c('dragon_soleil', 'Dragon du soleil', 'Sun Dragon', 5, 8, 6, { tags: DRA, sleeps: 'night' }, "énorme dragon doré qui bâille et s'étend sous un soleil rayonnant, ses écailles reflètent la lumière en étoiles, la nuit venue il ronfle en tas."),
  c('chevaucheur_dragon', 'Chevaucheur de dragon', 'Dragonrider Captain', 5, 4, 5, { tags: DRN, kw: ['raid'], onPlay: [hit(3)] }, "capitaine dragonnier qui charge sur son dragon, lance baissée, cape au vent, un éclair de feu part de la pointe, ses cheveux flottent dans la tempête.", 'R'),
  c('drake_colossal', 'Drake colossal', 'Colossal Drake', 5, 4, 8, { tags: DRA, kw: ['rempart'] }, "drake gigantesque aussi large qu'une porte de ville qui s'étale au milieu de la route, des chevaux contournent, le drake mâchonne un brin d'herbe.", 'R'),
  c('dragon_foudre', 'Dragon de foudre', 'Thunder Dragon', 5, 5, 6, { tags: DRA, onPlay: [hitAll(1)] }, "dragon bleu électrique dont les écailles crépitent d'éclairs, qui frappe du pied pour faire jaillir des étincelles sur les ennemis, ses cheveux de kobold voisin se dressent.", 'L'),
  c('dragon_deux_tetes', 'Dragon à deux têtes', 'Two-Headed Dragon', 5, 6, 6, { tags: DRA, kw: ['perforant'] }, "dragon à deux têtes qui se disputent un os, l'une crache du feu rouge, l'autre de la glace bleue, un kobold essaie de les séparer avec une cuillère.", 'R'),
  c('maitre_dragonniers', 'Maître des dragonniers', 'Grand Dragonmaster', 5, 5, 6, { tags: DRN, scaling: [atk(1, { c: 'back' })], onPlay: [hit(3)] }, "grand maître dragonnier à armure de bronze et cape de peau de dragon, sur son trône de dragon qui bâille, il fait signe de la main, l'ennemi s'écroule.", 'L'),
  c('roi_kobolds', 'Roi des kobolds', 'Kobold King', 5, 4, 6, { tags: KOB, onPlay: [sum('kobold', 3)] }, "kobold à couronne d'or trois fois trop grande sur une pile de sacs de pièces, entouré de dix kobolds qui lui agitent des feuilles, une pièce lui sort de la bouche.", 'L'),
  c('dragon_gardien', 'Dragon gardien', 'Guardian Dragon', 5, 5, 7, { tags: DRA, kw: ['rempart'] }, "dragon vert aux écailles rondes et lourdes qui monte la garde devant une porte de pierre, une patte sur un coffre, un œil ouvert sur un voleur qui recule."),
  c('dragon_volcan', 'Dragon du volcan', 'Volcano Dragon', 5, 5, 5, { tags: DRA, onPlay: [{ t: 'hurtHeart', n: 2 }] }, "dragon noir et rouge qui émerge d'un cratère en crachant de la lave sur un château au loin, le roi sursaute à son balcon en robe de chambre.", 'R'),
  c('dragon_glace', 'Dragon de givre', 'Frost Dragon', 5, 4, 7, { tags: DRA, onPlay: [{ t: 'sleepEnemy' }] }, "dragon bleu glacé qui souffle un brouillard givré sur un ogre qui fige, le nez rouge gelé, des glaçons sur ses cornes, des flocons dans les ailes.", 'R'),
  s('pluie_meteores', 'Pluie de météores', 'Meteor Shower', 5, 'none', [hitAll(2), { t: 'hurtHeart', n: 2 }], "ciel de crépuscule rempli de météores en feu qui tombent sur un champ de bataille, un dragon géant rit en tirant les ficelles d'une marionnette céleste.", 'L'),
  s('couvee_royale', 'Couvée royale', 'Royal Brood', 5, 'none', [sum('dragonnet', 3)], "trois dragonnets qui éclosent en même temps de trois œufs, couronnés de coques cassées, devant une dragonne fière qui verse une larme d'or.", 'R'),
  s('tresor_dragon', 'Trésor du dragon', "Dragon's Hoard", 5, 'none', [draw(3), { t: 'healHeart', n: 2 }], "dragon couché sur une montagne d'or qui ouvre un œil, une cascade de pièces et de cartes lui dégouline des pattes, un kobold nage dedans en riant.", 'R'),

  // ===== 6 =====
  c('dragon_ancien', 'Dragon ancien', 'Ancient Dragon', 6, 6, 8, { tags: DRA }, "dragon ancien colossal aux écailles couvertes de mousse et de pièces, qui lève une paupière lourde, un oiseau niche sur sa corne, une grosse bulle de fumée sort de son nez."),
  c('dragon_noir_ancestral', 'Dragon noir ancestral', 'Ancestral Black Dragon', 6, 7, 7, { tags: DRA, kw: ['perforant', 'raid'] }, "colossal dragon noir aux yeux rouges incandescents, ailes qui masquent le ciel de crépuscule, déployées au-dessus d'une montagne volcanique, qui rugit en crachant un torrent de flammes sur une armée minuscule ; dans la moitié haute de l'image.", 'L'),
  c('dragon_aureole', 'Dragon à l’auréole', 'Haloed Dragon', 6, 7, 8, { tags: DRA, scaling: alone(2, 2) }, "dragon blanc et or à auréole de lumière, seul au sommet d'une montagne baignée de crépuscule, debout sur un énorme tas d'or, majestueux et paisible, les ailes déployées ; dans la moitié haute de l'image.", 'L'),
  c('reine_dragons', 'Reine des dragons', 'Queen of Dragons', 6, 5, 7, { tags: DRA, onPlay: [sum('dragonnet', 2), buffAll(1, 1)] }, "grande dragonne couronnée d'or aux écailles rubis, assise de profil sur son trône d'or et de gemmes, dignité tranquille, ses petits dragonnets à ses pieds, un sourire léger.", 'L'),
  c('drake_lave', 'Drake de lave', 'Lava Drake', 6, 6, 7, { tags: DRA, onPlay: [hitAll(1)] }, "drake en roche fondue qui sort d'un fleuve de lave, la mâchoire dégoulinante de magma, il s'ébroue en éclaboussant des soldats qui fuient en hurlant."),
  c('dragon_tempete', 'Dragon de tempête', 'Storm Dragon', 6, 8, 7, { tags: DRA, sleeps: 'day' }, "dragon bleu orage enroulé sur lui-même au milieu des nuages, ronflant par éclairs, des petits éclairs sortent de ses naseaux, un oiseau dort sur son oreille."),
  c('dragon_tresor_antique', 'Dragon du trésor antique', 'Dragon of the Ancient Hoard', 6, 6, 7, { tags: DRA, onPlay: [draw(2)] }, "dragon d'or et de bronze couché sur une mer de pièces qui lit un grimoire à l'envers, un kobold lui tient un chandelier, des cartes brillantes flottent dans l'air.", 'L'),
  c('colosse_ecailles', "Colosse d'écailles", 'Scale Colossus', 6, 5, 8, { tags: DRA, kw: ['rempart', 'armure'] }, "dragon colossal en armure complète d'écailles, assis les bras croisés devant un pont, un petit chevalier lui tape sur la patte et prend la fuite, ses lunettes brisées."),
  c('dragon_cratere', 'Dragon du cratère', 'Crater Dragon', 6, 6, 7, { tags: DRA, kw: ['raid'] }, "dragon rouge cuivré qui bondit d'un cratère, ses ailes sont ouvertes, il retombe sur le camp ennemi en faisant un nuage de poussière, tentes envolées."),
  c('dragon_primordial', 'Dragon primordial', 'Primordial Dragon', 6, 7, 8, { tags: DRA, grow: [grow('atk', 1, 'day'), grow('hp', 1, 'day')] }, "colossal wyrm primordial aux écailles de volcan, couvert de runes dorées, qui émerge d'un océan de lave en déployant des ailes immenses, ciel de crépuscule rouge sang ; dans la moitié haute de l'image.", 'L'),
  c('seigneur_kobold', 'Seigneur kobold', 'Kobold Overlord', 6, 4, 6, { tags: KOB, onPlay: [sum('kobold', 4)] }, "kobold en armure de casseroles et cape rouge dressé sur un dragon qui sert de monture, une couronne d'or sur son casque, il agite une cuillère-sceptre, une armée de kobolds en dessous.", 'L'),
  c('dragon_crepuscule', 'Dragon du crépuscule', 'Twilight Dragon', 6, 6, 7, { tags: DRA, scaling: [atk(2, { c: 'night' }), hp(1, { c: 'night' })] }, "dragon aux écailles mi-dorées mi-violettes, un côté soleil couchant et l'autre lune, qui s'élève dans un ciel de crépuscule au-dessus d'une ville minuscule, ailes déployées ; dans la moitié haute de l'image.", 'L'),
  s('apocalypse', 'Apocalypse de flammes', 'Flame Apocalypse', 6, 'none', [hitAll(3), { t: 'hurtHeart', n: 2 }], "ciel de crépuscule entièrement rouge, trois dragons qui crachent du feu en même temps sur une forteresse qui s'effondre, les soldats lèvent les bras en l'air.", 'L'),
  s('eveil_wyrm', 'Éveil du wyrm', 'Wyrm Awakening', 6, 'none', [sum('dragonnet', 2), buffAll(2, 2)], "montagne qui s'ouvre sur un œil jaune géant, deux dragonnets sortent de la grotte, tous les dragons alentour gonflent d'un coup, un kobold sonne un gong.", 'R'),
];

/** Cartes de base : classiques simples (17 créatures + 3 sorts), un deck jouable à elles seules. */
export const BASIC_DRAGONS = new Set<string>([
  'dr_kobold', 'dr_dragonneau', 'dr_dragonnier_novice', 'dr_kobold_veilleur',
  'dr_kobold_bouclier', 'dr_dragonnier_apprenti', 'dr_dragonnet', 'dr_oeuf_dragon',
  'dr_dragonnet_ecarlate', 'dr_wyverne', 'dr_dragonnier',
  'dr_drake_pourpre', 'dr_wyverne_guerre', 'dr_dragon_rubis',
  'dr_grand_drake', 'dr_dragon_gardien', 'dr_dragon_ancien',
  'dr_s_braise', 'dr_s_souffle_ardent', 'dr_s_couvee',
]);

/** Légendaires au design pleine illustration (les cartes d'or en font aussi partie). */
export const FULL_ART_DRAGONS = new Set<string>([
  'dr_dragon_noir_ancestral', 'dr_dragon_aureole', 'dr_reine_dragons', 'dr_dragon_primordial',
  'dr_dragon_crepuscule', 'dr_vieux_dragon', 'dr_mere_des_dragons',
]);
/** Cartes d'or : illustration gravée dorée. */
export const FULL_GOLD_DRAGONS = new Set<string>(['dr_dragon_noir_ancestral', 'dr_reine_dragons', 'dr_dragon_primordial']);

export const HEROES_DRAGONS: Hero[] = [
  { id: 'dr_cendrine', faction: 'dragons', name: L('Cendrine', 'Cendrine'), title: L('Dompteuse d’œufs', 'Egg Whisperer'),
    power: { name: L('Couvée', 'Brood'), text: L('+1/+1 à un allié', '+1/+1 to an ally'), cost: 2, target: 'ally', effects: [{ t: 'buffTarget', atk: 1, hp: 1 }], fx: 'bless' } },
  { id: 'dr_gruk', faction: 'dragons', name: L('Gruk le Rusé', 'Gruk the Sly'), title: L('Roi des kobolds', 'Kobold King'),
    power: { name: L('Trésor', 'Treasure'), text: L('Pioche 1 carte', 'Draw 1 card'), cost: 3, target: 'none', effects: [draw(1)], fx: 'summon' } },
  { id: 'dr_vorlag', faction: 'dragons', name: L('Vorlag Cœur-de-braise', 'Vorlag Emberheart'), title: L('Grand dragon', 'Great Dragon'),
    power: { name: L('Souffle', 'Breath'), text: L('3 dégâts à une créature ennemie', '3 damage to an enemy creature'), cost: 5, target: 'enemy', effects: [{ t: 'hitTarget', n: 3 }], fx: 'shot' } },
];
