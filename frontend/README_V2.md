# Click&Pick : frontend V2

Cette version ajoute les User Stories de la V2 (US10 à US16, plus US17 en option) **sans modifier le backend
ni la base de données** : le travail de la V1 (US01 à US09) est conservé.

## Lancer l'application

1. **Backend** (voir la section suivante) sur http://localhost:8081
2. **Frontend** :
   ```powershell
   cd frontend
   npm install        # une seule fois
   ng serve --open    # http://localhost:4200
   ```

## Démarrer le backend (inchangé)

Prérequis : Oracle XE 11g démarré, **JDK 25** (le `pom.xml` déclare Java 25), Maven (ou un IDE : IntelliJ, VS Code).

1. Base de données : dans SQL Developer, connecté en `CLICKPICK` (mot de passe par défaut `ClickPick2026`),
   exécuter `database/01_schema_11g.sql` puis `database/02_seed_11g.sql` (F5 pour chaque script).
   Rejouer `02_seed_11g.sql` avant chaque démo : les créneaux sont créés pour la date du jour.
2. Dans `backend/`, copier `.env.example` en `.env` (adapter `DB_URL`, `DB_USER`, `DB_PASSWORD` si besoin).
3. Lancer : `mvn spring-boot:run` (ou, dans l'IDE, exécuter la classe `ClickPickApplication`).
4. Vérifier : http://localhost:8081/api/health doit répondre `"api":"UP"` et `"database":"UP"`.

Comptes de test (mot de passe `Test@1234`) : restaurateur `restaurateur@clickpick.tn` (La Bella Vita),
client `client@clickpick.tn`.

## Comment la V2 fonctionne avec le backend V1

Le backend V1 n'a pas les routes de la V2 (changement de statut, historique des commandes, modification d'un plat,
profil, infos du restaurant, notes). Le frontend est donc livré en **mode local** : `MODE_V2_LOCAL = true` dans
`src/app/core/api.config.ts`.

* Les données réelles viennent toujours du backend V1 (restaurants, menus, créneaux, création des commandes,
  liste des commandes du restaurateur).
* Les actions V2 sont enregistrées dans le navigateur (localStorage) et appliquées par-dessus ces données.
  Rien n'est écrit dans Oracle. Une bannière bleue le rappelle sur les pages concernées.
* Une démo complète se fait dans **un même navigateur** (restaurateur et client dans deux onglets ou l'un après l'autre).
* Quand le backend V2 sera prêt : passer `MODE_V2_LOCAL` à `false`. Le frontend appellera alors les routes ci-dessous.

| US | Route attendue quand `MODE_V2_LOCAL = false` |
|----|----------------------------------------------|
| US10 | `PUT /api/restaurateur/commandes/{id}/statut` corps `{ "statut": "EN_PREPARATION" }` (ordre strict RECUE, EN_PREPARATION, PRETE, RECUPEREE) |
| US11 | `GET /api/commandes/mes-commandes` (CLIENT) |
| US12 | `PUT` et `DELETE /api/restaurateur/produits/{id}` (suppression logique pour garder l'historique) |
| US13 | `PUT /api/auth/me` corps `{ nom, prenom, email, telephone }`, 409 si e-mail pris |
| US14 | `PUT /api/restaurateur/restaurant` corps `{ nom, description, adresse, telephone, categorie, horaires, tempsPreparation, ouvert, imageUrl? }` (`imageUrl` : photo du restaurant, envoyée seulement si elle change) |
| US16 | `POST /api/commandes` accepte en plus `modePaiement` (`CARTE` ou `SUR_PLACE`) et, pour `CARTE`, `referencePaiement` |
| US17 | `POST /api/restaurants/{id}/notes` corps `{ "note": 1 à 5 }`, 409 si déjà noté |
| US15 | aucune route : la recherche utilise `GET /api/restaurants` et `GET /api/restaurants/{id}/menu` |

## Photo, spécialité « Autre »

* **Photo du restaurant (facultative)** : à l'inscription d'un restaurateur (page « Se connecter » › créer un compte › Restaurateur) et dans Espace restaurateur › Profil › « Modifier le profil » (« Insérer une photo » ou « Changer la photo »).
* **Spécialité « Autre »** : proposée à l'inscription, dans le profil du restaurant et dans les filtres de l'accueil et de la liste. Si on précise une spécialité (ex. « Cuisine libanaise »), elle est affichée ; le filtre « Autre » regroupe tous les restaurants dont la spécialité n'est pas dans la liste standard.

## Où voir chaque US

| US | Où |
|----|----|
| US10 | Espace restaurateur › Commandes : bouton « → statut suivant » (Reçue, En préparation, Prête, Retirée) |
| US11 | Barre de navigation (client) › « Mes commandes » : détail, progression, statut rafraîchi toutes les 15 s |
| US12 | Espace restaurateur › Menu : « Modifier » et « Supprimer » (avec confirmation) |
| US13 | Barre de navigation (client) › « Mon profil » |
| US14 | Espace restaurateur › Profil : « Modifier le profil » (photo, nom, adresse, spécialité, horaires, ouvert/fermé). Section « Mes informations personnelles » pour modifier le compte du restaurateur. Un restaurant fermé est signalé et non commandable |
| US15 | Barre de recherche (touche Entrée) ou `/recherche` : restaurants et plats, résultats cliquables |
| US16 | Panier : paiement **facultatif**. Au choix « Payer au restaurant lors du retrait » (par défaut) ou « Payer en ligne par carte ». En ligne, toute carte de 16 chiffres avec un CVC de 3 chiffres est acceptée ; sinon la carte est refusée et aucune commande n'est créée |
| US17 | Page d'un restaurant : étoiles de 1 à 5 (une note par client et par restaurant) |

## Limites du mode local (à connaître pour la démo)

* L'historique « Mes commandes » ne contient que les commandes passées depuis ce navigateur après cette version.
* Un changement de statut, de plat, de restaurant ou de profil n'est visible que dans ce navigateur.
* Le contrôle « e-mail déjà utilisé » (US13) ne connaît que les comptes connectés dans ce navigateur ; le contrôle complet viendra du 409 du backend V2.
* Le prix d'un plat modifié s'affiche côté client, mais le backend V1 calcule le total de la commande avec le prix en base.
* Le paiement en ligne est simulé côté frontend (aucune donnée de carte n'est envoyée au serveur).
* La photo du restaurant (inscription ou profil) est réduite puis enregistrée dans ce navigateur ; elle n'est pas écrite dans Oracle tant que le backend V2 n'est pas livré.
