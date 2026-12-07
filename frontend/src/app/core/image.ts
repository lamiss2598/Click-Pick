/** Taille maximale du fichier choisi (avant réduction). */
const TAILLE_MAX_FICHIER = 8 * 1024 * 1024;

/**
 * Lit une image choisie par l'utilisateur et la réduit (largeur max. 640 px, JPEG) pour rester légère.
 * Renvoie une URL de données (data:image/jpeg;base64,...). Rejette avec un message lisible en cas de problème.
 */
export function lireImageRedimensionnee(fichier: File, largeurMax = 640, qualite = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!fichier.type.startsWith('image/')) {
      reject(new Error('Le fichier choisi n\'est pas une image (JPG, PNG, WEBP…).'));
      return;
    }
    if (fichier.size > TAILLE_MAX_FICHIER) {
      reject(new Error('Image trop lourde (8 Mo maximum).'));
      return;
    }
    const lecteur = new FileReader();
    lecteur.onerror = () => reject(new Error('Lecture de l\'image impossible.'));
    lecteur.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error('Image illisible. Essayez un autre fichier.'));
      image.onload = () => {
        const echelle = Math.min(1, largeurMax / image.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.width * echelle));
        canvas.height = Math.max(1, Math.round(image.height * echelle));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Traitement de l\'image impossible.'));
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', qualite));
      };
      image.src = String(lecteur.result);
    };
    lecteur.readAsDataURL(fichier);
  });
}
