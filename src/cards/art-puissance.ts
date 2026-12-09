// Illustrations redessinées pour coller à la puissance de la carte : une créature chère (coût 6–7) doit avoir
// l'air redoutable et montrer ce que dit son nom, jamais un sujet mimi, endormi, perplexe ou hors sujet.
// Ces descriptions remplacent celles d'origine (cartes, références) pour la génération des planches.
// L'humour reste un détail ; le sujet, lui, est imposant, adulte et en pleine puissance.

/**
 * Description d'illustration par identifiant de carte, prioritaire sur toutes les autres sources.
 * Utilisée par art/prompts/retouches-horizon.mjs.
 */
export const ART_PUISSANCE: Record<string, string> = {
    // ----- Humains -----
    h_ermengarde_archives:
        'Ermengarde, Reine des archives : reine sévère en armure sous un manteau d’hermine, debout en haut de l’escalier d’une bibliothèque-forteresse, un lourd grimoire ouvert dans une main et une épée dans l’autre ; derrière elle des rayonnages hauts comme des remparts ; elle toise l’ennemi d’un regard glacial.',
    h_grand_maitre:
        'Grand Maître de l’Ordre : vieux chevalier imposant en armure de plates lourde et cape de l’ordre, YEUX GRANDS OUVERTS au regard d’acier, qui plante une grande épée à deux mains devant lui comme un mur ; derrière lui ses chevaliers forment une ligne de boucliers ; visage grave et inflexible.',
    h_abbesse:
        'L’Abbesse éternelle : abbesse âgée et austère auréolée d’une lumière blanche, debout dans une crypte, crosse levée ; deux chevaliers morts se relèvent de leurs tombeaux dans cette lumière, armures étincelantes ; regard intense et autoritaire.',
    h_defenseur_hautemure:
        'Le Défenseur de Hautemure : vétéran humain massif en armure lourde, bouclier tour hérissé de flèches, seul debout sur le rempart sous une pluie battante face à une armée qui monte à l’assaut avec des échelles ; regard déterminé, mâchoire serrée.',

    // ----- Orcs -----
    o_grul:
        'Grul, l’Ogre-lune : ogre gigantesque à la peau bleu nuit couverte de cicatrices, qui se dresse sous la pleine lune, massue de pierre sur l’épaule ; des soldats humains en armure, minuscules, reculent à ses pieds ; rictus sauvage ; aucun bonnet, aucun vêtement de nuit.',
    o_borgnak:
        'Borgnak Mange-Tout : orc obèse et colossal qui soulève d’une main un chevalier ennemi en armure par la cheville, gueule béante pleine de dents ; un os rongé à la ceinture, une broche de rôti dans l’autre main ; regard affamé et menaçant.',
    o_gazbag:
        'Gazbag, le Grand Bricoleur : chef gobelin rusé juché sur une énorme catapulte de bois rafistolée qui lance une pluie de pots enflammés sur l’ennemi ; deux gobelins serviteurs chargent la machine ; rire méchant, clé de bois à la main.',
    o_ulgrom:
        'Ulgrom l’Invaincu : champion orc colossal couvert de cicatrices, casque cornu, une hache dans chaque main, qui charge seul une ligne de soldats ennemis ; un corbeau noir sur l’épaule ; rugissement féroce.',
    o_troll_regenerant:
        'Troll régénérant : troll gigantesque et hideux dont les plaies se referment à vue d’œil en fumant ; il arrache en ricanant les flèches et les lances plantées dans son corps ; massue faite d’un tronc d’arbre ; menaçant.',
    o_seigneur_wargs:
        'Seigneur des wargs : warg noir colossal aux crocs énormes et au museau balafré, babines retroussées, YEUX ROUGES grands ouverts, qui gronde sur un rocher sous la lune ; deux jeunes wargs maigres et féroces, crocs dehors, poils hérissés, à ses côtés ; derrière, la meute aux yeux rouges dans l’ombre ; aucun louveteau mignon.',

    // ----- Squelettes -----
    sq_esprit_ancien:
        'Esprit des anciens rois : trois rois spectraux gigantesques et couronnés, en armures fantomatiques bleu glacé, qui se dressent au-dessus d’un champ de bataille et pointent leurs épées spectrales vers l’ennemi ; visages sévères, yeux vides lumineux.',
    sq_sire_rouille:
        'Sire Rouille, chevalier éternel : grand chevalier squelette dans une armure rouillée, cabossée et fissurée, grande épée à deux mains ébréchée, qui avance d’un pas lourd sous une pluie de flèches qui se plantent dans son bouclier ; yeux verts brillant sous le heaume.',

    // ----- Elfes -----
    el_ancien_chene_creux:
        'Ancien du chêne creux : immense chêne vivant au tronc creux qui s’arrache du sol et marche, racines en griffes, yeux ambrés qui brûlent au fond de l’écorce ; des archers elfes postés dans ses branches ; il lève un bras-branche massif pour barrer la route.',
    el_reine_elfe:
        'Ilyra, reine des elfes : reine elfe adulte et souveraine, couronne de feuilles d’argent, debout sur le balcon d’une cité arboricole, YEUX GRANDS OUVERTS et sourcils froncés, bouche fermée ; elle brandit un sceptre de bois vivant d’où jaillit un éclair de lumière verte vers l’ennemi, son armée d’archers bande ses arcs en contrebas.',
    el_dragon_vert:
        'Dragon des fées : grand dragon vert élancé et adulte, ailes irisées de papillon, qui fond en piqué au-dessus de la forêt, gueule ouverte et griffes en avant ; des cavaliers elfes en armure galopent derrière lui.',
    el_arbre_monde:
        'L’Arbre-Monde : arbre colossal dont les racines enserrent des montagnes et dont la cime perce les nuages, une cité elfe entière nichée dans ses branches ; son écorce s’illumine de runes ; à ses pieds une armée ennemie minuscule recule.',
    el_ysandre:
        'Ysandre, l’Œil-du-Crépuscule : archère elfe adulte au regard d’acier, capuche de fourrure, perchée sur une branche enneigée, arc bandé ; sa flèche lumineuse file vers un chef ennemi au loin ; concentration mortelle.',
    el_vieil_if:
        'Vieil if : if millénaire sombre et tordu au visage d’écorce sévère, qui se dresse en travers d’un sentier forestier et barre la route d’une branche massive ; ses racines étranglent le sol ; yeux verts brillants dans l’ombre.',
    el_berger_arbres:
        'Le Berger des arbres : ent immense et sévère à la barbe de mousse, qui marche à la guerre à la tête d’une forêt en mouvement, deux jeunes sylvains à ses côtés ; il écrase une palissade ennemie sous son pied ; regard grave.',
    el_dame_lumiere:
        'La Dame de lumière : grande dame elfe adulte, YEUX GRANDS OUVERTS brillants de lumière blanche, bouche fermée, regard implacable ; elle lève une fiole d’où jaillit un rayon aveuglant qui désintègre une armée d’ombres ; ses guerriers elfes chargent derrière elle.',
    el_arbre_ancien:
        'L’Arbre-Ancien : arbre-druide gigantesque au visage sévère et à la barbe de mousse, qui étend ses branches comme un rempart au-dessus de guerriers elfes blessés et les baigne de lumière ; des racines jaillissent du sol vers l’ennemi.',
    el_trait_astre:
        'Le Trait des astres : archère elfe adulte en plein bond, qui décoche une flèche d’étoile se divisant en une pluie de traits lumineux sur une armée ennemie ; regard intense.',

    // ----- Nains -----
    na_brunwald:
        'Brunwald le Rancunier : nain barbu massif, borgne, visage balafré tordu de rage, qui brandit une hache d’une main et une torche de l’autre devant les tombes de ses compagnons ; yeux brillants de vengeance.',
    na_forgeron_etoiles:
        'Le Forgeron des étoiles : nain barbu colossal au sommet d’une montagne sous un ciel étoilé, qui frappe sur son enclume une lame forgée dans une étoile tombée ; chaque coup projette une pluie d’étincelles d’étoile sur l’armée ennemie en contrebas.',

    // ----- Démons -----
    de_prince_tenebres:
        'Le Prince des ténèbres : grand prince démon adulte en armure noire à cornes, cape en lambeaux de ténèbres, épée de feu noir, qui avance seul sur un pont pendant que l’ennemi recule ; sourire cruel et yeux rouges.',
    de_devoreur:
        'Dévoreur d’âmes : démon colossal et décharné à la gueule béante, qui aspire en tourbillon les âmes bleues des soldats ennemis ; côtes saillantes, cornes immenses, griffes tendues ; menaçant.',
    de_archidemon_croisee:
        'Archidémon de la croisée : archidémon immense aux cornes de bélier, dressé à une croisée de chemins de nuit, un parchemin de pacte à la main ; ses yeux hypnotiques plongent un roi ennemi dans une transe ; sourire cruel.',

    // ----- Fées -----
    fe_melisande_songes:
        'Mélisande, Tisseuse de songes : fée adulte majestueuse aux grandes ailes de papillon de nuit, qui file entre ses doigts des fils de rêve argentés ; autour d’elle une armée ennemie en armure s’effondre endormie sous ses fils ; elle reste bien éveillée, yeux brillants, calme et redoutable.',
    fe_geant_collines:
        'Géant des collines : géant barbu immense, haut comme une colline, qui enfonce d’un coup d’épaule la porte d’un château pendant que les gardes fuient ; des fées volent autour de sa tête ; expression furieuse.',
    fe_reine_clairiere:
        'La Reine de la Clairière : grande reine fée adulte aux ailes immenses, couronne de ronces fleuries, qui plane au-dessus de la clairière ; d’un geste elle répand une poudre dorée et toute une armée ennemie en armure s’écroule endormie ; regard altier et redoutable.',
    fe_licorne_astrale:
        'La Licorne astrale : licorne adulte et puissante, crinière de galaxie, qui charge en plein ciel nocturne, corne de lumière stellaire, sabots laissant des traînées d’étoiles ; regard farouche ; personne sur son dos.',
    fe_marchand_sable:
        'Le Marchand de sable : grande silhouette encapuchonnée dont on ne voit que deux yeux d’or, qui marche entre les tentes d’un camp ennemi et souffle un sable doré ; les sentinelles en armure s’effondrent endormies ; inquiétant.',
    fe_dame_saisons:
        'Dame des saisons : fée adulte majestueuse, grande comme un arbre, YEUX GRANDS OUVERTS et regard sévère, bouche fermée ; chaque aile est une saison (fleurs, soleil, feuilles mortes, givre) ; d’un geste elle déchaîne sur l’ennemi une tempête mêlant grêle, feuilles et rayons brûlants.',
    fe_dragon_lucioles:
        'Dragon des lucioles : grand dragon féerique au corps translucide rempli de lucioles, ailes de libellule, qui déploie ses ailes au-dessus d’une forêt de nuit en libérant un essaim de lucioles ; gueule ouverte, yeux dorés ; aucune fée humanoïde.',
    fe_selena:
        'Séléna, la fée des marées de lune : fée adulte majestueuse aux cheveux d’écume, debout sur une vague géante sous la pleine lune ; d’un geste elle soulève la mer qui emporte un navire ennemi ; regard froid et puissant.',
    fe_vieux_chene_reve:
        'Le Vieux Chêne-qui-rêve : chêne géant et terrible, YEUX GRANDS OUVERTS qui brillent d’une lueur verte, sourcils d’écorce froncés ; au-dessus de lui flottent ses rêves sous forme de chevaliers fantômes en armure d’écorce ; il abat une énorme branche comme un rempart devant des soldats ennemis qui reculent ; aucune fée dans ses bras.',
    fe_reine_ete:
        'La Reine des fées d’été : reine fée adulte et souveraine en armure de pétales dorés, couronne de soleil, qui lève une épée de lumière d’été ; derrière elle une armée de fées guerrières et une luciole géante ; regard fier et puissant.',
    fe_oberonne:
        'Obéronne, reine des songes : grande reine fée adulte aux ailes de nuit étoilée, qui souffle un nuage de rêve sur une horde d’orcs qui s’effondrent endormis ; regard froid et souverain.',

    // ----- Sauriens -----
    sa_tzalmeq_glyphes:
        'Tzalmeq, Gardien des glyphes : vieux chaman saurien massif à coiffe de plumes, YEUX GRANDS OUVERTS brillant d’une lueur dorée, debout devant un mur de temple couvert de glyphes ; il tend une griffe et les glyphes lumineux s’arrachent de la pierre pour tourbillonner autour de lui ; regard perçant et sûr de lui.',
    sa_mamie_croco:
        'Mamie croco : vieille crocodile énorme et redoutable, châle de dentelle sur les épaules, qui surgit du marais gueule grande ouverte et YEUX FURIEUX, prête à broyer un chevalier ennemi qui recule ; un crocodileau à l’abri derrière sa queue.',
    sa_hydre_venimeuse:
        'Hydre venimeuse : hydre saurienne gigantesque à cinq têtes à crête de plumes, crocs ruisselants de venin vert, qui se dresse hors du marais ; une tête crache un jet de venin sur un guerrier ennemi qui lève son bouclier ; aucun chapeau.',

    // ----- Pirates -----
    pi_pirate_colosse:
        'Colosse de bois flotté : géant fait de bois flotté, d’algues et de planches d’épave, une ancre en guise de poing, qui sort de la mer et écrase une chaloupe ennemie ; un mousse pirate perché sur son épaule ; yeux qui brillent.',

    pi_taverne_flottante:
        'Taverne flottante : grand navire-taverne de bois à plusieurs ponts, lanternes et enseigne en forme de chope, qui fend les vagues sabords ouverts et canons sortis ; sur le pont l’équipage pirate trinque en brandissant des sabres ; chaque personnage a exactement deux bras.',

    // ----- Dragons -----
    dr_dragon_ancien:
        'Dragon ancien : dragon colossal millénaire à la peau de pierre couverte de mousse, qui se redresse sur sa montagne, yeux d’ambre grands ouverts, fumée aux naseaux, ailes immenses déployées ; des chevaliers ennemis reculent.',
    dr_dragon_noir_ancestral:
        'Dragon noir ancestral : immense dragon noir antique, écailles d’obsidienne fissurées et cornes énormes, qui s’envole au-dessus d’un champ de bataille en crachant une flamme noire et violette ; des kobolds l’acclament en contrebas.',
    dr_dragon_tresor_antique:
        'Dragon du trésor antique : énorme dragon d’or et de bronze couché sur un trésor de couronnes anciennes, qui relève la tête gueule fumante, prêt à défendre son butin ; un voleur s’enfuit en lâchant des pièces ; aucune lunette.',
    dr_dragon_aureole:
        'Dragon à l’auréole : dragon rouge colossal et solitaire, à quatre pattes avec ses ailes, auréole de feu derrière la tête, qui se dresse seul sur un pic rocheux, ailes déployées, rugissant ; pas une créature humanoïde.',
    dr_vermifax:
        'Vermifax, l’Ermite du pic : vieux dragon gris immense à longue barbe, enroulé autour d’un pic enneigé, qui relève la tête et ouvre un œil furieux sur des chevaliers qui grimpent vers lui ; le dragon entier visible dans le cadre.',
    dr_grand_mere_coquille:
        'Grand-mère Coquille : vieille dragonnière robuste en armure de cuir écaillée, cheveux blancs tressés, une aiguille à tricoter plantée dans le chignon, qui chevauche une énorme dragonne rouge furieuse ; leur couvée d’œufs est derrière elles ; lance en main, regard dur.',
    dr_dragon_songes:
        'Dragon des songes : immense dragon nacré aux ailes de brume étoilée, bien éveillé et majestueux, qui souffle un nuage violet scintillant sur une armée ennemie ; les soldats s’effondrent endormis ; ses yeux grands ouverts brillent.',
    dr_patriarche_couvee:
        'Patriarche de la couvée : vieux dragon rouge colossal à barbe blanche, ailes déployées au-dessus de sa couvée ; deux jeunes dragons féroces crachent déjà du feu à ses côtés ; il rugit contre des chevaliers qui approchent.',
    dr_wyrm_montagne:
        'Le Wyrm sous la montagne : wyrm rouge gigantesque qui surgit d’une montagne d’or dans une salle souterraine, gueule béante pleine de feu, ailes qui heurtent les piliers ; un petit voleur se cache derrière une coupe d’or.',
    dr_premiere_eclosion:
        'La Première éclosion : un œuf de dragon gigantesque éclate dans une forge souterraine ; un jeune dragon rouge déjà grand comme un cheval en jaillit, ailes déployées, et crache sa première flamme qui fait reculer des nains barbus ; regard féroce.',
};
