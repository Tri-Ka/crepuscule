// Construit l'APK Android de Crépuscule : une « Trusted Web Activity » qui ouvre le site en plein écran (sans barre
// de navigateur). Le jeu lui-même reste en ligne : une mise à jour du site arrive dans l'APK sans le réinstaller.
//
// Prérequis (une fois) : Java et le SDK Android dans ~/outils-android (jdk/, sdk/), Bubblewrap dans
// ~/outils-android/bubblewrap, la clé de signature dans android/cle/ (jamais dans git : la perdre empêche de mettre
// à jour l'APK installé).
//
// Usage (depuis jeu-cartes/) : node android/construire-apk.mjs   → android/crepuscule.apk

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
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

/** Numéro de version de l'APK : à augmenter à chaque nouvel APK distribué. */
const APP_VERSION = { code: 2, name: '1.0.1' };

/** Version des outils de construction Android utilisée pour aligner et signer. */
const BUILD_TOOLS = '34.0.0';

const KEY_DIR = path.join(HERE, 'cle');
const KEYSTORE = path.join(KEY_DIR, 'crepuscule.keystore');
const KEY_ALIAS = 'crepuscule';
const PROJECT = path.join(HERE, 'projet');
const OUTPUT = path.join(HERE, 'crepuscule.apk');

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
manifest.signingKey = { path: KEYSTORE, alias: KEY_ALIAS };

// 2. projet Android généré à neuf
rmSync(PROJECT, { recursive: true, force: true });
mkdirSync(PROJECT, { recursive: true });
await new TwaGenerator().createTwaProject(PROJECT, manifest, log);
await manifest.saveToFile(path.join(PROJECT, 'twa-manifest.json'));
await useLogoOnSplash(path.join(PROJECT, 'app', 'src', 'main', 'res'));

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
