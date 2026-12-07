import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Router } from '@angular/router';

import { AuthService } from '../../services/auth.service';
import { CartService } from '../../services/cart.service';

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css'],
})
export class NavbarComponent {
  @Input() showSearch = true;
  @Output() searchChange = new EventEmitter<string>();

  utilisateur$ = this.auth.utilisateur$;

  constructor(private auth: AuthService, public panier: CartService, private router: Router) {}

  onSearch(event: Event): void {
    this.searchChange.emit((event.target as HTMLInputElement).value);
  }

  /** Entrée : ouvre la page de recherche (restaurants et plats, US15). */
  lancerRecherche(event: Event): void {
    const valeur = (event.target as HTMLInputElement).value.trim();
    this.router.navigate(['/recherche'], { queryParams: valeur ? { q: valeur } : {} });
  }

  deconnexion(): void {
    this.auth.logout();
    this.router.navigate(['/']);
  }
}
