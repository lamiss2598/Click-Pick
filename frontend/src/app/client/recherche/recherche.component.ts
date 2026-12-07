import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, catchError, debounceTime, distinctUntilChanged, of, switchMap, takeUntil, tap } from 'rxjs';

import { messageErreur } from '../../core/erreurs';
import { formatTempsPreparation } from '../../core/format';
import { RechercheService, ResultatsRecherche } from '../../services/recherche.service';

@Component({
  selector: 'app-recherche',
  templateUrl: './recherche.component.html',
  styleUrls: ['./recherche.component.css'],
})
export class RechercheComponent implements OnInit, OnDestroy {
  terme = '';
  resultats: ResultatsRecherche = { restaurants: [], plats: [] };
  chargement = false;
  erreur = '';
  private saisie$ = new Subject<string>();
  private fin$ = new Subject<void>();

  constructor(private route: ActivatedRoute, private router: Router, private service: RechercheService) {}

  ngOnInit(): void {
    this.saisie$.pipe(
      debounceTime(250),
      distinctUntilChanged(),
      tap(() => { this.chargement = true; this.erreur = ''; }),
      switchMap((q) => this.service.rechercher(q).pipe(
        catchError((e) => { this.erreur = messageErreur(e, 'La recherche a échoué.'); return of({ restaurants: [], plats: [] } as ResultatsRecherche); })
      )),
      takeUntil(this.fin$)
    ).subscribe((res) => { this.resultats = res; this.chargement = false; });

    this.route.queryParamMap.pipe(takeUntil(this.fin$)).subscribe((p) => {
      this.terme = p.get('q') ?? '';
      this.saisie$.next(this.terme);
    });
  }

  ngOnDestroy(): void { this.fin$.next(); this.fin$.complete(); }

  surSaisie(valeur: string): void {
    this.terme = valeur;
    this.router.navigate([], { queryParams: { q: valeur.trim() || null }, replaceUrl: true });
  }

  get aucunResultat(): boolean {
    return !!this.terme.trim() && !this.chargement && !this.erreur
      && this.resultats.restaurants.length === 0 && this.resultats.plats.length === 0;
  }

  prep(v: string): string { return formatTempsPreparation(v); }
}
