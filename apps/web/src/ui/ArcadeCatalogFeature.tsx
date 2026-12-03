import { ArcadeIcon, type ArcadeIconName } from './ArcadeIcon';

const catalogIcons = {
  teams: 'car',
  balls: 'ball',
  avatars: 'helmet',
  formations: 'target',
  currency: 'coins',
} as const satisfies Record<string, ArcadeIconName>;

export function ArcadeCatalogIcon({ category }: { category: keyof typeof catalogIcons }) {
  return <ArcadeIcon name={catalogIcons[category]} />;
}
