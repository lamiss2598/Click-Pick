/** Spécialités proposées en standard ; toute autre valeur est rangée dans « Autre » (sauf les cafés, voir plus bas). */
export const CATEGORIES_STANDARD = ['Pizza', 'Burger', 'Sushi', 'Plats', 'Tacos', 'Salades', 'Desserts', 'Grillades', 'Café'];

export const CATEGORIE_AUTRE = 'Autre';
export const CATEGORIE_CAFE = 'Café';

/** Retire accents, casse et espaces superflus : « Café », « cafe » et « CAFÉ » sont équivalents. */
export function normaliser(texte: string): string {
  return (texte ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
}

/** Mots qui désignent un café (café, coffee shop, salon de thé…). */
const MOTS_CAFE = ['cafe', 'cafeteria', 'coffee', 'salon de the', 'tea room', 'tearoom', 'the glace'];

/** Vrai si la spécialité enregistrée est celle d'un café (y compris « Coffee shop », « Salon de thé »…). */
export function estCafe(categorie: string): boolean {
  const c = normaliser(categorie);
  return !!c && MOTS_CAFE.some((m) => c === m || c.includes(m));
}

export function estStandard(categorie: string): boolean {
  const c = normaliser(categorie);
  return CATEGORIES_STANDARD.some((s) => normaliser(s) === c);
}

/**
 * Filtre de la liste des restaurants :
 * - « Café » : tous les cafés (quelle que soit la façon dont la spécialité est écrite) ;
 * - « Autre » : uniquement les RESTAURANTS dont la spécialité n'est ni standard ni un café ;
 * - autre valeur : correspondance exacte (sans tenir compte des accents ni de la casse).
 */
export function correspondFiltre(categorieRestaurant: string, filtre: string | null): boolean {
  if (!filtre || filtre === 'Tous') {
    return true;
  }
  if (filtre === CATEGORIE_CAFE) {
    return estCafe(categorieRestaurant);
  }
  if (filtre === CATEGORIE_AUTRE) {
    return !estStandard(categorieRestaurant) && !estCafe(categorieRestaurant);
  }
  return normaliser(categorieRestaurant) === normaliser(filtre);
}

/** Valeur enregistrée : « Autre » + précision éventuelle -> la précision, sinon « Autre ». */
export function composerCategorie(choix: string, precision: string): string {
  return choix === CATEGORIE_AUTRE ? (precision.trim() || CATEGORIE_AUTRE) : choix;
}

/** Sépare une spécialité enregistrée en (choix du menu, précision). */
export function decomposerCategorie(categorie: string): { choix: string; precision: string } {
  const c = (categorie ?? '').trim();
  if (!c) {
    return { choix: CATEGORIES_STANDARD[0], precision: '' };
  }
  const standard = CATEGORIES_STANDARD.find((s) => normaliser(s) === normaliser(c));
  if (standard) {
    return { choix: standard, precision: '' };
  }
  return { choix: CATEGORIE_AUTRE, precision: normaliser(c) === normaliser(CATEGORIE_AUTRE) ? '' : c };
}
