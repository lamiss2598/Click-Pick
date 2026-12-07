import { Injectable } from '@angular/core';

import { Commande, StatutCommande } from '../models/commande.model';
import { Produit } from '../models/produit.model';
import { Restaurant } from '../models/restaurant.model';
import { ProfilForm } from '../models/utilisateur.model';

/** Champs d'un plat que le restaurateur peut modifier (US12). */
export type ModificationPlat = Partial<Pick<Produit, 'nom' | 'description' | 'prix' | 'image' | 'categorie' | 'disponible'>>;

/**
 * Données de la V2 enregistrées dans le navigateur tant que le backend V1 n'expose pas les routes V2
 * (voir MODE_V2_LOCAL dans api.config.ts). Elles sont appliquées PAR-DESSUS les données réelles de l'API :
 * rien n'est écrit dans la base Oracle. Valable pour un même navigateur (démo en local).
 */
@Injectable({ providedIn: 'root' })
export class V2LocalStore {
  private static readonly PREFIXE = 'clickpick.v2.';
  /** Repli en mémoire si localStorage est indisponible (navigation privée, quota…). */
  private memoire = new Map<string, string>();

  private lire<T>(cle: string, defaut: T): T {
    const nom = V2LocalStore.PREFIXE + cle;
    try {
      const brut = localStorage.getItem(nom) ?? this.memoire.get(nom);
      return brut ? (JSON.parse(brut) as T) : defaut;
    } catch {
      return defaut;
    }
  }

  private ecrire(cle: string, valeur: unknown): void {
    const nom = V2LocalStore.PREFIXE + cle;
    const texte = JSON.stringify(valeur);
    this.memoire.set(nom, texte);
    try {
      localStorage.setItem(nom, texte);
    } catch {
      /* mémoire seulement */
    }
  }

  // ---------------------------------------------------------------- commandes (US10, US11)

  definirStatut(commandeId: number, statut: StatutCommande): void {
    const statuts = this.lire<Record<string, StatutCommande>>('statuts', {});
    statuts[String(commandeId)] = statut;
    this.ecrire('statuts', statuts);
  }

  /** Applique le statut modifié par le restaurateur (le statut réel du backend reste « Reçue »). */
  avecStatut(commande: Commande): Commande {
    const statut = this.lire<Record<string, StatutCommande>>('statuts', {})[String(commande.id)];
    return statut ? { ...commande, statut } : commande;
  }

  commandesClient(clientId: number): Commande[] {
    return (this.lire<Record<string, Commande[]>>('commandesClient', {})[String(clientId)] ?? []).map((c) => this.avecStatut(c));
  }

  ajouterCommandeClient(clientId: number, commande: Commande): void {
    const toutes = this.lire<Record<string, Commande[]>>('commandesClient', {});
    const liste = (toutes[String(clientId)] ?? []).filter((c) => c.id !== commande.id);
    toutes[String(clientId)] = [commande, ...liste];
    this.ecrire('commandesClient', toutes);
  }

  // ---------------------------------------------------------------- plats (US12)

  modifierPlat(id: number, champs: ModificationPlat): void {
    const modifs = this.lire<Record<string, ModificationPlat>>('plats', {});
    modifs[String(id)] = { ...(modifs[String(id)] ?? {}), ...champs };
    this.ecrire('plats', modifs);
  }

  supprimerPlat(id: number): void {
    const supprimes = this.lire<number[]>('platsSupprimes', []);
    if (!supprimes.includes(id)) {
      this.ecrire('platsSupprimes', [...supprimes, id]);
    }
  }

  /** Plat avec ses modifications, ou null s'il a été supprimé. */
  avecPlat(plat: Produit): Produit | null {
    if (this.lire<number[]>('platsSupprimes', []).includes(plat.id)) {
      return null;
    }
    const modif = this.lire<Record<string, ModificationPlat>>('plats', {})[String(plat.id)];
    return modif ? { ...plat, ...modif } : plat;
  }

  // ---------------------------------------------------------------- restaurant (US14, US17)

  modifierRestaurant(id: number, champs: Partial<Restaurant>): void {
    const modifs = this.lire<Record<string, Partial<Restaurant>>>('restaurants', {});
    modifs[String(id)] = { ...(modifs[String(id)] ?? {}), ...champs };
    this.ecrire('restaurants', modifs);
  }

  /** Restaurant avec ses informations modifiées et la moyenne des notes (la note d'origine compte pour une voix). */
  avecRestaurant(restaurant: Restaurant): Restaurant {
    const modif = this.lire<Record<string, Partial<Restaurant>>>('restaurants', {})[String(restaurant.id)];
    const resultat = modif ? { ...restaurant, ...modif } : { ...restaurant };
    const notes = Object.values(this.lire<Record<string, Record<string, number>>>('notes', {})[String(restaurant.id)] ?? {});
    if (notes.length > 0) {
      const somme = notes.reduce((a, n) => a + n, 0);
      resultat.rate = Math.round(((Number(restaurant.rate) + somme) / (notes.length + 1)) * 10) / 10;
    }
    return resultat;
  }

  maNote(restaurantId: number, clientId: number): number {
    return this.lire<Record<string, Record<string, number>>>('notes', {})[String(restaurantId)]?.[String(clientId)] ?? 0;
  }

  /** Une note par client et par restaurant : renvoie false si ce client a déjà noté. */
  noter(restaurantId: number, clientId: number, note: number): boolean {
    const notes = this.lire<Record<string, Record<string, number>>>('notes', {});
    const duResto = notes[String(restaurantId)] ?? {};
    if (duResto[String(clientId)]) {
      return false;
    }
    notes[String(restaurantId)] = { ...duResto, [String(clientId)]: note };
    this.ecrire('notes', notes);
    return true;
  }

  // ---------------------------------------------------------------- profil client (US13)

  profil(utilisateurId: number): ProfilForm | null {
    return this.lire<Record<string, ProfilForm>>('profils', {})[String(utilisateurId)] ?? null;
  }

  enregistrerProfil(utilisateurId: number, profil: ProfilForm): void {
    const profils = this.lire<Record<string, ProfilForm>>('profils', {});
    profils[String(utilisateurId)] = profil;
    this.ecrire('profils', profils);
  }

  /** E-mails connus dans ce navigateur (comptes connectés ou modifiés), pour refuser un doublon. */
  memoriserEmail(utilisateurId: number, email: string): void {
    const emails = this.lire<Record<string, string>>('emails', {});
    emails[String(utilisateurId)] = email.trim().toLowerCase();
    this.ecrire('emails', emails);
  }

  emailPrisParUnAutre(utilisateurId: number, email: string): boolean {
    const cible = email.trim().toLowerCase();
    return Object.entries(this.lire<Record<string, string>>('emails', {}))
      .some(([id, e]) => Number(id) !== utilisateurId && e === cible);
  }
}
