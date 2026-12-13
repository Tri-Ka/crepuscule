# Audit des doublons — 12/12/2026

Règle : un élément qui revient à l'écran = **une seule fonction partagée**, appelée partout.
Classement par impact (bug visible déjà constaté ou probable → simple ménage).

## ✅ Fait

### Avatar rond des héros — `heroAvatar()` (src/game/avatar.ts)
Chaque écran choisissait sa texture (`avatar_x` sinon `heros_x`) à sa façon. Seule la carte de campagne
découpait en cercle les portraits carrés → Chamane des cendres carrée en bataille et en dialogue.
Remplacé dans : dialogue.ts, play/hud.ts, Campaign.ts (5 endroits, dont l'ancien `medallion`/`roundTexture`),
Challenges.ts. Côté HTML (choix de l'adversaire) : `hasRoundAvatar()` (heroes.ts) + classe `.avatar-carre`,
à la place d'une chaîne de 5 `onerror` codés en dur.

## ✅ Fait aussi (même jour) — fonctions et classes communes à utiliser

| Élément | Règle commune | Où |
|---|---|---|
| Ruban de nom | `ribbon()`, `ribbonTitle()` | ui.ts |
| Survol qui grossit | `hoverScale(obj, { k: HOVER.tile / HOVER.icon })` | ui.ts |
| Pastille de compteur | `countBadge()` | ui.ts |
| Texte courant | `...BODY_STYLE` | ui.ts |
| Image ou repli | `texOr()` | ui.ts |
| Fenêtres HTML | `.cm` (cadre + ruban), `.cadre`, `.forge` (boutons d'or / `.alt` fer, champs d'ardoise), `.rangee`, `.nu` | ui-dom.ts |
| Images des héros | `heroArtKeys()`, `heroArtFile()`, `hasRoundAvatar()` | heroes.ts |

Changements visibles voulus : boutons de l'invitation en duel et onglets du Classement passés en boutons forgés,
champs du Profil en ardoise ; survols ramenés à deux tailles. CSS mort supprimé (ancienne liste d'amis HTML, animations
recopiées jamais utilisées), cas particuliers de chargement des héros (Boot, Campaign) remplacés par la table de heroes.ts.

## (historique) Constat initial


1. **Fenêtres HTML recopiées** — `ui-dom.ts` a la fenêtre commune `.cm` (cadre de bois, ardoise, bandeau,
   animation `cm-pop`), mais `online.ts` (`jouer-pop`), `opponent.ts` (`adv-pop`) et `decks-ui.ts`
   (`decks-pop`) en ont chacune leur copie CSS complète ; `friends.ts`, `account.ts`, `profile.ts` recopient
   aussi des `border-image` de boutons et rangées. → Toutes sur `.cm` + classes de boutons/rangées partagées
   dans ui-dom.ts. Changer le cadre une fois doit le changer partout.

2. **Ruban de nom (`ruban_nom`) recopié 4 fois** — `ribbonTitle()` (ui.ts) existe, mais le même nineslice
   (calcul `k`, bouts à 30 %) est refait dans play/hud.ts (fiche du pouvoir), play/day-night.ts (titre
   d'événement) et Campaign.ts (`stepRibbon`). → Un seul `ribbon()` dans ui.ts avec options (largeur fixe /
   ajustée au texte, couleur), utilisé par les quatre.

3. **Images de secours des héros en double** — `heroes.ts` (`AVATAR_FILES`, `HERO_ART_FILES`) dit quel
   fichier sert pour quel héros, mais Boot.ts a en plus des `loaderror` codés en dur (paladin → aube,
   chamane → zog, varn ↔ brandon) et des `load.image('avatar_x', 'heros_x.webp')` à la main pour 5 héros.
   → Une seule table dans heroes.ts (fichier + secours), lue par Boot.

## 🟠 À faire — comportements qui divergent

4. **Survol qui grossit** — ~15 copies de `on('pointerover', tweens scale…)` / `pointerout` avec des
   valeurs différentes (1.02, 1.03, 1.05, 1.06, 1.08, 1.12 ; 90 ou 100 ms) : Modes, Challenges, Campaign ×3,
   emotes ×3, piles, hud ×2, ui.ts. → `hoverScale(obj, k = 1.05, target = obj)` dans ui.ts.

5. **Pastilles de notification** (rond rouge cerclé) — Menu.ts ×2, account-bar.ts, friends-win.ts, Deck.ts :
   tailles, rouges et contours différents. → `badgeDot(scene, x, y, size, count?)`.

6. **Style de texte « corps 800 »** — 36 `{ fontFamily: FONT_BODY, fontStyle: '800', … }` écrits à la main
   (emotes, Heroes, Profile, dialogue, card, book…). `text()` de ui.ts ne couvre que FONT. → `bodyText()`
   (ou option de `text()`) pour que la police du corps change en un seul endroit.

## 🟢 Ménage

7. **Texture ou repli** — 28 `textures.exists(a) ? a : b` (trophées, emblèmes, packs, icônes…).
   → `tex(scene, key, fallback)` dans ui.ts ; repli par défaut cohérent (`tr_cache`, `spark`…).
8. Ancien héros de secours dans l'admin (admin/views/heroes.ts) à relire avec la même table que le point 3.

## Méthode suivie
Recherches ciblées (grep) sur src/game : choix de textures, nineslice, CSS de fenêtres, survols,
cercles cerclés, styles de texte. Pas un audit exhaustif ligne à ligne : d'autres doublons plus subtils
(mises en page paysage/portrait recopiées, logique de liste défilante) restent possibles.
