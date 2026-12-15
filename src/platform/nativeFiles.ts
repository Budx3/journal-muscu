import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import type { Delivery } from './files';

/**
 * Livraison d'un fichier exporté dans l'app Android (US52). La WebView ne sait ni télécharger ni
 * partager un fichier : on passe par les plugins Capacitor.
 *
 * 1. Le fichier est écrit dans le dossier public Documents : on le retrouve dans Mes fichiers.
 *    Depuis Android 11, une app y crée ses propres fichiers sans aucune permission.
 * 2. La feuille de partage d'Android s'ouvre sur ce fichier (Drive, mail…). La fermer ne perd rien.
 *
 * Si Documents refuse l'écriture (Android 10 ou plus ancien, ou fichier du même nom laissé par une
 * installation précédente de l'app), le fichier passe par le cache de l'app et seul le partage
 * est proposé.
 */
export async function saveFileNative(name: string, content: string): Promise<Delivery> {
  const saved = await writeTo(Directory.Documents, name, content);
  const uri = saved ?? (await writeTo(Directory.Cache, name, content));
  if (uri === null) throw new Error(`Impossible d'écrire ${name}`);

  try {
    await Share.share({ files: [uri], dialogTitle: 'Envoyer la sauvegarde' });
    if (saved === null) return 'partage';
  } catch (error) {
    if (saved === null) {
      if (isShareCancel(error)) return 'annule';
      throw error;
    }
    // Le fichier est déjà dans Documents : un partage fermé ou refusé ne change rien.
    if (!isShareCancel(error)) console.warn('Partage impossible', error);
  }
  return 'enregistre';
}

/** Écrit le texte en UTF-8 et renvoie son adresse, ou `null` si l'écriture est refusée. */
async function writeTo(directory: Directory, path: string, data: string): Promise<string | null> {
  try {
    const result = await Filesystem.writeFile({
      path,
      data,
      directory,
      encoding: Encoding.UTF8,
      recursive: true,
    });
    return result.uri;
  } catch (error) {
    console.warn(`Écriture refusée dans ${directory}`, error);
    return null;
  }
}

/** Le plugin Share rejette avec ce message quand l'utilisateur ferme la feuille de partage. */
function isShareCancel(error: unknown): boolean {
  return error instanceof Error && /cancel/i.test(error.message);
}
