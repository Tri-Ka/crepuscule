# Illustrations des histoires Fées, Sauriens et Dragons

## Fées — produites

- Couverture entière `couv_hist_fees` et `couv_hist_fees_vignette` ; source et manifeste 1×1 : `art/planches/couv-hist-fees.{png,json}`, prompt `art/prompts/couv-hist-fees.txt`. La vignette provient de la couverture entière.
- Prologue : `hist_fees_intro1`, `hist_fees_intro2`, `hist_fees_intro3`.
- Scènes d'ouverture des combats : `hist_fees_ch1`, `hist_fees_ch2`, `hist_fees_ch3`, `hist_fees_ch4`, `hist_fees_ch5`.
- Après-victoires : `hist_fees_scene1`, `hist_fees_scene2`, `hist_fees_scene3`, `hist_fees_scene4` ; épilogue : `hist_fees_epilogue`.
- Lieux : `hist_fees_lieu1`, `hist_fees_lieu2`, `hist_fees_lieu3`.
- Trophées : `tr_hist_fees_1`, `tr_hist_fees_2`, `tr_hist_fees_3`, `tr_hist_fees_4`, `tr_hist_fees_5`, `tr_hist_fees_reserve`.
- Portraits et avatars : `heros_fe_brume`, `avatar_fe_brume`, `heros_sq_fossoyeur`, `avatar_sq_fossoyeur`.
- Carte pleine image : `fe_couronne_mortelle`, source `art/planches/fullart-histoire-fees.{png,json}`, prompt `art/prompts/fullart-histoire-fees.txt`.

Sources et manifests des planches : `art/planches/histoire-fees-elements`, `histoire-fees-lieux`, `histoire-fees-narration`, `histoire-fees-chapitres`, `histoire-fees-reprises` et `histoire-fees-trophees` (extensions `.png` et `.json`). Descriptions dans `art/prompts/histoire-fees-planches.txt`. Sorties PNG dans `art/decor`, `art/heros`, `art/fees` et sorties WebP dans `art/web`. Les découpes ont été examinées visuellement ; trois cases ont été reprises pour corriger la confrontation et éviter des marques ressemblant à de l'écriture. La compilation locale a réussi et les 29 fichiers attendus sont présents dans `art/web` et `dist/art`.

`story-format.ts` affecte les trois paragraphes d'épilogue à la même clé `hist_fees_epilogue` : une seule illustration est utilisée. `Boot.ts` et `Campaign.ts` demandent aussi les clés `epilogue2` et `epilogue3` de façon générique, mais le récit Fées ne les référence pas.

## Sauriens — produites

- Couverture entière `couv_hist_sauriens` et vignette `couv_hist_sauriens_vignette` : `art/planches/couv-hist-sauriens.{png,json}`, prompt `art/prompts/couv-hist-sauriens.txt`.
- Prologue : `hist_sauriens_intro1`, `hist_sauriens_intro2`, `hist_sauriens_intro3`.
- Ouvertures des combats : `hist_sauriens_ch1`, `hist_sauriens_ch2`, `hist_sauriens_ch3`, `hist_sauriens_ch4`, `hist_sauriens_ch5`.
- Après-victoires : `hist_sauriens_scene1`, `hist_sauriens_scene2`, `hist_sauriens_scene3`, `hist_sauriens_scene4` ; épilogue : `hist_sauriens_epilogue`.
- Lieux : `hist_sauriens_lieu1`, `hist_sauriens_lieu2`, `hist_sauriens_lieu3`.
- Trophées : `tr_hist_sauriens_1`, `tr_hist_sauriens_2`, `tr_hist_sauriens_3`, `tr_hist_sauriens_4`, `tr_hist_sauriens_5`, `tr_hist_sauriens_reserve`.
- Portraits et avatars : `heros_sa_tlaxi`, `avatar_sa_tlaxi`, `heros_sa_tzalok`, `avatar_sa_tzalok`.
- Cartes : `sa_coeur_tzalok`, `sa_colere_tzalok`, sources `art/planches/fullart-histoire-sauriens-{coeur,colere}.{png,json}`, prompt `art/prompts/fullart-histoire-sauriens.txt`.

Sources et manifestes : `art/planches/histoire-sauriens-narration`, `histoire-sauriens-reprises`, `histoire-sauriens-lieux`, `histoire-sauriens-chapitres`, `histoire-sauriens-combats-reprises`, `histoire-sauriens-grok`, `histoire-sauriens-trophees` et `histoire-sauriens-trophees-reprises` (extensions `.png` et `.json`). Portraits : `art/planches/heros-hist-sauriens-{tlaxi,tzalok}.{png,json}`. Descriptions des planches : `art/prompts/histoire-sauriens-planches.txt`.

Les trois paragraphes d'épilogue utilisent la même clé `hist_sauriens_epilogue`. Les cases écartées lors des reprises restent dans les planches sources mais ne figurent pas dans les manifestes.

## Dragons — produites

- Couverture entière `couv_hist_dragons` et vignette `couv_hist_dragons_vignette` : `art/planches/couv-hist-dragons.{png,json}`, prompt `art/prompts/couv-hist-dragons.txt`.
- Prologue : `hist_dragons_intro1`, `hist_dragons_intro2`, `hist_dragons_intro3`.
- Ouvertures des combats : `hist_dragons_ch1`, `hist_dragons_ch2`, `hist_dragons_ch3`, `hist_dragons_ch4`, `hist_dragons_ch5`.
- Après-victoires : `hist_dragons_scene1`, `hist_dragons_scene2`, `hist_dragons_scene3`, `hist_dragons_scene4` ; épilogue : `hist_dragons_epilogue`.
- Lieux : `hist_dragons_lieu1`, `hist_dragons_lieu2`, `hist_dragons_lieu3`.
- Trophées : `tr_hist_dragons_1`, `tr_hist_dragons_2`, `tr_hist_dragons_3`, `tr_hist_dragons_4`, `tr_hist_dragons_5`, `tr_hist_dragons_reserve`.
- Portrait et avatar : `heros_dr_braise`, `avatar_dr_braise`, source `art/planches/heros-hist-dragons-braise.{png,json}`.
- Cartes : `dr_premiere_eclosion`, `na_forge_eternelle`, sources `art/planches/fullart-histoire-dragons-{eclosion,forge}.{png,json}`, prompt `art/prompts/fullart-histoire-dragons.txt`.

Sources et manifestes : `art/planches/histoire-dragons-narration`, `histoire-dragons-lieux`, `histoire-dragons-gruk`, `histoire-dragons-scene1`, `histoire-dragons-ch1` à `histoire-dragons-ch5` et `histoire-dragons-trophees` (extensions `.png` et `.json`). Descriptions : `art/prompts/histoire-dragons-planches.txt`. Les cases écartées restent dans les planches mais sont exclues des manifestes. Le code `story-format.ts` affecte les trois paragraphes d'épilogue à la même clé ; une seule illustration est utilisée.
