import { Component, EventEmitter, Input, Output } from '@angular/core';

import { lireImageRedimensionnee } from '../../core/image';

/** Choix (facultatif) d'une photo de restaurant : aperçu, « Insérer / Changer la photo ». */
@Component({
  selector: 'app-photo-input',
  templateUrl: './photo-input.component.html',
  styleUrls: ['./photo-input.component.css'],
})
export class PhotoInputComponent {
  /** Photo actuelle (URL ou données) affichée en aperçu. */
  @Input() photo = '';
  @Input() libelle = 'Photo du restaurant';
  /** Émet l'image choisie (URL de données) ; chaîne vide si le choix est annulé. */
  @Output() photoChange = new EventEmitter<string>();

  erreur = '';
  traitement = false;
  /** Photo choisie pendant cette session (pas encore enregistrée). */
  choisie = '';

  get apercu(): string { return this.choisie || this.photo; }

  async surChoix(event: Event): Promise<void> {
    const champ = event.target as HTMLInputElement;
    const fichier = champ.files?.[0];
    champ.value = '';
    if (!fichier) {
      return;
    }
    this.erreur = '';
    this.traitement = true;
    try {
      this.choisie = await lireImageRedimensionnee(fichier);
      this.photoChange.emit(this.choisie);
    } catch (e) {
      this.erreur = e instanceof Error ? e.message : 'Image non valide.';
    } finally {
      this.traitement = false;
    }
  }

  annuler(): void {
    this.choisie = '';
    this.erreur = '';
    this.photoChange.emit('');
  }
}
