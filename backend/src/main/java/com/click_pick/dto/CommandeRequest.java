package com.click_pick.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

/**
 * Corps de POST /api/commandes (US08) : le panier est géré côté Angular, il est envoyé en une fois.
 * Le total n'est PAS envoyé : il est recalculé côté serveur à partir des prix en base.
 */
public record CommandeRequest(
        @NotNull(message = "Le restaurant est obligatoire") Long restaurantId,
        @NotNull(message = "Le créneau de retrait est obligatoire") Long creneauId,
        @NotEmpty(message = "Votre panier est vide") @Valid List<LigneRequest> lignes,

        /** US16 : "SUR_PLACE" (défaut) ou "CARTE" (paiement simulé). */
        @Pattern(regexp = "^(SUR_PLACE|CARTE)$", message = "Mode de paiement invalide (SUR_PLACE ou CARTE)")
        String modePaiement,

        @Size(max = 100, message = "Référence de paiement trop longue")
        String referencePaiement) {

    public record LigneRequest(
            @NotNull(message = "Le plat est obligatoire") Long produitId,
            @NotNull(message = "La quantité est obligatoire")
            @Min(value = 1, message = "La quantité doit être d'au moins 1")
            @Max(value = 99, message = "La quantité maximale par plat est 99")
            Integer quantite) {
    }
}
