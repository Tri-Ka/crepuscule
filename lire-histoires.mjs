// Page de lecture des histoires de faction : tout le texte (prologue, chapitres, dialogues, victoire / défaite,
// scènes, épilogue) tel que le jeu l'affichera, avec ses illustrations. Sert à relire une histoire AVANT de la valider.
//   node lire-histoires.mjs   →   lecture-histoires/index.html (+ img/), à publier en artifact
import { build } from 'esbuild';
import { mkdirSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import sharp from 'sharp';

const OUT = 'lecture-histoires',
    TMP = path.join(OUT, '_donnees.mjs');
rmSync(OUT, { recursive: true, force: true });
mkdirSync(path.join(OUT, 'img'), { recursive: true });

// 1. les données du jeu (en français), via un petit point d'entrée regroupé par esbuild
writeFileSync(
    path.join(OUT, '_entree.ts'),
    `
import { allStories } from '../src/game/faction-stories.ts';
import { HERO_BY_ID } from '../src/heroes.ts';
import { CARD_BY_ID } from '../src/cards/index.ts';
import { FACTION } from '../src/factions.ts';
export const data = allStories().map((s) => ({
  faction: s.faction, factionName: FACTION[s.faction]?.name ?? s.faction, title: s.title, pitch: s.pitch, titleReward: s.titleReward,
  card: CARD_BY_ID[s.card]?.name ?? s.card,
  intro: s.intro.map((l) => ({ img: l.img, text: l.text })),
  epilogue: s.epilogue.map((l) => ({ img: l.img, text: l.text })),
  chapters: s.chapters.map((c) => ({
    title: c.title, pitch: c.pitch, tale: c.tale, foe: HERO_BY_ID[c.foe]?.name ?? c.foe, foeTitle: HERO_BY_ID[c.foe]?.title ?? '',
    foeFaction: HERO_BY_ID[c.foe]?.faction ?? '', heart: c.heart, mana: c.mana,
    before: c.before.map((l) => ({ who: l.who === 'narrateur' ? 'Narrateur' : HERO_BY_ID[l.who]?.name ?? l.who, text: l.text })),
    win: c.win && { who: HERO_BY_ID[c.win.who]?.name ?? c.win.who, text: c.win.text },
    lose: c.lose && { who: HERO_BY_ID[c.lose.who]?.name ?? c.lose.who, text: c.lose.text },
    scene: c.scene && { img: c.scene.img, text: c.scene.text },
    reward: c.reward,
  })),
}));
`,
);
await build({
    entryPoints: [path.join(OUT, '_entree.ts')],
    bundle: true,
    platform: 'node',
    format: 'esm',
    outfile: TMP,
    logLevel: 'error',
    loader: { '.png': 'empty', '.webp': 'empty', '.css': 'empty' },
});
// quelques modules du jeu touchent au navigateur dès leur chargement : bouchons sans effet
const store = new Map();
Object.assign(globalThis, {
    addEventListener: () => {},
    removeEventListener: () => {},
    localStorage: {
        getItem: (k) => store.get(k) ?? null,
        setItem: (k, v) => store.set(k, String(v)),
        removeItem: (k) => store.delete(k),
        key: () => null,
        length: 0,
    },
});
const { data } = await import(pathToFileURL(path.resolve(TMP)).href);
rmSync(TMP);
rmSync(path.join(OUT, '_entree.ts'));

// 2. les illustrations, réduites (art/web/<clé>.webp)
const imgs = new Set();
for (const s of data) {
    for (const l of [...s.intro, ...s.epilogue]) imgs.add(l.img);
    s.chapters.forEach((c, i) => {
        imgs.add(`hist_${s.faction}_ch${i + 1}`);
        imgs.add(`hist_${s.faction}_scene${i + 1}`);
        if (c.scene) imgs.add(c.scene.img);
    });
    imgs.add(`couv_hist_${s.faction}`);
}
const have = new Set();
for (const k of imgs) {
    const src = `art/web/${k}.webp`;
    if (!k || !existsSync(src)) continue;
    await sharp(src)
        .resize({ width: 720, withoutEnlargement: true })
        .webp({ quality: 72 })
        .toFile(path.join(OUT, 'img', `${k}.webp`));
    have.add(k);
}

// 3. la page
const esc = (s) =>
    String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
const pic = (k, alt = '') => (have.has(k) ? `<img src="img/${esc(k)}.webp" alt="${esc(alt)}" loading="lazy">` : '');
const said = (l, cls = '') => `<p class="say ${cls}"><b>${esc(l.who)}</b>${esc(l.text)}</p>`;
const rewardText = (r) =>
    r?.title ? 'carte légendaire et titre' : r?.pack ? 'un pack' : r?.gems ? `${r.gems} gemmes` : '';

const story = (s) => `
<article class="story" id="${esc(s.faction)}" hidden>
  <header class="cover">${pic(`couv_hist_${s.faction}`, s.title)}<div><p class="eyebrow">${esc(s.factionName)}</p><h2>${esc(s.title)}</h2><p class="pitch">${esc(s.pitch)}</p>
  <p class="meta">Récompense finale : <b>${esc(s.card)}</b> et le titre <b>« ${esc(s.titleReward)} »</b></p></div></header>
  <section><h3>Prologue</h3>${s.intro.map((l) => `<div class="narr">${pic(l.img)}<p>${esc(l.text)}</p></div>`).join('')}</section>
  ${s.chapters
      .map(
          (c, i) => `
  <section class="chap">
    <h3><span>Chapitre ${i + 1}${c.heart !== undefined ? ' · boss final' : ''}</span>${esc(c.title)}</h3>
    <p class="foe">Adversaire : <b>${esc(c.foe)}</b>${c.foeTitle ? `, ${esc(c.foeTitle)}` : ''}${c.heart !== undefined ? ` · Cœur ${c.heart}${c.mana ? ` · Lueur max +${c.mana}` : ''}` : ''} · récompense : ${esc(rewardText(c.reward))}</p>
    <p class="pitch">${esc(c.pitch)}</p>
    ${have.has(`hist_${s.faction}_ch${i + 1}`) ? pic(`hist_${s.faction}_ch${i + 1}`) : pic(`hist_${s.faction}_scene${i + 1}`)}
    <h4>Le récit</h4><p>${esc(c.tale)}</p>
    <h4>Avant le combat</h4>${c.before.map((l) => said(l)).join('')}
    <div class="ends">${c.win ? `<div><h4>Si tu gagnes</h4>${said(c.win, 'win')}</div>` : ''}${c.lose ? `<div><h4>Si tu perds</h4>${said(c.lose, 'lose')}</div>` : ''}</div>
    ${c.scene ? `<h4>Après la victoire</h4><div class="narr">${pic(c.scene.img)}<p>${esc(c.scene.text)}</p></div>` : ''}
  </section>`,
      )
      .join('')}
  <section><h3>Épilogue</h3>${s.epilogue.map((l, i) => `<div class="narr">${i === 0 || l.img !== s.epilogue[0].img ? pic(l.img) : ''}<p>${esc(l.text)}</p></div>`).join('')}</section>
</article>`;

const html = `<title>Histoires de Crépuscule</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;800&family=Literata:ital,wght@0,400;0,600;1,400&family=Nunito:wght@600;800&display=swap">
<style>
/* Mise en page : une colonne de lecture (~65 caractères), sélecteur d'histoire collé en haut. Thème unique : parchemin. */
:root { --bg:#efe3c6; --paper:#f7eedb; --ink:#2b1d12; --ink2:#6b5134; --gold:#9a6a1c; --red:#8c2a1a; --line:#d6c39c; --green:#2f6b34;
  --display:"Cinzel",Georgia,serif; --read:"Literata",Georgia,serif; --ui:"Nunito",system-ui,sans-serif; color-scheme: light; }
body { background: var(--bg); color: var(--ink); font: 17px/1.65 var(--read); }
body::before { content:""; position:fixed; inset:0 0 auto; height:env(safe-area-inset-top,0px); z-index:10; background:var(--ink); }
.top { position: sticky; top: env(safe-area-inset-top,0px); z-index: 5; background: var(--ink); color: var(--paper); padding-block: 10px; padding-left: max(16px, env(safe-area-inset-left,0px)); padding-right: max(16px, env(safe-area-inset-right,0px)); }
.top-in { max-width: 760px; margin: 0 auto; display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.top h1 { font: 800 16px var(--display); margin: 0 12px 0 0; color: #e8c27a; }
.tabs { display: flex; flex-wrap: wrap; gap: 6px; }
.tab { font: 800 13px var(--ui); border: 1px solid #6b5134; background: transparent; color: var(--paper); border-radius: 999px; padding: 5px 12px; cursor: pointer; }
.tab[aria-pressed="true"] { background: #e8c27a; color: var(--ink); border-color: #e8c27a; }
.tab:focus-visible { outline: 2px solid #e8c27a; outline-offset: 2px; }
main { max-width: 760px; margin: 0 auto; padding-block: 24px 80px; padding-left: max(16px, env(safe-area-inset-left,0px)); padding-right: max(16px, env(safe-area-inset-right,0px)); }
.cover { display: grid; gap: 16px; margin-bottom: 28px; }
.cover img { border-radius: 10px; border: 3px solid var(--gold); }
.eyebrow { font: 800 12px var(--ui); letter-spacing: .12em; text-transform: uppercase; color: var(--gold); margin: 0; }
h2 { font: 800 clamp(28px, 6vw, 40px)/1.15 var(--display); margin: 4px 0 8px; text-wrap: balance; }
h3 { font: 600 24px/1.25 var(--display); color: var(--red); margin: 0 0 12px; display: grid; gap: 2px; text-wrap: balance; }
h3 span { font: 800 12px var(--ui); letter-spacing: .1em; text-transform: uppercase; color: var(--ink2); }
h4 { font: 800 12px var(--ui); letter-spacing: .1em; text-transform: uppercase; color: var(--ink2); margin: 18px 0 6px; }
section { background: var(--paper); border: 1px solid var(--line); border-radius: 12px; padding: 20px clamp(16px, 4vw, 28px); margin-bottom: 18px; }
section p { margin: 0 0 10px; }
section img { width: 100%; border-radius: 8px; margin: 4px 0 10px; display: block; }
.pitch { font-style: italic; color: var(--ink2); }
.meta, .foe { font: 600 14px/1.5 var(--ui); color: var(--ink2); }
.narr { margin-bottom: 14px; }
.say { padding-left: 12px; border-left: 3px solid var(--line); }
.say b { display: block; font: 800 13px var(--ui); color: var(--gold); }
.say.win { border-color: var(--green); } .say.lose { border-color: var(--red); }
.ends { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 0 18px; }
.ends > div { min-width: 0; }
</style>
<div class="top"><div class="top-in"><h1>Histoires</h1><div class="tabs" role="group" aria-label="Choisir l’histoire">
${data.map((s) => `<button class="tab" data-f="${esc(s.faction)}" aria-pressed="false">${esc(s.factionName)}</button>`).join('')}
</div></div></div>
<main>${data.map(story).join('')}</main>
<script>
const tabs = [...document.querySelectorAll('.tab')];
function show(f) {
  if (!document.getElementById(f)) f = tabs[0].dataset.f;
  for (const a of document.querySelectorAll('.story')) a.hidden = a.id !== f;
  for (const t of tabs) t.setAttribute('aria-pressed', String(t.dataset.f === f));
  scrollTo(0, 0);
}
tabs.forEach((t) => t.onclick = () => { location.hash = t.dataset.f; show(t.dataset.f); });
addEventListener('hashchange', () => show(location.hash.slice(1)));
show(location.hash.slice(1) || ${JSON.stringify(data.at(-1)?.faction ?? '')});
</script>
`;
writeFileSync(path.join(OUT, 'index.html'), html);
writeFileSync(path.join('art/planches', 'histoires-data.json'), JSON.stringify(data)); // pour les vérifications d'images
console.log(
    `${OUT}/index.html : ${data.length} histoires (${data.map((s) => s.faction).join(', ')}), ${have.size} illustrations`,
);
