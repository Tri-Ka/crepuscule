// Construit dist/ :
//   dist/index.html — le jeu (Phaser, src/game/), page autonome JS inclus ;
//   dist/art/       — les images, copiées depuis art/web/ (voir slice-art.mjs).
import { build } from 'esbuild';
import sharp from 'sharp';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';

async function bundle(entry) {
  const out = await build({ entryPoints: [entry], bundle: true, minify: true, format: 'iife', target: 'es2020', write: false, legalComments: 'none' });
  return out.outputFiles[0].text.replace(/<\/script>/gi, '<\\/script>');
}
mkdirSync('dist', { recursive: true });

// polices des factions (art/fonts/<nom>.woff2 : Cinzel, Metal Mania, Creepster, Uncial Antiqua…)
const FACTION_FONTS = [['Cinzel', 'cinzel', 700], ['Metal Mania', 'metal-mania', 400], ['Creepster', 'creepster', 400], ['Uncial Antiqua', 'uncial-antiqua', 400], ['Germania One', 'germania-one', 400], ['Pirata One', 'pirata-one', 400]]
  .map(([fam, file, w]) => `@font-face{font-family:'${fam}';src:url(art/fonts/${file}.woff2) format('woff2');font-weight:${w};font-display:block}`).join('\n');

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
  CURSOR_CSS = `html,body,body *{cursor:${cur('cur_defaut')}}`
    + (press('cur_defaut') ? `body.appui,body.appui *{cursor:${cur(press('cur_defaut'))}}` : '')
    + base.filter((id) => id !== 'cur_defaut').map((id) => `body[data-cur=${id.slice(4)}] canvas{cursor:${cur(id)}}`
      + (press(id) ? `body.appui[data-cur=${id.slice(4)}] canvas{cursor:${cur(press(id))}}` : '')).join('')
    + 'input,textarea{cursor:text!important}';
}
// bouton de la souris enfoncé : classe « appui » sur body (phase de capture, avant que le jeu ne traite l'appui)
const CURSOR_JS = CURSOR_CSS ? `<script>addEventListener('pointerdown',function(e){if(e.pointerType==='mouse')document.body.classList.add('appui')},true);['pointerup','pointercancel','blur'].forEach(function(t){addEventListener(t,function(){document.body.classList.remove('appui')},true)})</script>` : '';

// application installable (PWA) : ordinateur (Chrome, Edge) et Android ; plein écran, icône sur le bureau / l'écran d'accueil.
// Le navigateur propose l'installation (beforeinstallprompt) : l'événement est gardé pour le bouton « Installer » du menu.
const APP_HEAD = `<link rel="manifest" href="manifest.json?v=${Date.now().toString(36)}"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="Crépuscule">
<script>addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.crepInstall=e;dispatchEvent(new Event('crep-install'))});addEventListener('appinstalled',function(){window.crepInstall=null;dispatchEvent(new Event('crep-install'))})</script>`;
const MANIFEST = {
  id: '/', name: 'Crépuscule', short_name: 'Crépuscule', lang: 'fr',
  description: 'Jeu de cartes de bataille : six factions, des héros, le jour et la nuit.',
  start_url: '/?app=1', scope: '/', display: 'standalone',   // pas « fullscreen » : Android laisse alors une bande blanche à la place de la barre d'état ; le jeu passe en plein écran au premier toucher (main.ts)
  orientation: 'any',
  background_color: '#0b0d14', theme_color: '#0b0d14', categories: ['games'],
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
<script>try{document.documentElement.lang=localStorage.getItem('crep-lang')||(/^fr/i.test(navigator.language)?'fr':'en')}catch(e){}</script>
<meta name="description" content="Jeu de cartes de bataille gratuit : six factions, héros, jour et nuit. Joue contre l'ordinateur ou défie tes amis en ligne.">
<meta property="og:type" content="website"><meta property="og:site_name" content="Crépuscule"><meta property="og:locale" content="fr_FR">
<meta property="og:title" content="Crépuscule — jeu de cartes de bataille">
<meta property="og:description" content="Six factions, des héros, le jour et la nuit qui changent tout. Joue contre l'ordinateur ou défie tes amis en ligne, gratuitement.">
<meta property="og:url" content="https://crepuscule.alwaysdata.net/">
<meta property="og:image" content="https://crepuscule.alwaysdata.net/art/partage.jpg"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Crépuscule : une épée et une hache croisées devant un château et un camp orc">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="https://crepuscule.alwaysdata.net/art/partage.jpg">
<link rel="icon" type="image/png" sizes="32x32" href="art/favicon-32.png"><link rel="icon" type="image/png" sizes="512x512" href="art/favicon-512.png"><link rel="apple-touch-icon" href="art/favicon-180.png">
${APP_HEAD}
<style>@font-face{font-family:'Lilita One';src:url(art/fonts/lilita-one.woff2) format('woff2');font-display:block}
@font-face{font-family:'Nunito';src:url(art/fonts/nunito.woff2) format('woff2');font-weight:200 1000;font-display:block}
${FACTION_FONTS}html,body{margin:0;height:100%;background:#0b0d14;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none}
#app{position:fixed;inset:0}canvas{display:block}${CURSOR_CSS}</style></head>
<body>${readFileSync('src/web/install.html', 'utf8')}<div id="app"></div>${CURSOR_JS}<script>window.CREP_V='${Date.now().toString(36)}';</script><script type="text/plain" id="crep-game">${await bundle('src/game/main.ts')}</script>
<script>window.crepBoot=function(){if(window.crepBooted)return;window.crepBooted=1;var s=document.createElement('script');s.textContent=document.getElementById('crep-game').textContent;document.body.appendChild(s)};if(!window.crepGate)crepBoot()</script></body></html>`;
writeFileSync('dist/index.html', game);
console.log(`dist/index.html : ${(game.length / 1024).toFixed(0)} Ko (Phaser)`);

// ----- espace admin (page HTML classique, réservée aux comptes admin ; voir src/admin/) -----
const admin = `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><meta name="theme-color" content="#0b0d14"><title>Crépuscule · Admin</title>
<link rel="icon" type="image/png" sizes="32x32" href="art/favicon-32.png"><link rel="icon" type="image/png" sizes="512x512" href="art/favicon-512.png"><link rel="apple-touch-icon" href="art/favicon-180.png">
<style>@font-face{font-family:'Lilita One';src:url(art/fonts/lilita-one.woff2) format('woff2');font-display:swap}
@font-face{font-family:'Nunito';src:url(art/fonts/nunito.woff2) format('woff2');font-weight:200 1000;font-display:swap}
${readFileSync('src/admin/style.css', 'utf8')}</style></head>
<body><header><span class="logo">Crépuscule<small>admin</small></span>
<nav><a href="#" data-vue="accueil">Tableau de bord</a><a href="#joueurs" data-vue="joueurs">Joueurs</a><a href="#journal" data-vue="journal">Journal</a></nav>
<a class="jeu" href="./">← Retour au jeu</a></header>
<main id="vue"></main><script>${await bundle('src/admin/main.ts')}</script></body></html>`;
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
  let total = 0, n = 0;
  for (const f of readdirSync(SRC).filter((f) => f.endsWith('.webp'))) {
    const width = f.startsWith('i_') ? 128 : null; // icônes ; illustrations (384 px), cadres, UI et décor tels quels
    if (width) await sharp(`${SRC}/${f}`).resize({ width }).webp({ quality: 82, alphaQuality: 90 }).toFile(`${DST}/${f}`);
    else copyFileSync(`${SRC}/${f}`, `${DST}/${f}`);
    total += statSync(`${DST}/${f}`).size;
    n++;
  }
  for (const f of readdirSync(SRC).filter((f) => f.startsWith('favicon-') && f.endsWith('.png'))) copyFileSync(`${SRC}/${f}`, `${DST}/${f}`);   // icônes du site
  copyFileSync(`${SRC}/partage.jpg`, `${DST}/partage.jpg`);   // image d'aperçu des liens partagés (Open Graph)
  console.log(`dist/art : ${n} images, ${(total / 1024).toFixed(0)} Ko`);
  // icônes de l'application installée : 192 px, et version « maskable » (Android la découpe en rond ou en carré
  // arrondi : emblème réduit dans la zone sûre, sur un fond violet nuit)
  await sharp(`${SRC}/favicon-512.png`).resize(192, 192).png().toFile(`${DST}/icon-192.png`);
  await sharp({ create: { width: 512, height: 512, channels: 4, background: '#1d1238' } })
    .composite([{ input: await sharp(`${SRC}/favicon-512.png`).resize(350, 350).png().toBuffer(), left: 81, top: 81 }]).png().toFile(`${DST}/icon-maskable-512.png`);
  writeFileSync('dist/manifest.json', JSON.stringify(MANIFEST));
  // curseurs de souris (voir CURSOR_CSS plus haut)
  if (existsSync('art/curseurs/web/hotspots.json')) {
    mkdirSync(`${DST}/cur`, { recursive: true });
    for (const f of readdirSync('art/curseurs/web').filter((f) => f.endsWith('.png'))) copyFileSync(`art/curseurs/web/${f}`, `${DST}/cur/${f}`);
  }
}

// ----- page de règles (src/regles/regles.html + captures art/regles/) : valeurs de règles tirées de la config -----
{
  const { CONFIG } = await import('./src/config.ts');
  const coll = readFileSync('src/game/collection.ts', 'utf8');
  const num = (re) => Number(re.exec(coll)?.[1] ?? 0);
  const vals = { DECK: CONFIG.DECK_SIZE, HEART: CONFIG.HEART, ROW: CONFIG.ROW_SIZE, MAXMANA: CONFIG.MAX_MANA, SECOND: CONFIG.SECOND_FIRST_TURN,
    SECONDTURNS: CONFIG.SECOND_TURNS, RECALL: CONFIG.RECALL_COST, SUPPLY: CONFIG.SUPPLY_COST, FATIGUE: CONFIG.FATIGUE, POISON: CONFIG.POISON_TURNS,
    WIN: num(/WIN_GEMS = (\d+)/), LOSS: num(/LOSS_GEMS = (\d+)/), PACK: num(/PACK_PRICE = (\d+)/) };
  const rv = Date.now().toString(36);   // captures toujours à jour (pas d'ancienne image en cache)
  for (const name of ['regles', 'regles-en']) {   // français et anglais (mêmes marqueurs, mêmes captures)
    const page = readFileSync(`src/regles/${name}.html`, 'utf8').replace(/\{\{(\w+)\}\}/g, (m, k) => (k in vals ? String(vals[k]) : m));
    writeFileSync(`dist/${name}.html`, page.replace(/(art\/regles\/[\w-]+\.webp)/g, `$1?v=${rv}`));
    console.log(`dist/${name}.html : ${(page.length / 1024).toFixed(0)} Ko (règles)`);
  }
  if (existsSync('art/regles')) {
    mkdirSync('dist/art/regles', { recursive: true });
    for (const f of readdirSync('art/regles').filter((f) => f.endsWith('.webp'))) copyFileSync(`art/regles/${f}`, `dist/art/regles/${f}`);
  }
}

// ----- polices (art/fonts/ → dist/art/fonts/) -----
if (existsSync('art/fonts')) {
  mkdirSync('dist/art/fonts', { recursive: true });
  for (const f of readdirSync('art/fonts').filter((f) => f.endsWith('.woff2'))) copyFileSync(`art/fonts/${f}`, `dist/art/fonts/${f}`);
}

// ----- sons (art/son/ → dist/art/son/) -----
if (existsSync('art/son')) {
  mkdirSync('dist/art/son', { recursive: true });
  let total = 0, n = 0;
  for (const f of readdirSync('art/son').filter((f) => /\.(wav|mp3)$/.test(f))) { copyFileSync(`art/son/${f}`, `dist/art/son/${f}`); total += statSync(`art/son/${f}`).size; n++; }
  console.log(`dist/art/son : ${n} sons, ${(total / 1024).toFixed(0)} Ko`);
}
