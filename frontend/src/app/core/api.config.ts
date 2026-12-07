/**
 * URL du backend Spring Boot (server.port=8081 dans application.properties).
 */
export const API_URL = 'http://localhost:8081/api';

/**
 * Version 2 : routes que le backend V1 (US01 à US09) n'expose pas encore.
 *
 *  - true  (défaut) : les actions V2 fonctionnent « en local » : elles sont enregistrées dans le
 *                     navigateur (localStorage) par-dessus les données réelles du backend V1.
 *                     Rien n'est écrit dans Oracle, et aucune route absente n'est appelée.
 *  - false          : le frontend appelle les routes V2 ci-dessous. À activer le jour où le backend V2
 *                     sera livré (contrat décrit dans README_V2.md).
 */
export const MODE_V2_LOCAL = false

export const ENDPOINTS = {
  login: '/auth/login',
  register: '/auth/register',
  me: '/auth/me',
  restaurants: '/restaurants',
  restaurant: (id: number) => `/restaurants/${id}`,
  menuRestaurant: (id: number) => `/restaurants/${id}/menu`,
  creneaux: (id: number, date: string) => `/restaurants/${id}/creneaux?date=${encodeURIComponent(date)}`,
  monRestaurant: '/restaurateur/restaurant',
  mesProduits: '/restaurateur/produits',
  commandesRestaurateur: '/restaurateur/commandes',
  creerCommande: '/commandes',

  // --- V2 (utilisées seulement si MODE_V2_LOCAL = false) ---
  /** US10 : PUT { statut } */
  statutCommande: (id: number) => `/restaurateur/commandes/${id}/statut`,
  /** US11 : commandes du client connecté */
  mesCommandesClient: '/commandes/mes-commandes',
  /** US12 : PUT / DELETE */
  produit: (id: number) => `/restaurateur/produits/${id}`,
  /** US17 : POST { note } */
  noterRestaurant: (id: number) => `/restaurants/${id}/notes`,
  // US13 : PUT sur `me` ; US14 : PUT sur `monRestaurant`.
};
