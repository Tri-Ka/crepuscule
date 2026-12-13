// Barème de valeur des cartes : affichage en ligne de commande (le calcul est dans src/cards/bareme.ts).
//
//   npx tsx outils/bareme.ts          → prix de chaque caractéristique, précision, cartes les plus mal payées

import { ALL_CARDS } from '../src/cards/index.ts';
import type { Card } from '../src/types.ts';
import { calerBareme, traits } from '../src/cards/bareme.ts';

export { calerBareme, traits } from '../src/cards/bareme.ts';
export type { Bareme, Traits } from '../src/cards/bareme.ts';

/** Affichage : prix des caractéristiques et cartes les plus éloignées de leur coût. */
function main() {
    const cartes = ALL_CARDS.filter((c) => c.collectible);
    const { prix, valeur, r2 } = calerBareme(cartes);
    const usage = new Map<string, number>();
    for (const c of cartes) for (const nom of traits(c).keys()) usage.set(nom, (usage.get(nom) ?? 0) + 1);

    console.log(`Barème calé sur ${cartes.length} cartes — précision R² = ${r2.toFixed(3)}\n`);
    console.log('Prix en Lueur (par unité de force) :');
    for (const [nom, p] of [...prix].sort((a, b) => b[1] - a[1])) {
        console.log(`  ${nom.padEnd(28)} ${p.toFixed(2).padStart(6)}   (${usage.get(nom)} cartes)`);
    }

    const ecarts = cartes.map((c) => ({ c, e: valeur(c) - c.cost })).sort((a, b) => b.e - a.e);
    const ligne = ({ c, e }: { c: Card; e: number }) =>
        `  ${(e > 0 ? '+' : '') + e.toFixed(1)}  ${c.faction.padEnd(10)} c${c.cost} ${c.name}`;
    console.log('\nLes plus sous-payées (valent plus que leur coût) :');
    ecarts.slice(0, 15).forEach((x) => console.log(ligne(x)));
    console.log('\nLes plus sur-payées :');
    ecarts.slice(-15).forEach((x) => console.log(ligne(x)));
    const fortes = cartes.filter((c) => valeur(c) > 6.5);
    console.log(`\nCartes qui valent plus de 6,5 Lueur : ${fortes.length}`);
}

if (process.argv[1]?.endsWith('bareme.ts')) main();
