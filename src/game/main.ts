// Point d'entrée du jeu (Phaser 4). Le moteur de règles (src/engine.ts) est importé tel quel par la scène de partie.
// Surface de jeu : 1080×1920 (portrait), mise à l'échelle de l'écran en gardant les proportions.
import * as Phaser from 'phaser';
import { Boot, Preload } from './scenes/Boot.ts';
import { ArtLoader } from './art-loader.ts';
import { DeckScene } from './scenes/Deck.ts';
import { HeroScene } from './scenes/Heroes.ts';
import { ShopScene } from './scenes/Shop.ts';
import { MenuScene } from './scenes/Menu.ts';
import { FactionScene } from './scenes/Factions.ts';
import { PlayScene } from './scenes/Play.ts';
import { ModeScene } from './scenes/Modes.ts';
import { DecksScene } from './scenes/Decks.ts';
import { ChallengeScene } from './scenes/Challenges.ts';
import { ProfileScene } from './scenes/Profile.ts';
import { CampaignScene } from './scenes/Campaign.ts';
import { SoundsScene } from './scenes/Sounds.ts';
import { banner, displayArea, FULLSCREEN_KEY, H, LAND, RES, W, WANTS_FULLSCREEN } from './ui.ts';
import { playActive } from './launch.ts';
import { state } from './state.ts';
import { reloadSoundPref, revealSound, sfx, unlockAudio } from './audio.ts';
import { initAccount, reloadAfterSave } from './account.ts';
import { loadCardOverrides } from './card-overrides.ts';
import { CardView, showPreview } from './card.ts';
import { ALL_CARDS } from '../cards/index.ts';
import { startFriends } from './friends.ts';
import { guardTaps } from './tap-guard.ts';
import { domButtons } from './ui-dom.ts';
import { reloadCollection } from './collection.ts';
import { reloadStats } from './stats.ts';
import { setProfileOpener } from './profile-link.ts';
import { installAsyncImageDecode } from './image-decode.ts';

let gameRef: Phaser.Game | null = null;
/** Le canevas reprend toute la fenêtre (taille lue au démarrage parfois fausse, fenêtre agrandie, onglet revenu…). */
const refit = () => {
    const g = gameRef;
    if (!g) return;
    g.scale.getParentBounds();
    g.scale.refresh();
};

// Connexion au compte (version en ligne) avant de lancer le jeu ; sans serveur, le jeu reste local.
async function start() {
    // cartes modifiées dans l'espace admin, en même temps que la connexion au compte
    await Promise.all([initAccount(), loadCardOverrides()]);
    reloadCollection();
    reloadStats();
    reloadSoundPref();
    // textes rendus à la résolution réelle (sinon flous une fois agrandis)
    const factory = Phaser.GameObjects.GameObjectFactory.prototype as unknown as {
        text: (...a: unknown[]) => Phaser.GameObjects.Text;
    };
    const addText = factory.text;
    factory.text = function (this: unknown, x: unknown, y: unknown, t: unknown, style: Record<string, unknown> = {}) {
        return addText.call(this, x, y, t, { resolution: RES, ...style });
    } as (...a: unknown[]) => Phaser.GameObjects.Text;
    installAsyncImageDecode(); // illustrations décodées hors du fil principal (src/game/image-decode.ts)
    guardTaps(); // un doigt glissé depuis le vide jusqu'à un bouton ne vaut pas un clic (src/game/tap-guard.ts)
    const game = new Phaser.Game({
        type: Phaser.AUTO,
        parent: 'app',
        width: W * RES,
        height: H * RES,
        backgroundColor: '#0b0d14', // canevas opaque : un canevas transparent laisse le texte « percer » les cartes qu'il recouvre
        scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
        // windowEvents: false : le jeu n'écoute que les clics et survols faits sur sa toile. Sinon, un clic sur une
        // fenêtre HTML posée par-dessus (menus, langue, journal, profil…) atteignait aussi ce qui est dessous.
        input: { activePointers: 2, windowEvents: false },
        // une texture par lot de dessin : avec plusieurs centaines d'images, le multi-texturage échantillonnait parfois
        // la mauvaise texture (trous rectangulaires dans les cartes, où l'on voyait le plateau)
        // mipmaps : les grandes illustrations restent nettes (pas de crénelage) quand elles sont réduites dans les grilles
        render: { maxTextures: 1, mipmapFilter: 'LINEAR_MIPMAP_LINEAR' },
        scene: [
            Boot,
            Preload,
            ArtLoader,
            MenuScene,
            ModeScene,
            ChallengeScene,
            CampaignScene,
            FactionScene,
            HeroScene,
            DeckScene,
            DecksScene,
            ShopScene,
            PlayScene,
            ProfileScene,
            SoundsScene,
        ],
    });

    gameRef = game;
    // en local seulement : le jeu accessible depuis la console (vérifier un écran sans rejouer toute une partie)
    if (location.hostname === 'localhost') (globalThis as { __game?: Phaser.Game }).__game = game;
    // tests locaux : accès au jeu depuis la console (jamais en ligne)
    if (location.hostname === 'localhost') (window as unknown as { __crep: Phaser.Game }).__crep = game;
    // écran courant (jamais « artloader » : la démarrer ailleurs l'arrêterait, et plus aucune illustration ne chargerait)
    const current = () =>
        game.scene.getScenes(true).find((s) => s.scene.key !== 'artloader') ?? game.scene.getScene('menu');
    // profil d'un autre joueur (Classement, amis) : ouvert par-dessus l'écran courant, retour à l'accueil
    setProfileOpener((pseudo) => {
        if (game.scene.isActive('play')) return;
        current().scene.start('profil', { pseudo, back: 'menu' });
    });
    // mise à l'échelle forcée au démarrage : certains navigateurs donnent une taille de fenêtre provisoire au tout début
    for (const ms of [0, 100, 400, 1200, 3000]) setTimeout(refit, ms);
    // filet de sécurité : si la zone de jeu change de taille sans événement (onglet ouvert en arrière-plan, fenêtre
    // restaurée…), on recale le canevas
    let lastBox = '';
    setInterval(() => {
        const r = document.getElementById('app')?.getBoundingClientRect(),
            c = document.querySelector('#app canvas')?.getBoundingClientRect();
        if (!r || !c) return;
        const box = `${Math.round(r.width)}x${Math.round(r.height)}`;
        const fits = Math.abs(c.width - r.width) < 3 || Math.abs(c.height - r.height) < 3; // FIT : touche deux bords opposés
        if (box !== lastBox || !fits) {
            lastBox = box;
            refit();
        }
    }, 800);
    // chaque scène voit la surface logique W × H : caméra principale zoomée de RES et centrée
    game.events.once('ready', () => {
        refit();
        for (const sc of game.scene.scenes)
            sc.sys.events.on('create', () => sc.cameras.main.setZoom(RES).centerOn(W / 2, H / 2));
    });

    // Son : autorisé par le navigateur seulement après un geste ; on (ré)active à chaque toucher, c'est sans effet s'il tourne déjà.

    // amis : présence et invitations en duel (pas de fenêtre d'invitation pendant une partie)
    startFriends(
        () => game.scene.isActive('play'),
        (code) => {
            current().scene.start('play', { code });
        },
        // défi lancé ou invitation acceptée : part tout de suite avec le deck actif
        () => playActive(current(), (err) => banner(current(), err)),
    );
    window.addEventListener('keydown', unlockAudio);

    // Accès de débogage (console du navigateur, tests automatisés).
    (window as unknown as { crepuscule: Phaser.Game; CardView: typeof CardView }).crepuscule = game;
    (window as unknown as { crepState: typeof state }).crepState = state;
    (window as unknown as { cardIds: string[] }).cardIds = ALL_CARDS.map((c) => c.id); // tests : vérification de toutes les cartes   // tests : état partagé (duel en préparation…)
    (window as unknown as { CardView: typeof CardView; showPreview: typeof showPreview }).CardView = CardView;
    (window as unknown as { showPreview: typeof showPreview }).showPreview = showPreview;
    // test des sons depuis la console du navigateur : son('legendaire'), son('rare'), son('click')…
    (window as unknown as { son: (n: string) => void }).son = (n) => {
        unlockAudio();
        if (n === 'rare' || n === 'legendaire' || n === 'commune') revealSound(n);
        else sfx(n);
    };
}
// son autorisé par le navigateur après un geste ; boutons HTML vivants : dès l'écran de connexion
window.addEventListener('pointerdown', unlockAudio);
domButtons(sfx);
void start();

// Tablette ou téléphone tourné (ou fenêtre redimensionnée) : la mise en page portrait / paysage est choisie au
// chargement ; si l'orientation change, on recharge (la partie en cours et la collection sont sauvegardées).
let reorient: ReturnType<typeof setTimeout> | null = null;
document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refit();
});
window.addEventListener('resize', () => {
    refit();
    if (reorient) clearTimeout(reorient);
    reorient = setTimeout(() => {
        const area = displayArea();
        const land = area.width / area.height > 1.15;
        const typing = document.activeElement instanceof HTMLInputElement; // clavier virtuel ouvert : on ne touche à rien
        if (land !== LAND && !typing)
            reloadAfterSave(); // la partie en cours doit être sauvée avant
        else refit();
    }, 500);
});

// Réglage « Plein écran » : la mise en page a été calculée pour l'écran entier (ui.ts) ; le navigateur exige un geste,
// on y passe donc au premier toucher (« Touche pour jouer »). Échap en sort : le réglage est alors oublié.
if (WANTS_FULLSCREEN) {
    const enter = () => {
        removeEventListener('pointerdown', enter, true);
        if (!document.fullscreenElement)
            void document.documentElement.requestFullscreen().catch(() => {
                /* refusé : on reste en fenêtre */
            });
    };
    addEventListener('pointerdown', enter, true);
    let was = false;
    document.addEventListener('fullscreenchange', () => {
        if (document.fullscreenElement) was = true;
        else if (was) {
            try {
                localStorage.removeItem(FULLSCREEN_KEY);
            } catch {
                /* ignoré */
            }
        }
    });
}

// Application installée (PWA, ordinateur et Android) : elle s'ouvre en fenêtre / avec la barre d'état, on passe en plein écran
// au premier toucher (le navigateur l'exige après un geste). Échap ou le geste retour en sortent, sans y revenir de force.
if (window.matchMedia('(display-mode: standalone), (display-mode: minimal-ui)').matches) {
    const goFull = () => {
        removeEventListener('pointerdown', goFull, true);
        if (!document.fullscreenElement && document.documentElement.requestFullscreen)
            void document.documentElement.requestFullscreen().catch(() => {
                /* refusé : on reste en fenêtre */
            });
    };
    addEventListener('pointerdown', goFull, true);
}
