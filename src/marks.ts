// Emplacements marqués : textes et nature (piège / bénédiction) d'une marque.
// Module sans dépendance au moteur : utilisé par le texte des cartes (cards/helpers.ts), le moteur et l'interface.

import type { SlotMark } from './types.ts';
import { EN } from './i18n.ts';

/**
 * Marque nuisible (piège) : dégâts, poison, sommeil ou malus de stats.
 * @param m marque à examiner
 */
export const isTrap = (m: SlotMark): boolean =>
    !!(m.dmg || m.poison || m.sleep || (m.atk ?? 0) < 0 || (m.hp ?? 0) < 0);

/** Écrit un nombre signé : +1, −2. */
const sign = (n: number) => (n >= 0 ? `+${n}` : `−${-n}`);

/**
 * Texte court d'une marque : ce qui arrive à la créature qui se pose sur l'emplacement.
 * Exemple : « −1/+0, 1 dégât, endormie ».
 * @param m marque
 * @param en anglais (par défaut : la langue du jeu)
 */
export function markText(m: SlotMark, en: boolean = EN): string {
    const out: string[] = [];
    // une seule stat : « −2 ATQ », « +2 PV » ; les deux : « +1/+1 »
    if (m.atk && m.hp) out.push(`${sign(m.atk)}/${sign(m.hp)}`);
    else if (m.atk) out.push(`${sign(m.atk)} ${en ? 'ATK' : 'ATQ'}`);
    else if (m.hp) out.push(`${sign(m.hp)} ${en ? 'HP' : 'PV'}`);
    if (m.dmg) out.push(en ? `${m.dmg} damage` : `${m.dmg} dégât${m.dmg > 1 ? 's' : ''}`);
    if (m.armor) out.push(en ? 'Armor' : 'Armure');
    if (m.poison) out.push(en ? 'poisoned' : 'empoisonnée');
    if (m.sleep) out.push(en ? 'asleep' : 'endormie');
    if (m.raid) out.push(en ? 'Charge' : 'Raid');
    return out.join(', ');
}

/**
 * Nom de la marque : « piège » ou « bénédiction ».
 * @param m marque
 * @param en anglais (par défaut : la langue du jeu)
 */
export const markKind = (m: SlotMark, en: boolean = EN): string =>
    isTrap(m) ? (en ? 'trap' : 'piège') : en ? 'blessing' : 'bénédiction';
