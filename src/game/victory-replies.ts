/**
 * Réponses du héros du joueur au dernier mot d'un boss (grandes campagnes), après une victoire ou une défaite, par
 * peuple : la réserve par défaut, tirée au hasard quand l'étape n'a pas de réponse écrite dans l'admin
 * (`winReplies`, `loseReplies`).
 *
 * Chaque réplique va avec n'importe quel boss : les vaincus se réveillent souvent d'un long sommeil (le fil de
 * l'Éclipse), d'autres maudissent leur vainqueur. Aucun accord de genre (les héros sont des deux sexes).
 */

/** [français, anglais] */
export type TxtPair = [string, string];

/** Réponses par peuple du joueur. */
export const HERO_WIN_REPLIES: Record<string, TxtPair[]> = {
    humains: [
        [
            'Relève-toi. Le royaume a besoin de tous ses bras, même des tiens.',
            'Get up. The kingdom needs every arm, even yours.',
        ],
        [
            'Garde tes questions pour le conseil. Pour l’heure, rends ton épée.',
            'Save your questions for the council. For now, surrender your sword.',
        ],
        ['On s’est battus. C’est fini. Maintenant, on parle.', 'We fought. It’s over. Now, we talk.'],
        [
            'Je n’ai pas gagné contre toi. J’ai gagné contre ce qui te tenait.',
            'I didn’t win against you. I won against what was holding you.',
        ],
    ],
    orcs: [
        [
            'Bonne bagarre. La horde respecte ceux qui tombent debout.',
            'Good brawl. The horde respects those who fall standing.',
        ],
        ['Tu cognes bien. Moi, je cogne mieux.', 'You hit hard. I hit harder.'],
        ['Rentre chez toi. Et raconte qui t’a battu.', 'Go home. And tell them who beat you.'],
        [
            'Des questions ? La horde a surtout des haches. Mais on écoutera.',
            'Questions? The horde mostly has axes. But we’ll listen.',
        ],
    ],
    squelettes: [
        [
            '…Clac. (Le squelette tend une main osseuse pour aider à se relever.)',
            '…Clack. (The skeleton holds out a bony hand to help them up.)',
        ],
        [
            'Clac-clac. (Il range sa lame, sans un mot de plus.)',
            'Clack-clack. (It sheathes its blade, without another word.)',
        ],
        [
            '…Clac ? (La mâchoire s’incline, comme pour poser une question.)',
            '…Clack? (The jaw tilts, as if asking a question.)',
        ],
        [
            'Clac. Clac. Clac. (Les os se remettent en marche. La route continue.)',
            'Clack. Clack. Clack. (The bones march on. The road goes on.)',
        ],
    ],
    elfes: [
        ['La forêt ne garde pas rancune. Moi non plus.', 'The forest holds no grudge. Neither do I.'],
        [
            'Écoute le vent : il dit que la guerre n’était pas la tienne.',
            'Listen to the wind: it says this war was never yours.',
        ],
        ['Ma dernière flèche est restée au carquois. Remercie-la.', 'My last arrow stayed in its quiver. Thank it.'],
        [
            'Repose-toi à l’ombre des grands arbres. Nous parlerons à la lune montante.',
            'Rest in the shade of the great trees. We will talk when the moon rises.',
        ],
    ],
    nains: [
        [
            'Solide, mais pas autant que la pierre de nos montagnes.',
            'Sturdy, but not as sturdy as the stone of our mountains.',
        ],
        ['Bon. On boit un coup, et tu m’expliques tout ça.', 'Right. We have a drink, and you explain all this to me.'],
        ['Ma barbe a vu pire. Ta défense, beaucoup moins.', 'My beard has seen worse. Your defence, much less.'],
        [
            'Les vieux comptes se règlent à la hache. Celui-ci est réglé.',
            'Old debts are settled with the axe. This one is settled.',
        ],
    ],
    demons: [
        ['Tes flammes étaient tièdes. Les miennes, jamais.', 'Your flames were lukewarm. Mine never are.'],
        [
            'Rampe, si tu veux. Moi, je cherche celui qui tirait le fil.',
            'Crawl, if you like. I am looking for whoever pulled the thread.',
        ],
        ['L’abîme t’a recraché. Profite de ta chance.', 'The abyss spat you back out. Make the most of your luck.'],
        [
            'Je ne prends pas ton âme. Elle ne vaut pas encore le voyage.',
            'I won’t take your soul. It isn’t worth the trip yet.',
        ],
    ],
    fees: [
        [
            'Dors un peu. Au réveil, ce ne sera plus qu’un mauvais rêve.',
            'Sleep a little. When you wake, it will only be a bad dream.',
        ],
        [
            'Les rêves gardent la trace de tout. Le tien sentait le fil noir.',
            'Dreams keep a trace of everything. Yours smelled of the black thread.',
        ],
        [
            'Une poussière d’étoile, et tes blessures se fermeront. Les autres, plus tard.',
            'A pinch of stardust, and your wounds will close. The others, later.',
        ],
        [
            'Chut. Écoute : le crépuscule se tait enfin autour de toi.',
            'Hush. Listen: the twilight is finally quiet around you.',
        ],
    ],
    sauriens: [
        ['Sssoleil levé, combat fini. Rentre au chaud.', 'Sssun is up, fight is over. Go warm yourself.'],
        [
            'Le marais a vu ta chute. Il ne la racontera à personne… sssauf à nous.',
            'The swamp saw your fall. It will tell no one… exccept us.',
        ],
        [
            'Ta peau est plus mince que la nôtre. Retiens la leçon.',
            'Your skin is thinner than ours. Remember the lesson.',
        ],
        [
            'Sss… Une question à la fois. Le reptile est patient.',
            'Sss… One question at a time. The reptile is patient.',
        ],
    ],
    pirates: [
        [
            'Coulé ! Mais je te laisse une chaloupe, par politesse.',
            'Sunk! But I’ll leave you a rowboat, out of courtesy.',
        ],
        [
            'Ton trésor, c’était ta tête. Garde-la, elle te servira.',
            'Your treasure was your head. Keep it, you’ll need it.',
        ],
        [
            'Belle prise ! Allez, on trinque, et tu me dis qui t’a payé.',
            'Fine catch! Come on, we drink, and you tell me who paid you.',
        ],
        [
            'La mer reprend toujours ce qu’on lui vole. Ce soir, elle te laisse filer.',
            'The sea always takes back what is stolen. Tonight, it lets you go.',
        ],
    ],
    dragons: [
        ['Incline-toi devant les écailles. Puis relève-toi, et parle.', 'Bow before the scales. Then rise, and speak.'],
        [
            'Mon feu a épargné ta vie. Il n’épargne pas les mensonges.',
            'My fire spared your life. It does not spare lies.',
        ],
        [
            'Mille ans de règne, et tu croyais me surprendre ?',
            'A thousand years of rule, and you thought you could surprise me?',
        ],
        ['Les cendres refroidissent. Ta colère aussi, j’espère.', 'The ashes are cooling. So is your anger, I hope.'],
    ],
    /** peuple créé dans l'admin, sans réplique écrite */
    autre: [
        ['C’est fini. Relève-toi.', 'It’s over. Get up.'],
        ['Beau combat. Mais pas assez.', 'A fine fight. But not enough.'],
        ['Garde tes forces. La vraie bataille est ailleurs.', 'Save your strength. The real battle lies elsewhere.'],
        ['Parle, maintenant. Qui t’a jeté contre nous ?', 'Speak, now. Who sent you against us?'],
    ],
};

/** Réponses du héros du joueur au dernier mot du boss vainqueur (défaite du joueur), par peuple. */
export const HERO_LOSE_REPLIES: Record<string, TxtPair[]> = {
    humains: [
        [
            'Ce n’est qu’une bataille. Le royaume, lui, tient encore.',
            'This is just one battle. The kingdom still stands.',
        ],
        ['Regroupez-vous ! Nous reviendrons à l’aube.', 'Regroup! We return at dawn.'],
        [
            'Tu as gagné aujourd’hui. Profite de cette nuit, elle sera courte.',
            'You won today. Enjoy this night, it will be short.',
        ],
        ['Je me relèverai. On se relève toujours, chez nous.', 'I will rise again. Where I come from, we always do.'],
    ],
    orcs: [
        [
            'Grr… La horde ne fuit pas. Elle recule pour mieux charger.',
            'Grr… The horde doesn’t flee. It backs up to charge harder.',
        ],
        ['Tu cognes fort. La prochaine fois, je cogne en premier.', 'You hit hard. Next time, I hit first.'],
        ['Rira bien qui cognera le dernier.', 'He who hits last laughs best.'],
        ['Ma hache a soif. Elle attendra. Pas longtemps.', 'My axe is thirsty. It will wait. Not long.'],
    ],
    squelettes: [
        [
            '…Clac. (Les os se rassemblent lentement, prêts à recommencer.)',
            '…Clack. (The bones slowly gather, ready to start again.)',
        ],
        [
            'Clac-clac-clac. (Un rire sec, qui promet un retour.)',
            'Clack-clack-clack. (A dry laugh that promises a return.)',
        ],
        [
            '…Clac. (Le crâne roule, puis se tourne vers toi. Il attendra.)',
            '…Clack. (The skull rolls, then turns towards you. It will wait.)',
        ],
        ['Clac. (La mort n’a jamais été un problème pour eux.)', 'Clack. (Death has never been a problem for them.)'],
    ],
    elfes: [
        ['La forêt a de la mémoire. Elle se souviendra de toi.', 'The forest has a long memory. It will remember you.'],
        ['Une feuille tombe, l’arbre demeure.', 'A leaf falls, the tree remains.'],
        ['Mes flèches ont manqué leur cible. Pas la prochaine fois.', 'My arrows missed their mark. Not next time.'],
        ['Savoure cette victoire. Les saisons tournent.', 'Savour this victory. Seasons turn.'],
    ],
    nains: [
        ['Par ma barbe… Ce n’est qu’une égratignure sur la pierre.', 'By my beard… Just a scratch on the stone.'],
        ['On creusera plus profond, et on reviendra plus solides.', 'We’ll dig deeper, and come back sturdier.'],
        [
            'Note bien ton nom : les nains n’oublient jamais une dette.',
            'Mark your name well: dwarves never forget a debt.',
        ],
        ['Bah ! Une chope, une forge, et on remet ça.', 'Bah! A tankard, a forge, and we go again.'],
    ],
    demons: [
        ['Mes flammes faiblissent. Elles ne s’éteignent jamais.', 'My flames waver. They never go out.'],
        ['Tu crois que c’est fini ? L’abîme me rendra.', 'You think it’s over? The abyss will give me back.'],
        ['Profite. Chaque victoire sur nous se paie plus tard.', 'Enjoy it. Every victory over us is paid for later.'],
        ['Je reviendrai, et j’amènerai plus de cornes.', 'I will return, and I’ll bring more horns.'],
    ],
    fees: [
        [
            'Ce n’était qu’un mauvais rêve. Le prochain sera le tien.',
            'It was only a bad dream. The next one will be yours.',
        ],
        [
            'Les étoiles se sont détournées ce soir. Elles reviendront.',
            'The stars looked away tonight. They will look back.',
        ],
        ['Une aile froissée vole encore.', 'A crumpled wing still flies.'],
        ['Dors bien. Nous, nous ne dormons jamais vraiment.', 'Sleep well. We never truly sleep.'],
    ],
    sauriens: [
        ['Sss… Le froid nous a ralentis. Pas la prochaine fois.', 'Sss… The cold slowed us. Not next time.'],
        ['Le marais est patient. Nous aussi.', 'The swamp is patient. So are we.'],
        ['Une écaille perdue repousse. Toujours.', 'A lost scale grows back. Always.'],
        ['Sssavoure. Le soleil se lèvera pour nous aussi.', 'Sssavour it. The sun will rise for us too.'],
    ],
    pirates: [
        [
            'Bah ! On a coulé des navires plus fiers que moi. Et ils sont revenus.',
            'Bah! Prouder ships than me have sunk. And they came back.',
        ],
        ['Retraite, les gars ! On reviendra par la marée haute.', 'Retreat, lads! We’ll be back on the high tide.'],
        ['Garde bien ton trésor. Je connais le chemin maintenant.', 'Guard your treasure well. I know the way now.'],
        ['Une défaite ? Non. Une escale.', 'A defeat? No. A stopover.'],
    ],
    dragons: [
        ['Un dragon ne perd pas. Il patiente.', 'A dragon does not lose. It waits.'],
        ['Mon feu dormira. Il ne mourra pas.', 'My fire will sleep. It will not die.'],
        [
            'Tu as gagné une bataille. J’ai mille ans pour la reprendre.',
            'You won a battle. I have a thousand years to take it back.',
        ],
        ['Souviens-toi de ce jour. Moi, je m’en souviendrai.', 'Remember this day. I certainly will.'],
    ],
    autre: [
        ['Ce n’est pas fini.', 'This isn’t over.'],
        ['Je reviendrai, et ce sera une autre histoire.', 'I’ll be back, and it will be another story.'],
        ['Profite de ta victoire. Elle ne durera pas.', 'Enjoy your victory. It won’t last.'],
        ['Une bataille perdue n’est pas une guerre perdue.', 'A lost battle is not a lost war.'],
    ],
};

/**
 * Lignes de narration « X a vaincu Y » (relecture d'un combat dans le livre) : {v} le vainqueur, {p} le perdant.
 * Aucun accord de genre. Une est tirée au hasard à chaque lecture.
 */
export const VICTORY_LINES: TxtPair[] = [
    ['{v} a vaincu {p}.', '{v} defeated {p}.'],
    ['{v} l’emporte sur {p}.', '{v} prevails over {p}.'],
    ['Le Cœur de {p} cède sous les coups de {v}.', '{p}’s Heart gives way under {v}’s blows.'],
    ['La poussière retombe : {v} tient encore debout, {p} non.', 'The dust settles: {v} still stands, {p} does not.'],
    ['{p} pose un genou à terre devant {v}.', '{p} sinks to one knee before {v}.'],
    ['{v} a brisé la garde de {p}.', '{v} has broken {p}’s guard.'],
    ['Le champ de bataille appartient à {v}.', 'The battlefield belongs to {v}.'],
    ['{p} n’a pas tenu face à {v}.', '{p} could not hold against {v}.'],
    ['Les bannières de {p} tombent ; celles de {v} flottent encore.', '{p}’s banners fall; {v}’s still fly.'],
    ['Au dernier coup, {v} fait plier {p}.', 'With the final blow, {v} brings {p} down.'],
    ['{v} remporte la bataille. {p} remporte un mal de crâne.', '{v} wins the battle. {p} wins a headache.'],
    [
        'Il ne reste rien de l’armée de {p}. {v} essuie sa lame.',
        'Nothing is left of {p}’s army. {v} wipes their blade.',
    ],
    ['{p} a joué sa dernière carte. {v} avait la meilleure.', '{p} played their last card. {v} held the better one.'],
    ['Le silence revient. {v} a gagné, {p} a perdu.', 'Silence returns. {v} has won, {p} has lost.'],
    ['{v} triomphe de {p}.', '{v} triumphs over {p}.'],
    ['Les troupes de {p} se dispersent devant {v}.', '{p}’s troops scatter before {v}.'],
    ['{p} recule, puis tombe. {v} ne recule pas.', '{p} falls back, then falls. {v} does not fall back.'],
    ['La Lueur de {p} s’éteint ; celle de {v} brûle toujours.', '{p}’s Glimmer fades; {v}’s still burns.'],
    ['{v} a eu le dernier mot. Et le dernier coup.', '{v} had the last word. And the last blow.'],
    ['Après une lutte acharnée, {v} met {p} à genoux.', 'After a bitter struggle, {v} brings {p} to their knees.'],
    ['{p} a vu tomber son Cœur. {v} a vu se lever l’aube.', '{p} saw their Heart fall. {v} saw the dawn rise.'],
    ['Le combat est fini : {v} reste maître du terrain.', 'The fight is over: {v} holds the field.'],
    ['{v} a percé les défenses de {p}.', '{v} has pierced {p}’s defences.'],
    ['Un dernier fracas, et {p} s’effondre devant {v}.', 'One last crash, and {p} collapses before {v}.'],
    [
        '{p} voulait une bataille. {v} la lui a donnée, et l’a gagnée.',
        '{p} wanted a battle. {v} gave them one, and won it.',
    ],
    ['Les corbeaux tournent au-dessus de {p}. Pas au-dessus de {v}.', 'The crows circle over {p}. Not over {v}.'],
    ['{v} a tenu bon. {p}, beaucoup moins.', '{v} held firm. {p}, much less so.'],
    ['La victoire revient à {v}, la défaite à {p}.', 'Victory goes to {v}, defeat to {p}.'],
    ['{p} lâche les armes. {v} les ramasse.', '{p} drops their weapons. {v} picks them up.'],
    ['Sous le ciel du crépuscule, {v} a vaincu {p}.', 'Beneath the twilight sky, {v} has defeated {p}.'],
    ['Les ménestrels chanteront ce jour : {v} a abattu {p}.', 'Minstrels will sing of this day: {v} brought down {p}.'],
    ['{p} n’avait pas prévu {v}. Personne ne prévoit {v}.', '{p} hadn’t planned for {v}. Nobody plans for {v}.'],
    ['Le dernier rempart de {p} s’écroule. {v} passe.', '{p}’s last rampart crumbles. {v} walks through.'],
    ['{v} a fait taire {p}. Pour un temps.', '{v} has silenced {p}. For a while.'],
    ['La bataille fut longue ; {v} fut plus tenace que {p}.', 'The battle was long; {v} outlasted {p}.'],
    ['{p} a cru tenir la victoire. {v} la lui a reprise.', '{p} thought victory was theirs. {v} took it back.'],
    ['Les tambours de {p} se taisent. Ceux de {v} résonnent.', '{p}’s drums fall silent. {v}’s ring out.'],
    ['{v} a renversé {p} et toute sa troupe.', '{v} has overthrown {p} and their whole host.'],
    [
        'Le sol tremble une dernière fois : {p} est à terre, {v} debout.',
        'The ground shakes one last time: {p} is down, {v} stands.',
    ],
    ['{p} s’incline. {v} ne se vante pas. Pas encore.', '{p} bows. {v} does not boast. Not yet.'],
    [
        '{v} a écrit une page de plus. {p} y figure en perdant.',
        '{v} has written one more page. {p} appears in it as the loser.',
    ],
    ['Une à une, les créatures de {p} sont tombées. Puis {p}.', 'One by one, {p}’s creatures fell. Then {p}.'],
    ['{v} a mis fin aux ambitions de {p}.', '{v} has put an end to {p}’s ambitions.'],
    ['Fumée, cendres et silence : {v} a vaincu {p}.', 'Smoke, ash and silence: {v} has defeated {p}.'],
    ['{p} a frappé fort. {v} a frappé plus fort.', '{p} struck hard. {v} struck harder.'],
    ['Le Cœur de {p} s’est brisé. Celui de {v} bat encore.', '{p}’s Heart has shattered. {v}’s still beats.'],
    [
        '{v} quitte le champ de bataille ; {p} y reste, le nez dans la boue.',
        '{v} leaves the battlefield; {p} stays behind, face in the mud.',
    ],
    [
        'La chance a hésité, puis choisi {v}. {p} n’a pas apprécié.',
        'Fortune hesitated, then chose {v}. {p} was not pleased.',
    ],
    ['{p} a chuté de très haut. {v} y a veillé.', '{p} fell from very high. {v} saw to it.'],
    ['La nuit tombe sur la défaite de {p} et la victoire de {v}.', 'Night falls on {p}’s defeat and {v}’s victory.'],
    [
        'Les armes se taisent : {v} a gagné cette bataille contre {p}.',
        'The weapons fall silent: {v} has won this battle against {p}.',
    ],
    [
        '{v} a tenu la ligne jusqu’au bout. {p} n’a jamais passé.',
        '{v} held the line to the end. {p} never broke through.',
    ],
];
