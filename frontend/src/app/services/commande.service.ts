import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map, of, tap } from 'rxjs';

import { API_URL, ENDPOINTS, MODE_V2_LOCAL } from '../core/api.config';
import { versCommande } from '../core/api.mappers';
import { Commande, NouvelleCommande, StatutCommande } from '../models/commande.model';
import { AuthService } from './auth.service';
import { V2LocalStore } from './v2-local.store';

@Injectable({ providedIn: 'root' })
export class CommandeService {
  constructor(private http: HttpClient, private auth: AuthService, private local: V2LocalStore) {}

  /**
   * Valide la commande (US08). Avec le backend V2 (MODE_V2_LOCAL = false), le mode de paiement
   * (carte en ligne ou sur place, US16) est transmis ; le backend V1 reçoit exactement le corps de la V1.
   */
  creer(commande: NouvelleCommande, paiement?: { mode: 'CARTE' | 'SUR_PLACE'; reference?: string }): Observable<Commande> {
    const corps = !MODE_V2_LOCAL && paiement
      ? { ...commande, modePaiement: paiement.mode, ...(paiement.reference ? { referencePaiement: paiement.reference } : {}) }
      : commande;
    return this.http.post<unknown>(API_URL + ENDPOINTS.creerCommande, corps).pipe(
      map(versCommande),
      tap((creee) => {
        // Historique du client (US11) : le backend V1 n'a pas de route « mes commandes ».
        const client = this.auth.utilisateur;
        if (MODE_V2_LOCAL && client) {
          this.local.ajouterCommandeClient(client.id, creee);
        }
      })
    );
  }

  getMesCommandes(): Observable<Commande[]> {
    return this.http.get<unknown[]>(API_URL + ENDPOINTS.commandesRestaurateur)
      .pipe(map((liste) => (liste ?? []).map(versCommande).map((c) => (MODE_V2_LOCAL ? this.local.avecStatut(c) : c))));
  }

  /** Commandes passées par le client connecté (US11). */
  getCommandesClient(): Observable<Commande[]> {
    if (MODE_V2_LOCAL) {
      const client = this.auth.utilisateur;
      return of(client ? this.local.commandesClient(client.id) : []);
    }
    return this.http.get<unknown[]>(API_URL + ENDPOINTS.mesCommandesClient)
      .pipe(map((liste) => (liste ?? []).map(versCommande)));
  }

  /** Change le statut d'une commande (US10) ; renvoie le statut enregistré. */
  changerStatut(id: number, statut: StatutCommande): Observable<StatutCommande> {
    if (MODE_V2_LOCAL) {
      this.local.definirStatut(id, statut);
      return of(statut);
    }
    return this.http.put<unknown>(API_URL + ENDPOINTS.statutCommande(id), { statut }).pipe(map(() => statut));
  }
}
