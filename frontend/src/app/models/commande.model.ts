export type StatutCommande = 'RECUE' | 'EN_PREPARATION' | 'PRETE' | 'RECUPEREE' | 'LIVREE' | 'ANNULEE';
export type ModeReception = 'RETRAIT';

export const STATUTS: { valeur: StatutCommande; libelle: string }[] = [
  { valeur: 'RECUE', libelle: 'Reçue' },
  { valeur: 'EN_PREPARATION', libelle: 'En préparation' },
  { valeur: 'PRETE', libelle: 'Prête' },
  { valeur: 'RECUPEREE', libelle: 'Retirée' },
  { valeur: 'LIVREE', libelle: 'Livrée' },
  { valeur: 'ANNULEE', libelle: 'Annulée' },
];

/** Cycle de vie d'une commande (US10) : les statuts se modifient dans cet ordre. */
export const CYCLE_STATUTS: StatutCommande[] = ['RECUE', 'EN_PREPARATION', 'PRETE', 'RECUPEREE'];

export function libelleStatut(statut: StatutCommande | string): string {
  return STATUTS.find((s) => s.valeur === statut)?.libelle ?? String(statut);
}

/** Statut suivant dans le cycle, ou null si la commande est terminée. */
export function statutSuivant(statut: StatutCommande): StatutCommande | null {
  const i = CYCLE_STATUTS.indexOf(statut);
  return i >= 0 && i < CYCLE_STATUTS.length - 1 ? CYCLE_STATUTS[i + 1] : null;
}

/**
 * Statut vu par le CLIENT (le restaurateur garde le détail Reçue / En préparation / Prête / Retirée) :
 * - EN_COURS : le restaurant a reçu la commande et la prépare ;
 * - PRETE    : la commande est prête à être retirée ;
 * - RECUE    : le client a récupéré sa commande ;
 * - ANNULEE  : commande annulée.
 */
export type StatutClient = 'EN_COURS' | 'PRETE' | 'RECUE' | 'ANNULEE';

export const ETAPES_CLIENT: { valeur: StatutClient; libelle: string }[] = [
  { valeur: 'EN_COURS', libelle: 'En cours' },
  { valeur: 'PRETE', libelle: 'Prête' },
  { valeur: 'RECUE', libelle: 'Reçue' },
];

export function statutClient(statut: StatutCommande | string): StatutClient {
  switch (statut) {
    case 'PRETE': return 'PRETE';
    case 'RECUPEREE':
    case 'LIVREE': return 'RECUE';
    case 'ANNULEE': return 'ANNULEE';
    default: return 'EN_COURS'; // RECUE (côté restaurant) et EN_PREPARATION
  }
}

export function libelleStatutClient(statut: StatutCommande | string): string {
  const s = statutClient(statut);
  return s === 'ANNULEE' ? 'Annulée' : (ETAPES_CLIENT.find((e) => e.valeur === s)?.libelle ?? 'En cours');
}

export interface LigneCommande {
  produitId: number;
  produitNom: string;
  quantite: number;
  prixUnitaire: number;
}

export interface Commande {
  id: number;
  dateCommande: string;
  dateRetrait: string;
  heureRetrait: string;
  statut: StatutCommande;
  modeReception: ModeReception;
  montantTotal: number;
  clientId: number;
  clientNom: string;
  restaurantId: number;
  restaurantNom?: string;
  lignes: LigneCommande[];
}

/** Format exact attendu par POST /api/commandes. Le prix est recalculé par le serveur. */
export interface NouvelleCommande {
  restaurantId: number;
  creneauId: number;
  lignes: { produitId: number; quantite: number }[];
}
