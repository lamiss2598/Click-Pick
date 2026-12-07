import { Component, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';

import { messageErreur } from '../core/erreurs';
import { Commande, NouvelleCommande } from '../models/commande.model';
import { Restaurant } from '../models/restaurant.model';
import { AuthService } from '../services/auth.service';
import { CartService } from '../services/cart.service';
import { CommandeService } from '../services/commande.service';
import { CarteBancaire, ErreurPaiement, ModePaiement, PaiementService, formaterNumero } from '../services/paiement.service';
import { RestaurantService } from '../services/restaurant.service';

@Component({
  selector: 'app-panier',
  templateUrl: './panier.html',
  styleUrls: ['./panier.css'],
})
export class PanierComponent implements OnInit {
  restaurant: Restaurant | null = null;

  envoiEnCours = signal(false);
  commandePassee = signal(false);
  derniereCommande = signal<Commande | null>(null);
  paiementEffectue = signal(false);
  /** Paiement facultatif : sur place au retrait (par défaut) ou en ligne par carte. */
  modePaiement: ModePaiement = 'SUR_PLACE';
  carte: CarteBancaire = { numero: '', cvc: '' };
  erreur = signal('');

  constructor(
    public panier: CartService,
    public auth: AuthService,
    private restaurants: RestaurantService,
    private commandes: CommandeService,
    private paiement: PaiementService,
    private router: Router
  ) {}

  ngOnInit(): void {
    const id = this.panier.restaurantId();
    if (id !== null) {
      this.restaurants.getById(id).subscribe({
        next: (r) => (this.restaurant = r),
        error: () => (this.restaurant = null),
      });
    }
  }

  get utilisateur() {
    return this.auth.utilisateur;
  }

  get peutCommander(): boolean {
    return this.auth.aLeRole('CLIENT');
  }

  get ferme(): boolean {
    return !!this.restaurant && !this.restaurant.ouvert;
  }

  formaterNumero(): void {
    this.carte.numero = formaterNumero(this.carte.numero);
  }

  formaterCvc(): void {
    this.carte.cvc = this.carte.cvc.replace(/\D/g, '').slice(0, 3);
  }

  get enLigne(): boolean {
    return this.modePaiement === 'EN_LIGNE';
  }

  get retraitComplet(): boolean {
    return !!this.panier.creneauId();
  }

  get retraitAffiche(): string {
    return this.retraitComplet ? `${this.panier.dateRetrait()} à ${this.panier.heureRetrait()}` : 'Non choisi';
  }

  vider(): void {
    if (confirm('Supprimer tous les articles du panier ?')) {
      this.panier.vider();
    }
  }

  allerConnexion(): void {
    this.router.navigate(['/auth'], { queryParams: { returnUrl: '/panier' } });
  }

  confirmer(): void {
    this.erreur.set('');

    const restaurantId = this.panier.restaurantId();
    const client = this.auth.utilisateur;

    if (this.panier.lignes().length === 0 || restaurantId === null) {
      return;
    }
    if (!client) {
      this.allerConnexion();
      return;
    }
    if (!this.retraitComplet) {
      this.erreur.set('Veuillez choisir une date et une heure de retrait depuis le menu du restaurant.');
      return;
    }

    if (this.ferme) {
      this.erreur.set('Ce restaurant est fermé : la commande est impossible.');
      return;
    }
    const total = this.panier.total();
    const lignes = this.panier.lignes().map((l) => ({ produitId: l.produit.id, quantite: l.quantite }));
    const creneauId = this.panier.creneauId()!;
    const commande: NouvelleCommande = { restaurantId, creneauId, lignes };

    // Paiement au retrait : la commande est enregistrée directement.
    if (!this.enLigne) {
      this.enregistrerCommande(commande, { mode: 'SUR_PLACE' });
      return;
    }

    // Paiement en ligne : 16 chiffres + CVC à 3 chiffres. En cas d'échec, AUCUNE commande n'est créée.
    const probleme = this.paiement.verifierSaisie(this.carte);
    if (probleme) {
      this.erreur.set(probleme);
      return;
    }
    this.envoiEnCours.set(true);
    this.paiement.payer(this.carte, total).subscribe({
      next: (resultat) => this.enregistrerCommande(commande, { mode: 'CARTE', reference: resultat.reference }),
      error: (e) => {
        this.envoiEnCours.set(false);
        this.erreur.set(e instanceof ErreurPaiement ? e.message : 'Le paiement a échoué. Aucune commande n\'a été créée.');
      },
    });
  }

  private enregistrerCommande(commande: NouvelleCommande, paiement: { mode: 'CARTE' | 'SUR_PLACE'; reference?: string }): void {
    this.envoiEnCours.set(true);
    this.commandes.creer(commande, paiement).subscribe({
      next: (creee) => {
        this.envoiEnCours.set(false);
        this.derniereCommande.set(creee);
        this.paiementEffectue.set(paiement.mode === 'CARTE');
        this.commandePassee.set(true);
        this.carte = { numero: '', cvc: '' };
        this.panier.vider();
      },
      error: (e) => {
        this.envoiEnCours.set(false);
        this.erreur.set(messageErreur(e, 'La commande n\'a pas pu être enregistrée.'));
      },
    });
  }
}
