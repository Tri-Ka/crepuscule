// Prompts Codex : une planche 3×3 par histoire de faction = une illustration par chapitre (page du livre),
// les 2e et 3e illustrations d'épilogue, + cases de correction. node art/planches/chapitres/prompts.mjs
import { build } from 'esbuild';
import { writeFileSync, rmSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const DIR = 'art/planches/chapitres', TMP = path.join(DIR, '_d.mjs');
writeFileSync(path.join(DIR, '_e.ts'), `
import { allStories } from '../../../src/game/faction-stories.ts';
import { HERO_BY_ID } from '../../../src/heroes.ts';
export const data = allStories().map((s) => ({ f: s.faction, title: s.title, epi: s.epilogue.map(l => l.text),
  ch: s.chapters.map(c => ({ title: c.title, tale: c.tale, foe: c.foe, foeName: HERO_BY_ID[c.foe]?.name, foeTitle: HERO_BY_ID[c.foe]?.title })) }));`);
await build({ entryPoints: [path.join(DIR, '_e.ts')], bundle: true, platform: 'node', format: 'esm', outfile: TMP, logLevel: 'error', loader: { '.png': 'empty', '.webp': 'empty', '.css': 'empty' } });
const store = new Map();
Object.assign(globalThis, { addEventListener() {}, removeEventListener() {}, localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k), key: () => null, length: 0 } });
const { data } = await import(pathToFileURL(path.resolve(TMP)).href);
rmSync(TMP); rmSync(path.join(DIR, '_e.ts'));

const STYLE = 'Style exact du jeu Crépuscule tel que montré par les planches de référence : cartoon comique de jeu mobile casual, personnages aux grosses têtes et grands yeux expressifs, grosses mains et bottes, silhouettes ramassées, formes rondes, contours sombres épais, couleurs vives et saturées, rendu peint détaillé, volumes et ombrage doux, visages bien dessinés et non déformés. Ambiance de crépuscule : ciels violets et ambre, ombres violettes, lumières chaudes. Jamais réaliste, jamais en aplats, jamais en concept art générique. Aucun texte, lettre, chiffre, logo ou bulle.';
const MAIN = { pirates: ['art/heros/heros_pi_barbe_grise.png'], orcs: ['art/heros/heros_o_grok.png'] };   // héros du joueur
const EXTRA = {
  orcs: ['hist_orcs_scene1', 'La cité humaine du baron pillée, incendiée au loin. Grok, de dos et de trois-quarts, lève vers le ciel un anneau d’or rougeoyant ; au même instant un esprit orc bleu translucide brise sa chaîne et s’envole. À ses pieds, le baron humain vaincu (barbe brune, moustache, armure bleue à fleur de lys d’après art/heros/heros_h_brandon.png) est assis par terre, épuisé mais vivant, le visage net et bien dessiné. Guerriers orcs qui acclament.'],
};
for (const s of data) {
  const refs = [`art/planches/histoire-${s.f}.png`, ...(MAIN[s.f] ?? [])].filter(existsSync);
  const cells = s.ch.map((c, i) => {
    const p = `art/heros/heros_${c.foe}.png`; if (existsSync(p) && !refs.includes(p)) refs.push(p);
    return [`hist_${s.f}_ch${i + 1}`, `Chapitre « ${c.title} », AVANT le combat (la scène d’ouverture, pas son issue) : ${c.tale} L’adversaire ${c.foeName}${c.foeTitle ? `, ${c.foeTitle}` : ''}, a exactement l’apparence de son portrait ${p}.`];
  });
  cells.push([`hist_${s.f}_epilogue2`, `Épilogue : ${s.epi[1]}`], [`hist_${s.f}_epilogue3`, `Fin de l’épilogue, ton léger : ${s.epi[2]}`]);
  if (EXTRA[s.f]) cells.push(EXTRA[s.f]);
  while (cells.length < 9) cells.push([`hist_${s.f}_lieu${cells.length - 6}`, 'Plan très large du lieu principal de cette histoire au crépuscule, sans personnage au premier plan.']);
  const prompt = `Génère UNE SEULE image avec ton outil de génération d'images et enregistre-la exactement à ${DIR}/${s.f}.png (PNG paysage, la plus grande résolution disponible). Ne crée ni ne modifie aucun autre fichier.

Mise en page (impératif) : exactement le gabarit des planches de référence : grille stricte de 3 colonnes × 3 rangées, 9 cases de même taille au format paysage 3:2, séparées par des bandes NOIR PUR (#000000) droites et d'épaisseur uniforme, avec la même bande noire sur le pourtour. Chaque case est une scène peinte qui remplit TOUTE sa case.

Histoire : « ${s.title} ». Les personnages récurrents (héros, alliés) ont exactement l'apparence qu'ils ont dans les planches de référence de cette histoire ; ne mélange pas les visages. Chaque case a sa propre pose, action, expression et son propre cadrage (plan large, de dos, accroupi, en mouvement, calme, rusé, triste…) ; au plus une case avec une bouche qui crie.

${STYLE}

Cases, dans l'ordre de lecture (gauche à droite, haut en bas) :
${cells.map(([, d], i) => `${i + 1}. ${d}`).join('\n')}

Références : ${refs.join(', ')}.`;
  writeFileSync(path.join(DIR, `${s.f}.txt`), prompt);
  writeFileSync(path.join(DIR, `${s.f}.json`), JSON.stringify({ cols: 3, rows: 3, dir: 'decor', square: false, inset: 0.012, trim: false, webSize: 640, cards: cells.map(([k]) => k) }, null, 2));
  console.log(s.f, prompt.length, 'car.', refs.length, 'réf.');
}
