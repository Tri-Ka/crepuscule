// Images décodées en arrière-plan.
//
// Quand le chargeur de Phaser reçoit une image, l'événement « load » arrive avant que ses pixels soient décodés : le
// décodage se faisait ensuite au moment de l'envoyer à la carte graphique, sur le fil principal, en plein milieu d'une
// image. Pendant un grand défilement de la liste des cartes, chaque illustration qui arrivait bloquait ainsi l'écran.
// Ici, on demande au navigateur de décoder l'image (image.decode(), fait hors du fil principal) avant de la remettre
// à Phaser : l'envoi à la carte graphique n'a plus qu'à copier des pixels prêts.
import * as Phaser from 'phaser';

/** Morceaux internes de Phaser utilisés ici (voir node_modules/phaser/src/loader/filetypes/ImageFile.js). */
type ImageFileInternals = {
    state: number;
    data: HTMLImageElement;
    crossOrigin?: string;
    xhrLoader: XMLHttpRequest;
    onProcessComplete: () => void;
    onProcessError: () => void;
};

let installed = false;

/** Installe le décodage en arrière-plan pour toutes les images chargées par Phaser (une seule fois). */
export function installAsyncImageDecode() {
    if (installed || typeof Image === 'undefined' || !('decode' in Image.prototype)) return;
    installed = true;
    const proto = Phaser.Loader.FileTypes.ImageFile.prototype as unknown as {
        onProcess: (this: ImageFileInternals) => void;
    };
    const File = Phaser.Loader.File as unknown as {
        createObjectURL: (img: HTMLImageElement, blob: unknown, type: string) => void;
        revokeObjectURL: (img: HTMLImageElement) => void;
    };
    proto.onProcess = function () {
        this.state = Phaser.Loader.FILE_PROCESSING;
        const img = new Image();
        this.data = img;
        if (this.crossOrigin) img.crossOrigin = this.crossOrigin;
        img.onload = () => {
            File.revokeObjectURL(img);
            // décodée hors du fil principal ; en cas d'échec du décodage anticipé, Phaser décodera comme avant
            img.decode().then(
                () => this.onProcessComplete(),
                () => this.onProcessComplete(),
            );
        };
        img.onerror = () => {
            File.revokeObjectURL(img);
            this.onProcessError();
        };
        File.createObjectURL(img, this.xhrLoader.response, 'image/png');
    };
}
