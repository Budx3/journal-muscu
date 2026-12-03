import type { ReactNode } from 'react';
import { ChevronRightIcon } from './icons';

interface ListRowBaseProps {
  title: string;
  description?: string;
  /** Contenu à gauche du titre (vignette, badge…). */
  leading?: ReactNode;
}

type ListRowProps = ListRowBaseProps &
  ({ href: string; onClick?: never } | { onClick: () => void; href?: never });

const ROW_CLASSES =
  'flex min-h-14 w-full cursor-pointer items-center gap-3 px-4 py-2 text-left text-ink hover:bg-surface-muted';

/** Ligne de liste avec chevron (US08) : un lien (`href`) ou une action (`onClick`). */
export function ListRow({ title, description, leading, href, onClick }: ListRowProps) {
  const content = (
    <>
      {leading}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-base">{title}</span>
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
