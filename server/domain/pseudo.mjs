// Normalisation commune des pseudos.
export const keyOf = (pseudo) => pseudo.normalize('NFC').toLowerCase();
