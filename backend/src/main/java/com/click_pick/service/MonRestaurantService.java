package com.click_pick.service;

import com.click_pick.dto.RestaurantRequest;
import com.click_pick.dto.RestaurantResponse;
import com.click_pick.entity.Restaurant;
import com.click_pick.exception.ApiException;
import com.click_pick.repository.RestaurantRepository;
import com.click_pick.security.AuthUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** US14 : le restaurateur gère les informations de SON restaurant. */
@Service
public class MonRestaurantService {

    private final RestaurantRepository restaurants;
    private final ImageStorageService images;

    public MonRestaurantService(RestaurantRepository restaurants, ImageStorageService images) {
        this.restaurants = restaurants;
        this.images = images;
    }

    @Transactional
    public RestaurantResponse modifier(AuthUser user, RestaurantRequest req) {
        Restaurant r = restaurants.findByRestaurateurId(user.id())
                .orElseThrow(() -> ApiException.notFound("Aucun restaurant n'est associé à ce compte"));

        r.setNom(req.nom().trim());
        r.setDescription(AuthService.videVersNull(req.description()));
        r.setAdresse(req.adresse().trim());
        r.setTelephone(AuthService.videVersNull(req.telephone()));
        r.setCategorie(req.categorie().trim());
        r.setHoraires(AuthService.videVersNull(req.horaires()));
        r.setTempsPreparation(req.tempsPreparation() == null ? null : req.tempsPreparation() + " min");
        if (req.ouvert() != null) {
            r.setOuvert(req.ouvert());
        }
        if (req.imageUrl() != null && !req.imageUrl().isBlank()) { // vide ou absente : photo inchangée
            String ancienne = r.getImageUrl();
            r.setImageUrl(images.stocker(req.imageUrl()));
            if (ancienne != null && !ancienne.equals(r.getImageUrl())) {
                images.supprimerSiLocale(ancienne);
            }
        }
        return RestaurantResponse.from(restaurants.save(r));
    }
}
