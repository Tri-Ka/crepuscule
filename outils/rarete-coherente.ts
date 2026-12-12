// Rareté cohérente : à coût égal et mêmes effets, une carte plus rare doit être strictement meilleure qu'une plus
// commune du même peuple. La refonte des paliers avait laissé 130 cas inverses (ex. Chasseuse de primes, rare, 3 · 2/1
// « 2 dégâts », contre Bibliothécaire de combat, commune, 3 · 2/1 « 2 dégâts » et +1 ATQ la nuit).
//
// Écrit un tour d'équilibrage dans propositions/refonte-7/changements.json : chaque créature trop faible est montée
// (jamais la commune baissée : les decks existants ne perdent rien). Ensuite : node outils/appliquer-paliers.ts
//
//   node outils/rarete-coherente.ts           → liste les cas et écrit changements.json
//   node outils/rarete-coherente.ts --verifier → liste les cas restants (code de sortie 1 s'il y en a)

import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ALL_CARDS } from '../src/cards/index.ts';
import type { Card } from '../src/types.ts';
import type { Changement } from './proposition-paliers.ts';

const RACINE = fileURLToPath(new URL('../', import.meta.url));
const FICHIER_CHANGEMENTS = RACINE + 'propositions/refonte-7/changements.json';

/** Rang de rareté : plus il est haut, plus la carte doit être forte à règles égales. */
const RANG: Record<string, number> = { commune: 0, rare: 1, epique: 2, legendaire: 3 };
const rang = (c: Card) => RANG[c.rarity ?? 'commune'] ?? 0;

/** Stats de travail d'une créature (montées au fil du calcul). */
type Stats = { atk: number; hp: number };

/**
 * Règles d'une créature hors stats et hors bonus conditionnels (bonus de nuit, de rangée…) : deux cartes de même
 * empreinte ne diffèrent que par leurs stats et leurs bonus.
 *
 * @param c carte
 */
function empreinte(c: Card): string {
    return JSON.stringify([c.faction, c.cost, c.keywords ?? [], c.onPlay ?? [], c.onDeath ?? [], c.grow ?? null]);
}

/**
 * La carte rare `a` est-elle trop faible face à la plus commune `b` (même empreinte) ? Oui si elle n'a aucun
 * avantage : ni plus d'ATQ, ni plus de PV, ni plus de bonus conditionnels (nuit, rangée…), et pas l'avantage de
 * rester éveillée quand `b` dort.
 */
function tropFaible(a: Card, sa: Stats, b: Card, sb: Stats): boolean {
    const plusDeBonus = (a.scaling?.length ?? 0) > (b.scaling?.length ?? 0);
    const resteEveillee = !a.sleeps && !!b.sleeps;
    return sa.atk <= sb.atk && sa.hp <= sb.hp && !plusDeBonus && !resteEveillee;
}

/**
 * Monte `sa` juste au-dessus de `sb` : les stats de `b`, puis un point (plus un par bonus conditionnel que `b` a
 * en plus), chacun sur la stat la plus basse, l'ATQ à égalité.
 * Ex. Chasseuse de primes 2/1 face à Bibliothécaire de combat 2/1 avec bonus de nuit : 2/1 → 2/2 → 3/2.
 */
function monter(a: Card, sa: Stats, b: Card, sb: Stats) {
    sa.atk = Math.max(sa.atk, sb.atk);
    sa.hp = Math.max(sa.hp, sb.hp);
    const points = 1 + Math.max(0, (b.scaling?.length ?? 0) - (a.scaling?.length ?? 0));
    for (let i = 0; i < points; i++) {
        if (sa.atk <= sa.hp) sa.atk++;
        else sa.hp++;
    }
}

/**
 * Calcule les stats corrigées de toutes les créatures, des moins rares aux plus rares (une rare montée peut à son
 * tour dépasser une légendaire, qui est alors montée aussi).
 *
 * @returns cartes touchées et leurs nouvelles stats, et la liste lisible des cas trouvés
 */
function corriger(): { stats: Map<string, Stats>; cas: string[] } {
    const creatures = ALL_CARDS.filter((c) => c.kind === 'creature');
    const stats = new Map(creatures.map((c) => [c.id, { atk: c.atk, hp: c.hp }]));
    const groupes = new Map<string, Card[]>();
    for (const c of creatures) groupes.set(empreinte(c), [...(groupes.get(empreinte(c)) ?? []), c]);
    const cas: string[] = [];
    for (const groupe of groupes.values()) {
        groupe.sort((x, y) => rang(x) - rang(y));
        for (const a of groupe)
            for (const b of groupe) {
                if (rang(a) <= rang(b)) continue;
                const sa = stats.get(a.id)!,
                    sb = stats.get(b.id)!;
                if (!tropFaible(a, sa, b, sb)) continue;
                const avant = `${sa.atk}/${sa.hp}`;
                monter(a, sa, b, sb);
                cas.push(
                    `${a.faction} · coût ${a.cost} · ${a.name} (${a.rarity}) ${avant} → ${sa.atk}/${sa.hp}` +
                        `  (face à ${b.name}, ${b.rarity ?? 'commune'}, ${sb.atk}/${sb.hp})`,
                );
            }
    }
    separerJumelles(groupes, stats, cas);
    return { stats, cas };
}

/**
 * Deux cartes du même groupe montées aux mêmes stats deviendraient jumelles (interdit, voir card-twins.mjs) : pour
 * la seconde, le point en plus passe sur l'autre stat (4/3 → 3/4), si elle reste au-dessus des plus communes ;
 * sinon elle reçoit un PV de plus.
 */
function separerJumelles(groupes: Map<string, Card[]>, stats: Map<string, Stats>, cas: string[]) {
    const regles = (c: Card, s: Stats) => JSON.stringify([s.atk, s.hp, c.scaling ?? [], c.sleeps ?? null]);
    for (const groupe of groupes.values()) {
        const vus = new Set<string>();
        for (const a of groupe) {
            const sa = stats.get(a.id)!;
            if (vus.has(regles(a, sa)) && (sa.atk !== a.atk || sa.hp !== a.hp)) {
                const essai = sa.atk > 1 ? { atk: sa.atk - 1, hp: sa.hp + 1 } : { atk: sa.atk, hp: sa.hp + 1 };
                const ok =
                    !vus.has(regles(a, essai)) &&
                    groupe.every((b) => rang(b) >= rang(a) || !tropFaible(a, essai, b, stats.get(b.id)!));
                Object.assign(sa, ok ? essai : { hp: sa.hp + 1 });
                cas.push(`${a.faction} · ${a.name} : ${sa.atk}/${sa.hp} (pour ne pas être jumelle d'une autre carte)`);
            }
            vus.add(regles(a, sa));
        }
    }
}

const { stats, cas } = corriger();
console.log(`${cas.length} cas`);
console.log(cas.join('\n'));
if (process.argv.includes('--verifier')) process.exit(cas.length ? 1 : 0);

const tour: Changement[] = ALL_CARDS.filter((c) => {
    const s = stats.get(c.id);
    return s && (s.atk !== c.atk || s.hp !== c.hp);
}).map((c) => {
    const s = stats.get(c.id)!;
    return {
        id: c.id,
        nom: c.name,
        peuple: c.faction,
        rarete: c.rarity ?? 'commune',
        avant: { cout: c.cost, atk: c.atk, pv: c.hp },
        apres: { cout: c.cost, atk: s.atk, pv: s.hp },
        ecart: 0,
        raison: 'rareté : plus forte que la commune équivalente',
    };
});
writeFileSync(FICHIER_CHANGEMENTS, JSON.stringify(tour, null, 2));
console.log(`\n${tour.length} cartes montées → ${FICHIER_CHANGEMENTS}`);
