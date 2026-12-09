import type { ReactNode } from 'react';
import { ChevronRightIcon } from './icons';

interface ListRowBaseProps {
  title: string;
  description?: string;
  /** Contenu à gauche du titre (vignette, icône…). */
  leading?: ReactNode;
  /** Étiquette d'état à droite du titre (ex. « Désactivé »). */
  badge?: string;
  /** Titre long : coupé après une ligne (par défaut) ou deux (noms de mouvements, US45). */
  titleLines?: 1 | 2;
}

type ListRowProps = ListRowBaseProps &
  ({ href: string; onClick?: never } | { onClick: () => void; href?: never });

const ROW_CLASSES =
  'flex min-h-14 w-full cursor-pointer items-center gap-3 px-4 py-2 text-left text-ink hover:bg-surface-muted';

/** Ligne de liste avec chevron (US08) : un lien (`href`) ou une action (`onClick`). */
export function ListRow({
  title,
  description,
  leading,
  badge,
  titleLines = 1,
  href,
  onClick,
}: ListRowProps) {
  const content = (
    <>
      {leading}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex items-center gap-2">
          <span
            className={
              titleLines === 2 ? 'line-clamp-2 text-base break-words' : 'truncate text-base'
            }
          >
            {title}
          </span>
          {badge && (
            <span className="shrink-0 rounded border border-warning px-1 text-xs font-semibold text-warning">
              {badge}
            </span>
          )}
        </span>
        {description && <span className="truncate text-sm text-ink-muted">{description}</span>}
      </span>
      <ChevronRightIcon className="shrink-0 text-ink-muted" />
    </>
  );

  if (href !== undefined) {
    return (
      <a href={href} className={ROW_CLASSES}>
        {content}
      </a>
    );
  }
  return (
    <button type="button" onClick={onClick} className={ROW_CLASSES}>
      {content}
    </button>
  );
}
