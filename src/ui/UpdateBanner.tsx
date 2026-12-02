import './UpdateBanner.css';

interface UpdateBannerProps {
  onUpdate: () => void;
  onLater: () => void;
}

/** Bandeau fixé en bas de l'écran ; il n'occupe que sa propre hauteur et ne bloque pas la saisie. */
export function UpdateBanner({ onUpdate, onLater }: UpdateBannerProps) {
  return (
    <section className="update-banner" role="status" aria-label="Mise à jour">
      <p className="update-banner__text">Nouvelle version disponible</p>
      <div className="update-banner__actions">
        <button type="button" className="update-banner__later" onClick={onLater}>
          Plus tard
        </button>
        <button type="button" className="update-banner__update" onClick={onUpdate}>
          Mettre à jour
        </button>
      </div>
    </section>
  );
}
