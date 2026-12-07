import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';

import { messageErreur } from '../../core/erreurs';
import { ProfilForm } from '../../models/utilisateur.model';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-profil-client',
  templateUrl: './profil-client.component.html',
  styleUrls: ['./profil-client.component.css'],
})
export class ProfilClientComponent implements OnInit {
  form: ProfilForm = { nom: '', prenom: '', email: '', telephone: '' };
  chargement = true;
  envoi = false;
  erreur = '';
  message = '';

  constructor(private auth: AuthService) {}

  ngOnInit(): void {
    this.remplir();
    this.auth.chargerProfil().subscribe({
      next: () => { this.remplir(); this.chargement = false; },
      error: () => { this.chargement = false; }, // on garde les données de la session
    });
  }

  private remplir(): void {
    const u = this.auth.utilisateur;
    if (u) {
      this.form = { nom: u.nom, prenom: u.prenom, email: u.email, telephone: u.telephone };
    }
  }

  emailValide(email: string): boolean { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email); }

  enregistrer(): void {
    this.erreur = '';
    this.message = '';
    const f = this.form;
    if (!f.nom.trim() || !f.prenom.trim() || !f.email.trim()) {
      this.erreur = 'Le nom, le prénom et l\'e-mail sont obligatoires.';
      return;
    }
    if (!this.emailValide(f.email.trim())) {
      this.erreur = 'Veuillez saisir une adresse e-mail valide.';
      return;
    }
    if (f.telephone.trim() && !/^[+\d][\d\s.\-()]{5,19}$/.test(f.telephone.trim())) {
      this.erreur = 'Numéro de téléphone invalide.';
      return;
    }
    this.envoi = true;
    this.auth.modifierProfil(f).subscribe({
      next: () => { this.envoi = false; this.remplir(); this.message = 'Votre profil a été mis à jour.'; },
      error: (e) => {
        this.envoi = false;
        this.erreur = e instanceof HttpErrorResponse && e.status === 409
          ? 'Cette adresse e-mail est déjà utilisée par un autre compte.'
          : messageErreur(e, 'Le profil n\'a pas pu être enregistré.');
      },
    });
  }
}
