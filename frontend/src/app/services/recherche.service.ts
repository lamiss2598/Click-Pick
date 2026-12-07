import { Injectable } from '@angular/core';
import { Observable, catchError, forkJoin, map, of, shareReplay, switchMap } from 'rxjs';

import { Produit } from '../models/produit.model';
import { Restaurant } from '../models/restaurant.model';
import { RestaurantService } from './restaurant.service';

export interface PlatTrouve {
  produit: Produit;
  restaurant: Restaurant;
}

export interface ResultatsRecherche {
  restaurants: Restaurant[];
  plats: PlatTrouve[];
}

/** Retire les accents et la casse pour comparer « Café » et « cafe ». */
export function normaliser(texte: string): string {
  return (texte ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

/** Recherche (US15) par nom de restaurant ou de plat, à partir des menus publiés. */
@Injectable({ providedIn: 'root' })
export class RechercheService {
  private catalogue$: Observable<PlatTrouve[]> | null = null;
  private restaurants$: Observable<Restaurant[]> | null = null;

  constructor(private restaurants: RestaurantService) {}

  /** Recharge les données à la prochaine recherche (ex. après un changement de menu). */
  invalider(): void {
    this.catalogue$ = null;
    this.restaurants$ = null;
  }

  rechercher(terme: string): Observable<ResultatsRecherche> {
    const q = normaliser(terme);
    if (!q) {
      return of({ restaurants: [], plats: [] });
    }
    return this.charger().pipe(
      map(({ restaurants, plats }) => ({
        restaurants: restaurants.filter((r) => normaliser(r.nom).includes(q)),
        plats: plats.filter((p) => normaliser(p.produit.nom).includes(q)),
      }))
    );
  }

  private charger(): Observable<ResultatsRecherche> {
    if (!this.restaurants$) {
      this.restaurants$ = this.restaurants.getAll().pipe(shareReplay({ bufferSize: 1, refCount: false }));
    }
    if (!this.catalogue$) {
      this.catalogue$ = this.restaurants$.pipe(
        switchMap((liste) =>
          liste.length === 0
            ? of([] as PlatTrouve[])
            : forkJoin(
                liste.map((restaurant) =>
                  this.restaurants.getMenu(restaurant.id).pipe(
                    map((menu) => menu.produits.map((produit) => ({ produit, restaurant }))),
                    catchError(() => of([] as PlatTrouve[]))
                  )
                )
              ).pipe(map((groupes) => groupes.flat()))
        ),
        shareReplay({ bufferSize: 1, refCount: false })
      );
    }
    return forkJoin({ restaurants: this.restaurants$, plats: this.catalogue$ });
  }
}
