// Construit l'APK Android de Crépuscule : une appli qui affiche le site en plein écran dans sa propre WebView
// (android/webview/). Le jeu lui-même reste en ligne : une mise à jour du site arrive dans l'APK sans le réinstaller.
//
// Bubblewrap génère le projet Android (icônes, écran de lancement, Gradle) ; on y remplace ensuite la « Trusted Web
// Activity », qui faisait afficher le jeu par le navigateur du téléphone (message « Exécuté avec … », lecteur multimédia
// dans les notifications, protections du navigateur qui bloquaient la page des règles), par notre WebView.
//
// Prérequis (une fois) : Java et le SDK Android dans ~/outils-android (jdk/, sdk/), Bubblewrap dans
// ~/outils-android/bubblewrap, la clé de signature dans android/cle/ (jamais dans git : la perdre empêche de mettre
// à jour l'APK installé).
//
// Usage (depuis jeu-cartes/) : node android/construire-apk.mjs   → android/crepuscule.apk

import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const TOOLS = path.join(homedir(), 'outils-android');
const require = createRequire(path.join(TOOLS, 'bubblewrap', 'package.json'));
const {
    AndroidSdkTools,
    Config,
    ConsoleLog,
    GradleWrapper,
    JdkHelper,
    TwaGenerator,
    TwaManifest,
} = require('@bubblewrap/core');

/** Adresse du jeu en ligne. */
const SITE = 'https://crepuscule.alwaysdata.net';

/** Identifiant de l'application Android (ne plus le changer : c'est lui qui fait d'un APK une mise à jour). */
const PACKAGE_ID = 'net.alwaysdata.crepuscule';

/**
 * Numéro de version de l'APK (android/version.json) : à augmenter à chaque nouvel APK distribué. Le site le lit aussi
 * (build-web.mjs) : une appli plus ancienne affiche « Mise à jour disponible » avant de lancer le jeu.
 */
const APP_VERSION = JSON.parse(readFileSync(path.join(HERE, 'version.json'), 'utf8'));

/** Version des outils de construction Android utilisée pour aligner et signer. */
const BUILD_TOOLS = '34.0.0';

const KEY_DIR = path.join(HERE, 'cle');
const KEYSTORE = path.join(KEY_DIR, 'crepuscule.keystore');
const KEY_ALIAS = 'crepuscule';
const PROJECT = path.join(HERE, 'projet');
const WEBVIEW = path.join(HERE, 'webview');
const OUTPUT = path.join(HERE, 'crepuscule.apk');

/** Icônes construites par build-web.mjs : l'APK prend celles-ci, pas celles du site en ligne (parfois pas encore à jour). */
const ICONS = path.join(HERE, '..', 'dist', 'art');

/** Logo de l'écran d'accueil du jeu, montré au lancement de l'appli (à la place de l'icône). */
const LOGO = path.join(HERE, '..', 'art', 'decor', 'logo.png');

/** Part de la largeur de l'écran de lancement occupée par le logo. */
const LOGO_WIDTH = 0.9;

const log = new ConsoleLog('apk');

// 1. description de l'application, tirée du manifeste du site (nom, icônes, couleurs)
const manifest = await TwaManifest.fromWebManifest(`${SITE}/manifest.json`);
manifest.packageId = PACKAGE_ID;
manifest.appVersionCode = APP_VERSION.code;
manifest.appVersionName = APP_VERSION.name;
manifest.display = 'fullscreen'; // plein écran : ni barre d'état ni barre de navigateur pendant la partie
manifest.orientation = 'any';
manifest.fallbackType = 'customtabs';
manifest.enableNotifications = false;
const icons = await serveIcons();
manifest.iconUrl = `${icons.url}/favicon-512.png`;
manifest.maskableIconUrl = `${icons.url}/icon-maskable-512.png`;
manifest.signingKey = { path: KEYSTORE, alias: KEY_ALIAS };

// 2. projet Android généré à neuf
rmSync(PROJECT, { recursive: true, force: true });
mkdirSync(PROJECT, { recursive: true });
await new TwaGenerator().createTwaProject(PROJECT, manifest, log);
icons.close();
await manifest.saveToFile(path.join(PROJECT, 'twa-manifest.json'));
await useLogoOnSplash(path.join(PROJECT, 'app', 'src', 'main', 'res'));
useWebView(path.join(PROJECT, 'app'));

// 3. construction, alignement et signature
const config = new Config(path.join(TOOLS, 'jdk'), path.join(TOOLS, 'sdk'));
const sdk = new AndroidSdkTools(process, config, new JdkHelper(process, config), log);
await new GradleWrapper(process, sdk, PROJECT).assembleRelease();

// outils de construction installés avec le SDK (zipalign, apksigner) ; mot de passe lu dans son fichier, jamais affiché
const buildTools = path.join(TOOLS, 'sdk', 'build-tools', BUILD_TOOLS);
const unsigned = path.join(PROJECT, 'app', 'build', 'outputs', 'apk', 'release', 'app-release-unsigned.apk');
const aligned = path.join(PROJECT, 'app-release-aligned.apk');
const passwordFile = `file:${path.join(KEY_DIR, 'mot-de-passe.txt')}`;
const env = {
    ...process.env,
    JAVA_HOME: path.join(TOOLS, 'jdk'),
    PATH: `${path.join(TOOLS, 'jdk', 'bin')}:${process.env.PATH}`,
};

execFileSync(path.join(buildTools, 'zipalign'), ['-f', '-p', '4', unsigned, aligned], { env });
execFileSync(
    path.join(buildTools, 'apksigner'),
    [
        'sign',
        '--ks',
        KEYSTORE,
        '--ks-key-alias',
        KEY_ALIAS,
        '--ks-pass', // la clé a le même mot de passe que le trousseau (apksigner le reprend)
        passwordFile,
        '--out',
        OUTPUT,
        aligned,
    ],
    { env },
);

console.log(`APK prêt : ${OUTPUT}`);

/**
 * Sert les icônes de dist/art/ le temps de générer le projet : Bubblewrap ne les accepte que par une adresse web.
 *
 * @returns {Promise<{ url: string, close: () => void }>}
 */
async function serveIcons() {
    const server = createServer((req, res) => {
        res.writeHead(200, { 'Content-Type': 'image/png' });
        res.end(readFileSync(path.join(ICONS, path.basename(req.url))));
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    return {
        url: `http://127.0.0.1:${server.address().port}`,
        close: () => {
            server.closeAllConnections();
            server.close();
        },
    };
}

/**
 * Remplace la « Trusted Web Activity » du projet généré par la WebView du jeu : nos sources Java et notre manifeste à
 * la place des siens, sans la bibliothèque androidbrowserhelper.
 *
 * @param {string} app  Dossier du module « app » du projet généré.
 */
function useWebView(app) {
    const main = path.join(app, 'src', 'main');
    const java = path.join(main, 'java', ...PACKAGE_ID.split('.'));
    rmSync(java, { recursive: true, force: true });
    mkdirSync(java, { recursive: true });
    copyFileSync(path.join(WEBVIEW, 'MainActivity.java'), path.join(java, 'MainActivity.java'));
    copyFileSync(path.join(WEBVIEW, 'AndroidManifest.xml'), path.join(main, 'AndroidManifest.xml'));

    const gradle = path.join(app, 'build.gradle');
    const script = readFileSync(gradle, 'utf8')
        .replace(/^\s*implementation 'com\.google\.androidbrowserhelper:.*$/m, '')
        .replace(/^android \{$/m, 'android {\n    buildFeatures { buildConfig true }');
    if (script.includes('androidbrowserhelper') || !script.includes('buildConfig true')) {
        throw new Error(`build.gradle inattendu, à vérifier : ${gradle}`);
    }
    writeFileSync(gradle, script);
}

/**
 * Remplace l'image de l'écran de lancement (l'icône, par défaut) par le logo du jeu, dans chaque densité d'écran.
 * L'image reste carrée et transparente : le logo y est centré, sur la couleur de fond du manifeste.
 *
 * @param {string} res  Dossier des ressources Android du projet généré.
 */
async function useLogoOnSplash(res) {
    const splashes = readdirSync(res)
        .map((dir) => path.join(res, dir, 'splash.png'))
        .filter((file) => existsSync(file));

    for (const splash of splashes) {
        const { width: size } = await sharp(splash).metadata();
        const logo = await sharp(LOGO)
            .resize({ width: Math.round(size * LOGO_WIDTH) })
            .toBuffer();

        await sharp({ create: { width: size, height: size, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
            .composite([{ input: logo, gravity: 'center' }])
            .png()
            .toFile(splash);
    }
}
