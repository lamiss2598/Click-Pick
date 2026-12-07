import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { BehaviorSubject, Observable, of, tap, throwError } from 'rxjs';
import { map } from 'rxjs/operators';

import { versSession, versUtilisateur } from '../core/api.mappers';
import { API_URL, ENDPOINTS, MODE_V2_LOCAL } from '../core/api.config';
import { LoginRequest, ProfilForm, RegisterRequest, Role, Session, Utilisateur } from '../models/utilisateur.model';
import { V2LocalStore } from './v2-local.store';

const CLE_SESSION = 'clickpick.session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly session$ = new BehaviorSubject<Session | null>(this.lireSession());
  readonly utilisateur$ = this.session$.pipe(map((s) => s?.utilisateur ?? null));

  constructor(private http: HttpClient, private local: V2LocalStore) {}

  get token(): string | null {
    return this.session$.value?.token ?? null;
  }

  get utilisateur(): Utilisateur | null {
    return this.session$.value?.utilisateur ?? null;
  }

  get estConnecte(): boolean {
    return !!this.token;
  }

  aLeRole(role: Role): boolean {
    return this.utilisateur?.role === role;
  }

  login(demande: LoginRequest): Observable<Session> {
    return this.http.post(API_URL + ENDPOINTS.login, demande).pipe(
      map(versSession),
      map((session) => this.avecProfilLocal(session)),
      tap((session) => this.enregistrer(session))
    );
  }

  /** Crée le compte puis connecte directement l'utilisateur. */
  register(demande: RegisterRequest): Observable<Session> {
    return this.http.post(API_URL + ENDPOINTS.register, demande).pipe(
      map((reponse) => {
        const session = this.avecProfilLocal(versSession(reponse));
        // Si le backend ne renvoie pas de token à l'inscription, il faudra se connecter ensuite.
        return session;
      }),
      tap((session) => {
        if (session.token) {
          this.enregistrer(session);
        }
      })
    );
  }

  /** Charge le profil du compte connecté (US13). */
  chargerProfil(): Observable<Utilisateur> {
    return this.http.get<unknown>(API_URL + ENDPOINTS.me).pipe(
      map(versUtilisateur),
      map((u) => this.avecProfilLocalUtilisateur(u)),
      tap((u) => this.mettreAJourUtilisateur(u))
    );
  }

  /** Enregistre les modifications du profil (US13) et met la session à jour. */
  modifierProfil(form: ProfilForm): Observable<Utilisateur> {
    const courant = this.utilisateur as Utilisateur;
    const corps: ProfilForm = {
      nom: form.nom.trim(),
      prenom: form.prenom.trim(),
      email: form.email.trim(),
      telephone: form.telephone.trim(),
    };
    if (MODE_V2_LOCAL) {
      // Le backend V1 ne sait pas modifier un profil : contrôle limité aux e-mails connus dans ce navigateur.
      if (this.local.emailPrisParUnAutre(courant.id, corps.email)) {
        return throwError(() => new HttpErrorResponse({ status: 409, error: { message: 'Cette adresse e-mail est déjà utilisée par un autre compte.' } }));
      }
      this.local.enregistrerProfil(courant.id, corps);
      this.local.memoriserEmail(courant.id, corps.email);
      const utilisateur: Utilisateur = { ...courant, ...corps };
      this.mettreAJourUtilisateur(utilisateur);
      return of(utilisateur);
    }
    return this.http.put<any>(API_URL + ENDPOINTS.me, corps).pipe(
      map((reponse) => {
        const brut = reponse?.utilisateur ?? reponse;
        const renvoye = brut && typeof brut === 'object' && brut.email ? versUtilisateur(brut) : null;
        const utilisateur: Utilisateur = { ...courant, ...corps, ...(renvoye ?? {}) };
        // Si l'e-mail change, le serveur peut émettre un nouveau jeton.
        const nouveauToken = reponse && typeof reponse === 'object' ? (reponse.token ?? reponse.accessToken ?? reponse.jwt) : null;
        if (nouveauToken && this.session$.value) {
          this.enregistrer({ ...this.session$.value, token: String(nouveauToken), utilisateur });
        } else {
          this.mettreAJourUtilisateur(utilisateur);
        }
        return utilisateur;
      })
    );
  }

  private avecProfilLocalUtilisateur(u: Utilisateur): Utilisateur {
    if (!MODE_V2_LOCAL) {
      return u;
    }
    this.local.memoriserEmail(u.id, u.email);
    const profil = this.local.profil(u.id);
    return profil ? { ...u, ...profil } : u;
  }

  private avecProfilLocal(session: Session): Session {
    return { ...session, utilisateur: this.avecProfilLocalUtilisateur(session.utilisateur) };
  }

  private mettreAJourUtilisateur(utilisateur: Utilisateur): void {
    const session = this.session$.value;
    if (session) {
      this.enregistrer({ ...session, utilisateur });
    }
  }

  logout(): void {
    localStorage.removeItem(CLE_SESSION);
    this.session$.next(null);
  }

  private enregistrer(session: Session): void {
    localStorage.setItem(CLE_SESSION, JSON.stringify(session));
    this.session$.next(session);
  }

  private lireSession(): Session | null {
    try {
      const brut = localStorage.getItem(CLE_SESSION);
      return brut ? (JSON.parse(brut) as Session) : null;
    } catch {
      return null;
    }
  }
}
