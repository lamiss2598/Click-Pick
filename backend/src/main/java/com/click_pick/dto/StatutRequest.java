package com.click_pick.dto;

import jakarta.validation.constraints.NotBlank;

/** Corps de PUT /api/restaurateur/commandes/{id}/statut (US10). */
public record StatutRequest(@NotBlank(message = "Le statut est obligatoire") String statut) {
}
