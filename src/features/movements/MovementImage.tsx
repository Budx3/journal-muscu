import { useCallback } from 'react';

interface MovementImageProps {
  image: Blob | undefined;
  className: string;
  /** Texte de l'emplacement sans photo ; sans lui, l'emplacement est purement décoratif. */
  placeholder?: string;
  /** Texte de remplacement de la photo ; vide (décorative) par défaut. */
  alt?: string;
}

/** Photo d'un mouvement (ajoutée en US14), ou emplacement vide. */
export function MovementImage({ image, className, placeholder, alt = '' }: MovementImageProps) {
  // L'adresse temporaire de la photo vit aussi longtemps que la balise.
  const attach = useCallback(
    (element: HTMLImageElement | null) => {
      if (!element || !image) return;
      const url = URL.createObjectURL(image);
      element.src = url;
      return () => URL.revokeObjectURL(url);
    },
    [image],
  );

  if (image) return <img ref={attach} alt={alt} className={`object-cover ${className}`} />;
  return (
    <span
      aria-hidden={placeholder ? undefined : true}
      className={`flex items-center justify-center bg-surface-muted text-sm text-ink ${className}`}
    >
      {placeholder}
    </span>
  );
}
