import json
d = json.load(open('art/prompts/heros-scenes/textes.json'))
PRE = open('art/prompts/dragons-epilogue.txt').read().split('\n\n')[1]
C2 = ('fe_', 'sa_', 'pi_', 'dr_')
for h, v in d.items():
    c2 = h.startswith(C2)
    sort = ("un ÉCLAT DE MIROIR pendu à son cou par un cordon, qui jette un reflet d’argent dans ses yeux" if c2
            else "un fin FIL VIOLET lumineux noué à son poignet, qui monte jusqu’au ciel, et une lueur violette dans les yeux")
    casse = ("l’éclat de miroir à son cou se fend en étoile et son reflet doré s’éteint" if c2
             else "le fil violet à son poignet se rompt et retombe en étincelles")
    old = [f"art/planches/old/heros-scenes/{k}.png" for k in (f"scene_{h}", f"eveil_{h}", f"chap_{h}_1", f"chap_{h}_2")]
    refs = [f"art/heros/heros_{h}.png"] + old
    p = f"""Génère UNE SEULE image avec ton outil de génération d'images, au format PAYSAGE 3:2 (1536 × 1024 px), et enregistre-la exactement à art/planches/heros-{h}.png. Ne crée ni ne modifie aucun autre fichier.

{PRE}

Planche de 4 illustrations d'histoire pour le héros {v['name']} ({v['title']}) du jeu de cartes original « Crépuscule ». L'image est une GRILLE 2 × 2 de quatre cases EXACTEMENT égales (768 × 512 px chacune, format 3:2), séparées par un fin trait noir droit, sans marge, sans texte ni numéro. Chaque case est une scène complète et indépendante, cadrée pour son propre format.

Références : {refs[0]} (portrait officiel : visage, tenue, couleurs, à respecter fidèlement), puis les ANCIENNES versions des quatre cases ({', '.join(refs[1:])}) : reprends leurs décors et leurs idées visuelles quand elles collent au texte, mais REFAIS les émotions et la mise en scène dans le ton grave ci-dessus (les anciennes étaient trop joyeuses).

Contexte : {v['name']} est envoûté(e) par {sort}. Il/elle combat le joueur sans le savoir ; sa folie fait souffrir son peuple. Une fois vaincu(e) en duel, {casse} et il/elle découvre le mal qu'il/elle a fait.

Case 1 (en haut à gauche) — AVANT LE DUEL. Texte : « {v['ctx']} »
Montre exactement cette situation. {v['name']} est possédé(e) : regard fixe, obsédé, hostile ; aucun rire, aucun clin d'œil, aucun air mignon. Les autres personnages éventuels ont peur ou souffrent.

Case 2 (en haut à droite) — LE RÉVEIL, juste après sa défaite : {casse}. {v['name']} tombe à genoux ou chancelle, hagard(e), puis comprend : honte, effroi, chagrin (« Combien sont morts par ma faute ? »). Gros plan ou plan moyen sur son visage. Personne ne sourit.

Case 3 (en bas à gauche) — CHAPITRE, page 1. Texte : « {v['chap'][0]} »
Case 4 (en bas à droite) — CHAPITRE, page 2. Texte : « {v['chap'][1]} »
Illustre fidèlement chaque texte, détail par détail ; les émotions suivent le texte (soulagement grave, deuil, inquiétude, mystère), jamais de fête.

Dans les quatre cases, {v['name']} garde exactement le même visage, la même tenue et les mêmes couleurs que sur le portrait. Échelle cohérente entre personnages. Aucune femme naine (tous les nains sont des hommes barbus). Au plus UN petit gag visuel discret sur toute la planche, et seulement s'il vient naturellement ; sinon aucun.

Style : cartoon comique de jeu mobile, contours sombres épais, couleurs vives (le comique est dans le trait, pas dans la situation). Aucun texte dans l'image. À la fin, indique le chemin écrit et ses dimensions."""
    open(f'art/prompts/heros-scenes/{h}.txt', 'w').write(p)
    json.dump({"cols": 2, "rows": 2, "dir": "decor", "square": False, "inset": 0, "webSize": 640,
               "cards": [f"scene_{h}", f"eveil_{h}", f"chap_{h}_1", f"chap_{h}_2"]}, open(f'art/planches/heros-{h}.json', 'w'))
print(len(d))
