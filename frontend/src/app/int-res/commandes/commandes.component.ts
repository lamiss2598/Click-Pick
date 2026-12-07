import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subject, interval, startWith, switchMap, takeUntil, catchError, of } from 'rxjs';

import { messageErreur } from '../../core/erreurs';
import { CYCLE_STATUTS, Commande, StatutCommande, libelleStatut, statutSuivant } from '../../models/commande.model';
import { CommandeService } from '../../services/commande.service';

@Component({
  selector: 'app-commandes',
  templateUrl: './commandes.component.html',
  styleUrls: ['./commandes.component.css'],
})
export class CommandesComponent implements OnInit, OnDestroy {
  commandes: Commande[] = [];
  filtre: StatutCommande | 'TOUTES' = 'TOUTES';
  readonly filtres = CYCLE_STATUTS;
  chargement = false;
  erreur = '';
  message = '';
  enCours = new Set<number>();
  private fin$ = new Subject<void>();

  constructor(private service: CommandeService) {}

  ngOnInit(): void {
    this.chargement = true;
    // Rafraîchissement automatique : une nouvelle commande apparaît sans recharger la page.
    interval(20000).pipe(
      startWith(0),
      switchMap(() => this.service.getMesCommandes().pipe(catchError((e) => { this.erreur = messageErreur(e, 'Impossible de charger les commandes.'); return of(null); }))),
      takeUntil(this.fin$)
    ).subscribe((liste) => {
      this.chargement = false;
      if (liste) {
        this.erreur = '';
        this.commandes = liste;
      }
    });
  }

  ngOnDestroy(): void { this.fin$.next(); this.fin$.complete(); }

  libelle(statut: StatutCommande): string { return libelleStatut(statut); }

  get commandesAffichees(): Commande[] {
    return this.filtre === 'TOUTES' ? this.commandes : this.commandes.filter((c) => c.statut === this.filtre);
  }

  compter(statut: StatutCommande): number {
    return this.commandes.filter((c) => c.statut === statut).length;
  }

  suivant(commande: Commande): StatutCommande | null { return statutSuivant(commande.statut); }

  resumeProduits(commande: Commande): string {
    return commande.lignes.map((l) => `${l.produitNom} × ${l.quantite}`).join(', ');
  }

  avancer(commande: Commande): void {
    const prochain = statutSuivant(commande.statut);
    if (!prochain || this.enCours.has(commande.id)) {
      return;
    }
    this.erreur = '';
    this.message = '';
    this.enCours.add(commande.id);
    this.service.changerStatut(commande.id, prochain).subscribe({
      next: (statut) => {
        this.enCours.delete(commande.id);
        this.commandes = this.commandes.map((c) => (c.id === commande.id ? { ...c, statut } : c));
        this.message = `Commande #${commande.id} : ${libelleStatut(statut)}.`;
      },
      error: (e) => {
        this.enCours.delete(commande.id);
        this.erreur = messageErreur(e, 'Le statut n\'a pas pu être modifié.');
      },
    });
  }
}
