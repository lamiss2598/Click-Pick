import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { HttpErrorResponse } from '@angular/common/http';

import { messageErreur } from '../core/erreurs';
import { formatTempsPreparation } from '../core/format';
import { Creneau } from '../models/creneau.model';
import { Produit } from '../models/produit.model';
import { Restaurant } from '../models/restaurant.model';
import { AuthService } from '../services/auth.service';
import { CartService, aujourdhui } from '../services/cart.service';
import { CreneauService } from '../services/creneau.service';
import { RestaurantService } from '../services/restaurant.service';

@Component({
  selector: 'app-menu',
  templateUrl: './menu.component.html',
  styleUrls: ['./menu.component.css'],
})
export class MenuComponent implements OnInit {
  restaurantId = 0;
  restaurant: Restaurant | null = null;
  produits: Produit[] = [];
  creneaux: Creneau[] = [];
  chargement = true;
  chargementCreneaux = false;
  erreur = '';
  readonly aujourdhui = aujourdhui();

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private restaurants: RestaurantService,
    private creneauService: CreneauService,
    public panier: CartService,
    public auth: AuthService
  ) {}

  ngOnInit(): void {
    this.restaurantId = Number(this.route.snapshot.paramMap.get('id'));
    this.noteChoisie = this.restaurants.maNote(this.restaurantId);
    this.restaurants.getMenu(this.restaurantId).subscribe({
      next: (menu) => {
        this.restaurant = menu.restaurant;
        this.produits = menu.produits;
        this.chargement = false;
        this.allerAuPlatDemande();
        if (!menu.restaurant.ouvert) {
          this.creneaux = [];
        }
      },
      error: (e) => {
        this.erreur = messageErreur(e, 'Impossible de charger le menu.');
        this.chargement = false;
      },
    });
    if (!this.panier.dateRetrait() || this.panier.dateRetrait() < this.aujourdhui) {
      this.panier.dateRetrait.set(this.aujourdhui);
    }
    this.chargerCreneaux();
  }

  get dateSelectionnee(): string { return this.panier.dateRetrait(); }
  set dateSelectionnee(valeur: string) {
    this.panier.dateRetrait.set(valeur || this.aujourdhui);
    this.panier.heureRetrait.set('');
    this.panier.creneauId.set(null);
    this.chargerCreneaux();
  }

  get heureSelectionnee(): string { return this.panier.heureRetrait(); }

  chargerCreneaux(): void {
    if (!this.restaurantId || !this.dateSelectionnee) return;
    if (this.restaurant && !this.restaurant.ouvert) return;
    this.chargementCreneaux = true;
    this.creneauService.getDisponibles(this.restaurantId, this.dateSelectionnee).subscribe({
      next: (liste) => { this.creneaux = liste; this.chargementCreneaux = false; },
      error: (e) => {
        this.creneaux = [];
        this.chargementCreneaux = false;
        this.erreur = messageErreur(e, 'Impossible de charger les créneaux de retrait.');
      },
    });
  }

  choisirHeure(creneau: Creneau): void {
    if (!creneau.complet && creneau.placesRestantes > 0) {
      this.panier.heureRetrait.set(creneau.heure);
      this.panier.creneauId.set(creneau.id);
    }
  }

  /** Un restaurant fermé n'est pas commandable (US14). */
  get ferme(): boolean { return !!this.restaurant && !this.restaurant.ouvert; }

  get prep(): string { return this.restaurant ? formatTempsPreparation(this.restaurant.tempsPreparation) : ''; }

  ajouterAuPanier(produit: Produit): void {
    if (this.ferme) return;
    this.panier.ajouter(produit);
  }

  /** Depuis la recherche (US15) : fait défiler jusqu'au plat demandé et le met en évidence. */
  platMisEnAvant: string | null = null;
  private allerAuPlatDemande(): void {
    const fragment = this.route.snapshot.fragment;
    if (!fragment || !fragment.startsWith('plat-')) return;
    this.platMisEnAvant = fragment;
    setTimeout(() => document.getElementById(fragment)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
  }

  // ---- Notation du restaurant (US17) ----
  noteSurvol = 0;
  noteChoisie = 0;
  noteEnvoi = false;
  noteMessage = '';
  noteErreur = '';

  get peutNoter(): boolean { return this.auth.aLeRole('CLIENT'); }

  noter(valeur: number): void {
    this.noteMessage = '';
    this.noteErreur = '';
    if (!this.peutNoter || this.noteEnvoi) return;
    this.noteEnvoi = true;
    this.restaurants.noter(this.restaurantId, valeur).subscribe({
      next: () => {
        this.noteEnvoi = false;
        this.noteChoisie = valeur;
        this.noteMessage = 'Merci ! Votre note a été enregistrée.';
        // La moyenne affichée est recalculée par le serveur.
        this.restaurants.getById(this.restaurantId).subscribe({ next: (r) => (this.restaurant = r), error: () => undefined });
      },
      error: (e) => {
        this.noteEnvoi = false;
        this.noteErreur = e instanceof HttpErrorResponse && e.status === 409
          ? 'Vous avez déjà noté ce restaurant.'
          : messageErreur(e, 'Votre note n\'a pas pu être enregistrée.');
      },
    });
  }

  get panierDuRestaurant(): boolean { return this.panier.restaurantId() === this.restaurantId; }

  validerCommande(): void {
    if (!this.panier.lignes().length) return;
    if (!this.panier.creneauId()) {
      this.erreur = 'Veuillez choisir un créneau de retrait disponible.';
      return;
    }
    this.router.navigate(['/panier']);
  }
}
