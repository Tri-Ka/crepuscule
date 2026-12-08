// Anti-« faux clic » au doigt : poser le doigt dans le vide, le faire glisser jusqu'à un bouton ou une carte puis le lever
// ne doit rien déclencher. Phaser envoie pourtant « pointerup » à tout objet sous le doigt au moment où on le lève, même
// si l'appui avait commencé ailleurs ; or presque tous les clics du jeu (boutons, cartes, zones) écoutent « pointerup ».
//
// Correctif unique, à la source : chaque scène retient les objets touchés à l'appui (par doigt), et au relâché seuls ces
// objets-là reçoivent « pointerup » / « gameobjectup ». L'événement global de la scène (« pointerup » avec la liste des
// objets sous le doigt) reste complet : les glisser-déposer (carte posée, flèche d'attaque, déplacement) s'en servent,
// avec la position du doigt, pour savoir où l'on a lâché.
import * as Phaser from 'phaser';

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

        for (const obj of over) {
            if (!started?.has(obj)) continue; // appui commencé ailleurs : glissé jusque-là, ce n'est pas un clic
            if (!releaseOn(this, pointer, obj)) break;
        }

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
