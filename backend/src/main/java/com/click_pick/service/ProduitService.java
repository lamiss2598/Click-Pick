package com.click_pick.service;

import com.click_pick.dto.ProduitRequest;
import com.click_pick.dto.ProduitResponse;
import com.click_pick.dto.RestaurantResponse;
import com.click_pick.entity.Produit;
import com.click_pick.entity.Restaurant;
import com.click_pick.exception.ApiException;
import com.click_pick.repository.ProduitRepository;
import com.click_pick.repository.RestaurantRepository;
import com.click_pick.security.AuthUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/** Espace restaurateur : son restaurant et son menu (US03, US12). */
@Service
public class ProduitService {

    private final RestaurantRepository restaurants;
    private final ProduitRepository produits;
    private final ImageStorageService images;

    public ProduitService(RestaurantRepository restaurants, ProduitRepository produits, ImageStorageService images) {
        this.restaurants = restaurants;
        this.produits = produits;
        this.images = images;
    }

    @Transactional(readOnly = true)
    public RestaurantResponse monRestaurant(AuthUser user) {
        return RestaurantResponse.from(restaurantDe(user));
    }

    @Transactional(readOnly = true)
    public List<ProduitResponse> monMenu(AuthUser user) {
        Restaurant r = restaurantDe(user);
        return produits.findByRestaurantIdAndSupprimeFalseOrderByCategorieAscNomAsc(r.getId())
                .stream().map(ProduitResponse::from).toList();
    }

    /** Le plat est TOUJOURS lié au restaurant du restaurateur connecté (jamais choisi par le client HTTP). */
    @Transactional
    public ProduitResponse ajouter(AuthUser user, ProduitRequest req) {
        Restaurant r = restaurantDe(user);
        Produit p = new Produit();
        p.setNom(req.nom().trim());
        p.setDescription(AuthService.videVersNull(req.description()));
        p.setPrix(req.prix());
        p.setCategorie(req.categorie().trim());
        p.setImage(images.stocker(req.image()));
        p.setDisponible(true);
        p.setSupprime(false);
        p.setRestaurantId(r.getId());
        return ProduitResponse.from(produits.save(p));
    }

    /** US12 : modifier un plat. Les commandes déjà passées gardent le prix payé (PRIX_UNITAIRE). */
    @Transactional
    public ProduitResponse modifier(AuthUser user, Long id, ProduitRequest req) {
        Produit p = platDe(user, id);
        p.setNom(req.nom().trim());
        p.setDescription(AuthService.videVersNull(req.description()));
        p.setPrix(req.prix());
        p.setCategorie(req.categorie().trim());
        if (req.disponible() != null) {
            p.setDisponible(req.disponible());
        }
        if (req.image() != null && !req.image().isBlank()) { // image absente ou vide : on garde l'actuelle
            String ancienne = p.getImage();
            p.setImage(images.stocker(req.image()));
            if (ancienne != null && !ancienne.equals(p.getImage())) {
                images.supprimerSiLocale(ancienne);
            }
        }
        return ProduitResponse.from(produits.save(p));
    }

    /**
     * US12 : supprimer un plat. Suppression "douce" : le plat disparaît des menus, mais sa ligne reste
     * en base pour que les commandes passées l'affichent toujours dans leur historique.
     */
    @Transactional
    public void supprimer(AuthUser user, Long id) {
        Produit p = platDe(user, id);
        p.setSupprime(true);
        p.setDisponible(false);
        produits.save(p);
    }

    /** Un restaurateur ne peut toucher qu'aux plats de son propre restaurant (sinon : introuvable). */
    private Produit platDe(AuthUser user, Long id) {
        Restaurant r = restaurantDe(user);
        return produits.findByIdAndRestaurantIdAndSupprimeFalse(id, r.getId())
                .orElseThrow(() -> ApiException.notFound("Plat introuvable"));
    }

    Restaurant restaurantDe(AuthUser user) {
        return restaurants.findByRestaurateurId(user.id())
                .orElseThrow(() -> ApiException.notFound("Aucun restaurant n'est associé à ce compte"));
    }
}
