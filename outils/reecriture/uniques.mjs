// Textes FR uniques d'une campagne : premier chemin, nombre d'apparitions, texte.
const id = process.argv[2];
const m = await import(`../../src/campagnes/${id}.ts`);
const seen = new Map();
const walk = (v, p) => {
    if (!v || typeof v !== 'object') return;
    if (typeof v.fr === 'string' && typeof v.en === 'string') {
        const e = seen.get(v.fr) ?? { path: p, n: 0 };
        e.n++;
        seen.set(v.fr, e);
        return;
    }
    for (const [k, x] of Object.entries(v)) walk(x, p ? `${p}.${k}` : k);
};
walk(m.default, '');
for (const [t, e] of seen) if (t) console.log(`${e.path}${e.n > 1 ? ` ×${e.n}` : ''}\t${t}`);
