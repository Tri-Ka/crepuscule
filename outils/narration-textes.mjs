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
import { allBosses, allFoes, arrivalLines, CAMPS, epilogueOf, grandIds, introOf, NARRATOR, revealOf, tr } from '../../src/game/campaign.ts';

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

// grandes campagnes (« campagne ») : prologue, royaumes (arrivée, fin), étapes (récit, suite),
// révélation, épilogue ; seuls les paragraphes du chroniqueur
const etapes = [...allFoes(), ...allBosses()];
const campagnes = veut('campagne')
    ? [
          ...grandIds().flatMap((c) => [
              ...introOf(c).map((p) => p.text),
              ...duConteur(revealOf(c)),
              ...duConteur(epilogueOf(c)),
              ...CAMPS[c].parts.flatMap((p) => [
                  ...duConteur(arrivalLines(c, p.id)),
                  ...(p.freed ?? []).filter((l) => l.who === NARRATOR).map((l) => tr(l.text)),
              ]),
          ]),
          ...etapes.flatMap((f) =>
              [...f.chapter.before, ...f.chapter.after]
                  .filter((l) => l.who === NARRATOR)
                  .map((l) => tr(l.text)),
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
