import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map, of } from 'rxjs';

import { API_URL, ENDPOINTS, MODE_V2_LOCAL } from '../core/api.config';
import { versProduit } from '../core/api.mappers';
import { Produit, ProduitForm } from '../models/produit.model';
import { V2LocalStore } from './v2-local.store';

@Injectable({ providedIn: 'root' })
export class ProduitService {
  constructor(private http: HttpClient, private local: V2LocalStore) {}

  /** Liste privée du menu du restaurateur connecté. */
  getMesProduits(): Observable<Produit[]> {
    return this.http.get<unknown[]>(API_URL + ENDPOINTS.mesProduits).pipe(
      map((liste) => (liste ?? []).map(versProduit)),
      map((plats) => (MODE_V2_LOCAL ? plats.map((p) => this.local.avecPlat(p)).filter((p): p is Produit => p !== null) : plats))
    );
  }

  /** Le backend V1 expose uniquement l'ajout de plats côté restaurateur. */
  create(produit: ProduitForm): Observable<Produit> {
    return this.http.post<unknown>(API_URL + ENDPOINTS.mesProduits, {
      nom: produit.nom.trim(),
      description: produit.description.trim(),
      prix: produit.prix,
      categorie: produit.categorie.trim(),
      image: produit.image.trim(),
    }).pipe(
      map(versProduit),
      map((cree) => {
        // Le backend V1 crée toujours le plat « disponible » : un plat marqué indisponible l'est en local.
        if (MODE_V2_LOCAL && !produit.disponible) {
          this.local.modifierPlat(cree.id, { disponible: false });
          return { ...cree, disponible: false };
        }
        return cree;
      })
    );
  }

  /** Modifie un plat (US12). */
  update(plat: Produit, produit: ProduitForm): Observable<Produit> {
    const champs = {
      nom: produit.nom.trim(),
      description: produit.description.trim(),
      prix: Number(produit.prix),
      categorie: produit.categorie.trim(),
      image: produit.image.trim(),
      disponible: produit.disponible,
    };
    if (MODE_V2_LOCAL) {
      this.local.modifierPlat(plat.id, champs);
      return of({ ...plat, ...champs });
    }
    return this.http.put<unknown>(API_URL + ENDPOINTS.produit(plat.id), champs).pipe(
      map((reponse) => (reponse && typeof reponse === 'object' ? versProduit(reponse) : { ...plat, ...champs })),
      map((modifie) => (modifie.id ? modifie : { ...plat, ...champs }))
    );
  }

  /** Supprime un plat (US12) ; les commandes passées conservent le plat dans leur historique. */
  delete(id: number): Observable<void> {
    if (MODE_V2_LOCAL) {
      this.local.supprimerPlat(id);
      return of(undefined);
    }
    return this.http.delete<unknown>(API_URL + ENDPOINTS.produit(id)).pipe(map(() => undefined));
  }
}
