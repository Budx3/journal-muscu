import { useRef, useState, type ChangeEvent } from 'react';
import { compressImage } from '../../lib/compressImage';
import { Button } from '../../ui/Button';
import { MovementImage } from './MovementImage';

interface PhotoFieldProps {
  image: Blob | undefined;
  onChange: (image: Blob | undefined) => void;
  /** Prévient pendant la compression, pour bloquer l'enregistrement. */
  onBusyChange?: (busy: boolean) => void;
}

/**
 * Photo du mouvement (US14) : ajouter, remplacer ou retirer. La photo est compressée dès qu'elle est
 * choisie ; si cela échoue, un message le dit et le mouvement reste enregistrable sans photo.
 *
 * `accept="image/*"` sans `capture` : Android propose alors l'appareil photo et la galerie.
 */
export function PhotoField({ image, onChange, onBusyChange }: PhotoFieldProps) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Vidé tout de suite : choisir de nouveau le même fichier relance la compression.
    event.target.value = '';
    if (!file) return;
    setBusy(true);
    onBusyChange?.(true);
    setFailed(false);
    try {
      onChange(await compressImage(file));
    } catch (error) {
      console.error('Compression de la photo impossible', error);
      setFailed(true);
    } finally {
      setBusy(false);
      onBusyChange?.(false);
    }
  }

  function remove() {
    setFailed(false);
    onChange(undefined);
  }

  const openChooser = () => input.current?.click();

  return (
    <div className="flex flex-col gap-2">
      <input
        ref={input}
        type="file"
        accept="image/*"
        aria-label="Choisir une photo"
        hidden
        onChange={(event) => void choose(event)}
      />
      {image ? (
        <>
          <MovementImage
            image={image}
            className="h-40 w-full rounded-xl"
            alt="Photo du mouvement"
          />
          <div className="flex gap-2">
            <Button variant="secondaire" className="flex-1" disabled={busy} onClick={openChooser}>
              {busy ? 'Compression…' : 'Remplacer la photo'}
            </Button>
            <Button
              variant="discret"
              className="flex-1 text-danger!"
              disabled={busy}
              onClick={remove}
            >
              Retirer la photo
            </Button>
          </div>
        </>
      ) : (
        <Button
          variant="secondaire"
          fullWidth
          className="h-28 border-dashed"
          disabled={busy}
          onClick={openChooser}
        >
          {busy ? 'Compression de la photo…' : '+ Ajouter une photo'}
        </Button>
      )}
      {failed && (
        <p role="alert" className="text-sm text-danger">
          {image
            ? 'Impossible de traiter cette photo. L’ancienne photo est conservée.'
            : 'Impossible de traiter cette photo. Le mouvement sera enregistré sans photo.'}
        </p>
      )}
    </div>
  );
}
