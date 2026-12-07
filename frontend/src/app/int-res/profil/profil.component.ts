import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subject, filter, takeUntil } from 'rxjs';

import { CATEGORIES_STANDARD, CATEGORIE_AUTRE, composerCategorie, decomposerCategorie } from '../../core/categories';
import { messageErreur } from '../../core/erreurs';
import { formatTempsPreparation, minutesDepuisTexte } from '../../core/format';
import { Restaurant, RestaurantForm } from '../../models/restaurant.model';
import { ProfilForm } from '../../models/utilisateur.model';
import { AuthService } from '../../services/auth.service';
import { RechercheService } from '../../services/recherche.service';
import { RestaurantService } from '../../services/restaurant.service';
import { EspaceRestaurateurService } from '../espace-restaurateur.service';

@Component({
  selector: 'app-profil',
  templateUrl: './profil.component.html',
  styleUrls: ['./profil.component.css'],
})
export class ProfilComponent implements OnInit, OnDestroy {
  readonly categories = [...CATEGORIES_STANDARD, CATEGORIE_AUTRE];

  // ---- Profil du restaurant (US14)
  restaurant: Restaurant | null = null;
  form: RestaurantForm = this.formVide();
  choixCategorie = CATEGORIES_STANDARD[0];
  specialiteAutre = '';
  nouvellePhoto = '';
  edition = false;
  envoi = false;
  erreur = '';
  message = '';

  // ---- Compte du restaurateur
  compte: ProfilForm = { nom: '', prenom: '', email: '', telephone: '' };
  editionCompte = false;
  envoiCompte = false;
  erreurCompte = '';
  messageCompte = '';

  private fin$ = new Subject<void>();

  constructor(
    private espace: EspaceRestaurateurService,
    private service: RestaurantService,
    private auth: AuthService,
    private recherche: RechercheService
  ) {}

  ngOnInit(): void {
    this.espace.selection$.pipe(filter((r): r is Restaurant => r !== null), takeUntil(this.fin$))
      .subscribe((r) => {
        this.restaurant = r;
        if (!this.edition) {
          this.remplirFormulaire(r);
        }
      });
    this.remplirCompte();
    this.auth.chargerProfil().subscribe({ next: () => { if (!this.editionCompte) { this.remplirCompte(); } }, error: () => undefined });
  }

  ngOnDestroy(): void { this.fin$.next(); this.fin$.complete(); }

  get utilisateur() { return this.auth.utilisateur; }

  prep(r: Restaurant): string { return formatTempsPreparation(r.tempsPreparation); }

  // ------------------------------------------------------------------ restaurant

  private remplirFormulaire(r: Restaurant): void {
    const { choix, precision } = decomposerCategorie(r.categorie);
    this.choixCategorie = choix;
    this.specialiteAutre = precision;
    this.nouvellePhoto = '';
    this.form = {
      nom: r.nom,
      description: r.description,
      adresse: r.adresse,
      telephone: r.telephone,
      categorie: r.categorie,
      horaires: r.horaires,
      tempsPreparation: minutesDepuisTexte(r.tempsPreparation)?.toString() ?? '',
      ouvert: r.ouvert,
    };
  }

  modifier(): void {
    if (!this.restaurant) { return; }
    this.erreur = '';
    this.message = '';
    this.remplirFormulaire(this.restaurant);
    this.edition = true;
  }

  annuler(): void {
    this.edition = false;
    this.erreur = '';
    if (this.restaurant) { this.remplirFormulaire(this.restaurant); }
  }

  enregistrer(): void {
    this.erreur = '';
    this.message = '';
    if (!this.restaurant) {
      return;
    }
    const f = this.form;
    f.categorie = composerCategorie(this.choixCategorie, this.specialiteAutre);
    if (!f.nom.trim() || !f.adresse.trim() || !f.categorie.trim()) {
      this.erreur = 'Le nom, l\'adresse et la spécialité sont obligatoires.';
      return;
    }
    if (f.telephone.trim() && !/^[+\d][\d\s.\-()]{5,19}$/.test(f.telephone.trim())) {
      this.erreur = 'Numéro de téléphone invalide.';
      return;
    }
    if (f.tempsPreparation.trim() && !(Number(f.tempsPreparation) > 0)) {
      this.erreur = 'Le temps de préparation doit être un nombre de minutes supérieur à 0.';
      return;
    }
    this.envoi = true;
    this.service.updateMonRestaurant(this.restaurant, f, this.nouvellePhoto).subscribe({
      next: (r) => {
        this.envoi = false;
        this.edition = false;
        this.espace.remplacer(r);
        this.recherche.invalider();
        this.message = r.ouvert
          ? 'Profil du restaurant enregistré. Les modifications sont visibles sur l\'accueil et sur la page du restaurant.'
          : 'Profil enregistré. Votre restaurant est signalé « Fermé » : les clients ne peuvent plus commander.';
      },
      error: (e) => { this.envoi = false; this.erreur = messageErreur(e, 'Le profil n\'a pas pu être enregistré.'); },
    });
  }

  // ------------------------------------------------------------------ compte du restaurateur

  private remplirCompte(): void {
    const u = this.auth.utilisateur;
    if (u) {
      this.compte = { nom: u.nom, prenom: u.prenom, email: u.email, telephone: u.telephone };
    }
  }

  modifierCompte(): void {
    this.erreurCompte = '';
    this.messageCompte = '';
    this.remplirCompte();
    this.editionCompte = true;
  }

  annulerCompte(): void {
    this.editionCompte = false;
    this.erreurCompte = '';
    this.remplirCompte();
  }

  enregistrerCompte(): void {
    this.erreurCompte = '';
    this.messageCompte = '';
    const c = this.compte;
    if (!c.nom.trim() || !c.prenom.trim() || !c.email.trim()) {
      this.erreurCompte = 'Le nom, le prénom et l\'e-mail sont obligatoires.';
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email.trim())) {
      this.erreurCompte = 'Veuillez saisir une adresse e-mail valide.';
      return;
    }
    if (c.telephone.trim() && !/^[+\d][\d\s.\-()]{5,19}$/.test(c.telephone.trim())) {
      this.erreurCompte = 'Numéro de téléphone invalide.';
      return;
    }
    this.envoiCompte = true;
    this.auth.modifierProfil(c).subscribe({
      next: () => {
        this.envoiCompte = false;
        this.editionCompte = false;
        this.remplirCompte();
        this.messageCompte = 'Vos informations personnelles ont été mises à jour.';
      },
      error: (e) => {
        this.envoiCompte = false;
        this.erreurCompte = e instanceof HttpErrorResponse && e.status === 409
          ? 'Cette adresse e-mail est déjà utilisée par un autre compte.'
          : messageErreur(e, 'Les informations n\'ont pas pu être enregistrées.');
      },
    });
  }

  private formVide(): RestaurantForm {
    return { nom: '', description: '', adresse: '', telephone: '', categorie: '', horaires: '', tempsPreparation: '', ouvert: true };
  }
}
