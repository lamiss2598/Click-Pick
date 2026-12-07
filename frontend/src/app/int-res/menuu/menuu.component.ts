import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subject, filter, switchMap, takeUntil, tap } from 'rxjs';

import { messageErreur } from '../../core/erreurs';
import { Produit, ProduitForm } from '../../models/produit.model';
import { Restaurant } from '../../models/restaurant.model';
import { ProduitService } from '../../services/produit.service';
import { RechercheService } from '../../services/recherche.service';
import { EspaceRestaurateurService } from '../espace-restaurateur.service';

@Component({
  selector: 'app-menuu',
  templateUrl: './menuu.component.html',
  styleUrls: ['./menuu.component.css'],
})
export class MenuuComponent implements OnInit, OnDestroy {
  restaurant: Restaurant | null = null;
  plats: Produit[] = [];
  chargement = false;
  envoi = false;
  erreur = '';
  message = '';
  formulaire: ProduitForm = this.formulaireVide();
  /** Plat en cours de modification (null = ajout d'un nouveau plat). */
  enEdition: Produit | null = null;
  /** Plat dont la suppression attend une confirmation. */
  aSupprimer: Produit | null = null;
  suppressionEnCours = false;
  private fin$ = new Subject<void>();

  constructor(
    private espace: EspaceRestaurateurService,
    private produits: ProduitService,
    private recherche: RechercheService
  ) {}

  ngOnInit(): void {
    this.espace.selection$
      .pipe(
        filter((r): r is Restaurant => r !== null),
        tap((r) => { this.restaurant = r; this.chargement = true; }),
        switchMap(() => this.produits.getMesProduits()),
        takeUntil(this.fin$)
      )
      .subscribe({
        next: (liste) => { this.plats = liste; this.chargement = false; },
        error: (e) => { this.erreur = messageErreur(e, 'Impossible de charger les plats.'); this.chargement = false; },
      });
  }

  ngOnDestroy(): void { this.fin$.next(); this.fin$.complete(); }

  get categories(): string[] { return [...new Set(this.plats.map((p) => p.categorie).filter(Boolean))]; }

  get titreFormulaire(): string {
    return this.enEdition ? `Modifier « ${this.enEdition.nom} »` : 'Ajouter un nouveau plat';
  }

  private valider(): string {
    const f = this.formulaire;
    if (!f.nom.trim() || !f.categorie.trim()) {
      return 'Le nom et la catégorie sont obligatoires.';
    }
    if (!(Number(f.prix) > 0)) {
      return 'Le prix doit être supérieur à 0.';
    }
    return '';
  }

  /** Ajoute un plat (US03) ou enregistre les modifications d'un plat existant (US12). */
  enregistrer(): void {
    this.erreur = '';
    this.message = '';
    const probleme = this.valider();
    if (probleme) {
      this.erreur = probleme;
      return;
    }
    this.envoi = true;
    if (this.enEdition) {
      const id = this.enEdition.id;
      this.produits.update(this.enEdition, this.formulaire).subscribe({
        next: (plat) => {
          this.plats = this.plats.map((p) => (p.id === id ? { ...p, ...plat, id } : p));
          this.envoi = false;
          this.message = 'Le plat a été modifié. Les clients voient déjà la nouvelle version.';
          this.annulerEdition();
          this.recherche.invalider();
        },
        error: (e) => { this.envoi = false; this.erreur = messageErreur(e, 'Le plat n’a pas pu être modifié.'); },
      });
      return;
    }
    this.produits.create(this.formulaire).subscribe({
      next: (plat) => {
        this.plats = [...this.plats, plat];
        this.formulaire = this.formulaireVide();
        this.envoi = false;
        this.message = 'Le plat a été ajouté au menu.';
        this.recherche.invalider();
      },
      error: (e) => { this.envoi = false; this.erreur = messageErreur(e, 'Le plat n’a pas pu être ajouté.'); },
    });
  }

  modifier(plat: Produit): void {
    this.erreur = '';
    this.message = '';
    this.enEdition = plat;
    this.formulaire = {
      nom: plat.nom,
      description: plat.description,
      prix: plat.prix,
      image: plat.image,
      categorie: plat.categorie,
      disponible: plat.disponible,
    };
    document.getElementById('formulaire-plat')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  annulerEdition(): void {
    this.enEdition = null;
    this.formulaire = this.formulaireVide();
  }

  demanderSuppression(plat: Produit): void {
    this.erreur = '';
    this.message = '';
    this.aSupprimer = plat;
  }

  annulerSuppression(): void {
    if (!this.suppressionEnCours) {
      this.aSupprimer = null;
    }
  }

  /** Suppression effective, uniquement après confirmation. */
  confirmerSuppression(): void {
    const plat = this.aSupprimer;
    if (!plat) {
      return;
    }
    this.suppressionEnCours = true;
    this.produits.delete(plat.id).subscribe({
      next: () => {
        this.plats = this.plats.filter((p) => p.id !== plat.id);
        if (this.enEdition?.id === plat.id) {
          this.annulerEdition();
        }
        this.suppressionEnCours = false;
        this.aSupprimer = null;
        this.message = `« ${plat.nom} » a été supprimé du menu.`;
        this.recherche.invalider();
      },
      error: (e) => {
        this.suppressionEnCours = false;
        this.aSupprimer = null;
        this.erreur = messageErreur(e, 'Le plat n’a pas pu être supprimé.');
      },
    });
  }

  private formulaireVide(): ProduitForm {
    return { nom: '', description: '', prix: 0, image: '', categorie: '', disponible: true };
  }
}
