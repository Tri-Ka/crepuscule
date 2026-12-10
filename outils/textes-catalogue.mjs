// Catalogue des textes du jeu modifiables depuis l'espace admin.
//
// Relève dans src/ chaque appel L('français', 'anglais') dont les deux textes sont écrits en entier (pas de ${…} :
// un texte calculé ne peut pas être remplacé tel quel). Chaque texte reçoit un identifiant « fichier#n » (n-ième
// texte du fichier), sa ligne, et un bout de la ligne qui le précède pour le situer (qui parle, quel champ).
//
// Appelé par build-web.mjs, qui écrit le résultat dans dist/textes.json (lu par le serveur et par l'admin).

import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

/** Dossiers ignorés : l'admin elle-même. */
const SKIP = new Set(['admin']);

/**
 * @typedef {object} TextEntry
 * @property {string} id    « fichier#n »
 * @property {string} file  chemin depuis src/
 * @property {number} line
 * @property {string} ctx   ce qui précède le texte sur sa ligne (ou la ligne d'avant)
 * @property {string} fr
 * @property {string} en
 * @property {number} [index]  position dans une liste de textes (forme « deux listes »)
 * @property {{ k?: string, n?: number, a?: Record<string, string>, s?: string }[]} path  cadres englobants
 */

/**
 * Tous les textes modifiables de src/.
 *
 * @param {string} srcDir  dossier src/
 * @returns {TextEntry[]}
 */
export function textsCatalog(srcDir) {
    const out = [];

    for (const file of sourceFiles(srcDir)) {
        const relative = path.relative(srcDir, file).split(path.sep).join('/');
        out.push(...textsOf(readFileSync(file, 'utf8'), relative));
    }

    return out;
}

/** Fichiers .ts de src/, dans un ordre stable. */
function sourceFiles(dir) {
    const files = [];

    for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
        const full = path.join(dir, entry.name);

        if (entry.isDirectory() && !SKIP.has(entry.name)) {
            files.push(...sourceFiles(full));
        } else if (entry.isFile() && entry.name.endsWith('.ts') && !entry.name.endsWith('.d.ts')) {
            files.push(full);
        }
    }

    return files;
}

/**
 * Textes d'un fichier, avec l'endroit où ils se trouvent dans les données (chemin des clés englobantes).
 *
 * Deux formes sont relevées :
 *   - L('français', 'anglais') ;
 *   - deux listes de textes côte à côte, français puis anglais : K(['…', '…'], ['…', '…']) ou h_aube: [[…], […]]
 *     (le jeu les assemble ensuite avec L(fr[i], en[i])).
 *
 * Le fichier est lu d'un bout à l'autre en suivant les accolades, crochets et parenthèses : chaque texte garde la
 * pile des « cadres » qui l'entourent (clé de l'objet, identifiant, peuple, héros, position dans une liste, premier
 * argument d'un appel comme line('fe_morgane', …)). L'admin s'en sert pour classer les textes.
 *
 * @param {string} source
 * @param {string} file
 * @returns {TextEntry[]}
 */
export function textsOf(source, file) {
    const out = [];
    /** @type {Frame[]} */
    const stack = [];
    let pendingKey = null;
    let lastWord = null;
    /** Nom en cours de déclaration (const NOM: Type = …) : devient la clé du cadre ouvert après « = ». */
    let declaring = false;
    let declName = null;
    let declDepth = 0;
    let i = 0;

    const add = (fr, en, at, extra = {}) => {
        out.push({
            id: `${file}#${out.length + 1}`,
            file,
            line: source.slice(0, at).split('\n').length,
            ctx: contextOf(source, at),
            fr,
            en,
            frames: stack.slice(),
            leaf: stack[stack.length - 1]?.lastKey ?? undefined,
            ...extra,
        });
    };

    while (i < source.length) {
        const c = source[i];

        // commentaires
        if (c === '/' && source[i + 1] === '/') {
            i = source.indexOf('\n', i);
            if (i < 0) break;
            continue;
        }
        if (c === '/' && source[i + 1] === '*') {
            i = source.indexOf('*/', i + 2);
            if (i < 0) break;
            i += 2;
            continue;
        }

        // chaînes
        if (c === "'" || c === '"' || c === '`') {
            const literal = readLiteral(source, i);
            const end = literal ? literal.end : skipString(source, i);
            const after = source.slice(end, end + 40);
            const top = stack[stack.length - 1];

            if (literal && /^\s*:/.test(after)) {
                pendingKey = literal.value; // 'clé': …
            } else if (literal && top) {
                // valeur d'un attribut utile (id: 'fe_1', foe: 'sq_osric'…) ou premier argument d'un appel
                if (top.lastKey && ATTRS.has(top.lastKey) && top.attrs[top.lastKey] === undefined) {
                    top.attrs[top.lastKey] = literal.value;
                }
                if (top.open === '(' && top.arg === undefined) {
                    top.arg = literal.value;
                }
            }
            lastWord = null;
            i = end;
            continue;
        }

        // mots
        if (/[A-Za-z_$]/.test(c)) {
            const word = /^[A-Za-z_$][\w$]*/.exec(source.slice(i, i + 80))[0];
            const after = source.slice(i + word.length, i + word.length + 40);

            // L('…', '…')
            if (word === 'L' && /^\(\s*['"`]/.test(after)) {
                const start = i + word.length + /^\(\s*/.exec(after)[0].length;
                const first = readLiteral(source, start);
                const comma = first && /^\s*,\s*/.exec(source.slice(first.end, first.end + 200));
                const second = comma && readLiteral(source, first.end + comma[0].length);

                if (second && /^\s*[),]/.test(source.slice(second.end, second.end + 50))) {
                    add(first.value, second.value, i);
                    // la parenthèse fermante de L( … ) n'a pas ouvert de cadre : on la saute avec l'appel
                    const close = /^\s*,?\s*\)/.exec(source.slice(second.end, second.end + 50));
                    if (close) {
                        i = second.end + close[0].length;
                    } else {
                        stack.push({ open: '(', key: 'L', count: 0, attrs: {}, lastKey: null });
                        i = second.end;
                    }
                    lastWord = null;
                    continue;
                }
            }

            if (/^\s*:(?!:)/.test(after) && !/^\s*:\s*\w+\s*[=,)]/.test(after.replace(/\?/, ''))) {
                pendingKey = word; // clé: valeur
                const top = stack[stack.length - 1];
                if (top) top.lastKey = word;
            }
            if (word === 'const' || word === 'let' || word === 'var') {
                declaring = true;
            } else if (declaring) {
                declName = word; // const NOM… = …
                declDepth = stack.length;
                declaring = false;
            }
            lastWord = word;
            i += word.length;
            continue;
        }

        if (c === '{' || c === '[' || c === '(') {
            // deux listes de textes côte à côte : [fr…], [en…]
            if (c === '[') {
                const pair = readTextArrays(source, i);
                if (pair) {
                    pair.fr.forEach((fr, n) => add(fr, pair.en[n], pair.at[n], { index: n }));
                    i = pair.end;
                    continue;
                }
            }

            const parent = stack[stack.length - 1];
            stack.push({
                open: c,
                key: c === '(' ? (pendingKey ?? lastWord) : pendingKey,
                index: parent?.open === '[' ? parent.count : undefined,
                count: 0,
                attrs: {},
                arg: undefined,
                lastKey: null,
            });
            pendingKey = null;
            lastWord = null;
            i++;
            continue;
        }

        if (c === '}' || c === ']' || c === ')') {
            stack.pop();
            lastWord = null;
            pendingKey = null;
            i++;
            continue;
        }

        if (c === ',') {
            const top = stack[stack.length - 1];
            if (top) {
                top.count++;
                top.lastKey = null;
            }
            pendingKey = null;
        }
        if (c === ';') {
            pendingKey = null;
            if (stack.length <= declDepth) declName = null; // « ; » d'un type { a: string; } ne clôt pas la déclaration
        }
        if (c === '=' && !/[=>]/.test(source[i + 1]) && !/[=!<>]/.test(source[i - 1]) && declName) {
            pendingKey = declName; // const NOM: Type = {…}
            declName = null;
        }
        if (!/\s/.test(c)) {
            lastWord = c === '.' ? lastWord : null;
        }
        i++;
    }

    return out.map(({ frames, leaf, ...entry }) => {
        const path = frames.map(describeFrame).filter(Boolean);
        if (leaf) path.push({ k: leaf }); // clé du texte lui-même (title: L(…), ctx: L(…))
        return { ...entry, path };
    });
}

/** Attributs retenus pour classer un texte. */
const ATTRS = new Set(['id', 'foe', 'hero', 'faction', 'who']);

/**
 * Un cadre réduit à ce qui sert à l'admin : clé, position dans une liste, attributs, premier argument d'un appel.
 *
 * @returns {{ k?: string, n?: number, a?: Record<string, string>, s?: string } | null}
 */
function describeFrame(frame) {
    const out = {};

    if (frame.key) out.k = frame.key;
    if (frame.index !== undefined) out.n = frame.index;
    if (Object.keys(frame.attrs).length) out.a = frame.attrs;
    if (frame.arg !== undefined) out.s = frame.arg;

    return Object.keys(out).length ? out : null;
}

/** Fin d'une chaîne qu'on ne sait pas lire (gabarit avec ${…}) : saute jusqu'au guillemet fermant. */
function skipString(source, start) {
    const quote = source[start];
    let depth = 0;

    for (let i = start + 1; i < source.length; i++) {
        const c = source[i];
        if (c === '\\') {
            i++;
        } else if (quote === '`' && c === '$' && source[i + 1] === '{') {
            depth++;
            i++;
        } else if (quote === '`' && c === '}' && depth > 0) {
            depth--;
        } else if (c === quote && depth === 0) {
            return i + 1;
        } else if (c === '\n' && quote !== '`') {
            return i + 1;
        }
    }

    return source.length;
}

/**
 * Deux listes de textes de même longueur, à la suite : [ '…', '…' ], [ '…', '…' ] (français puis anglais).
 *
 * @returns {{ fr: string[], en: string[], at: number[], end: number } | null}
 */
function readTextArrays(source, start) {
    const first = readTextArray(source, start);
    if (!first) {
        return null;
    }

    const comma = /^\s*,\s*/.exec(source.slice(first.end, first.end + 50));
    const second = comma && readTextArray(source, first.end + comma[0].length);
    if (!second || second.values.length !== first.values.length) {
        return null;
    }

    return { fr: first.values, en: second.values, at: first.at, end: second.end };
}

/** Liste faite seulement de textes littéraux : [ '…', '…', ] (au moins un). */
function readTextArray(source, start) {
    if (source[start] !== '[') {
        return null;
    }

    const values = [];
    const at = [];
    let i = start + 1;

    for (;;) {
        i += /^\s*/.exec(source.slice(i, i + 200))[0].length;
        if (source[i] === ']') {
            return values.length ? { values, at, end: i + 1 } : null;
        }

        const literal = readLiteral(source, i);
        if (!literal) {
            return null;
        }
        values.push(literal.value);
        at.push(i);
        i = literal.end;

        const sep = /^\s*(,\s*)?/.exec(source.slice(i, i + 200))[0];
        i += sep.length;
        if (!sep.includes(',') && source[i] !== ']') {
            return null;
        }
    }
}

/**
 * Chaîne littérale JS commençant à `start` (', " ou ` sans ${…}) : sa valeur et la position qui la suit.
 *
 * @param {string} source
 * @param {number} start
 * @returns {{ value: string, end: number } | null}
 */
function readLiteral(source, start) {
    const quote = source[start];
    if (quote !== "'" && quote !== '"' && quote !== '`') {
        return null;
    }

    for (let i = start + 1; i < source.length; i++) {
        const c = source[i];

        if (c === '\\') {
            i++;
        } else if (quote === '`' && c === '$' && source[i + 1] === '{') {
            return null;
        } else if (c === quote) {
            const literal = source.slice(start, i + 1);
            try {
                // code du projet, lu au moment de construire le site : on laisse JS décoder les échappements
                return { value: String(new Function(`return ${literal}`)()), end: i + 1 };
            } catch {
                return null;
            }
        } else if (c === '\n' && quote !== '`') {
            return null;
        }
    }

    return null;
}

/** Ce qui précède l'appel sur sa ligne, ou la ligne d'avant si l'appel ouvre la ligne. */
function contextOf(source, index) {
    const lineStart = source.lastIndexOf('\n', index - 1) + 1;
    let ctx = source.slice(lineStart, index).trim();

    if (!ctx || /^[([{,]$/.test(ctx)) {
        const previousStart = source.lastIndexOf('\n', lineStart - 2) + 1;
        ctx = `${source.slice(previousStart, lineStart).trim()} ${ctx}`.trim();
    }

    return ctx.slice(-90);
}
