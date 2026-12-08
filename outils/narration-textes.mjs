// Liste des passages du conteur à enregistrer, en français et en anglais.
//   node outils/narration-textes.mjs humains   →   outils/narration-textes.json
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
import { narrationKey } from '../../src/game/narration-key.ts';

const voulues = ${JSON.stringify(histoires)};

export const passages = allStories()
    .filter((s) => !voulues.length || voulues.includes(s.id))
    .flatMap((s) => [
        ...s.intro.map((l) => l.text),
        ...s.chapters.flatMap((c) => [c.tale, c.scene?.text]),
        ...s.epilogue.map((l) => l.text),
    ])
    .filter(Boolean)
    .map((text) => ({ key: narrationKey(text), text }));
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
