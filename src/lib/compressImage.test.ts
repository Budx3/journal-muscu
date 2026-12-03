import {
  compressImage,
  encodeWithinBudget,
  fitWithin,
  ImageCompressionError,
  MAX_BYTES,
  MAX_SIDE,
  type Encoder,
  type Size,
} from './compressImage';

/** Photo de téléphone : 4 000 × 3 000 px, environ 4 Mo. */
const PHONE_PHOTO: Size = { width: 4000, height: 3000 };
const FOUR_MB = 4 * 1024 * 1024;

/**
 * Encodeur simulé : la taille de sortie est proportionnelle au nombre de pixels et à la qualité,
 * calée pour qu'une photo de 4 000 × 3 000 en qualité 1 fasse 4 Mo (photo très détaillée).
 */
function fakeEncoder(bytesPerPixelAtFullQuality = FOUR_MB / (4000 * 3000)) {
  const calls: { size: Size; quality: number }[] = [];
  const encode: Encoder = (size, quality) => {
    calls.push({ size, quality });
    const bytes = Math.round(size.width * size.height * bytesPerPixelAtFullQuality * quality);
    return Promise.resolve(new Blob([new Uint8Array(bytes)], { type: 'image/webp' }));
  };
  return { encode, calls };
}

describe('fitWithin', () => {
  it('ramène le côté le plus long à 1 024 px en gardant les proportions', () => {
    expect(fitWithin(PHONE_PHOTO)).toEqual({ width: 1024, height: 768 });
    expect(fitWithin({ width: 3000, height: 4000 })).toEqual({ width: 768, height: 1024 });
  });

  it('n’agrandit jamais une petite image', () => {
    expect(fitWithin({ width: 800, height: 600 })).toEqual({ width: 800, height: 600 });
  });
});

describe('encodeWithinBudget (US14)', () => {
  it('photo de 4 Mo : moins de 300 Ko, côté le plus long ≤ 1 024 px', async () => {
    const { encode, calls } = fakeEncoder();
    const blob = await encodeWithinBudget(PHONE_PHOTO, encode);
    expect(blob.size).toBeLessThan(MAX_BYTES);
    for (const { size } of calls)
      expect(Math.max(size.width, size.height)).toBeLessThanOrEqual(MAX_SIDE);
  });

  it('s’arrête à la première qualité qui tient dans la cible', async () => {
    const { encode, calls } = fakeEncoder(0.1);
    await encodeWithinBudget(PHONE_PHOTO, encode);
    expect(calls).toHaveLength(1);
    expect(calls[0]?.quality).toBe(0.82);
  });

  it('image très chargée : réduit encore les dimensions pour passer sous 300 Ko', async () => {
    // 3 octets par pixel en qualité 1 : même en qualité 0,4, 1 024 × 768 dépasse 300 Ko.
    const { encode, calls } = fakeEncoder(3);
    const blob = await encodeWithinBudget(PHONE_PHOTO, encode);
    expect(blob.size).toBeLessThanOrEqual(MAX_BYTES);
    expect(calls.at(-1)?.size.width).toBeLessThan(1024);
  });

  it('abandonne avec une erreur claire si rien ne passe', async () => {
    const encode: Encoder = () => Promise.resolve(new Blob([new Uint8Array(MAX_BYTES + 1)]));
    await expect(encodeWithinBudget(PHONE_PHOTO, encode)).rejects.toBeInstanceOf(
      ImageCompressionError,
    );
  });
});

describe('compressImage (US14)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  function stubBrowser(supportedTypes: string[]) {
    const close = vi.fn();
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn(() => Promise.resolve({ ...PHONE_PHOTO, close })),
    );
    const drawImage = vi.fn();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      drawImage,
      imageSmoothingQuality: 'low',
    } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (
      this: HTMLCanvasElement,
      callback,
      type = 'image/png',
      quality = 1,
    ) {
      const output = supportedTypes.includes(type) ? type : 'image/png';
      const bytes = Math.round(this.width * this.height * 0.35 * Number(quality));
      callback(new Blob([new Uint8Array(bytes)], { type: output }));
    });
    return { close, drawImage };
  }

  it('produit un WebP de moins de 300 Ko à partir d’une photo de 4 Mo', async () => {
    const { close, drawImage } = stubBrowser(['image/webp', 'image/jpeg']);
    const blob = await compressImage(new Blob([new Uint8Array(FOUR_MB)], { type: 'image/jpeg' }));
    expect(blob.type).toBe('image/webp');
    expect(blob.size).toBeLessThan(MAX_BYTES);
    expect(drawImage).toHaveBeenLastCalledWith(expect.anything(), 0, 0, 1024, 768);
    expect(close).toHaveBeenCalled();
  });

  it('passe en JPEG si le navigateur ne sait pas produire de WebP', async () => {
    stubBrowser(['image/jpeg']);
    const blob = await compressImage(new Blob([new Uint8Array(FOUR_MB)]));
    expect(blob.type).toBe('image/jpeg');
    expect(blob.size).toBeLessThan(MAX_BYTES);
  });

  it('fichier illisible : ImageCompressionError', async () => {
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn(() => Promise.reject(new DOMException('format inconnu'))),
    );
    await expect(compressImage(new Blob(['pas une image']))).rejects.toBeInstanceOf(
      ImageCompressionError,
    );
  });
});
