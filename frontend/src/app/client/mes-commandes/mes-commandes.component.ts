import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subject, catchError, forkJoin, interval, of, startWith, switchMap, takeUntil } from 'rxjs';

import { messageErreur } from '../../core/erreurs';
import { Commande, ETAPES_CLIENT, StatutCommande, StatutClient, libelleStatutClient, statutClient } from '../../models/commande.model';
import { Restaurant } from '../../models/restaurant.model';
import { CommandeService } from '../../services/commande.service';
import { RestaurantService } from '../../services/restaurant.service';

@Component({
  selector: 'app-mes-commandes',
  templateUrl: './mes-commandes.component.html',
  styleUrls: ['./mes-commandes.component.css'],
})
export class MesCommandesComponent implements OnInit, OnDestroy {
  commandes: Commande[] = [];
  chargement = true;
  erreur = '';
  ouverte: number | null = null;
  readonly etapes = ETAPES_CLIENT;
  private noms = new Map<number, string>();
  private fin$ = new Subject<void>();

  constructor(private service: CommandeService, private restaurants: RestaurantService) {}

  ngOnInit(): void {
    // Le statut est rafraîchi automatiquement pour rester à jour (US11, critère 2).
    interval(15000).pipe(
      startWith(0),
      switchMap(() =>
        forkJoin({
          commandes: this.service.getCommandesClient(),
          restaurants: this.noms.size ? of(null) : this.restaurants.getAll().pipe(catchError(() => of([] as Restaurant[]))),
        }).pipe(catchError((e) => { this.erreur = messageErreur(e, 'Impossible de charger vos commandes.'); return of(null); }))
      ),
      takeUntil(this.fin$)
    ).subscribe((res) => {
      this.chargement = false;
      if (!res) {
        return;
      }
      this.erreur = '';
      res.restaurants?.forEach((r) => this.noms.set(r.id, r.nom));
      this.commandes = res.commandes
        .map((c) => ({ ...c, restaurantNom: c.restaurantNom || this.noms.get(c.restaurantId) || 'Restaurant' }))
        .sort((a, b) => b.id - a.id);
    });
  }

  ngOnDestroy(): void { this.fin$.next(); this.fin$.complete(); }

  /** Libellé affiché au client : En cours / Prête / Reçue. */
  libelle(statut: StatutCommande): string { return libelleStatutClient(statut); }

  /** Statut simplifié (sert aux couleurs du badge). */
  statutClient(statut: StatutCommande): StatutClient { return statutClient(statut); }

  bascule(id: number): void { this.ouverte = this.ouverte === id ? null : id; }

  /** Position du statut dans le cycle (pour la barre de progression). */
  rang(statut: StatutCommande): number { return ETAPES_CLIENT.findIndex((e) => e.valeur === statutClient(statut)); }
}
