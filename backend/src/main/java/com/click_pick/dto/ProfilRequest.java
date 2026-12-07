package com.click_pick.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Corps de PUT /api/auth/me : modification du profil (US13). Le rôle et le mot de passe ne changent pas ici. */
public record ProfilRequest(
        @NotBlank(message = "Le nom est obligatoire")
        @Size(max = 50, message = "Le nom ne doit pas dépasser 50 caractères")
        String nom,

        @Size(max = 50, message = "Le prénom ne doit pas dépasser 50 caractères")
        String prenom,

        @NotBlank(message = "L'e-mail est obligatoire")
        @Size(max = 100, message = "L'e-mail ne doit pas dépasser 100 caractères")
        @Pattern(regexp = "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$", message = "Adresse e-mail invalide")
        String email,

        @Pattern(regexp = "^$|^[0-9+ ().-]{6,20}$", message = "Numéro de téléphone invalide")
        String telephone) {
}
