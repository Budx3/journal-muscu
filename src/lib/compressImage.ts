/**
 * Compression d'une photo de mouvement (US14), faite sur le téléphone avant tout enregistrement :
 * une photo brute (3 à 5 Mo) saturerait vite le stockage local.
 *
 * - côté le plus long ramené à 1 024 px (jamais agrandi) ;
 * - WebP, ou JPEG si le navigateur ne sait pas produire de WebP ;
 * - qualité baissée par paliers jusqu'à environ 200 Ko ; au-delà de 300 Ko avec la qualité la plus
 *   basse, l'image est encore réduite. Le résultat ne dépasse jamais 300 Ko.
 */

export const MAX_SIDE = 1024;
/** Taille visée. */
export const TARGET_BYTES = 200_000;
/** Taille maximale acceptée. */
export const MAX_BYTES = 300_000;

const QUALITIES = [0.82, 0.7, 0.55, 0.4] as const;
/** En dessous, l'image ne servirait plus à reconnaître une machine : on abandonne. */
const MIN_SIDE = 256;
const SHRINK_FACTOR = 0.75;

/** La photo n'a pas pu être lue ou compressée (format inconnu, mémoire…). */
export class ImageCompressionError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'ImageCompressionError';
  }
}

export interface Size {
  width: number;
  height: number;
}

/** Dimensions qui tiennent dans un carré de `maxSide`, proportions gardées, jamais agrandies. */
export function fitWithin({ width, height }: Size, maxSide: number = MAX_SIDE): Size {
  const longest = Math.max(width, height);
  if (longest <= maxSide) return { width, height };
  const scale = maxSide / longest;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/** Encode l'image source aux dimensions et à la qualité demandées. */
export type Encoder = (size: Size, quality: number) => Promise<Blob>;

/**
 * Cherche le meilleur encodage sous le budget : qualités décroissantes, puis dimensions réduites.
 * Séparé du dessin réel pour être testé sans navigateur.
 */
export async function encodeWithinBudget(source: Size, encode: Encoder): Promise<Blob> {
  let size = fitWithin(source);
  for (;;) {
    let last: Blob | undefined;
    for (const quality of QUALITIES) {
      last = await encode(size, quality);
      if (last.size <= TARGET_BYTES) return last;
    }
    if (last && last.size <= MAX_BYTES) return last;
    if (Math.max(size.width, size.height) * SHRINK_FACTOR < MIN_SIDE) {
      throw new ImageCompressionError('Photo impossible à réduire sous 300 Ko');
    }
    size = {
      width: Math.max(1, Math.round(size.width * SHRINK_FACTOR)),
      height: Math.max(1, Math.round(size.height * SHRINK_FACTOR)),
    };
  }
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new ImageCompressionError('Encodage impossible'))),
      type,
      quality,
    );
  });
}

/** Compresse une photo choisie ou prise par l'utilisateur. Lève ImageCompressionError en cas d'échec. */
export async function compressImage(file: Blob): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    // from-image : la photo est redressée selon l'orientation enregistrée par l'appareil photo.
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch (error) {
    throw new ImageCompressionError('Photo illisible', { cause: error });
  }

  try {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new ImageCompressionError('Dessin impossible');
    let type = 'image/webp';

    return await encodeWithinBudget(bitmap, async ({ width, height }, quality) => {
      canvas.width = width;
      canvas.height = height;
      context.imageSmoothingQuality = 'high';
      context.drawImage(bitmap, 0, 0, width, height);
      let blob = await canvasToBlob(canvas, type, quality);
      // Un navigateur qui ne sait pas produire ce format rend du PNG, bien trop lourd.
      if (blob.type !== type && type === 'image/webp') {
        type = 'image/jpeg';
        blob = await canvasToBlob(canvas, type, quality);
      }
      if (blob.type !== type) throw new ImageCompressionError(`Format ${type} non pris en charge`);
      return blob;
    });
  } catch (error) {
    if (error instanceof ImageCompressionError) throw error;
    throw new ImageCompressionError('Compression impossible', { cause: error });
  } finally {
    bitmap.close();
  }
}
