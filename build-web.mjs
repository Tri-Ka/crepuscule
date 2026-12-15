// Construit dist/ :
//   dist/index.html — le jeu (Phaser, src/game/), page autonome JS inclus ;
//   dist/art/       — les images, copiées depuis art/web/ (voir slice-art.mjs).
import { build } from 'esbuild';
import { textsCatalog } from './outils/textes-catalogue.mjs';
import sharp from 'sharp';
import { spawnSync } from 'node:child_process';
import {
    copyFileSync,
    existsSync,
    mkdirSync,
    readdirSync,
    readFileSync,
    rmSync,
    statSync,
    writeFileSync,
} from 'node:fs';

// images attendues par le jeu mais pas encore dessinées (illustration de carte, pages d'histoire) : le jeu ne les demande
// pas (sinon une erreur 404 par image dans la console) et garde son image de repli
async function missingArt() {
    const { ALL_CARDS } = await import('./src/cards/index.ts');
    const have = new Set(
        readdirSync('art/web')
            .filter((f) => f.endsWith('.webp'))
            .map((f) => f.slice(0, -5)),
    );
    const factions = [...new Set(ALL_CARDS.map((c) => c.faction))];
    const story = factions.flatMap((f) =>
        [
            'intro1',
            'intro2',
            'intro3',
            'scene1',
            'scene2',
            'scene3',
            'scene4',
            'epilogue',
            'epilogue2',
            'epilogue3',
            'ch1',
            'ch2',
            'ch3',
            'ch4',
            'ch5',
        ]
            .map((k) => `hist_${f}_${k}`)
            .concat(`couv_hist_${f}`),
    );
    // éléments d'interface récents, pas encore dessinés partout : le jeu a un repli (emplacement teinté…)
    const ui = [
        'emplacement_piege_degats',
        'emplacement_piege_poison',
        'emplacement_piege_sommeil',
        'emplacement_piege_malus',
        'emplacement_benediction',
        'emplacement_benediction_atq',
        'emplacement_benediction_raid',
    ];
    return [...ALL_CARDS.map((c) => c.id), ...story, ...ui].filter((k) => !have.has(k));
}
// versions des cartes du code (le « x » de « x.y ») : à jour avant d'empaqueter src/cards/versions.ts
if (spawnSync('node', ['outils/versions-cartes.ts'], { stdio: 'inherit' }).status !== 0) process.exit(1);

const MISSING = await missingArt();
async function bundle(entry) {
    const out = await build({
        entryPoints: [entry],
        bundle: true,
        minify: true,
        format: 'iife',
        target: 'es2020',
        write: false,
        legalComments: 'none',
        define: { __ART_MISSING__: JSON.stringify(MISSING) },
    });
    return out.outputFiles[0].text.replace(/<\/script>/gi, '<\\/script>');
}
mkdirSync('dist', { recursive: true });
// numéro de cette version : images rechargées (?v=…) et appli installée prévenue d'une mise à jour (dist/version.txt)
const VERSION = Date.now().toString(36);
writeFileSync('dist/version.txt', VERSION);

// APK Android (android/construire-apk.mjs) : Android ne l'ouvre en plein écran, sans barre d'adresse, que si le site
// déclare l'empreinte de sa clé de signature (empreinte publique : rien de secret ici)
const APK_PACKAGE = 'net.alwaysdata.crepuscule';
const APK_KEY_SHA256 =
    '76:31:FF:9D:A4:A3:B7:EA:23:88:00:95:E1:36:F9:33:B2:C5:FA:C1:C7:ED:7A:9A:15:A1:F1:2F:82:21:F2:BD';
mkdirSync('dist/.well-known', { recursive: true });
/** Dernière version de l'APK (android/version.json) : une appli plus ancienne demande sa mise à jour (src/web/install.html). */
const APK_VERSION = JSON.parse(readFileSync('android/version.json', 'utf8')).name;
/** Fenêtre d'installation et de mise à jour de l'appli, avec la dernière version de l'APK. */
const installHtml = () => readFileSync('src/web/install.html', 'utf8').replace('{{APK_VERSION}}', APK_VERSION);
// l'APK lui-même, proposé au téléchargement par le bouton « Installer » sur Android (src/web/install.html)
if (existsSync('android/crepuscule.apk')) copyFileSync('android/crepuscule.apk', 'dist/crepuscule.apk');
writeFileSync(
    'dist/.well-known/assetlinks.json',
    JSON.stringify([
        {
            relation: ['delegate_permission/common.handle_all_urls'],
            target: { namespace: 'android_app', package_name: APK_PACKAGE, sha256_cert_fingerprints: [APK_KEY_SHA256] },
        },
    ]),
);

// polices des factions (art/fonts/<nom>.woff2 : Cinzel, Metal Mania, Creepster, Uncial Antiqua…)
const FACTION_FONTS = [
    ['Cinzel', 'cinzel', 700],
    ['Metal Mania', 'metal-mania', 400],
    ['Creepster', 'creepster', 400],
    ['Uncial Antiqua', 'uncial-antiqua', 400],
    ['Germania One', 'germania-one', 400],
    ['Pirata One', 'pirata-one', 400],
    ['Mystery Quest', 'mystery-quest', 400],
    ['Kavoon', 'kavoon', 400],
    ['Jolly Lodger', 'jolly-lodger', 400],
    ['Grenze Gotisch', 'grenze-gotisch', 700],
]
    .map(
        ([fam, file, w]) =>
            `@font-face{font-family:'${fam}';src:url(art/fonts/${file}.woff2) format('woff2');font-weight:${w};font-display:block}`,
    )
    .join('\n');

// curseurs de souris (make-cursors.mjs) : gantelet doré partout, curseur de la faction pendant la bataille
// (body[data-cur] posé par la scène de jeu), poing fermé en glissant une carte, épée en choisissant une cible.
// « !important » l'emporte sur le style que Phaser écrit sur le canvas (pointer au survol des objets cliquables).
let CURSOR_CSS = '';
if (existsSync('art/curseurs/web/hotspots.json')) {
    const hot = JSON.parse(readFileSync('art/curseurs/web/hotspots.json', 'utf8'));
    const cur = (id) => `url(art/cur/${id}.png) ${hot[id][0]} ${hot[id][1]},auto!important`;
    // version « doigt appuyé » (cur_<x>_appui) tant que le bouton de la souris est enfoncé (body.appui) ;
    // le poing et l'épée n'en ont pas : leur règle body[data-cur] canvas reste la plus précise
    const press = (id) => (hot[`${id}_appui`] ? `${id}_appui` : null);
    const base = Object.keys(hot).filter((id) => !id.endsWith('_appui'));
    CURSOR_CSS =
        `html,body,body *{cursor:${cur('cur_defaut')}}` +
        (press('cur_defaut') ? `body.appui,body.appui *{cursor:${cur(press('cur_defaut'))}}` : '') +
        base
            .filter((id) => id !== 'cur_defaut')
            .map(
                (id) =>
                    `body[data-cur=${id.slice(4)}] canvas{cursor:${cur(id)}}` +
                    (press(id) ? `body.appui[data-cur=${id.slice(4)}] canvas{cursor:${cur(press(id))}}` : ''),
            )
            .join('') +
        'input,textarea{cursor:text!important}';
}
// bouton de la souris enfoncé : classe « appui » sur body (phase de capture, avant que le jeu ne traite l'appui)
const CURSOR_JS = CURSOR_CSS
    ? `<script>addEventListener('pointerdown',function(e){if(e.pointerType==='mouse')document.body.classList.add('appui')},true);['pointerup','pointercancel','blur'].forEach(function(t){addEventListener(t,function(){document.body.classList.remove('appui')},true)})</script>`
    : '';

// application installable (PWA) : ordinateur (Chrome, Edge) et Android ; plein écran, icône sur le bureau / l'écran d'accueil.
// Le navigateur propose l'installation (beforeinstallprompt) : l'événement est gardé pour le bouton « Installer » du menu.
const APP_HEAD = `<link rel="manifest" href="manifest.json?v=${Date.now().toString(36)}"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="Crépuscule">
<script>addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.crepInstall=e;dispatchEvent(new Event('crep-install'))});addEventListener('appinstalled',function(){window.crepInstall=null;dispatchEvent(new Event('crep-install'))})</script>`;
const MANIFEST = {
    id: '/',
    name: 'Crépuscule',
    short_name: 'Crépuscule',
    lang: 'fr',
    description: 'Jeu de cartes de bataille : six factions, des héros, le jour et la nuit.',
    start_url: '/?app=1',
    scope: '/',
    display: 'standalone', // pas « fullscreen » : Android laisse alors une bande blanche à la place de la barre d'état ; le jeu passe en plein écran au premier toucher (main.ts)
    orientation: 'any',
    background_color: '#0b0d14',
    theme_color: '#0b0d14',
    categories: ['games'],
    icons: [
        { src: 'art/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: 'art/favicon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: 'art/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
};

// ----- le jeu (Phaser) -----
const game = `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
<meta name="theme-color" content="#0b0d14"><title>Crépuscule</title>
<script>try{document.documentElement.lang=localStorage.getItem('crep-lang')||(/^fr/i.test(navigator.language)?'fr':'en')}catch(e){}if(/CrepusculeApp/.test(navigator.userAgent))document.documentElement.classList.add('appli-android')</script>
<meta name="description" content="Le soleil s'est figé. Dix-huit héros sont envoûtés. Toi seul vois les fils. Jeu de cartes gratuit, en solo ou contre tes amis.">
<meta property="og:type" content="website"><meta property="og:site_name" content="Crépuscule"><meta property="og:locale" content="fr_FR">
<meta property="og:title" content="Crépuscule — jeu de cartes de bataille">
<meta property="og:description" content="Le soleil s'est figé. Dix-huit héros sont envoûtés. Toi seul vois les fils. Jeu de cartes gratuit, en solo ou contre tes amis.">
<meta property="og:url" content="https://crepuscule.alwaysdata.net/">
<meta property="og:image" content="https://crepuscule.alwaysdata.net/art/partage.jpg"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Crépuscule : une épée et une hache croisées devant un château et un camp orc">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="https://crepuscule.alwaysdata.net/art/partage.jpg">
<link rel="icon" type="image/png" sizes="32x32" href="art/favicon-32.png"><link rel="icon" type="image/png" sizes="512x512" href="art/favicon-512.png"><link rel="apple-touch-icon" href="art/favicon-180.png">
${APP_HEAD}
<style>@font-face{font-family:'Lilita One';src:url(art/fonts/lilita-one.woff2) format('woff2');font-display:block}
@font-face{font-family:'Nunito';src:url(art/fonts/nunito.woff2) format('woff2');font-weight:200 1000;font-display:block}
${FACTION_FONTS}html,body{margin:0;height:100%;background:#0b0d14;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none}
/* zones cachées par le téléphone (heure et batterie, encoche, Dynamic Island) : la page passe dessous, le jeu jamais.
   Le bas (barre de geste, fine et transparente) n'est pas réservé : le jeu descend jusqu'au bord. */
/* --zone-camera : hauteur de l'œillet de la caméra, en haut au milieu, quand le jeu passe dessous (appli, téléphone debout) :
   rien d'important n'y est posé (fenêtres, bouton de mise à jour ; côté jeu : CAMERA_HALF et TOP_FREE dans ui.ts). */
:root{--zone-camera:0px;--zone-haut:env(safe-area-inset-top,0px);--zone-droite:env(safe-area-inset-right,0px);--zone-gauche:env(safe-area-inset-left,0px)}
/* appli Android : plein écran sans barre d'état, le jeu garde tout l'écran (classe posée dans l'en-tête) */
:root.appli-android{--zone-haut:0px;--zone-droite:0px;--zone-gauche:0px}
@media (orientation:portrait){:root.appli-android{--zone-camera:36px}}
#app{position:fixed;inset:var(--zone-haut) var(--zone-droite) 0 var(--zone-gauche)}canvas{display:block}${CURSOR_CSS}</style></head>
<body>${readFileSync('src/web/connexion.html', 'utf8')}${installHtml()}<div id="app"></div>${CURSOR_JS}<script>window.CREP_V='${VERSION}';</script><script>(function(){var V=window.CREP_V,shown=0;function check(){if(shown||document.hidden)return;fetch('version.txt?t='+Date.now(),{cache:'no-store'}).then(function(r){return r.ok?r.text():''}).then(function(t){t=(t||'').trim();if(/^[0-9a-z]{6,12}$/.test(t)&&t!==V)show()}).catch(function(){})}function show(){shown=1;var b=document.createElement('button');b.type='button';b.textContent=document.documentElement.lang==='en'?'New version · Update':'Nouvelle version · Mettre à jour';b.style.cssText='position:fixed;top:calc(12px + var(--zone-haut) + var(--zone-camera));left:50%;transform:translateX(-50%);z-index:99999;font:800 17px Nunito,sans-serif;color:#3b2604;background:linear-gradient(#ffe08a,#f0b52e);border:3px solid #3b2604;border-radius:14px;padding:10px 20px;box-shadow:0 4px 14px rgba(0,0,0,.55);cursor:pointer';b.onclick=function(){b.disabled=true;window.crepReload?window.crepReload():location.reload()};document.body.appendChild(b)}document.addEventListener('visibilitychange',function(){if(!document.hidden)check()});setInterval(check,6e5)})()</script><script type="text/plain" id="crep-game">${await bundle('src/game/main.ts')}</script>
<script src="api/factions"></script>
<script src="api/texts"></script>
<script src="api/campaigns"></script>
<script>window.crepBoot=function(){if(window.crepBooted)return;window.crepBooted=1;crepNeedNet(function(){var s=document.createElement('script');s.textContent=document.getElementById('crep-game').textContent;document.body.appendChild(s)})};if(!window.crepGate)crepBoot()</script></body></html>`;
writeFileSync('dist/index.html', game);

// ----- textes modifiables depuis l'admin (catalogue lu par le serveur et par la page « Textes ») -----
const texts = textsCatalog('src');
writeFileSync('dist/textes.json', JSON.stringify(texts));
console.log(`dist/textes.json : ${texts.length} textes`);
console.log(`dist/index.html : ${(game.length / 1024).toFixed(0)} Ko (Phaser)`);

// ----- espace admin (page HTML classique, réservée aux comptes admin ; voir src/admin/) -----
const admin = `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><meta name="theme-color" content="#0b0e15"><title>Crépuscule · Admin</title>
<link rel="icon" type="image/png" sizes="32x32" href="art/favicon-32.png"><link rel="icon" type="image/png" sizes="512x512" href="art/favicon-512.png"><link rel="apple-touch-icon" href="art/favicon-180.png">
<style>@font-face{font-family:'Lilita One';src:url(art/fonts/lilita-one.woff2) format('woff2');font-display:swap}
@font-face{font-family:'Nunito';src:url(art/fonts/nunito.woff2) format('woff2');font-weight:200 1000;font-display:swap}
${FACTION_FONTS /* aperçu des peuples (page Peuples) */}
${readFileSync('src/admin/style.css', 'utf8')}</style></head>
<body><main id="vue"></main><script>window.CREP_V='${VERSION}';</script><script>${await bundle('src/admin/main.ts')}</script></body></html>`;
writeFileSync('dist/admin.html', admin);
console.log(`dist/admin.html : ${(admin.length / 1024).toFixed(0)} Ko (admin)`);

// ----- images -----
const SRC = 'art/web';
const DST = 'dist/art';
if (!existsSync(SRC)) {
    console.log(`${SRC} absent : pages construites sans images`);
} else {
    rmSync(DST, { recursive: true, force: true });
    mkdirSync(DST, { recursive: true });
    let total = 0,
        n = 0;
    for (const f of readdirSync(SRC).filter((f) => f.endsWith('.webp'))) {
        const width = f.startsWith('i_') ? 128 : null; // icônes ; illustrations (384 px), cadres, UI et décor tels quels
        if (width)
            await sharp(`${SRC}/${f}`).resize({ width }).webp({ quality: 82, alphaQuality: 90 }).toFile(`${DST}/${f}`);
        else copyFileSync(`${SRC}/${f}`, `${DST}/${f}`);
        total += statSync(`${DST}/${f}`).size;
        n++;
    }
    for (const f of readdirSync(SRC).filter((f) => f.startsWith('favicon-') && f.endsWith('.png')))
        copyFileSync(`${SRC}/${f}`, `${DST}/${f}`); // icônes du site
    copyFileSync(`${SRC}/partage.jpg`, `${DST}/partage.jpg`); // image d'aperçu des liens partagés (Open Graph)
    for (const f of ['mail-banniere.jpg', 'mail-emblemes.png']) copyFileSync(`${SRC}/${f}`, `${DST}/${f}`); // images des e-mails (server/mail.mjs)
    // outil local : avis sur les sons (http://localhost:8761/avis-sons) ; jamais mis en ligne (exclu dans deploy.sh)
    if (existsSync('outils/avis-sons.html')) copyFileSync('outils/avis-sons.html', 'dist/avis-sons.html');
    // sons proposés à l'essai (outils/essais-sons/), écoutés dans la même page ; jamais mis en ligne non plus
    if (existsSync('outils/essais-sons')) {
        mkdirSync('dist/essais-sons', { recursive: true });
        for (const f of readdirSync('outils/essais-sons'))
            copyFileSync(`outils/essais-sons/${f}`, `dist/essais-sons/${f}`);
    }
    console.log(`dist/art : ${n} images, ${(total / 1024).toFixed(0)} Ko`);
    // illustrations des cartes pour téléphone (dist/art/m/) : 512 px de large au lieu de 560 à 900 — jusqu’à 3 fois moins de
    // mémoire graphique (le jeu en charge des centaines). Gardées en cache dans art/web-m/ (refaites si la source change).
    {
        const { ALL_CARDS } = await import('./src/cards/index.ts');
        const MW = 512,
            CACHE = 'art/web-m';
        mkdirSync(CACHE, { recursive: true });
        mkdirSync(`${DST}/m`, { recursive: true });
        let made = 0,
            nm = 0,
            mt = 0;
        // + les émotes (affichées à ~220 px) : 256 px suffisent
        const items = [
            ...ALL_CARDS.map((c) => [c.id, MW]),
            ...readdirSync(SRC)
                .filter((f) => f.startsWith('emote_') && f.endsWith('.webp'))
                .map((f) => [f.slice(0, -5), 256]),
        ];
        for (const [id, mw] of items) {
            const c = { id };
            const src = `${SRC}/${c.id}.webp`,
                out = `${CACHE}/${c.id}.webp`;
            if (!existsSync(src)) continue;
            if (!existsSync(out) || statSync(out).mtimeMs < statSync(src).mtimeMs) {
                const m = await sharp(src).metadata();
                if ((m.width ?? 0) > mw)
                    await sharp(src).resize({ width: mw }).webp({ quality: 82, alphaQuality: 90 }).toFile(out);
                else copyFileSync(src, out);
                made++;
            }
            copyFileSync(out, `${DST}/m/${c.id}.webp`);
            nm++;
            mt += statSync(out).size;
        }
        console.log(`dist/art/m : ${nm} illustrations téléphone (${made} refaites), ${(mt / 1024).toFixed(0)} Ko`);
    }
    // icônes de l'application installée : 192 px, et version « maskable » (Android la découpe en rond ou en carré
    // arrondi : emblème réduit dans la zone sûre, sur un fond violet nuit)
    await sharp(`${SRC}/favicon-512.png`).resize(192, 192).png().toFile(`${DST}/icon-192.png`);
    await sharp({ create: { width: 512, height: 512, channels: 4, background: '#1d1238' } })
        .composite([
            { input: await sharp(`${SRC}/favicon-512.png`).resize(350, 350).png().toBuffer(), left: 81, top: 81 },
        ])
        .png()
        .toFile(`${DST}/icon-maskable-512.png`);
    writeFileSync('dist/manifest.json', JSON.stringify(MANIFEST));
    // curseurs de souris (voir CURSOR_CSS plus haut)
    if (existsSync('art/curseurs/web/hotspots.json')) {
        mkdirSync(`${DST}/cur`, { recursive: true });
        for (const f of readdirSync('art/curseurs/web').filter((f) => f.endsWith('.png')))
            copyFileSync(`art/curseurs/web/${f}`, `${DST}/cur/${f}`);
    }
}

// ----- page de règles (src/regles/regles.html + captures art/regles/) : valeurs de règles tirées de la config -----
{
    const { CONFIG } = await import('./src/config.ts');
    const coll = readFileSync('src/game/collection.ts', 'utf8');
    const num = (re) => Number(re.exec(coll)?.[1] ?? 0);
    const vals = {
        DECK: CONFIG.DECK_SIZE,
        HEART: CONFIG.HEART,
        ROW: CONFIG.ROW_SIZE,
        MAXMANA: CONFIG.MAX_MANA,
        SECOND: CONFIG.SECOND_FIRST_TURN,
        SECONDTURNS: CONFIG.SECOND_TURNS,
        RECALL: CONFIG.RECALL_COST,
        SUPPLY: CONFIG.SUPPLY_COST,
        FATIGUE: CONFIG.FATIGUE,
        POISON: CONFIG.POISON_TURNS,
        WIN: num(/WIN_GEMS = (\d+)/),
        LOSS: num(/LOSS_GEMS = (\d+)/),
        PACK: num(/PACK_PRICE = (\d+)/),
    };
    const rv = Date.now().toString(36); // captures toujours à jour (pas d'ancienne image en cache)
    for (const name of ['regles', 'regles-en']) {
        // français et anglais (mêmes marqueurs, mêmes captures)
        const page = readFileSync(`src/regles/${name}.html`, 'utf8').replace(/\{\{(\w+)\}\}/g, (m, k) =>
            k in vals ? String(vals[k]) : m,
        );
        writeFileSync(`dist/${name}.html`, page.replace(/(art\/regles\/[\w-]+\.webp)/g, `$1?v=${rv}`));
        console.log(`dist/${name}.html : ${(page.length / 1024).toFixed(0)} Ko (règles)`);
    }
    if (existsSync('art/regles')) {
        mkdirSync('dist/art/regles', { recursive: true });
        for (const f of readdirSync('art/regles').filter((f) => f.endsWith('.webp')))
            copyFileSync(`art/regles/${f}`, `dist/art/regles/${f}`);
    }
}

// ----- polices (art/fonts/ → dist/art/fonts/) -----
if (existsSync('art/fonts')) {
    mkdirSync('dist/art/fonts', { recursive: true });
    for (const f of readdirSync('art/fonts').filter((f) => f.endsWith('.woff2')))
        copyFileSync(`art/fonts/${f}`, `dist/art/fonts/${f}`);
}

// ----- sons (art/son/ → dist/art/son/) -----
if (existsSync('art/son')) {
    mkdirSync('dist/art/son', { recursive: true });
    let total = 0,
        n = 0;
    // bruitages : les .wav (originaux) sont encodés en .mp3 mono 96 kb/s (10 fois plus légers à télécharger au lancement),
    // gardés en cache dans art/son-mp3/ (refaits si l'original change) ; les .mp3 sont copiés tels quels
    mkdirSync('art/son-mp3', { recursive: true });
    for (const f of readdirSync('art/son').filter((f) => /\.(wav|mp3)$/.test(f))) {
        let src = `art/son/${f}`,
            out = f;
        if (f.endsWith('.wav')) {
            out = f.replace(/\.wav$/, '.mp3');
            const c = `art/son-mp3/${out}`;
            if (!existsSync(c) || statSync(c).mtimeMs < statSync(src).mtimeMs) {
                const r = spawnSync('ffmpeg', [
                    '-nostdin',
                    '-v',
                    'error',
                    '-y',
                    '-i',
                    src,
                    '-ac',
                    '1',
                    '-ar',
                    '44100',
                    '-c:a',
                    'libmp3lame',
                    '-b:a',
                    '96k',
                    c,
                ]);
                if (r.status !== 0) throw new Error(`ffmpeg : ${src} ${r.stderr}`);
            }
            src = c;
        }
        copyFileSync(src, `dist/art/son/${out}`);
        total += statSync(src).size;
        n++;
    }
    console.log(`dist/art/son : ${n} sons, ${(total / 1024).toFixed(0)} Ko`);
}

// ----- voix du conteur (art/narration/<langue>/<clé>.mp3 → dist/art/narration/) -----
// Fabriquées par outils/narration-textes.mjs puis le générateur de voix ; liste.json dit au jeu lesquelles existent
// (src/game/narration.ts), pour ne jamais demander un fichier absent.
if (existsSync('art/narration')) {
    const list = {};
    let total = 0;
    for (const lang of ['fr', 'en']) {
        const dir = `art/narration/${lang}`;
        if (!existsSync(dir)) continue;
        mkdirSync(`dist/${dir}`, { recursive: true });
        list[lang] = readdirSync(dir)
            .filter((f) => f.endsWith('.mp3'))
            .map((f) => {
                copyFileSync(`${dir}/${f}`, `dist/${dir}/${f}`);
                total += statSync(`${dir}/${f}`).size;
                return f.replace(/\.mp3$/, '');
            });
    }
    writeFileSync('dist/art/narration/liste.json', JSON.stringify(list));
    const n = Object.values(list).reduce((s, l) => s + l.length, 0);
    console.log(`dist/art/narration : ${n} passages narrés, ${(total / 1024).toFixed(0)} Ko`);
}
