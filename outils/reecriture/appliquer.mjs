// Applique une réécriture de textes à une campagne du code (src/campagnes/<id>.ts).
// Usage : node outils/reecriture/appliquer.mjs <id> <patch.json>
// patch.json : { "<chemin>": { "fr": "…", "en": "…" } } — chemins donnés par dump.mjs (ex. chapters.0.tale).
// Un ancien texte répété est remplacé partout ; un texte introuvable bloque l'écriture.
// Clé spéciale « * » : liste de paires [ancien, nouveau] remplacées partout (répliques répétées d'une étape à l'autre).
import fs from 'node:fs';

const [id, patchFile] = process.argv.slice(2);
const file = `src/campagnes/${id}.ts`;
const campaign = (await import(`../../${file}`)).default;
const patch = JSON.parse(fs.readFileSync(patchFile, 'utf8'));

/** Écrit une chaîne comme littéral TypeScript entre apostrophes droites. */
const literal = (s) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;

/** Valeur au chemin « a.0.b » de l'objet. */
const at = (obj, path) => path.split('.').reduce((o, k) => o?.[k], obj);

let source = fs.readFileSync(file, 'utf8');
const errors = [];
const done = new Set();
for (const [from, to] of patch['*'] ?? []) {
    const count = source.split(literal(from)).length - 1;
    if (!count) errors.push(`* « ${from.slice(0, 40)}… » : introuvable`);
    else source = source.split(literal(from)).join(literal(to));
}
delete patch['*'];
for (const [path, next] of Object.entries(patch)) {
    const old = at(campaign, path);
    if (!old || typeof old.fr !== 'string') {
        errors.push(`${path} : chemin inconnu`);
        continue;
    }
    for (const lang of ['fr', 'en']) {
        if (next[lang] === undefined || next[lang] === old[lang]) continue;
        const from = literal(old[lang]);
        const count = source.split(from).length - 1;
        if (count === 0) {
            if (!done.has(`${from}→${literal(next[lang])}`)) errors.push(`${path}.${lang} : introuvable`);
            continue;
        }
        // un texte répété (même réplique à plusieurs étapes) est remplacé partout
        source = source.split(from).join(literal(next[lang]));
        done.add(`${from}→${literal(next[lang])}`);
    }
}
if (errors.length) {
    console.error(errors.join('\n'));
    process.exit(1);
}
fs.writeFileSync(file, source);
console.log(`${id} : ${Object.keys(patch).length} textes réécrits`);
