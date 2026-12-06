// Campagne 2 « Les Éclats » : génère les prompts (art/prompts/camp2-*.txt) et les manifestes (art/planches/camp2-*.json)
// des planches d'illustrations, dans le style « riche » des planches histoire-0N / chapitres-0N de la campagne 1.
// Usage (depuis jeu-cartes/) : node art/prompts/campagne2.mjs   puis   node art/prompts/run-prompts.mjs camp2-hist-01 …
// Ne modifie aucun fichier existant d'une autre planche : refuse d'écrire si art/planches/<nom>.png existe déjà.
import fs from 'node:fs';

// [id, héros présents (portraits de référence), description]
const S = [
  // ——— Introduction, révélation, épilogue
  ['histoire_chute', [], 'Au sommet d’une tour d’obsidienne, un immense disque d’éclipse se brise comme un miroir en mille éclats scintillants qui s’envolent dans un ciel violet et ambre ; le soleil, au ras de l’horizon, reprend un peu de couleur.'],
  ['histoire_eclats', [], 'Une pluie d’éclats de miroir étincelants qui tombent comme des étoiles filantes, très loin, au-dessus d’une carte du monde déroulée dont les bords s’effilochent ; au-delà, quatre terres inconnues s’illuminent : une clairière rose, un marais vert, un archipel bleu, une montagne rouge.'],
  ['histoire_peuples', [], 'Quatre petites scènes réunies en une : une fée ravie qui admire son reflet dans un éclat accroché à une fleur, un lézard saurien dans le marais qui fixe un éclat planté dans la vase, un pirate sur une plage qui déterre un éclat du sable, un petit kobold qui tire un éclat d’un tas d’or sur le flanc d’un volcan.'],
  ['histoire_regard', [], 'Gros plan sur un éclat de miroir accroché au cou d’un héros par un cordon ; dans l’éclat, un reflet doré montre ce qu’il désire (un trésor, une couronne, des applaudissements) ; les yeux du héros, très écarquillés, brillent d’un reflet argenté et avide.'],
  ['histoire_voyage', [], 'Un voyageur vu de dos devant une vieille borne-frontière couverte de lierre, au bord de la carte connue ; au-delà, un sentier mène vers quatre lueurs lointaines (rose, verte, bleue, rouge) sous un ciel violet ; très loin, une silhouette faite de miroir brisé, minuscule, observe.'],
  ['histoire_secret', [], 'Après un duel gagné : un éclat de miroir qui se fend en étoile au cou d’un héros, le reflet doré à l’intérieur qui s’éteint ; le héros baisse les yeux, soudain très doux ; des étincelles argentées retombent en pluie.'],
  ['histoire_reflet', [], 'Une immense salle de miroirs brisés ; au centre, dans un grand cadre vide, une silhouette entièrement faite de verre brisé se redresse, cape de miroir, couronne de pointes, bras levés, sans visage net, des centaines d’éclats flottent autour d’elle et reflètent les quatre royaumes (rose, vert, bleu, rouge).'],
  ['histoire_salle', [], 'La même salle vue de loin : un grand cadre doré vide sur un piédestal, douze éclats lumineux qui flottent en cercle devant lui, une silhouette de verre brisé à peine visible dans le cadre ; au premier plan, des marches menant au cadre, vues de dos.'],
  ['histoire_verite', [], 'Douze éclats de miroir qui se rejoignent en l’air en un grand miroir ovale parfait et lisse, doré, qui rayonne d’une lumière blanche et chaude ; dans le miroir, des héros qui se regardent tels qu’ils sont, souriants, entourés de leurs amis.'],
  ['histoire_banquet', [], 'Un grand banquet en plein air au lever du soleil, dix peuples attablés ensemble : humains, orcs, squelettes, elfes, nains, démons, fées, sauriens, pirates, petits dragons et kobolds, chopes levées ; une fée vole une cuillère à un pirate, un dragonnet souffle sur les bougies, un gobelin allume un feu d’artifice un peu trop gros.'],
  ['histoire_gloire', [], 'Une silhouette héroïque vue de dos au sommet d’une colline, qui lève un grand miroir doré réparé reflétant un soleil levant ; autour d’elle, dix drapeaux de dix peuples flottent au vent, une couronne de laurier dorée flotte au-dessus, cape au vent.'],
  // ——— Fées
  ['royaume_fees', [], 'Le royaume des Fées sous un ciel violet : une clairière aux champignons géants et aux lanternes-fleurs, de petites fées qui se regardent dans des éclats de verre posés partout, l’air jalouses ; un éclat scintille au sommet d’un champignon.'],
  ['royaume_fees_2', ['fe_morgane', 'fe_titania', 'fe_pic'], 'Trois scènes réunies : Morgane qui lance un mauvais œil à une fée plus jolie qu’elle, la reine Titania qui saupoudre des fées endormies d’une poudre argentée, Pic qui cache des éclats dans ses manches et dans son chapeau.'],
  ['royaume_fees_3', [], 'Des fées qui se regardent avec envie dans de petits éclats de miroir, chacune dans sa bulle de rêve ; au premier plan, un reflet d’argent qui passe dans leurs yeux ; un papillon s’enfuit.'],
  ['scene_fe_morgane', ['fe_morgane'], 'Morgane devant un grand champignon-coiffeuse, un éclat de miroir accroché au cou, dans lequel elle se voit couronnée plus belle fée du monde ; les autres fées, derrière elle, se cachent le visage.'],
  ['eveil_fe_morgane', ['fe_morgane'], 'Morgane qui cligne des yeux, assise par terre, son éclat fendu en étoile ; un reflet doré s’éteint dans le verre ; les fées autour d’elle la regardent, bouche bée.'],
  ['indice_fe_morgane', [], 'Gros plan : un éclat de miroir fendu au creux d’une petite main de fée ; son revers est brut et tranchant, taillé dans un miroir immense dont on devine l’arête.'],
  ['chap_fe_morgane_1', ['fe_morgane'], 'Dans la clairière aux champignons, les fées rangent leurs miroirs de poche ; Morgane fait un compliment à une voisine, des pâquerettes s’évanouissent de surprise.'],
  ['chap_fe_morgane_2', ['fe_morgane'], 'Morgane tient l’éclat fendu au creux de sa main avec un sourire apaisé, assise sur un champignon au crépuscule, une luciole posée sur l’épaule.'],
  ['scene_fe_titania', ['fe_titania'], 'La reine Titania sur un trône de pétales, un éclat de miroir au front qui lui montre un royaume entier endormi et parfait ; des fées ronflent partout, en pyjama, sur des feuilles ; la reine sourit, les yeux brillants d’argent.'],
  ['eveil_fe_titania', ['fe_titania'], 'Titania qui s’étire et ouvre grand les yeux sur son trône de pétales ; l’éclat à son front se fend en étoile ; autour d’elle, des fées commencent à bâiller.'],
  ['indice_fe_titania', ['fe_titania'], 'Titania tremblante qui tient son éclat fendu à l’oreille, comme pour écouter ; dans le verre, une silhouette sans bouche, faite de reflets, murmure.'],
  ['chap_fe_titania_1', ['fe_titania'], 'Dans un palais-fleur, les fées se réveillent une à une, se frottent les yeux, s’étirent ; Titania les compte sur ses doigts, soulagée ; une seule fée dort encore sur une feuille.'],
  ['chap_fe_titania_2', ['fe_titania'], 'Titania tend une petite fiole de poudre de rêve brillante au spectateur, avec un clin d’œil, devant son palais-fleur au crépuscule.'],
  ['scene_fe_pic', ['fe_pic'], 'Pic le lutin sur une petite scène de théâtre, un éclat dans son chapeau et d’autres dans ses manches ; dans chaque éclat, un public immense l’applaudit ; la vraie salle est vide, deux fées endormies au premier rang.'],
  ['eveil_fe_pic', ['fe_pic'], 'Pic qui ouvre son chapeau, surpris : un éclat fendu en étoile en tombe ; son éclat d’argent s’éteint dans ses yeux ; il rit de lui-même.'],
  ['indice_fe_pic', ['fe_pic'], 'Pic qui dépose sur une table plusieurs éclats de miroir côte à côte : leurs arêtes s’emboîtent comme un puzzle ; il montre du doigt la forme qu’ils dessinent.'],
  ['chap_fe_pic_1', ['fe_pic'], 'Sur scène, Pic s’incline et rend des éclats volés à leurs propriétaires ; le public de dix fées en pyjama applaudit sincèrement ; Pic essuie une larme.'],
  ['chap_fe_pic_2', [], 'En coulisses, l’éclat caché dans le chapeau de Pic a fondu en une flaque d’argent qui coule le long du sol vers l’horizon, comme appelée par quelqu’un.'],
  ['libre_fees', [], 'Le royaume des Fées libéré : fées qui dansent autour des champignons-lanternes, miroirs rangés, Pic qui jongle, Titania qui rit ; au loin, au-dessus d’autres terres, quelques éclats scintillent encore.'],
  // ——— Sauriens
  ['royaume_sauriens', [], 'Le marais des Sauriens fumant de chaleur sous un ciel violet : huttes sur pilotis, ponts de racines, lézards qui se regardent dans des éclats plantés dans la vase, l’air méfiants ; un éclat brille au sommet d’un rocher.'],
  ['royaume_sauriens_2', ['sa_sssak', 'sa_vieille_ecaille', 'sa_ixa'], 'Trois scènes réunies : le chasseur Sssak qui vise une proie invisible dans les roseaux, Vieille Écaille assise sur un rocher chaud qui repousse d’un geste les petits sauriens, Ixa qui refuse de muer et se tient très droite dans sa peau craquelée.'],
  ['royaume_sauriens_3', [], 'Des sauriens dans la vase, chacun face à son reflet dans un éclat de miroir, et chaque reflet qui les regarde en retour d’un air un peu trop vivant ; des lucioles.'],
  ['scene_sa_sssak', ['sa_sssak'], 'Sssak accroupi dans les roseaux, sarbacane à la bouche, un éclat de miroir au cou ; dans l’éclat, une proie gigantesque ; ses fléchettes visent en fait son propre reflet dans l’eau.'],
  ['eveil_sa_sssak', ['sa_sssak'], 'Sssak qui baisse sa sarbacane, les yeux ronds ; l’éclat à son cou se fend en étoile et son reflet doré s’éteint.'],
  ['indice_sa_sssak', ['sa_sssak'], 'Sssak, à genoux dans la vase, suit des lignes brillantes que dessinent les reflets du marais : elles convergent toutes vers un même point lointain à l’horizon.'],
  ['chap_sa_sssak_1', ['sa_sssak'], 'Sssak range ses fléchettes et mange un poisson avec bonheur ; les petits sauriens reviennent dans les roseaux, intrigués.'],
  ['chap_sa_sssak_2', [], 'Dans la vase, des centaines de lignes lumineuses tracées par les reflets, qui s’étirent toutes au-delà de l’horizon vers une lueur lointaine.'],
  ['scene_sa_vieille_ecaille', ['sa_vieille_ecaille'], 'Vieille Écaille assise sur le plus beau rocher du marais, inondé d’un soleil trop vif créé par un éclat posé à ses pieds ; les petits sauriens grelottent à l’ombre, tout autour.'],
  ['eveil_sa_vieille_ecaille', ['sa_vieille_ecaille'], 'Vieille Écaille qui cligne des yeux, étonnée, sur son rocher ; l’éclat à ses pieds se fend en étoile et la lumière trop vive faiblit.'],
  ['indice_sa_vieille_ecaille', ['sa_vieille_ecaille'], 'Le rocher qui refroidit : des petites volutes de buée montent de l’éclat posé dessus ; Vieille Écaille, la main sur la pierre, comprend que l’éclat buvait la chaleur.'],
  ['chap_sa_vieille_ecaille_1', ['sa_vieille_ecaille'], 'Le rocher chaud ouvert à tous : petits sauriens entassés dessus en rang d’oignons, Vieille Écaille au milieu, les yeux fermés, enfin tranquille.'],
  ['chap_sa_vieille_ecaille_2', ['sa_vieille_ecaille'], 'Au bord du marais, le soleil se couche pour de bon ; Vieille Écaille sourit en regardant la nuit douce tomber, lucioles autour d’elle.'],
  ['scene_sa_ixa', ['sa_ixa'], 'Ixa très droite dans une peau craquelée et trop petite, face à un éclat de miroir où elle se voit parfaite et sans une rayure ; des morceaux de peau pendent, qu’elle fait semblant de ne pas remarquer.'],
  ['eveil_sa_ixa', ['sa_ixa'], 'Ixa en train de muer d’un coup, soulagée, sa peau tombant autour d’elle ; l’éclat par terre est fendu en étoile.'],
  ['indice_sa_ixa', ['sa_ixa'], 'Dans une vieille peau de mue transparente, un petit éclat de miroir collé ; Ixa le tient entre deux doigts et le regarde avec sérieux.'],
  ['chap_sa_ixa_1', ['sa_ixa'], 'Au milieu du village, une immense peau de mue transparente ; des enfants sauriens la portent comme un manteau de fantôme en riant.'],
  ['chap_sa_ixa_2', [], 'Dans la peau abandonnée, un cordon d’argent qui monte vers le ciel comme le fil d’un cerf-volant très lointain.'],
  ['libre_sauriens', [], 'Le marais libéré : sauriens qui se prélassent au soleil et dorment à la nuit tombante dans des hamacs, lampions doux ; au loin, quelques éclats scintillent encore au-dessus d’autres terres.'],
  // ——— Pirates
  ['royaume_pirates', [], 'L’archipel des Pirates sous un ciel violet : port de bois, navires amarrés, pirates qui se disputent près d’un éclat tombé dans la rade, mouettes qui s’enfuient.'],
  ['royaume_pirates_2', ['pi_barbe_grise', 'pi_anne', 'pi_borgne'], 'Trois scènes réunies : Barbe-Grise qui contemple un galion d’or imaginaire sur son vieux rafiot qui prend l’eau, Anne la Rouge assise sur un coffre débordant de pièces qu’elle compte seule, le Borgne un éclat dans son bandeau qui tire au canon sur tout ce qu’il voit.'],
  ['royaume_pirates_3', [], 'Les mouettes qui désertent le port en bloc, en volée désordonnée, pendant que des équipages se disputent sur les quais pour un bout de verre scintillant.'],
  ['scene_pi_barbe_grise', ['pi_barbe_grise'], 'Barbe-Grise à la barre d’un vieux rafiot qui prend l’eau, son éclat de miroir au cou dans lequel il voit un galion d’or et cent vaisseaux ; son équipage affamé écope derrière lui.'],
  ['eveil_pi_barbe_grise', ['pi_barbe_grise'], 'Barbe-Grise qui regarde le rafiot autour de lui, effaré, tricorne de travers ; l’éclat à son cou se fend en étoile.'],
  ['indice_pi_barbe_grise', ['pi_barbe_grise'], 'Barbe-Grise qui retourne un éclat de miroir : une carte marine y est gravée, avec une île en forme de cadre de miroir ; il suit le tracé du doigt.'],
  ['chap_pi_barbe_grise_1', ['pi_barbe_grise'], 'Barbe-Grise jette l’éclat par-dessus bord et regarde la mer, immense, belle et bleue ; son équipage rame vers le port en chantant.'],
  ['chap_pi_barbe_grise_2', [], 'Une carte marine dépliée sur une table de cabine, couverte de petites îles ; l’une d’elles est dessinée comme un cadre vide au milieu des flots ; chandelle et compas.'],
  ['scene_pi_anne', ['pi_anne'], 'Anne la Rouge assise sur une montagne de coffres et de pièces, un éclat de miroir devant elle qui lui montre une pile d’or sans fin ; seule dans une grotte, elle compte, sans un ami à qui parler.'],
  ['eveil_pi_anne', ['pi_anne'], 'Anne la Rouge qui regarde autour d’elle dans sa grotte au trésor, surprise de son silence ; l’éclat devant elle se fend en étoile.'],
  ['indice_pi_anne', ['pi_anne'], 'Un registre de pirate ouvert, douze lignes de noms et une note identique répétée en fin de ligne dans une écriture élégante (illisible, juste des arabesques) ; Anne le tient près d’une chandelle.'],
  ['chap_pi_anne_1', ['pi_anne'], 'Anne la Rouge rend le butin à des marchands et à des mouettes, en grommelant ; ses anciens amis pirates reviennent un à un.'],
  ['chap_pi_anne_2', ['pi_anne'], 'Anne la Rouge te tend son registre avec un air grave, devant un horizon marin où une île-cadre se devine.'],
  ['scene_pi_borgne', ['pi_borgne'], 'Le Borgne, un éclat de miroir coincé dans son bandeau, mèche à la main, qui tire au canon sur une mouette, un perroquet qui se plaint sur sa tête ; il a l’air ravi de voir de ses deux yeux.'],
  ['eveil_pi_borgne', ['pi_borgne'], 'Le Borgne qui retire l’éclat fendu de son bandeau, perplexe, le perroquet sur son épaule qui le regarde ; mèche éteinte.'],
  ['indice_pi_borgne', ['pi_borgne'], 'Le Borgne qui regarde à travers un éclat de miroir : derrière chaque reflet, une silhouette de verre brisé l’observe en silence ; il recule, la mèche tremblante.'],
  ['chap_pi_borgne_1', ['pi_borgne'], 'Le Borgne tire sur des bouteilles vides sur un rocher, et en rate neuf sur dix, ravi ; le perroquet applaudit des ailes.'],
  ['chap_pi_borgne_2', ['pi_borgne'], 'Au bord de la falaise, le Borgne pointe sa longue-vue vers l’horizon ; très loin, un éclat plus grand que les autres brille comme une étoile en plein jour.'],
  ['libre_pirates', [], 'L’archipel libéré : pirates qui trinquent sur le port, butin partagé en tas égaux, perroquets qui chantent, navires pavoisés ; au loin, quelques éclats scintillent encore au-dessus d’autres terres.'],
  // ——— Dragons
  ['royaume_dragons', [], 'La montagne des Dragons sous un ciel violet : volcan fumant, rivières de lave, nids de pierre et d’or, dragonneaux qui se bousculent près d’une cheminée où scintille un éclat de miroir.'],
  ['royaume_dragons_2', ['dr_cendrine', 'dr_gruk', 'dr_vorlag'], 'Trois scènes réunies : Cendrine qui berce un gros œuf fumant, Gruk le kobold roi qui empile des pièces d’or jusqu’au plafond, Vorlag le grand dragon rouge perché seul au sommet de la montagne, fier, la poitrine gonflée.'],
  ['royaume_dragons_3', [], 'Des dragons et des kobolds qui convoitent chacun quelque chose (œuf, or, sommet), des éclats de miroir scintillants dans leurs griffes ; au loin, dans le ciel, personne ne regarde la lueur d’argent qui palpite.'],
  ['scene_dr_cendrine', ['dr_cendrine'], 'Cendrine qui berce un gros œuf fumant dans une grotte chaude, un éclat de miroir à ses pieds qui lui montre un œuf en train d’éclore en un dragon aussi grand qu’une montagne ; son dragonnet sur l’épaule la regarde, inquiet.'],
  ['eveil_dr_cendrine', ['dr_cendrine'], 'Cendrine qui cligne des yeux, son œuf contre elle ; l’éclat à ses pieds est fendu en étoile ; l’œuf se met à craquer.'],
  ['indice_dr_cendrine', ['dr_cendrine'], 'Un petit dragon tout rose qui vient d’éclore et tousse un minuscule éclat de verre ; Cendrine le recueille dans la paume de sa main, surprise ; coquille brisée.'],
  ['chap_dr_cendrine_1', ['dr_cendrine'], 'Le petit dragon éternue une volute de fumée ; Cendrine rit aux éclats, pleure un peu, rit encore, entourée de coquilles.'],
  ['chap_dr_cendrine_2', ['dr_cendrine'], 'Cendrine accroche un éclat de verre au cou du dragonnet comme un petit pendentif, en souriant tendrement.'],
  ['scene_dr_gruk', ['dr_gruk'], 'Gruk le kobold roi sur un tas d’or qui monte jusqu’au plafond d’une caverne, un éclat de miroir devant lui qui lui montre une montagne d’or encore plus grande ; il fouille d’un air avide les poches d’un de ses sujets.'],
  ['eveil_dr_gruk', ['dr_gruk'], 'Gruk, couronne de travers, qui lâche une pièce d’or, surpris ; l’éclat devant lui se fend en étoile.'],
  ['indice_dr_gruk', ['dr_gruk'], 'Gruk qui consulte une longue liste griffonnée à côté de douze éclats de miroir alignés sur un coffre ; il a l’air sombre ; une ombre de verre brisé se dessine au fond de la caverne.'],
  ['chap_dr_gruk_1', ['dr_gruk'], 'Gruk ouvre ses coffres et distribue des pièces d’or à ses sujets kobolds stupéfaits ; il semble déjà hésiter à les reprendre.'],
  ['chap_dr_gruk_2', [], 'La porte ronde du trésor de Gruk, sur laquelle est accrochée une petite pancarte griffonnée (aucune lettre lisible, seulement des gribouillis) ; des kobolds font la queue poliment.'],
  ['scene_dr_vorlag', ['dr_vorlag'], 'Vorlag Cœur-de-braise perché seul au sommet de la montagne, un éclat de miroir devant lui dans lequel il se voit plus grand que le ciel ; derrière lui, de plus petits dragons s’enfuient, chassés.'],
  ['eveil_dr_vorlag', ['dr_vorlag'], 'Vorlag, tête baissée, qui regarde l’éclat fendu en étoile à ses pieds ; la braise de son cœur luit plus doucement.'],
  ['indice_dr_vorlag', ['dr_vorlag'], 'Vorlag, au sommet de sa montagne, qui regarde au loin vers l’horizon : une tour de verre brisé que personne n’a jamais vue brille faiblement, entourée d’éclats.'],
  ['chap_dr_vorlag_1', ['dr_vorlag'], 'Des dragons exilés qui reviennent au sommet l’un après l’autre, la queue basse ; Vorlag leur fait de la place sur son rocher, magnanime.'],
  ['chap_dr_vorlag_2', [], 'Au-delà de douze pics lointains, une lueur argentée qui palpite au sommet d’une tour de verre brisé que personne n’a jamais vue.'],
  ['libre_dragons', [], 'La montagne libérée : dragons, dragonneaux et kobolds qui partagent un grand festin autour d’un volcan paisible, œufs qui éclosent, or distribué ; au loin, quelques éclats scintillent encore.'],
];

const STYLE = `Style : cartoon comique de jeu mobile casual (gros contours sombres, formes rondes, couleurs vives), mais dans une ambiance plus sombre et mystérieuse de crépuscule : ciels violets et ambre, ombres longues, lueurs violettes. Scènes riches et détaillées, comme des vignettes de livre d’histoire. Fil rouge visuel : des ÉCLATS DE MIROIR (fragments de verre argenté aux arêtes vives, reflets froids bleu-argent) qui montrent aux héros ce qu’ils désirent, et un ennemi caché suggéré seulement par une SILHOUETTE FAITE DE MIROIR BRISÉ. Ne montre jamais de visage net pour cette silhouette.
Références de style à imiter (ouvre-les) : art/planches/histoire-02.png et art/planches/histoire-04.png (planches existantes de la même histoire : même rendu, même palette).`;

const head = (tag, n, rows) => `Génère UNE SEULE image avec ton outil de génération d'images : une planche d'illustrations narratives pour la 2e campagne « Les Éclats » du jeu de cartes original « Crépuscule » (fantasy, dix peuples). Enregistre-la exactement à art/planches/${tag}.png (PNG paysage, la plus grande résolution disponible). Ne crée ni ne modifie aucun autre fichier.

Mise en page (impératif) : grille stricte de 3 colonnes × ${rows} rangées, ${3 * rows} cases de même taille (chacune au format paysage 3:2), séparées par des bandes NOIR PUR (#000000) bien droites et d'épaisseur uniforme, avec la même bande noire sur le pourtour. Chaque case est une petite scène peinte qui remplit TOUTE sa case (décor jusqu'aux bords, pas de marge). Aucun texte, aucune lettre, aucun chiffre, aucune bulle.`;

const out = [];
const write = (name, txt, json) => {
  if (fs.existsSync(`art/planches/${name}.png`)) { console.log(`${name} : PNG déjà présent, non réécrit`); return; }
  fs.writeFileSync(`art/prompts/${name}.txt`, txt);
  if (json) fs.writeFileSync(`art/planches/${name}.json`, JSON.stringify(json) + '\n');
  out.push(name);
};

// 1) planches d'histoire : 3 colonnes, 9 images par planche
for (let i = 0, k = 1; i < S.length; i += 9, k++) {
  const items = S.slice(i, i + 9), rows = Math.ceil(items.length / 3), tag = `camp2-hist-${String(k).padStart(2, '0')}`;
  const heroes = [...new Set(items.flatMap(([, h]) => h))];
  write(tag, `${head(tag, items.length, rows)}

${STYLE}
${heroes.length ? `Apparence des héros (ouvre ces portraits et garde leurs traits, couleurs et costumes) : ${heroes.map((h) => `art/heros/heros_${h}.png`).join(', ')}.` : ''}

Contenu, de gauche à droite puis de haut en bas :
${items.map(([, , d], j) => `${j + 1}. ${d}`).join('\n')}

À la fin, indique le chemin écrit, ses dimensions et la taille du fichier.
`, { cols: 3, rows, dir: 'decor', square: false, inset: 0.012, trim: false, webSize: 640, cards: items.map(([id]) => id) });
}

// 2) cartes des royaumes (même gabarit que art/prompts/carte-humains.txt) : deux images par royaume
const MAPS = {
  fees: ['des Fées', 'forêt enchantée aux champignons géants, fleurs-lanternes, ruisseaux argentés et cascades, petits ponts de pétales, palais-fleur de cristal rose à l’horizon', 'un salon-champignon aux grands miroirs de fleurs et aux pots de maquillage géants (repaire de la fée Morgane)', 'un palais-fleur géant aux pétales roses qui se referment, avec un lit de feuilles et des lucioles endormies (repaire de la reine Titania)', 'un petit théâtre de lutins en forme de chapiteau de citrouille avec rideaux rouges et projecteurs-lucioles (repaire de Pic l’illusionniste)', 'Le chemin part du bas à gauche et monte vers le haut à droite : lieu 1 vers (20 % de la largeur, 72 % de la hauteur), lieu 2 vers le centre (50 %, 50 %), lieu 3 vers (80 %, 28 %).', 'Le chemin part du bas et monte en lacets : lieu 1 vers (30 % de la largeur, 78 % de la hauteur), lieu 2 vers (68 %, 55 %), lieu 3 vers (35 %, 28 %).'],
  sauriens: ['des Sauriens', 'marais brumeux et chaud : lagune verte, racines de palétuviers, nénuphars géants, huttes sur pilotis, ponts de bois et de racines, temples de pierre moussue, soleil bas orangé', 'un affût de chasse dans les roseaux, plateforme de bois avec sarbacanes, crânes de proies et filets (repaire du chasseur Sssak)', 'un grand rocher plat et chaud, baigné de soleil au milieu du marais, avec une hutte de pierre et des lézards qui dorment autour (repaire de Vieille Écaille)', 'une cabane en spirale ornée de peaux de mue suspendues, fumée parfumée et pots de pommade (repaire d’Ixa la chamane)', 'Le chemin part du bas à gauche et monte vers le haut à droite : lieu 1 vers (18 % de la largeur, 74 % de la hauteur), lieu 2 vers le centre (50 %, 50 %), lieu 3 vers (82 %, 28 %).', 'Le chemin part du bas et monte en lacets : lieu 1 vers (32 % de la largeur, 78 % de la hauteur), lieu 2 vers (68 %, 55 %), lieu 3 vers (38 %, 28 %).'],
  pirates: ['des Pirates', 'archipel tropical : îles aux plages de sable doré, palmiers, criques turquoise, port de bois, navires amarrés, falaises et récifs, ciel violet et ambre', 'un grand galion de bois à quai, voiles rapiécées et proue sculptée, avec un tonneau de rhum et des cordages (repaire de Capitaine Barbe-Grise)', 'une grotte au trésor d’une petite île, à l’entrée de laquelle des coffres débordent de pièces, de colliers et de cartes à jouer (repaire d’Anne la Rouge)', 'un fortin de pierre sur une falaise, hérissé de canons noirs fumants et de pyramides de boulets (repaire du Borgne, maître canonnier)', 'Le chemin part du bas à gauche et monte vers le haut à droite : lieu 1 vers (18 % de la largeur, 76 % de la hauteur), lieu 2 vers le centre (52 %, 52 %), lieu 3 vers (82 %, 28 %).', 'Le chemin part du bas et monte en lacets : lieu 1 vers (30 % de la largeur, 78 % de la hauteur), lieu 2 vers (68 %, 55 %), lieu 3 vers (38 %, 28 %).'],
  dragons: ['des Dragons', 'montagne volcanique : pics noirs et rouges, rivières de lave, cratère fumant, cavernes éclairées de braise, nids de pierre, ciel violet et ambre', 'une grotte-couvoir tiède avec un grand nid de pierre rempli d’œufs de dragons fumants, tachetés de rouge et d’or (repaire de Cendrine la dompteuse d’œufs)', 'l’entrée ronde d’une caverne à trésor débordant d’or, de joyaux et de couronnes, avec des petites barricades de kobolds (repaire de Gruk le Rusé, roi des kobolds)', 'le sommet du volcan, un grand trône de roche noire entouré de braises, avec la gueule d’une immense caverne luisante (repaire de Vorlag Cœur-de-braise, grand dragon)', 'Le chemin part du bas à gauche et monte vers le haut à droite : lieu 1 vers (18 % de la largeur, 76 % de la hauteur), lieu 2 vers le centre (50 %, 55 %), lieu 3 vers (82 %, 26 %).', 'Le chemin part du bas et monte en lacets : lieu 1 vers (32 % de la largeur, 78 % de la hauteur), lieu 2 vers (68 %, 52 %), lieu 3 vers (40 %, 26 %).'],
};
for (const [f, [nom, paysage, l1, l2, l3, pl, pp]] of Object.entries(MAPS)) {
  write(`camp2-carte-${f}`, `Génère 2 images avec ton outil de génération d'images (une image par fichier) pour le mode campagne du jeu de cartes original « Crépuscule », et enregistre chacune EXACTEMENT au chemin indiqué. Ne crée ni ne modifie aucun autre fichier.

Style : cartoon comique de jeu mobile casual peint (même style que les images de référence art/web/fond_menu_l.webp et art/web/heros_h_aube.webp, ouvre-les pour les regarder), contours sombres épais, couleurs vives et saturées, ombrage doux, lumière de fin de journée.

Sujet : une belle carte illustrée du royaume ${nom} : ${paysage}. Vue plongeante de 3/4, comme la carte de monde d'un jeu mobile où les niveaux se suivent le long d'un chemin. Un chemin sinueux et bien visible, bordé de petites pierres, traverse la carte et relie trois lieux remarquables, chacun sur une petite esplanade dégagée :
- lieu 1 : ${l1} ;
- lieu 2 : ${l2} ;
- lieu 3 : ${l3}.
Chaque lieu est bien distinct et lisible de loin. Quelques éclats de miroir argentés plantés ici et là dans le décor. Aucun personnage, aucun texte, aucune lettre, aucun chiffre, aucune interface, aucun cadre ni bordure.

1. art/decor/src/carte_${f}_l.png — PAYSAGE 16:9 (la plus grande résolution paysage disponible). ${pl}
2. art/decor/src/carte_${f}.png — PORTRAIT 2:3. ${pp}

À la fin, liste les 2 chemins écrits avec dimensions et taille.
`, null);
}

// 3) portrait du boss : le Reflet de l'Éclipse (même gabarit que boss.txt)
write('camp2-boss', `Génère UNE SEULE image avec ton outil de génération d'images. Ouvre d'abord et regarde les portraits de référence art/web/heros_de_vesper.webp, art/web/heros_h_aube.webp et art/web/heros_x_eclipse.webp : c'est le style exact à reproduire (portrait buste carré de héros de jeu mobile casual, cartoon comique, gros contours, couleurs vives, fond peint plein cadre). Enregistre l'image exactement à art/planches/camp2-boss.png (PNG carré, la plus grande résolution carrée disponible). Ne crée ni ne modifie aucun autre fichier.

Sujet : « Le Reflet de l'Éclipse », boss final secret de la 2e campagne du jeu de cartes original « Crépuscule » : le reflet qu'a laissé derrière elle l'Éclipse brisée. Une silhouette de sorcière en buste, ENTIÈREMENT FAITE DE MIROIR BRISÉ : visage lisse sans traits, sauf deux yeux en points de lumière blanche et un sourire en fente lumineuse ; capuche et cape formées d'éclats de verre argenté aux arêtes vives, qui reflètent des morceaux colorés (rose de fée, vert de marais, bleu de mer, rouge de lave). Derrière sa tête, un grand disque d'éclipse fendu comme un miroir. Une main levée tient un éclat qui flotte et tourne. Fond : ciel de crépuscule violet et ambre avec étoiles et éclats flottants. Aucun texte.

À la fin, indique le chemin écrit, ses dimensions et la taille du fichier.
`, { cols: 1, rows: 1, dir: 'heros', inset: 0.0, webSize: 384, cards: ['heros_x_reflet'] });

console.log(`${S.length} images d'histoire ; fichiers écrits : ${out.join(' ')}`);
