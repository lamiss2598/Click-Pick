export interface Restaurant {
  id: number;
  nom: string;
  description: string;
  adresse: string;
  telephone: string;
  rate: number;
  categorie: string;
  imageUrl: string;
  restaurateurId: number;
  horaires: string;
  ouvert: boolean;
  statut: string;
  tempsPreparation: string;
}

/** Données modifiables par le restaurateur (US14). */
export interface RestaurantForm {
  nom: string;
  description: string;
  adresse: string;
  telephone: string;
  categorie: string;
  horaires: string;
  tempsPreparation: string;
  ouvert: boolean;
}
