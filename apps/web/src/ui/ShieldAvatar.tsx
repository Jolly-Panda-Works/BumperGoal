import { assetUrl, avatarUrl } from '../game/art';

/** The rendered frame stays fixed while the player's portrait changes. */
export function ShieldAvatar({ id }: { id: string }) {
  return (
    <span className="shield-avatar" aria-hidden="true">
      <img
        className="shield-avatar__frame"
        src={assetUrl('arcade/controls/portrait-frame.webp')}
        alt=""
        draggable={false}
      />
      <img
        className="shield-avatar__photo"
        src={avatarUrl(id) ?? assetUrl('avatars/unknown.webp')}
        alt=""
        draggable={false}
      />
    </span>
  );
}
