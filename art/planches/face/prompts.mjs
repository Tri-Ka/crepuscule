// Ouvertures de chapitre refaites avec une règle de CONFRONTATION (consigne 2026-12-06 : l'adversaire n'est jamais
// souriant dans le camp des héros). Une planche 3×3 par faction : ch1-5 + 4 variantes (ch1b-ch4b) pour choisir.
//   FACS=pirates,orcs node art/planches/face/prompts.mjs
import { build } from 'esbuild';
import { writeFileSync, rmSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const DIR = 'art/planches/face', TMP = path.join(DIR, '_d.mjs');
writeFileSync(path.join(DIR, '_e.ts'), `
import { allStories } from '../../../src/game/faction-stories.ts';
import { HERO_BY_ID } from '../../../src/heroes.ts';
export const data = allStories().filter(s => (process.env.FACS ?? '').split(',').includes(s.faction)).map((s) => ({ f: s.faction, title: s.title,
  ch: s.chapters.map(c => ({ title: c.title, tale: c.tale, foe: c.foe, foeName: HERO_BY_ID[c.foe]?.name, foeTitle: HERO_BY_ID[c.foe]?.title, foeFac: HERO_BY_ID[c.foe]?.faction })) }));`);
await build({ entryPoints: [path.join(DIR, '_e.ts')], bundle: true, platform: 'node', format: 'esm', outfile: TMP, logLevel: 'error', loader: { '.png': 'empty', '.webp': 'empty', '.css': 'empty' } });
const store = new Map();
Object.assign(globalThis, { addEventListener() {}, removeEventListener() {}, localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k), key: () => null, length: 0 } });
const { data } = await import(pathToFileURL(path.resolve(TMP)).href);
rmSync(TMP); rmSync(path.join(DIR, '_e.ts'));

const STYLE = 'Style exact du jeu Crépuscule tel que montré par les planches de référence : cartoon comique de jeu mobile casual, rendu PEINT riche (volumes modelés, ombrages doux en dégradés, reflets, textures), personnages aux grosses têtes et grands yeux expressifs, grosses mains et bottes, silhouettes ramassées, formes rondes, contours sombres épais, couleurs vives et saturées, visages bien dessinés et non déformés. Ambiance de crépuscule : ciels violets et ambre, ombres violettes, lumières chaudes. Jamais réaliste, jamais en aplats, jamais manga. Aucun texte, lettre, chiffre, logo ou bulle.';
const RULE = 'PROPORTIONS (impératif) : chaque personnage garde une taille cohérente avec les autres et avec le décor (un personnage n’est jamais plus grand que son navire, sa porte ou sa tour ; seuls les vrais monstres géants, comme un dragon ou le Léviathan, sont immenses).\n\nRÈGLE DE CONFRONTATION (impératif, la plus importante) : chaque case montre un AFFRONTEMENT juste avant le combat. Le camp du joueur (le héros de l’histoire et ses alliés de sa faction) et l’ADVERSAIRE forment deux camps clairement opposés, tournés l’un vers l’autre, séparés par un espace vide ou un obstacle (pont, pont de navire, tranchée, flammes…). L’adversaire est un ENNEMI : posture hostile (arme brandie, griffes, sort qui crépite, poing serré), expression menaçante, furieuse ou méprisante, JAMAIS souriant aimablement, jamais côte à côte avec les héros, jamais dans leur groupe, jamais dans le même bateau ou la même barque. Les héros aussi sont prêts à se battre (armes en main, mâchoires serrées), pas en train de discuter amicalement.';
const CAST = {
  humains: 'Le héros (côté joueur, dans CHAQUE case) est un JEUNE capitaine humain d’une vingtaine d’années, SANS barbe, visage lisse, cheveux châtains en bataille, petite cicatrice en croix sur la joue, armure légère bleu roi et or, cape bleu roi. Ses soldats portent le bleu roi et la fleur de lys d’or. Il n’est PAS le vieux guerrier à barbe grise : celui-là est le général Varn (art/heros/heros_h_varn.png), l’ennemi du chapitre 5, qui n’apparaît qu’en face. Maître Flèche : vieil arbalétrier à barbe blanche, cache-œil, capuche verte (art/heros/heros_h_fleche.png).',
  nains: 'Tous les nains sont des HOMMES barbus, aucune naine. Runar : vieux nain, longue barbe grise tressée en deux nattes cerclées de bronze, armure de bronze gravée de spirales (art/planches/masculin/heros_na_runa.png). Bardin : nain costaud, barbe noire courte, crâne rasé, tablier de cuir, grand marteau. Hrolf : jeune nain, barbe rousse en pointe, casque à cornes, bouclier rond, hache.',
  demons: 'Le héros est Soran, « la Bête des fosses », exactement comme le portrait art/planches/masculin/heros_de_sorya.png : démon mâle colossal et voûté, peau rouge sombre craquelée de fissures de lave, énormes cornes noires torsadées, gueule pleine de crocs, yeux blancs brûlants, griffes noires, ailes membraneuses déchirées, restes de chaînes rouillées brisées aux poignets et au cou ; il porte une jarre d’âmes hurlantes. Sa HORDE est une masse de créatures du CHAOS extrêmement effrayantes et variées (jamais des diablotins mignons) : bêtes à trop de dents et à plusieurs yeux, choses ailées aux mâchoires béantes, hurleurs décharnés aux yeux blancs, chiens infernaux, démons cornus aux griffes immenses. TON (impératif, le plus important) : horreur et chaos. Les démons font PEUR : ils déferlent, griffent, hurlent, traînent les humains enchaînés, arrachent les âmes ; flammes, fumée noire, ciel rouge sang. Les humains sont terrifiés. Jamais de démon jovial, marchand ou bon enfant, aucune scène tendre ni joyeuse. Mais TOUJOURS dans le style exact du jeu Crépuscule (cartoon comique de jeu mobile peint, grosses têtes, contours épais, couleurs vives) : effrayant comme un bon dessin animé sombre, pas réaliste. Pas de gore (ni sang qui gicle, ni membres coupés).',
};
const MAIN = { pirates: ['art/heros/heros_pi_barbe_grise.png'], orcs: ['art/heros/heros_o_grok.png'], nains: ['art/planches/masculin/heros_na_runa.png', 'art/planches/masculin/nains-A.png'], demons: ['art/planches/masculin/heros_de_sorya.png'], humains: ['art/planches/levia/scene4.png', 'art/planches/chapitres/orcs.png', 'art/heros/heros_h_fleche.png'] };
const VAR = [   // une composition DIFFÉRENTE par case (consigne 2026-12-06 : « évite les mêmes poses, c'est du copier-coller »)
  'Composition : plan très large en plongée, vu de haut et de loin : les deux camps minuscules de part et d’autre d’un grand décor qui domine l’image ; le héros est en marche, vu de trois-quarts dos.',
  'Composition : contre-plongée dramatique : l’adversaire domine depuis une hauteur (rempart, rocher, proue, escalier) ; il garde sa taille normale, c’est la hauteur et l’angle qui le rendent imposant et toise les héros en contrebas ; le héros est petit au premier plan, accroupi derrière un abri, vu de dos.',
  'Composition : gros plan serré en face à face, deux visages de profil qui se défient à quelques pas, l’adversaire à GAUCHE et le héros à DROITE cette fois ; décor flou derrière.',
  'Composition : scène d’action en mouvement, vue de côté : le héros et ses alliés courent ou rament vers l’adversaire qui les attend, petit au fond, entouré de ses troupes ; poussière, éclaboussures, élan.',
  'Composition : vue depuis DERRIÈRE l’adversaire : il est de dos au premier plan, sombre et menaçant (grand seulement parce qu’il est près de nous), et on voit en face, au loin, les héros qui arrivent, petits et déterminés.',
];
for (const s of data) {
  const refs = [...(MAIN[s.f] ?? []), ...(s.f === 'humains' || s.f === 'nains' || s.f === 'demons' ? [] : [`art/planches/histoire-${s.f}.png`])].filter(existsSync);
  const foe = (c) => { const p = `art/heros/heros_${c.foe}.png`; if (existsSync(p) && !refs.includes(p)) refs.push(p); return `L’ADVERSAIRE est ${c.foeName}${c.foeTitle ? `, ${c.foeTitle}` : ''} (apparence exacte de son portrait ${p}), avec ses troupes de sa faction derrière lui, face aux héros.`; };
  const cell = (c, i, v) => `Chapitre « ${c.title} », la scène d’ouverture AVANT le combat : ${c.tale} ${foe(c)} ${VAR[v]}`;
  const cells = [...s.ch.map((c, i) => [`hist_${s.f}_ch${i + 1}`, cell(c, i, i)]), [`hist_${s.f}_lieu3`, 'Plan très large d’un lieu de cette histoire au crépuscule, sans personnage, menaçant et désert.']];
  const out = `${DIR}/${s.f}.png`;
  const prompt = `Génère UNE SEULE image avec ton outil de génération d'images et enregistre-la exactement à ${out} (PNG paysage, la plus grande résolution disponible). Ne crée ni ne modifie aucun autre fichier.

Mise en page (impératif) : grille stricte de 3 colonnes × 2 rangées, 6 cases de même taille au format paysage 3:2, séparées par des bandes NOIR PUR (#000000) droites et d'épaisseur uniforme, avec la même bande noire sur le pourtour. Chaque case est une scène peinte qui remplit TOUTE sa case. Exactement 2 rangées identiques de 3 cases chacune (jamais 2 cases sur une rangée, jamais de case plus large qu’une autre). INTERDIT, très important : aucune case ne reprend la pose, le cadrage, l’angle ou la position d’une autre case ; le héros n’apparaît jamais deux fois dans la même attitude ni avec le même geste (aucun copier-coller de personnage d’une case à l’autre). Chaque case suit exactement la composition qui lui est indiquée.

Histoire : « ${s.title} ». Les personnages récurrents ont exactement l'apparence des références ; ne mélange pas les visages. ${CAST[s.f] ?? ''}

${RULE}

${STYLE}

Cases, dans l'ordre de lecture (gauche à droite, haut en bas) :
${cells.map(([, d], i) => `${i + 1}. ${d}`).join('\n')}

Références : ${refs.join(', ')}.`;
  writeFileSync(`${DIR}/${s.f}.txt`, prompt);
  writeFileSync(`${DIR}/${s.f}.json`, JSON.stringify({ cols: 3, rows: 2, dir: 'decor', square: false, inset: 0.012, trim: false, webSize: 640, cards: cells.map(([k]) => k) }, null, 2));
  console.log(s.f, prompt.length, 'car.', refs.length, 'réf.');
}
