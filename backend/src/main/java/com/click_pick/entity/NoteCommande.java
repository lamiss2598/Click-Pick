package com.click_pick.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.SequenceGenerator;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

/** Note de 1 à 5 donnée par un client à un restaurant pour UNE commande retirée (US17). */
@Entity
@Table(name = "NOTE_COMMANDE")
public class NoteCommande {

    @Id
    @SequenceGenerator(name = "note_seq_gen", sequenceName = "SEQ_NOTE", allocationSize = 1)
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "note_seq_gen")
    @Column(name = "ID_NOTE")
    private Long id;

    @Column(name = "ID_COMMANDE", nullable = false)
    private Long commandeId;

    @Column(name = "ID_CLIENT", nullable = false)
    private Long clientId;

    @Column(name = "ID_RESTAURANT", nullable = false)
    private Long restaurantId;

    @Column(name = "NOTE", nullable = false)
    private int valeur;

    @Column(name = "DATE_NOTE", nullable = false)
    private LocalDateTime dateNote;

    public Long getId() {
        return id;
    }

    public Long getCommandeId() {
        return commandeId;
    }

    public void setCommandeId(Long commandeId) {
        this.commandeId = commandeId;
    }

    public Long getClientId() {
        return clientId;
    }

    public void setClientId(Long clientId) {
        this.clientId = clientId;
    }

    public Long getRestaurantId() {
        return restaurantId;
    }

    public void setRestaurantId(Long restaurantId) {
        this.restaurantId = restaurantId;
    }

    public int getValeur() {
        return valeur;
    }

    public void setValeur(int valeur) {
        this.valeur = valeur;
    }

    public LocalDateTime getDateNote() {
        return dateNote;
    }

    public void setDateNote(LocalDateTime dateNote) {
        this.dateNote = dateNote;
    }
}
