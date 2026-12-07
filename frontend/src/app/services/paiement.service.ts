import { Injectable } from '@angular/core';
import { Observable, delay, of, throwError } from 'rxjs';

export interface CarteBancaire {
  numero: string;
  cvc: string;
}

export interface ResultatPaiement {
  reference: string;
  montant: number;
}

export type ModePaiement = 'EN_LIGNE' | 'SUR_PLACE';

export class ErreurPaiement extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ErreurPaiement';
  }
}

/** Retire tout ce qui n'est pas un chiffre (espaces, tirets…). */
export function chiffres(valeur: string): string {
  return (valeur ?? '').replace(/\D/g, '');
}

/** Regroupe un numéro de carte par blocs de 4 chiffres (16 chiffres maximum). */
export function formaterNumero(valeur: string): string {
  return chiffres(valeur).slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
}

/**
 * Paiement en ligne (facultatif). Règle unique : toute carte de 16 chiffres accompagnée d'un cryptogramme
 * (CVC) de 3 chiffres est acceptée, quelle que soit la carte. Sinon le paiement est refusé et aucune
 * commande n'est créée. Aucune donnée de carte n'est envoyée au backend.
 */
@Injectable({ providedIn: 'root' })
export class PaiementService {
  /** Message d'erreur de saisie, ou chaîne vide si la carte respecte les deux conditions. */
  verifierSaisie(carte: CarteBancaire): string {
    if (chiffres(carte.numero).length !== 16 || /[^\d\s-]/.test(carte.numero)) {
      return 'Numéro de carte invalide : il doit contenir exactement 16 chiffres.';
    }
    if (!/^\d{3}$/.test(carte.cvc)) {
      return 'Cryptogramme (CVC) invalide : il doit contenir exactement 3 chiffres.';
    }
    return '';
  }

  payer(carte: CarteBancaire, montant: number): Observable<ResultatPaiement> {
    const erreur = this.verifierSaisie(carte);
    if (erreur) {
      return throwError(() => new ErreurPaiement(erreur));
    }
    const reference = 'pay_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    return of({ reference, montant }).pipe(delay(700));
  }
}
