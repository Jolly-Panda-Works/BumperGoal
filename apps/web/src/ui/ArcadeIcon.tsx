import { assetUrl } from '../game/art';

export type ArcadeIconName =
  | 'audio'
  | 'ball'
  | 'car'
  | 'clock'
  | 'coins'
  | 'friendly'
  | 'garage'
  | 'helmet'
  | 'invite'
  | 'league'
  | 'lobby-garage'
  | 'lobby-league'
  | 'lobby-play'
  | 'lobby-reward'
  | 'lobby-settings'
  | 'lobby-shop'
  | 'match'
  | 'pause'
  | 'practice'
  | 'reward'
  | 'settings'
  | 'shop'
  | 'stadium'
  | 'standings'
  | 'target'
  | 'tools'
  | 'trail'
  | 'xp';

export function ArcadeIcon({ name, className = '' }: { name: ArcadeIconName; className?: string }) {
  return <img className={`arcade-icon ${className}`} src={assetUrl(`arcade/icons/${name}.webp`)} alt="" />;
}
