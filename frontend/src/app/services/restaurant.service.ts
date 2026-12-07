import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, map, of, throwError } from 'rxjs';

import { API_URL, ENDPOINTS, MODE_V2_LOCAL } from '../core/api.config';
import { minutesDepuisTexte } from '../core/format';
import { versRestaurant, versProduit } from '../core/api.mappers';
import { Restaurant, RestaurantForm } from '../models/restaurant.model';
import { Produit } from '../models/produit.model';
import { AuthService } from './auth.service';
import { V2LocalStore } from './v2-local.store';

@Injectable({ providedIn: 'root' })
export class RestaurantService {
  constructor(private http: HttpClient, private local: V2LocalStore, private auth: AuthService) {}

  /** V2 : informations modifiées (US14) et notes (US17) appliquées par-dessus l'API. */
  private v2(r: Restaurant): Restaurant {
    return MODE_V2_LOCAL ? this.local.avecRestaurant(r) : r;
  }

  getAll(): Observable<Restaurant[]> {
    return this.http.get<unknown[]>(API_URL + ENDPOINTS.restaurants).pipe(map((liste) => (liste ?? []).map(versRestaurant).map((r) => this.v2(r))));
  }

  getById(id: number): Observable<Restaurant> {
    return this.http.get<unknown>(API_URL + ENDPOINTS.restaurant(id)).pipe(map(versRestaurant), map((r) => this.v2(r)));
  }

  /** Le backend associe un seul restaurant au compte restaurateur. */
  getMesRestaurants(): Observable<Restaurant[]> {
    return this.http.get<unknown>(API_URL + ENDPOINTS.monRestaurant).pipe(map((r) => [this.v2(versRestaurant(r))]));
  }

  /** Modifie les informations du restaurant du restaurateur connecté (US14). */
  updateMonRestaurant(actuel: Restaurant, form: RestaurantForm, nouvellePhoto = ''): Observable<Restaurant> {
    const minutes = minutesDepuisTexte(form.tempsPreparation);
    const champs: Partial<Restaurant> = {
      nom: form.nom.trim(),
      description: form.description.trim(),
      adresse: form.adresse.trim(),
      telephone: form.telephone.trim(),
      categorie: form.categorie.trim(),
      horaires: form.horaires.trim(),
      tempsPreparation: minutes !== null ? `${minutes} min` : '',
      ouvert: form.ouvert,
      statut: form.ouvert ? 'Ouvert' : 'Fermé',
      // Photo du restaurant (facultative) : une nouvelle image remplace l'ancienne.
      ...(nouvellePhoto ? { imageUrl: nouvellePhoto } : {}),
    };
    if (MODE_V2_LOCAL) {
      this.local.modifierRestaurant(actuel.id, champs);
      return of(this.local.avecRestaurant({ ...actuel, ...champs }));
    }
    return this.http.put<unknown>(API_URL + ENDPOINTS.monRestaurant, { ...champs, tempsPreparation: minutes }).pipe(
      map((reponse) => {
        const renvoye = reponse && typeof reponse === 'object' ? versRestaurant(reponse) : null;
        return renvoye && renvoye.id ? renvoye : ({ ...actuel, ...champs } as Restaurant);
      })
    );
  }

  /** Note un restaurant de 1 à 5, une seule fois par client (US17). */
  noter(id: number, note: number): Observable<void> {
    if (MODE_V2_LOCAL) {
      const client = this.auth.utilisateur;
      if (!client || !this.local.noter(id, client.id, note)) {
        return throwError(() => new HttpErrorResponse({ status: 409, error: { message: 'Vous avez déjà noté ce restaurant.' } }));
      }
      return of(undefined);
    }
    return this.http.post<unknown>(API_URL + ENDPOINTS.noterRestaurant(id), { note }).pipe(map(() => undefined));
  }

  /** Note déjà donnée par le client connecté (0 = aucune). */
  maNote(id: number): number {
    const client = this.auth.utilisateur;
    return MODE_V2_LOCAL && client ? this.local.maNote(id, client.id) : 0;
  }

  getMenu(id: number): Observable<{ restaurant: Restaurant; produits: Produit[] }> {
    return this.http.get<any>(API_URL + ENDPOINTS.menuRestaurant(id)).pipe(
      map((menu) => ({
        restaurant: this.v2(versRestaurant(menu.restaurant)),
        produits: ((menu.categories ?? []).flatMap((c: any) => (c.produits ?? []).map(versProduit)) as Produit[])
          .map((p) => (MODE_V2_LOCAL ? this.local.avecPlat(p) : p))
          .filter((p): p is Produit => p !== null),
      }))
    );
  }
}
