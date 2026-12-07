package com.click_pick.dto;

import java.math.BigDecimal;

/** Résultat d'une notation : la note enregistrée et la nouvelle moyenne du restaurant. */
public record NoteResponse(int note, BigDecimal moyenne, long nombreNotes) {
}
