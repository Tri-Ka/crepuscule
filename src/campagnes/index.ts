// Campagnes livrées avec le jeu, dans l'ordre d'affichage. Ce sont des données (campaign-defs.ts) : l'espace admin
// peut les retoucher ou en créer d'autres, rangées par le serveur.
import type { CampaignDef } from '../campaign-defs.ts';
import humains from './humains.ts';
import orcs from './orcs.ts';
import squelettes from './squelettes.ts';
import elfes from './elfes.ts';
import nains from './nains.ts';
import demons from './demons.ts';
import pirates from './pirates.ts';
import fees from './fees.ts';
import sauriens from './sauriens.ts';
import dragons from './dragons.ts';

export const CODE_CAMPAIGNS: CampaignDef[] = [
    humains,
    orcs,
    squelettes,
    elfes,
    nains,
    demons,
    pirates,
    fees,
    sauriens,
    dragons,
];
