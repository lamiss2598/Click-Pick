/** « 15 » devient « 15 min » ; un texte déjà formaté est conservé tel quel. */
export function formatTempsPreparation(valeur: string | number | null | undefined): string {
  if (valeur === null || valeur === undefined) {
    return '';
  }
  const texte = String(valeur).trim();
  return /^\d+$/.test(texte) ? `${texte} min` : texte;
}

/** Extrait le nombre de minutes d'un temps de préparation (« 15 min » -> 15), ou null. */
export function minutesDepuisTexte(valeur: string | number | null | undefined): number | null {
  const m = String(valeur ?? '').match(/\d+/);
  return m ? Number(m[0]) : null;
}

/** Date locale au format AAAA-MM-JJ. */
export function dateLocale(d: Date = new Date()): string {
  const mois = String(d.getMonth() + 1).padStart(2, '0');
  const jour = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mois}-${jour}`;
}
