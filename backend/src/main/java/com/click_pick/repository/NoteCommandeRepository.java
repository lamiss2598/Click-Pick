package com.click_pick.repository;

import com.click_pick.entity.NoteCommande;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface NoteCommandeRepository extends JpaRepository<NoteCommande, Long> {

    /** Moyenne des notes d'un restaurant (null s'il n'a aucune note). */
    @Query("select avg(n.valeur) from NoteCommande n where n.restaurantId = :restaurantId")
    Double moyenne(@Param("restaurantId") Long restaurantId);

    @Query("select count(n) from NoteCommande n where n.restaurantId = :restaurantId")
    long compter(@Param("restaurantId") Long restaurantId);
}
