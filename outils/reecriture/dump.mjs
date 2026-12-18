// Liste les textes {fr,en} d'une campagne du code : chemin → texte FR.
const id = process.argv[2];
const m = await import(`../../src/campagnes/${id}.ts`);
const out = [];
const walk = (v, p) => {
    if (!v || typeof v !== 'object') return;
    if (typeof v.fr === 'string' && typeof v.en === 'string') { out.push([p, v.fr, v.en]); return; }
    for (const [k, x] of Object.entries(v)) walk(x, p ? `${p}.${k}` : k);
};
walk(m.default, '');
if (process.argv[3] === "n") console.log(id, out.length);
else for (const [p, t] of out) console.log(p + '\t' + t);
