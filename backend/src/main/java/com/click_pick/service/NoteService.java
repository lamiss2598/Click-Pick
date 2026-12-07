package com.click_pick.service;

import com.click_pick.dto.NoteRequest;
import com.click_pick.dto.NoteResponse;
import com.click_pick.entity.Commande;
import com.click_pick.entity.NoteCommande;
import com.click_pick.entity.Restaurant;
import com.click_pick.entity.StatutCommande;
import com.click_pick.exception.ApiException;
import com.click_pick.repository.CommandeRepository;
import com.click_pick.repository.NoteCommandeRepository;
import com.click_pick.repository.RestaurantRepository;
import com.click_pick.security.AuthUser;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;

/**
 * US17 : noter un restaurant après avoir retiré une commande.
 * Règles : note de 1 à 5, possible seulement pour une commande au statut RECUPEREE, UNE note par commande
 * (contrainte UQ_NOTE_COMMANDE). La moyenne est recalculée et stockée dans RESTAURANT.RATE
 * (affichée sur la carte du restaurant). Dès la première note, la moyenne des notes remplace la
 * valeur initiale du jeu de données.
 */
@Service
public class NoteService {

    private final RestaurantRepository restaurants;
    private final CommandeRepository commandes;
    private final NoteCommandeRepository notes;
    private final Clock clock;

    public NoteService(RestaurantRepository restaurants, CommandeRepository commandes,
                       NoteCommandeRepository notes, Clock clock) {
        this.restaurants = restaurants;
        this.commandes = commandes;
        this.notes = notes;
        this.clock = clock;
    }

    @Transactional
    public NoteResponse noter(AuthUser client, Long restaurantId, NoteRequest req) {
        Restaurant restaurant = restaurants.findById(restaurantId)
                .orElseThrow(() -> ApiException.notFound("Restaurant introuvable"));

        List<Commande> notables = commandes.findNotables(client.id(), restaurantId, StatutCommande.RECUPEREE);
        if (notables.isEmpty()) {
            throw ApiException.conflict("Vous pouvez noter ce restaurant après avoir retiré une commande "
                    + "(une note par commande). Aucune commande retirée à noter pour le moment.");
        }

        NoteCommande note = new NoteCommande();
        note.setCommandeId(notables.get(0).getId());
        note.setClientId(client.id());
        note.setRestaurantId(restaurantId);
        note.setValeur(req.note());
        note.setDateNote(LocalDateTime.now(clock).truncatedTo(ChronoUnit.SECONDS));
        try {
            notes.saveAndFlush(note);
        } catch (DataIntegrityViolationException e) {
            throw ApiException.conflict("Cette commande a déjà été notée");
        }

        Double moyenne = notes.moyenne(restaurantId);
        BigDecimal arrondie = BigDecimal.valueOf(moyenne == null ? req.note() : moyenne).setScale(1, RoundingMode.HALF_UP);
        restaurant.setRate(arrondie);
        restaurants.save(restaurant);
        return new NoteResponse(req.note(), arrondie, notes.compter(restaurantId));
    }
}
