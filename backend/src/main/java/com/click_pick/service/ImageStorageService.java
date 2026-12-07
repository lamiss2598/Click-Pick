package com.click_pick.service;

import com.click_pick.exception.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Base64;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Images des restaurants et des plats.
 *
 * Angular envoie une photo choisie par l'utilisateur sous forme de texte "data:image/jpeg;base64,...".
 * Stocker ce texte dans la base serait très lourd : on l'enregistre comme fichier dans le dossier
 * "uploads" (servi sur /uploads/**) et la base ne garde que le lien court, par exemple
 * http://localhost:8081/uploads/3f2c...jpg.
 *
 * Valeurs acceptées : photo (data URL), lien http(s)://..., chemin assets/... (fichier du frontend).
 */
@Service
public class ImageStorageService {

    private static final long TAILLE_MAX = 3L * 1024 * 1024;
    private static final int LIEN_MAX = 500;
    private static final Pattern NOM_FICHIER = Pattern.compile("^[0-9a-f-]{36}\\.(jpg|png|gif|webp)$");

    private final Path dossier;
    private final String prefixeUrl;

    public ImageStorageService(@Value("${clickpick.uploads.dir:uploads}") String dossier,
                               @Value("${clickpick.public-url:http://localhost:8081}") String urlPublique) {
        this.dossier = Paths.get(dossier).toAbsolutePath().normalize();
        String base = urlPublique.endsWith("/") ? urlPublique.substring(0, urlPublique.length() - 1) : urlPublique;
        this.prefixeUrl = base + "/uploads/";
        try {
            Files.createDirectories(this.dossier);
        } catch (IOException e) {
            throw new IllegalStateException("Impossible de créer le dossier d'images : " + this.dossier, e);
        }
    }

    public Path getDossier() {
        return dossier;
    }

    /**
     * Transforme la valeur reçue en lien à enregistrer en base.
     *
     * @return null si la valeur est vide
     */
    public String stocker(String valeur) {
        if (valeur == null || valeur.isBlank()) {
            return null;
        }
        String v = valeur.trim();
        if (v.startsWith("data:image/")) {
            return enregistrer(v);
        }
        if (v.length() > LIEN_MAX) {
            throw ApiException.badRequest("Lien d'image trop long (" + LIEN_MAX + " caractères maximum)");
        }
        if (v.startsWith("https://") || v.startsWith("http://") || v.startsWith("assets/")) {
            return v;
        }
        throw ApiException.badRequest("Image invalide : utilisez une photo, un lien https://... ou un chemin assets/...");
    }

    /** Supprime le fichier d'une ancienne image (si c'était un fichier envoyé par l'appli). Sans effet sinon. */
    public void supprimerSiLocale(String ancienLien) {
        if (ancienLien == null || !ancienLien.startsWith(prefixeUrl)) {
            return;
        }
        String nom = ancienLien.substring(prefixeUrl.length());
        if (!NOM_FICHIER.matcher(nom).matches()) {
            return; // protection : jamais de chemin construit à partir d'une valeur inattendue
        }
        try {
            Files.deleteIfExists(dossier.resolve(nom));
        } catch (IOException e) {
            // pas bloquant : un fichier orphelin ne gêne personne
        }
    }

    private String enregistrer(String dataUrl) {
        int virgule = dataUrl.indexOf(',');
        if (virgule < 0 || !dataUrl.substring(0, virgule).endsWith(";base64")) {
            throw ApiException.badRequest("Image invalide");
        }
        byte[] octets;
        try {
            octets = Base64.getDecoder().decode(dataUrl.substring(virgule + 1));
        } catch (IllegalArgumentException e) {
            throw ApiException.badRequest("Image invalide");
        }
        if (octets.length == 0) {
            throw ApiException.badRequest("Image invalide");
        }
        if (octets.length > TAILLE_MAX) {
            throw ApiException.badRequest("Image trop lourde (3 Mo maximum)");
        }
        String extension = extension(octets);
        if (extension == null) {
            throw ApiException.badRequest("Format d'image non supporté (JPG, PNG, GIF ou WEBP)");
        }
        String nom = UUID.randomUUID() + "." + extension;
        try {
            Files.write(dossier.resolve(nom), octets);
        } catch (IOException e) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Enregistrement de l'image impossible");
        }
        return prefixeUrl + nom;
    }

    /** Le type réel est lu dans les premiers octets du fichier, pas dans ce que déclare le client. */
    private static String extension(byte[] b) {
        if (b.length > 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) {
            return "jpg";
        }
        if (b.length > 4 && (b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G') {
            return "png";
        }
        if (b.length > 4 && b[0] == 'G' && b[1] == 'I' && b[2] == 'F' && b[3] == '8') {
            return "gif";
        }
        if (b.length > 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') {
            return "webp";
        }
        return null;
    }
}
