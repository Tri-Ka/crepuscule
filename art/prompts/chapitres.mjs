// Illustrations des chapitres de campagne : une image par écran de narration (royaumes, réveils, indices, suites).
// Planches 3×3 « chapitres-NN » dans le style des planches histoire-0N d'origine (scènes riches, pas le style des cartes).
// Usage (depuis jeu-cartes/) : node art/prompts/chapitres.mjs [chapitres-01 …]   — sans nom : celles dont l'image manque.
// Puis : node slice-art.mjs art/planches/chapitres-NN.png (et ajouter les clés à DECOR dans Boot.ts).
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const ROOT = process.cwd();
const ONLY = process.argv.slice(2);
fs.mkdirSync(path.join(ROOT, 'art/planches/logs'), { recursive: true });

// [id, héros présents (portraits de référence), description]
const S = [
  // ——— Humains
  ['royaume_humains_2', ['h_aube', 'h_brandon', 'h_fleche'], 'Trois vignettes réunies en une scène : Dame Aube agenouillée qui prie devant un vitrail au soleil noir, Sire Brandon qui entraîne des recrues bien trop petites pour leurs casques, Maître Flèche en haut d’une tour qui scrute le ciel violet, arbalète prête.'],
  ['royaume_humains_3', [], 'Des villageois et des soldats humains montrent du doigt l’horizon de l’Est, complètement vide ; au premier plan, un soldat dont les yeux luisent d’une très faible lueur violette, sans que personne ne le remarque.'],
  ['eveil_h_aube', ['h_aube'], 'Dame Aube assise par terre dans sa chapelle, qui cligne des yeux comme au réveil ; une petite lueur violette glisse de son poignet et s’évanouit dans l’air.'],
  ['indice_h_aube', [], 'Gros plan : sous un vitrail fissuré, une main ramasse un éclat de cire noire encore fumant ; autour, les bougies se redressent.'],
  ['chap_h_aube_1', [], 'La chapelle : le vitrail au soleil noir se fissure en étoile ; dans le clocher, les cloches immobiles, enfin silencieuses ; des villageois lèvent la tête, soulagés.'],
  ['chap_h_aube_2', ['h_aube'], 'Dame Aube, apaisée, tend une bougie allumée au spectateur, avec un sourire doux ; derrière elle, le vitrail brisé laisse passer une lumière dorée.'],
  ['eveil_h_brandon', ['h_brandon'], 'Sire Brandon, casque de travers, qui se gratte la tête, perdu ; une lueur violette s’échappe de son poignet ; ses recrues le regardent, bouche bée.'],
  ['chap_h_brandon_1', ['h_brandon'], 'Au camp, les jeunes recrues repartent chez elles en courant vers leurs mères ; Sire Brandon jette une grande carte dans un feu de camp.'],
  ['chap_h_brandon_2', [], 'Gros plan dans les flammes d’un feu de camp : une lettre au sceau de cire noire frappé d’un soleil éteint reste intacte, entourée d’une fine aura froide et bleutée, alors que tout brûle autour.'],
  ['eveil_h_fleche', ['h_fleche'], 'Maître Flèche baisse son arbalète, surpris ; un fil violet très fin se détache de son poignet et flotte vers le ciel.'],
  ['chap_h_fleche_1', [], 'La place du village au crépuscule : les villageois sortent, souriants, et regardent le ciel sans peur ; un chat roux dort au pied du clocher.'],
  ['chap_h_fleche_2', ['h_fleche'], 'Maître Flèche, vu de dos sur un rempart, pointe l’horizon ; au loin, au-dessus d’autres royaumes, de fins fils violets brillent et montent tous vers le même point du ciel.'],
  ['libre_humains', [], 'Le royaume des Humains libéré : banderoles bleu et or, villageois qui dansent sur la place, enfants sur les épaules des soldats ; tout au loin, au-dessus d’autres terres, quelques fils violets brillent encore.'],
  // ——— Orcs
  ['royaume_orcs_2', ['o_grok', 'o_zog', 'o_vipere'], 'Trois scènes réunies : Grok furieux qui pointe son hache vers l’horizon, le gobelin Zog qui bricole une machine incompréhensible pleine de rouages, Mère Vipère penchée sur un chaudron d’où monte une fumée verte en forme de bouche qui chuchote.'],
  ['royaume_orcs_3', [], 'La horde orque en marche, en longue colonne sous un ciel violet, les tambours muets, les guerriers aux yeux étrangement vides et ternes.'],
  ['eveil_o_grok', ['o_grok'], 'Grok assis par terre, sonné, qui se tient la tête ; un petit nuage violet s’échappe de son poignet et s’évanouit ; un gobelin lui tend une chope.'],
  ['indice_o_grok', [], 'Des empreintes de pas faites d’ombre qui montent en escalier dans le ciel violet… et s’arrêtent net au milieu du vide ; des orcs les regardent, perplexes.'],
  ['chap_o_grok_1', ['o_grok'], 'Grok debout sur un rocher devant toute la horde, l’air gêné, la main levée comme pour avouer une faute ; la horde est muette de stupeur, un gobelin laisse tomber sa cuillère.'],
  ['chap_o_grok_2', [], 'La horde orque au bord d’une falaise : les empreintes d’ombre s’arrêtent net au-dessus du vide, sous un ciel violet.'],
  ['eveil_o_zog', ['o_zog'], 'Le gobelin Zog, visage noirci par une petite explosion, cheveux fumants, qui cligne des yeux ; une lueur violette quitte son poignet.'],
  ['indice_o_zog', [], 'Gros plan sur le dos de plans de machine : une ligne d’écriture élégante (illisible, juste des arabesques) et un sceau de cire noire au soleil éteint, à côté d’une lettre identique.'],
  ['chap_o_zog_1', ['o_zog'], 'Zog démonte sa machine pièce par pièce ; au cœur de la machine, à la place du moteur, un grand tambour de guerre orné qui bat tout seul.'],
  ['chap_o_zog_2', [], 'Le tambour sacré des orcs qui bat tout seul ; des ondes violettes montent de lui vers le ciel comme un signal, vers une silhouette lointaine et floue dans les nuages.'],
  ['eveil_o_vipere', ['o_vipere'], 'Mère Vipère, sa fiole à la main, qui sursaute en voyant la fumée de son chaudron se dissiper ; une lueur violette s’échappe de son poignet.'],
  ['indice_o_vipere', [], 'La fumée d’un chaudron qui se tait et se dissipe en un dernier filet en forme de bouche qui souffle un murmure ; un marais sombre autour.'],
  ['chap_o_vipere_1', [], 'Le tambour sacré revenu sur son socle, les orcs qui dansent autour d’un grand feu de joie, sous un ciel toujours figé au crépuscule.'],
  ['chap_o_vipere_2', ['o_vipere'], 'Mère Vipère verse ses fioles dans un feu ; dans la fumée apparaît une silhouette encapuchonnée, sans visage, qui se dissipe déjà.'],
  ['libre_orcs', [], 'Le campement orc libéré : orcs et gobelins qui festoient autour du tambour sacré, chopes levées, cochons rôtis ; au loin, quelques fils violets brillent encore au-dessus d’autres terres.'],
  // ——— Squelettes
  ['royaume_squelettes_2', ['sq_mortifer', 'sq_ombrelle', 'sq_osric'], 'Trois scènes réunies : le nécromancien Mortifer qui hausse les épaules devant des squelettes, Dame Ombrelle qui tient un bocal noir fermé, Sire Osric chevalier squelette qui garde un champ désolé, épée plantée.'],
  ['royaume_squelettes_3', [], 'Des squelettes qui dansent une ronde dans un cimetière, raides comme des marionnettes, sous une pleine lune ; aucun musicien visible.'],
  ['eveil_sq_mortifer', ['sq_mortifer'], 'Mortifer, assis sur une tombe, qui se frotte le crâne ; une lueur violette s’échappe de son poignet ; ses squelettes s’effondrent en tas autour de lui.'],
  ['indice_sq_mortifer', ['sq_mortifer'], 'Des lueurs violettes qui se détachent des os de squelettes et remontent vers le ciel ; Mortifer, outré, leur montre le poing.'],
  ['chap_sq_mortifer_1', [], 'Des squelettes qui retournent dans leurs tombes en bâillant ; l’un d’eux remet sa pierre tombale à l’envers.'],
  ['chap_sq_mortifer_2', ['sq_mortifer'], 'Mortifer en détective, avec une loupe, qui suit une traînée de lueur violette qui ne vient pas du sol mais tombe du ciel.'],
  ['eveil_sq_ombrelle', ['sq_ombrelle'], 'Dame Ombrelle, son ombrelle à la main, qui cligne de ses orbites ; une lueur violette quitte son poignet osseux.'],
  ['chap_sq_ombrelle_1', ['sq_ombrelle'], 'Dame Ombrelle ouvre ses bocaux un à un : des petites âmes fantômes s’envolent en saluant poliment.'],
  ['chap_sq_ombrelle_2', [], 'Un bocal noir scellé, seul sur une étagère vide ; à l’intérieur, une lueur en forme de soleil éteint qui pulse comme un cœur.'],
  ['eveil_sq_osric', ['sq_osric'], 'Sire Osric, chevalier squelette, qui lâche son épée, perdu ; un fil violet se détache de son poignet.'],
  ['indice_sq_osric', [], 'Vision floue d’une reine voilée, sans visage, tenant un soleil dans une main et une lune dans l’autre, au-dessus d’un champ de bataille ancien.'],
  ['chap_sq_osric_1', ['sq_osric'], 'Sire Osric assis, enfin au repos, à côté de son épée plantée dans le champ ; le cimetière s’endort sous la lune.'],
  ['chap_sq_osric_2', [], 'Un soleil immobile au ras de l’horizon, et dans les nuages, la silhouette voilée d’une reine qui observe.'],
  ['libre_squelettes', [], 'Le cimetière libéré : squelettes paisibles qui dorment en bonnet de nuit dans leurs tombes, lanternes douces ; au loin, quelques fils violets brillent encore au-dessus d’autres terres.'],
  // ——— Elfes
  ['royaume_elfes_2', ['el_sylwen', 'el_faelar', 'el_ilyra'], 'Trois scènes réunies : l’archère Sylwen sur une branche qui montre des lueurs violettes descendant sur les arbres, le druide Faelar qui soigne un elfe dont la plaie brille de violet, la reine Ilyra endormie sur un trône de racines tandis qu’une ombre lui chuchote à l’oreille.'],
  ['royaume_elfes_3', [], 'Des elfes enfermés derrière un mur d’énormes racines qui ont avalé les chemins, regardant dehors à travers les interstices, inquiets.'],
  ['eveil_el_sylwen', ['el_sylwen'], 'Sylwen qui se frotte les yeux sur sa branche ; une lueur violette s’échappe de son poignet.'],
  ['indice_el_sylwen', ['el_sylwen'], 'Sylwen pointe le ciel où toutes les lueurs violettes convergent vers un seul point, là où le soleil est arrêté au ras de l’horizon.'],
  ['chap_el_sylwen_1', [], 'Ciel nocturne au-dessus de la forêt : dix-huit petites lueurs violettes alignées, et une dix-neuvième, beaucoup plus grande, tout en haut.'],
  ['chap_el_sylwen_2', [], 'Les énormes racines qui bloquent les chemins de la forêt qui frémissent et se desserrent un peu ; lucioles.'],
  ['eveil_el_faelar', ['el_faelar'], 'Faelar qui pose ses mains, interdit ; une lueur violette quitte son poignet.'],
  ['indice_el_faelar', ['el_faelar'], 'Faelar penché sur une plaie violette lumineuse, qui comprend soudain : la lueur aspire la force de l’elfe blessé.'],
  ['chap_el_faelar_1', [], 'La source sacrée : des elfes blessés dont les plaies violettes se referment, qui se relèvent étonnés.'],
  ['chap_el_faelar_2', ['el_faelar'], 'Faelar enferme une goutte de lumière violette dans une petite fiole de cristal, l’air grave.'],
  ['eveil_el_ilyra', ['el_ilyra'], 'La reine Ilyra qui ouvre les yeux sur son trône, la main sur le front ; une lueur violette quitte son poignet.'],
  ['indice_el_ilyra', ['el_ilyra'], 'La reine Ilyra tremblante, enveloppée dans son manteau, qui se souvient d’un rêve sombre ; une ombre s’efface derrière elle.'],
  ['chap_el_ilyra_1', [], 'Les racines se retirent et les grandes portes de la cité elfique se rouvrent ; les elfes sortent en plissant les yeux.'],
  ['chap_el_ilyra_2', [], 'Vision du rêve d’Ilyra : une silhouette encapuchonnée qui se couronne elle-même d’un soleil noir.'],
  ['libre_elfes', [], 'La forêt elfique libérée : elfes qui chantent sous les arbres illuminés de lucioles, portes grandes ouvertes ; au loin, quelques fils violets brillent encore au-dessus d’autres terres.'],
  // ——— Nains
  ['royaume_nains_2', ['na_durgan', 'na_brunhilde', 'na_helga'], 'Trois scènes réunies : le roi nain Durgan qui reçoit un coffre d’or noir d’un messager encapuchonné sans visage, Brunhilde qui forge une armure géante, Helga qui pointe des canons dans toutes les directions.'],
  ['royaume_nains_3', [], 'Des wagonnets chargés de caisses d’armes marquées d’un soleil noir qui partent tous vers un seul tunnel sombre.'],
  ['eveil_na_durgan', ['na_durgan'], 'Le roi Durgan, couronne de travers, qui se gratte la barbe, perplexe ; une lueur violette quitte son poignet.'],
  ['indice_na_durgan', [], 'Des pièces d’or noir qui fondent comme de la cire entre des doigts de nain ; sur chaque pièce, un soleil éteint.'],
  ['chap_na_durgan_1', [], 'Un coffre fermé à double tour, la nuit ; de l’or noir fondu coule sous la porte et monte en filet vers le ciel.'],
  ['chap_na_durgan_2', [], 'Les forges des nains qui ralentissent ; des nains, marteaux baissés, se regardent, songeurs.'],
  ['eveil_na_brunhilde', ['na_brunhilde'], 'Brunhilde qui regarde une fissure dans son armure, interdite ; une lueur violette s’échappe de son poignet.'],
  ['indice_na_brunhilde', [], 'Une armure fine et élégante, faite pour une silhouette encapuchonnée, avec au dos un emplacement rond pour un soleil.'],
  ['chap_na_brunhilde_1', ['na_brunhilde'], 'Brunhilde démonte l’armure immense ; à l’intérieur du casque, gravés, un soleil éteint et une couronne d’étoiles.'],
  ['chap_na_brunhilde_2', [], 'L’armure remontée sur un mannequin, majestueuse comme celle d’une reine, dans la lueur de la forge.'],
  ['eveil_na_helga', ['na_helga'], 'Helga qui souffle sur une mèche éteinte, surprise ; une lueur violette s’échappe de son poignet.'],
  ['indice_na_helga', [], 'Un registre de commandes ouvert ; une seule grande lettrine dorée ornée revient sur chaque page.'],
  ['chap_na_helga_1', ['na_helga'], 'Helga fait pivoter tous ses canons vers le ciel, satisfaite.'],
  ['chap_na_helga_2', [], 'Le registre de commandes, la grande lettrine dorée entourée d’un cercle rouge ; les forges éteintes en arrière-plan.'],
  ['libre_nains', [], 'Le royaume nain libéré : nains qui trinquent dans une taverne sous la montagne, forges au repos ; au loin, par une fenêtre, quelques fils violets brillent encore au-dessus d’autres terres.'],
  // ——— Démons
  ['royaume_demons_2', ['de_malva', 'de_azrak', 'de_vesper'], 'Trois scènes réunies : les diablotins de Malva qui jouent avec une lueur violette qui monte au ciel, l’abîme de lave d’Azrak dont toutes les flammes se penchent vers un soleil noir, Vesper qui sourit devant son miroir.'],
  ['royaume_demons_3', ['de_vesper'], 'Vesper vue de dos devant un grand miroir ; dans le reflet, l’ombre d’une marionnettiste qui tient des fils.'],
  ['eveil_de_malva', ['de_malva'], 'Malva qui se réveille, la main sur le cœur ; une lueur violette quitte son poignet ; ses diablotins la regardent.'],
  ['indice_de_malva', ['de_malva'], 'Les diablotins lâchent en couinant un fil violet qui se révèle être une laisse ; Malva, très pâle, la regarde.'],
  ['chap_de_malva_1', [], 'Des diablotins assis sur un tas de cendres, l’air innocent, comme pour cacher quelque chose dessous.'],
  ['chap_de_malva_2', [], 'Le tas de cendres qui bouge ; un fil violet en sort et cherche à remonter vers un soleil noir.'],
  ['eveil_de_azrak', ['de_azrak'], 'Azrak qui se redresse, le regard qui s’éclaircit ; une lueur violette quitte son poignet.'],
  ['indice_de_azrak', ['de_azrak'], 'Azrak qui regarde un soleil noir qui s’assombrit au-dessus de champs de bataille lointains.'],
  ['chap_de_azrak_1', [], 'L’abîme de lave qui se calme ; ses flammes se redressent et se détournent du soleil noir.'],
  ['chap_de_azrak_2', ['de_azrak'], 'Azrak montre une faille dans la roche ; tout au fond, l’ombre d’une tour d’obsidienne que personne n’a jamais vue.'],
  ['eveil_de_vesper', ['de_vesper'], 'Vesper, son miroir à la main, qui se voit enfin ; une lueur violette quitte son poignet.'],
  ['indice_de_vesper', [], 'Un miroir brisé ; dans les éclats, une silhouette encapuchonnée tient une ficelle.'],
  ['chap_de_vesper_1', ['de_vesper'], 'Vesper brise ses miroirs ; dans chaque éclat, la même silhouette lui tourne le dos.'],
  ['chap_de_vesper_2', [], 'Une tour d’obsidienne au loin, au sommet un soleil noir ; Vesper la désigne du doigt.'],
  ['libre_demons', [], 'Les terres démoniaques libérées : démons détendus au bord de la lave calmée, diablotins qui jouent aux cartes ; au loin, quelques fils violets brillent encore au-dessus d’autres terres.'],
];

const STYLE = `Style : cartoon comique de jeu mobile casual (gros contours sombres, formes rondes, couleurs vives), mais dans une ambiance plus sombre et mystérieuse de crépuscule : ciels violets et ambre, ombres longues, lueurs violettes. Scènes riches et détaillées, comme des vignettes de livre d’histoire. Fil rouge visuel : un ennemi caché suggéré par de FINS FILS VIOLETS LUMINEUX et un SCEAU DE CIRE NOIRE frappé d’un SOLEIL ÉTEINT (disque noir cerclé d’or). Ne montre jamais le visage de l’ennemi caché.
Références de style à imiter (ouvre-les) : art/planches/histoire-02.png et art/planches/histoire-04.png (planches existantes de la même histoire : même rendu, même palette).`;

const P = [];
for (let i = 0; i < S.length; i += 9) P.push({ tag: `chapitres-${String(P.length + 1).padStart(2, '0')}`, items: S.slice(i, i + 9) });

function prompt(p) {
  const heroes = [...new Set(p.items.flatMap(([, h]) => h))];
  const rows = Math.ceil(p.items.length / 3);
  return `Génère UNE SEULE image avec ton outil de génération d'images : une planche d'illustrations narratives pour le mode campagne du jeu de cartes original « Crépuscule » (fantasy, six peuples). Enregistre-la exactement à art/planches/${p.tag}.png (PNG paysage, la plus grande résolution disponible). Ne crée ni ne modifie aucun autre fichier.

Mise en page (impératif) : grille stricte de 3 colonnes × ${rows} rangées, ${3 * rows} cases de même taille (chacune au format paysage 3:2), séparées par des bandes NOIR PUR (#000000) bien droites et d'épaisseur uniforme, avec la même bande noire sur le pourtour. Chaque case est une petite scène peinte qui remplit TOUTE sa case (décor jusqu'aux bords, pas de marge). Aucun texte, aucune lettre, aucun chiffre, aucune bulle.

${STYLE}
${heroes.length ? `Apparence des héros (ouvre ces portraits et garde leurs traits, couleurs et costumes) : ${heroes.map((h) => `art/heros/heros_${h}.png`).join(', ')}.` : ''}

Contenu, de gauche à droite puis de haut en bas :
${p.items.map(([, , d], i) => `${i + 1}. ${d}`).join('\n')}

À la fin, indique le chemin écrit, ses dimensions et la taille du fichier.`;
}

function run(p) {
  const rows = Math.ceil(p.items.length / 3);
  fs.writeFileSync(path.join(ROOT, 'art/planches', `${p.tag}.json`), JSON.stringify({ cols: 3, rows, dir: 'decor', square: false, inset: 0.012, trim: false, webSize: 640, cards: p.items.map(([id]) => id) }) + '\n');
  return new Promise((resolve) => {
    const t0 = Date.now();
    const log = fs.openSync(path.join(ROOT, 'art/planches/logs', `codex-${p.tag}.log`), 'w');
    const child = spawn('codex', ['exec', '--skip-git-repo-check', '-s', 'workspace-write', '-C', ROOT, '-'], { stdio: ['pipe', log, log] });
    child.stdin.end(prompt(p));
    child.on('close', (code) => {
      const ok = fs.existsSync(path.join(ROOT, 'art/planches', `${p.tag}.png`));
      console.log(`${p.tag} : code ${code}, image ${ok ? 'OK' : 'ABSENTE'} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
      resolve();
    });
  });
}

const todo = P.filter((p) => (ONLY.length ? ONLY.includes(p.tag) : !fs.existsSync(path.join(ROOT, 'art/planches', `${p.tag}.png`))));
console.log(`${S.length} images, ${P.length} planches ; à générer : ${todo.map((p) => p.tag).join(' ') || 'aucune'}`);
if (process.env.DRY) { console.log(prompt(todo[0] ?? P[0])); process.exit(0); }
if (process.env.KEYS) { console.log(S.map(([id]) => id).join(' ')); process.exit(0); }
const queue = todo.slice();
await Promise.all(Array.from({ length: 4 }, async () => { for (let p = queue.shift(); p; p = queue.shift()) await run(p); }));
console.log('Terminé');
