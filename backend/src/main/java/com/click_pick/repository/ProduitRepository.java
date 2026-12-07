package com.click_pick.repository;

import com.click_pick.entity.Produit;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

/** Les plats supprimés (SUPPRIME = 1, US12) sont exclus de toutes ces requêtes. */
public interface ProduitRepository extends JpaRepository<Produit, Long> {

    /** Menu vu par les clients : seulement les plats disponibles. */
    List<Produit> findByRestaurantIdAndDisponibleTrueAndSupprimeFalseOrderByCategorieAscNomAsc(Long restaurantId);

    /** Menu vu par le restaurateur : tous ses plats (disponibles ou non). */
    List<Produit> findByRestaurantIdAndSupprimeFalseOrderByCategorieAscNomAsc(Long restaurantId);

    /** Sert à vérifier qu'une commande ne contient que des plats existants du bon restaurant. */
    List<Produit> findByIdInAndRestaurantIdAndSupprimeFalse(Collection<Long> ids, Long restaurantId);

    /** Un plat d'un restaurant donné (modification / suppression par son propriétaire). */
    Optional<Produit> findByIdAndRestaurantIdAndSupprimeFalse(Long id, Long restaurantId);
}
