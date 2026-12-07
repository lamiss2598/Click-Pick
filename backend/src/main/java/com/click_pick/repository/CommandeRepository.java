package com.click_pick.repository;

import com.click_pick.entity.Commande;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.click_pick.entity.StatutCommande;
import java.util.List;

public interface CommandeRepository extends JpaRepository<Commande, Long> {

    /**
     * Commandes d'UN restaurant (US09), classées par heure de retrait, avec client, créneau,
     * lignes et plats chargés en une seule requête.
     */
    @Query("select c from Commande c "
            + "join fetch c.client "
            + "join fetch c.creneau cr "
            + "left join fetch c.lignes l "
            + "left join fetch l.produit "
            + "where c.restaurantId = :restaurantId "
            + "order by cr.dateCreneau, cr.heure, c.id")
    List<Commande> findByRestaurantOrderByRetrait(@Param("restaurantId") Long restaurantId);

    /** Historique d'UN client (US11), les plus récentes d'abord. */
    @Query("select c from Commande c "
            + "join fetch c.creneau "
            + "left join fetch c.lignes l "
            + "left join fetch l.produit "
            + "where c.client.id = :clientId "
            + "order by c.dateCommande desc, c.id desc")
    List<Commande> findByClientRecentesDabord(@Param("clientId") Long clientId);

    /** Une commande avec tout son détail (changement de statut, US10). Liste de 0 ou 1 élément. */
    @Query("select c from Commande c "
            + "join fetch c.client "
            + "join fetch c.creneau "
            + "left join fetch c.lignes l "
            + "left join fetch l.produit "
            + "where c.id = :id")
    List<Commande> findDetailleParId(@Param("id") Long id);

    /**
     * Commandes retirées d'un client dans un restaurant qui n'ont pas encore été notées (US17),
     * la plus ancienne d'abord : chaque note est rattachée à une commande.
     */
    @Query("select c from Commande c "
            + "where c.client.id = :clientId and c.restaurantId = :restaurantId and c.statut = :statut "
            + "and not exists (select n.id from NoteCommande n where n.commandeId = c.id) "
            + "order by c.id")
    List<Commande> findNotables(@Param("clientId") Long clientId, @Param("restaurantId") Long restaurantId,
                                @Param("statut") StatutCommande statut);
}
