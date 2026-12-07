// Planches Nains / Démons redessinées avec une distribution masculine (consigne 2026-12-06).
// A = prologue 1-3, scènes 1-4, épilogue 1, vignette de couverture ; B = chapitres 1-5, épilogues 2-3, 2 vues.
import { build } from 'esbuild';
import { writeFileSync, rmSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const DIR = 'art/planches/masculin', TMP = path.join(DIR, '_d.mjs');
writeFileSync(path.join(DIR, '_e.ts'), `
import { allStories } from '../../../src/game/faction-stories.ts';
import { HERO_BY_ID } from '../../../src/heroes.ts';
export const data = allStories().filter(s => (process.env.FACS ?? 'nains,demons').split(',').includes(s.faction)).map((s) => ({ f: s.faction, title: s.title, intro: s.intro.map(l => l.text), epi: s.epilogue.map(l => l.text),
  ch: s.chapters.map(c => ({ title: c.title, tale: c.tale, after: c.scene?.text, foe: c.foe, foeName: HERO_BY_ID[c.foe]?.name, foeTitle: HERO_BY_ID[c.foe]?.title })) }));`);
await build({ entryPoints: [path.join(DIR, '_e.ts')], bundle: true, platform: 'node', format: 'esm', outfile: TMP, logLevel: 'error', loader: { '.png': 'empty', '.webp': 'empty', '.css': 'empty' } });
const store = new Map();
Object.assign(globalThis, { addEventListener() {}, removeEventListener() {}, localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k), key: () => null, length: 0 } });
const { data } = await import(pathToFileURL(path.resolve(TMP)).href);
rmSync(TMP); rmSync(path.join(DIR, '_e.ts'));

const STYLE = 'Style exact (rendu peint riche, jamais plat) du jeu Crépuscule tel que montré par les planches de référence : cartoon comique de jeu mobile casual, personnages aux grosses têtes et grands yeux expressifs, grosses mains et bottes, silhouettes ramassées, formes rondes, contours sombres épais, couleurs vives et saturées, rendu peint détaillé, volumes et ombrage doux, visages bien dessinés et non déformés. Ambiance de crépuscule : ciels violets et ambre, ombres violettes, lumières chaudes. Jamais réaliste, jamais en aplats. Aucun texte, lettre, chiffre, logo ou bulle.';
const CAST = {
  humains: 'QUALITÉ (impératif, le plus important) : rendu PEINT très riche, comme une illustration de jeu mobile haut de gamme : gros volumes modelés, ombrages doux en dégradés, reflets, textures (métal brossé, tissu, pierre), éclairage dramatique ambré et violet, profondeur atmosphérique, contours épais et sombres. Exactement le niveau de finition des références art/planches/levia/scene4.png, art/planches/levia/epilogue.png et art/planches/chapitres/orcs.png. INTERDIT : style manga/anime, cel-shading en aplats, traits fins, couleurs plates, rendu « dessin animé télé ». Personnages trapus aux grosses têtes, grosses mains, formes rondes. DISTRIBUTION : le héros est un jeune capitaine humain, cheveux châtains en bataille, petite cicatrice en croix sur la joue, armure légère bleu roi et or, cape bleu roi, monté sur un cheval blanc. Le général Varn : grand guerrier massif à barbe grise, armure bleu roi frappée d’un aigle d’or, comme art/heros/heros_h_varn.png. Maître Flèche : vieil arbalétrier à barbe blanche, cache-œil, capuche verte, comme art/heros/heros_h_fleche.png. Les défenseurs de Hautemure portent le bleu roi et la fleur de lys d’or.',
  nains: 'DISTRIBUTION (impératif) : tous les nains de cette histoire sont des HOMMES barbus, aucune naine. Runar, le graveur de runes : vieux nain, longue barbe grise tressée en deux nattes cerclées de bronze, armure de bronze gravée de spirales, burin et pierre de runes, exactement comme le portrait art/planches/masculin/heros_na_runa.png. Bardin, le maître de forge : nain costaud, barbe noire courte et épaisse, crâne rasé, tablier de cuir sur armure, lunettes de forge sur le front, grand marteau. Hrolf, le guerrier : jeune nain, barbe rousse en pointe, casque à cornes de bronze, bouclier rond, hache. Le Haut-roi Durgan : barbe blanche immense tressée, couronne d’or, manteau d’hermine, exactement comme art/heros/heros_na_durgan.png. Les mineurs et réfugiés nains sont des hommes barbus et des enfants.',
  demons: 'DISTRIBUTION (impératif) : le héros est Soran, « la Bête des fosses », exactement comme le portrait art/planches/masculin/heros_de_sorya.png : démon mâle colossal et voûté, peau rouge sombre craquelée de fissures de lave, énormes cornes noires torsadées, gueule pleine de crocs, yeux blancs brûlants, griffes noires, ailes membraneuses déchirées, restes de chaînes rouillées brisées aux poignets et au cou ; il porte une jarre d’âmes hurlantes. Sa HORDE est une masse de créatures du CHAOS extrêmement effrayantes et variées (jamais des diablotins mignons) : bêtes à trop de dents et à plusieurs yeux, choses ailées aux mâchoires béantes, hurleurs décharnés aux yeux blancs, chiens infernaux, démons cornus aux griffes immenses. Les autres personnages ont l’apparence de leur portrait de référence. TON (impératif, le plus important) : horreur et chaos. Les démons font PEUR : ils déferlent, griffent, hurlent, traînent les humains enchaînés, arrachent les âmes ; flammes, fumée noire, ciel rouge sang. Les humains sont terrifiés. Jamais de démon jovial, marchand ou bon enfant, aucune scène tendre ni joyeuse. Mais TOUJOURS dans le style exact du jeu Crépuscule (cartoon comique de jeu mobile peint, grosses têtes, contours épais, couleurs vives) : effrayant comme un bon dessin animé sombre, pas réaliste. Pas de gore (ni sang qui gicle, ni membres coupés).',
};
const REFS = {
  humains: ['art/planches/levia/scene4.png', 'art/planches/levia/epilogue.png', 'art/planches/chapitres/orcs.png', 'art/heros/heros_h_varn.png', 'art/heros/heros_h_fleche.png'], nains: ['art/planches/masculin/heros_na_runa.png', 'art/heros/heros_na_durgan.png'], demons: ['art/planches/masculin/heros_de_sorya.png', 'art/heros/heros_de_azrak.png', 'art/heros/heros_h_marechal_cendre.png'] };
const LAYOUT = (out) => `Génère UNE SEULE image avec ton outil de génération d'images et enregistre-la exactement à ${out} (PNG paysage, la plus grande résolution disponible). Ne crée ni ne modifie aucun autre fichier.

Mise en page (impératif) : grille stricte de 3 colonnes × 3 rangées, 9 cases de même taille au format paysage 3:2, séparées par des bandes NOIR PUR (#000000) droites et d'épaisseur uniforme, avec la même bande noire sur le pourtour. Chaque case est une scène peinte qui remplit TOUTE sa case. Chaque case a sa propre pose, action, expression et son propre cadrage (plan large, de dos, accroupi, en mouvement, calme, rusé, triste…) ; au plus une case avec une bouche qui crie.`;
for (const s of data) {
  const refs = [...REFS[s.f], ...(s.f === 'humains' ? [] : [`art/planches/histoire-${s.f}.png`])];
  const foe = (c) => { const p = `art/heros/heros_${c.foe}.png`; if (existsSync(p) && !refs.includes(p)) refs.push(p); return `L’adversaire ${c.foeName}${c.foeTitle ? `, ${c.foeTitle}` : ''}, a l’apparence de son portrait ${p}.`; };
  const A = [
    ...s.intro.map((t, i) => [`hist_${s.f}_intro${i + 1}`, `Prologue : ${t}`]),
    ...s.ch.slice(0, 4).map((c, i) => [`hist_${s.f}_scene${i + 1}`, `Après la victoire du chapitre « ${c.title} » : ${c.after}`]),
    [`hist_${s.f}_epilogue`, `Épilogue, moment clé épique et grave : ${s.epi[0]}`],
    [`couv_hist_${s.f}_vignette`, `Image de couverture de l’histoire « ${s.title} » : le héros de l’histoire en pied, héroïque, devant le décor principal de l’histoire.`],
  ];
  const CLEAR = { hist_humains_scene1: 'COMPOSITION IMPOSÉE, très lisible : vue depuis l’INTÉRIEUR de la cour de la forteresse, de nuit. Au centre, la grande porte en bois aux deux battants presque refermée ; cinq volontaires de la garde (tuniques bleu roi à fleur de lys) poussent les battants de dos, vers l’extérieur, épaules contre le bois, et une poutre est prête à bloquer. Dans l’étroite fente restante, on voit DEHORS les orcs aux torches qui chargent vers la porte. Le héros n’est pas dans cette case. Pas de morts-vivants dans cette case.' };
  for (const c of A) if (CLEAR[c[0]]) c[1] = CLEAR[c[0]];
  const B = [
    ...s.ch.map((c, i) => [`hist_${s.f}_ch${i + 1}`, `Chapitre « ${c.title} », AVANT le combat (la scène d’ouverture, pas son issue) : ${c.tale} ${foe(c)}`]),
    [`hist_${s.f}_epilogue2`, `Épilogue : ${s.epi[1]}`], [`hist_${s.f}_epilogue3`, `Fin de l’épilogue, ton léger : ${s.epi[2]}`],
    [`hist_${s.f}_lieu1`, 'Plan très large du lieu principal de cette histoire au crépuscule, sans personnage au premier plan.'], [`hist_${s.f}_lieu2`, 'Autre plan très large d’un lieu de cette histoire, sans personnage au premier plan.'],
  ];
  for (const [k, cells] of [['A', A], ['B', B]]) {
    const out = `${DIR}/${s.f}-${k}.png`;
    writeFileSync(`${DIR}/${s.f}-${k}.txt`, `${LAYOUT(out)}\n\nHistoire : « ${s.title} ».\n${CAST[s.f]}\n\n${STYLE}\n\nCases, dans l'ordre de lecture (gauche à droite, haut en bas) :\n${cells.map(([, d], i) => `${i + 1}. ${d}`).join('\n')}\n\nRéférences : ${refs.join(', ')}.`);
    writeFileSync(`${DIR}/${s.f}-${k}.json`, JSON.stringify({ cols: 3, rows: 3, dir: 'decor', square: false, inset: 0.012, trim: false, webSize: 640, cards: cells.map(([c]) => c) }, null, 2));
  }
  console.log(s.f, 'ok', refs.length, 'réf.');
}
