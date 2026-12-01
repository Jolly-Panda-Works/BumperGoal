import type { ReactNode } from 'react';
import { ArcadeIcon, type ArcadeIconName } from './ArcadeIcon';

const catalogIcons = {
  teams: 'car',
  balls: 'ball',
  avatars: 'helmet',
  formations: 'target',
  trails: 'trail',
  currency: 'coins',
} as const satisfies Record<string, ArcadeIconName>;

export function ArcadeCatalogIcon({ category }: { category: keyof typeof catalogIcons }) {
  return <ArcadeIcon name={catalogIcons[category]} />;
}

export function ArcadeCatalogFeature({
  name,
  children,
  details,
}: {
  name: string;
  children: ReactNode;
  details?: ReactNode;
}) {
  return (
    <aside className="arcade-catalog-feature" aria-label={name}>
      <div className="arcade-catalog-feature__art">{children}</div>
      <div className="arcade-catalog-feature__label">
        <strong>
          <bdi>{name}</bdi>
        </strong>
        {details}
      </div>
    </aside>
  );
}
