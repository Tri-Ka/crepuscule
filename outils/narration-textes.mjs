// Liste des passages du conteur à enregistrer, en français et en anglais.
//   node outils/narration-textes.mjs [humains campagne …]   →   outils/narration-textes.json (sans argument : tout)
// Le fichier JSON est lu par le générateur de voix (~/outils/narration/generer.py), qui écrit
// art/narration/<langue>/<clé>.mp3. La clé vient de src/game/narration-key.ts.
//
// Le conteur lit : le prologue, le récit d'ouverture de chaque chapitre, sa scène de fin et l'épilogue.
// Les répliques des personnages restent muettes.
import { build } from 'esbuild';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const TMP = 'outils/.narration-tmp';
const SORTIE = 'outils/narration-textes.json';
const histoires = process.argv.slice(2);

/** Point d'entrée regroupé par esbuild : les passages du conteur des histoires demandées. */
const ENTREE = `
import { allStories } from '../../src/game/faction-stories.ts';
import { narrationKey, sentences } from '../../src/game/narration-key.ts';
import { CAMPS, CHAPTER, contextText, epilogueOf, freeOf, introOf, KINGDOM, NARRATOR, rankInKingdom, revealOf, STORY, wakeLines } from '../../src/game/campaign.ts';
import { FACTION } from '../../src/factions.ts';
import { L } from '../../src/i18n.ts';

const voulues = ${JSON.stringify(histoires)};
const veut = (id) => !voulues.length || voulues.includes(id);
const duConteur = (lines) => lines.filter((l) => l.who === NARRATOR).map((l) => l.text);

// histoires de faction : prologue, récit et scène de chaque chapitre, épilogue
const histoires = allStories()
    .filter((s) => veut(s.id))
    .flatMap((s) => [
        ...s.intro.map((l) => l.text),
        ...s.chapters.flatMap((c) => [c.tale, c.scene?.text]),
        ...s.epilogue.map((l) => l.text),
    ]);

// campagnes principales (« campagne ») : seulement les textes fixes du chroniqueur ; ceux qui changent avec la
// progression (éveil des héros, « pour la troisième fois »…) restent muets
const campagnes = veut('campagne')
    ? [
          ...[1, 2].flatMap((c) => [
              ...introOf(c).map((p) => p.text),
              ...duConteur(revealOf(c)),
              ...duConteur(epilogueOf(c)),
          ]),
          ...Object.values(KINGDOM).flatMap(duConteur),
          ...Object.values(STORY).flatMap((s) => [s.ctx, s.clue]),
          // chapitres des héros libérés : [textes français, textes anglais], affichés via L()
          ...Object.values(CHAPTER).flatMap(([fr, en]) => fr.map((t, i) => L(t, en[i]))),
          // réveil d'un héros libéré : son texte dépend de son rang dans le royaume (fixe)
          ...Object.keys(STORY).flatMap((h) =>
              duConteur(wakeLines(h, rankInKingdom(h))),
          ),
          // présentation d'un héros : le contexte (déjà enregistré) + une phrase selon son rang dans le royaume
          ...Object.keys(STORY).flatMap((h) => sentences(contextText(h, rankInKingdom(h) - 1).slice(STORY[h].ctx.length))),
          // fin d'un royaume : le nombre de héros restants varie (0 à 15) ; enregistrée phrase par phrase
          // (src/game/narration.ts les joue à la suite), soit une phrase par royaume et une par nombre
          ...[1, 2].flatMap((c) =>
              CAMPS[c].factions.flatMap((f) =>
                  Array.from({ length: CAMPS[c].foes.length - 2 }, (_, left) =>
                      sentences(freeOf(c)(FACTION[f].name, left)),
                  ).flat(),
              ),
          ),
      ]
    : [];

export const passages = [...new Set([...histoires, ...campagnes].filter(Boolean))].map((text) => ({
    key: narrationKey(text),
    text,
}));
`;

/**
 * Remplace la détection de langue d'i18n.ts par une langue fixe, pour lire les textes dans cette langue.
 * @param {'fr' | 'en'} lang
 */
const langueFixe = (lang) => ({
    name: 'langue-fixe',
    setup(b) {
        b.onLoad({ filter: /i18n\.ts$/ }, async (args) => {
            const { readFile } = await import('node:fs/promises');
            const src = await readFile(args.path, 'utf8');
            return {
                contents: src.replace(/export const LANG: Lang = [^;]+;/, `export const LANG: Lang = '${lang}';`),
                loader: 'ts',
            };
        });
    },
});

/**
 * Regroupe les données du jeu dans une langue et renvoie ses passages.
 * @param {'fr' | 'en'} lang
 */
async function passagesEn(lang) {
    const out = path.join(TMP, `${lang}.mjs`);
    await build({
        entryPoints: [path.join(TMP, 'entree.ts')],
        bundle: true,
        format: 'esm',
        platform: 'node',
        outfile: out,
        logLevel: 'error',
        plugins: [langueFixe(lang)],
    });
    const mod = await import(pathToFileURL(path.resolve(out)).href);
    return mod.passages.map((p) => ({ lang, ...p }));
}

rmSync(TMP, { recursive: true, force: true });
mkdirSync(TMP, { recursive: true });
writeFileSync(path.join(TMP, 'entree.ts'), ENTREE);

const tous = [...(await passagesEn('fr')), ...(await passagesEn('en'))];
rmSync(TMP, { recursive: true, force: true });

writeFileSync(SORTIE, JSON.stringify(tous, null, 2));
console.log(`${tous.length} passages → ${SORTIE}`);
