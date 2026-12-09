import { useCallback, type ReactNode } from 'react';

interface MovementImageProps {
  image: Blob | undefined;
  className: string;
  /** Texte de l'emplacement sans photo ; sans lui, l'emplacement est purement décoratif. */
  placeholder?: string;
  /** Texte de remplacement de la photo ; vide (décorative) par défaut. */
  alt?: string;
  /**
   * Repli sans photo (US45), à la place de l'emplacement vide : le pictogramme du mouvement dans
   * les listes. Une photo reste prioritaire.
   */
  fallback?: ReactNode;
}

/** Photo d'un mouvement (ajoutée en US14), sinon le repli, sinon un emplacement vide. */
export function MovementImage({
  image,
  className,
  placeholder,
  alt = '',
  fallback,
}: MovementImageProps) {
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
  if (fallback !== undefined) return fallback;
  return (
    <span
      aria-hidden={placeholder ? undefined : true}
      className={`flex items-center justify-center bg-surface-muted text-sm text-ink ${className}`}
    >
      {placeholder}
    </span>
  );
}
