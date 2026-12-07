// Images attendues mais pas encore dessinées (liste calculée par build-web.mjs) : jamais demandées au serveur,
// le jeu garde son image de repli au lieu d'afficher une erreur 404 dans la console.
declare const __ART_MISSING__: string[] | undefined;
export const ART_MISSING: ReadonlySet<string> = new Set(typeof __ART_MISSING__ !== 'undefined' ? __ART_MISSING__ : []);
export const hasArt = (k: string) => !ART_MISSING.has(k);
