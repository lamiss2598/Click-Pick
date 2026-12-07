package com.click_pick.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Corps de PUT /api/restaurateur/restaurant : informations du restaurant (US14). */
public record RestaurantRequest(
        @NotBlank(message = "Le nom du restaurant est obligatoire")
        @Size(max = 100, message = "Le nom ne doit pas dépasser 100 caractères")
        String nom,

        @Size(max = 500, message = "La description ne doit pas dépasser 500 caractères")
        String description,

        @NotBlank(message = "L'adresse est obligatoire")
        @Size(max = 200, message = "L'adresse ne doit pas dépasser 200 caractères")
        String adresse,

        @Pattern(regexp = "^$|^[0-9+ ().-]{6,20}$", message = "Numéro de téléphone invalide")
        String telephone,

        @NotBlank(message = "La catégorie est obligatoire")
        @Size(max = 200, message = "La catégorie ne doit pas dépasser 200 caractères")
        String categorie,

        @Size(max = 100, message = "Les horaires ne doivent pas dépasser 100 caractères")
        String horaires,

        /** Temps de préparation en minutes. */
        @Min(value = 1, message = "Le temps de préparation doit être d'au moins 1 minute")
        @Max(value = 240, message = "Le temps de préparation ne peut pas dépasser 240 minutes")
        Integer tempsPreparation,

        /** true = ouvert, false = fermé (les commandes sont alors refusées). Absent = inchangé. */
        Boolean ouvert,

        /** Lien https://..., chemin assets/... ou photo envoyée par l'appli. Absent ou vide = inchangée. */
        @Size(max = 4_000_000, message = "Image trop lourde")
        String imageUrl,

        /** Envoyé par l'appli mais ignoré : le statut se déduit de "ouvert". */
        String statut) {
}
