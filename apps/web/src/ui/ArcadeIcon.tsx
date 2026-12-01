import { assetUrl } from '../game/art';

export type ArcadeIconName =
  | 'clock'
  | 'coins'
  | 'friendly'
  | 'garage'
  | 'invite'
  | 'league'
  | 'match'
  | 'practice'
  | 'reward'
  | 'settings'
  | 'shop'
  | 'stadium';

export function ArcadeIcon({ name, className = '' }: { name: ArcadeIconName; className?: string }) {
  return <img className={`arcade-icon ${className}`} src={assetUrl(`arcade/icons/${name}.webp`)} alt="" />;
}
