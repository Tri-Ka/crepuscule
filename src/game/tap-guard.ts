// Anti-« faux clic » au doigt (et, plus bas, anti-effleurement : MIN_PRESS_MS) : poser le doigt dans le vide, le faire glisser jusqu'à un bouton ou une carte puis le lever
// ne doit rien déclencher. Phaser envoie pourtant « pointerup » à tout objet sous le doigt au moment où on le lève, même
// si l'appui avait commencé ailleurs ; or presque tous les clics du jeu (boutons, cartes, zones) écoutent « pointerup ».
//
// Correctif unique, à la source : chaque scène retient les objets touchés à l'appui (par doigt), et au relâché seuls ces
// objets-là reçoivent « pointerup » / « gameobjectup ». L'événement global de la scène (« pointerup » avec la liste des
// objets sous le doigt) reste complet : les glisser-déposer (carte posée, flèche d'attaque, déplacement) s'en servent,
// avec la position du doigt, pour savoir où l'on a lâché.
import * as Phaser from 'phaser';
import { RES, TAP_SLOP } from './ui.ts';

/** Champs internes de l'InputPlugin de Phaser 4 utilisés ici (voir node_modules/phaser/src/input/InputPlugin.js). */
interface InputInternals {
    _temp: Phaser.GameObjects.GameObject[];
    _eventData: { cancelled: boolean };
    _eventContainer: unknown;
    manager: { game: { canvas: HTMLCanvasElement } };
    isActive(): boolean;
    emit(event: string, ...args: unknown[]): boolean;
    /** Objets touchés à l'appui, par identifiant de doigt (ajouté ici). */
    tapStarts?: Map<number, Set<Phaser.GameObjects.GameObject>>;
}

type Plugin = InputInternals & {
    processDownEvents(pointer: Phaser.Input.Pointer): number;
    processUpEvents(pointer: Phaser.Input.Pointer): number;
};

/**
 * Durée minimale d'un toucher au doigt, en millisecondes : en dessous, c'est un effleurement (doigt qui frôle l'écran,
 * paume…), pas un appui franc, et les boutons et cartes ne le reçoivent pas. Un tap rapide et voulu dure souvent
 * 30 à 60 ms : le seuil reste donc très bas (il était à 60 ms, et beaucoup de taps sur mobile étaient perdus).
 * Souris et stylet : aucun seuil.
 */
export const MIN_PRESS_MS = 20;

let installed = false;

/** Installe le correctif sur toutes les scènes (une seule fois, avant de créer le jeu). */
export function guardTaps() {
    if (installed) return;
    installed = true;
    const proto = Phaser.Input.InputPlugin.prototype as unknown as Plugin;
    const down = proto.processDownEvents;

    proto.processDownEvents = function (this: Plugin, pointer: Phaser.Input.Pointer) {
        if (!this.tapStarts) this.tapStarts = new Map();
        this.tapStarts.set(pointer.id, new Set(this._temp));
        return down.call(this, pointer);
    };

    proto.processUpEvents = function (this: Plugin, pointer: Phaser.Input.Pointer) {
        const over = this._temp;
        const started = this.tapStarts?.get(pointer.id);
        this.tapStarts?.delete(pointer.id);
        this._eventData.cancelled = false;

        // effleurement du doigt, trop bref pour être voulu : aucun objet ne le reçoit
        const brush = pointer.wasTouch && pointer.upTime - pointer.downTime < MIN_PRESS_MS;
        if (!brush)
            for (const obj of tapTargets(over, started, pointer)) if (!releaseOn(this, pointer, obj)) break;

        // événement global de la scène : toujours, avec tous les objets sous le doigt (glisser-déposer)
        if (!this._eventData.cancelled && this.isActive()) {
            if (pointer.upElement === this.manager.game.canvas)
                this.emit(Phaser.Input.Events.POINTER_UP, pointer, over);
            else this.emit(Phaser.Input.Events.POINTER_UP_OUTSIDE, pointer);
        }
        return over.length;
    };
}

/**
 * Objets qui reçoivent le relâché : ceux sous le doigt où l'appui avait commencé. Si le doigt n'a presque pas bougé,
 * on y ajoute ceux touchés à l'appui qui ne sont plus sous le doigt : un bouton rapetisse quand on l'enfonce (ui.ts),
 * et un doigt posé près de son bord se retrouvait alors « à côté » au relâché — le tap était perdu.
 */
function tapTargets(
    over: Phaser.GameObjects.GameObject[],
    started: Set<Phaser.GameObjects.GameObject> | undefined,
    pointer: Phaser.Input.Pointer,
): Phaser.GameObjects.GameObject[] {
    if (!started) return [];
    const targets = over.filter((obj) => started.has(obj)); // appui commencé ailleurs : glissé jusque-là, pas un clic
    const moved = Math.hypot(pointer.upX - pointer.downX, pointer.upY - pointer.downY) / RES;
    if (moved > TAP_SLOP) return targets;
    for (const obj of started) {
        const shown = (obj as unknown as { visible?: boolean }).visible !== false;
        if (!targets.includes(obj) && obj.active && obj.scene && shown) targets.push(obj);
    }
    return targets;
}

/**
 * Relâché sur un objet où l'appui avait commencé : ses événements, comme Phaser les envoie d'habitude.
 *
 * @returns false si un écouteur a arrêté l'événement (ou fermé la scène) : les objets suivants ne le reçoivent pas.
 */
function releaseOn(input: Plugin, pointer: Phaser.Input.Pointer, obj: Phaser.GameObjects.GameObject): boolean {
    const hit = obj.input;
    if (!hit || !hit.enabled) return true;
    obj.emit(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, pointer, hit.localX, hit.localY, input._eventContainer);
    if (input._eventData.cancelled || !input.isActive()) return false;

    // l'écouteur a pu désactiver ou détruire l'objet
    if (obj.input && obj.input.enabled) {
        input.emit(Phaser.Input.Events.GAMEOBJECT_UP, pointer, obj, input._eventContainer);
        if (input._eventData.cancelled || !input.isActive()) return false;
    }
    return true;
}
