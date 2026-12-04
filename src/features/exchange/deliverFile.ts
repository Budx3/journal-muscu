/** Livraison d'un fichier exporté (US37, US38) : feuille de partage d'Android, sinon téléchargement. */

export type Delivery = 'partage' | 'telecharge' | 'annule';

/** Temps laissé au navigateur pour lire le fichier avant de libérer son adresse. */
const REVOKE_DELAY_MS = 60_000;

function download(file: File): void {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), REVOKE_DELAY_MS);
}

/** Feuille de partage fermée. Une DOMException n'est pas partout une instance d'Error. */
function isAbort(error: unknown): boolean {
  return (
    typeof error === 'object' && error !== null && 'name' in error && error.name === 'AbortError'
  );
}

/**
 * Propose le partage si le navigateur l'accepte pour ce fichier. S'il le refuse (Chrome ne partage
 * pas tous les types, dont souvent le JSON), le fichier est téléchargé. Si l'utilisateur ferme la
 * feuille de partage, rien n'est téléchargé : « annule ».
 */
export async function deliverFile(name: string, content: string, type: string): Promise<Delivery> {
  const file = new File([content], name, { type });
  if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return 'partage';
    } catch (error) {
      if (isAbort(error)) return 'annule';
    }
  }
  download(file);
  return 'telecharge';
}
