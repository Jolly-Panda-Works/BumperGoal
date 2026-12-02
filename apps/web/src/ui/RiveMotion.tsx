import { assetUrl } from '../game/art';
import { useSettings } from '../services/settings';

type Motion = 'search' | 'reward' | 'reveal';

/** Decorative frame sequences rendered by Rive from art-source/rive. */
export function RiveMotion({ motion, className, fallback }: { motion: Motion; className: string; fallback?: string }) {
  const { reducedMotion } = useSettings();
  if (reducedMotion && !fallback) return null;
  return (
    <picture className={className} aria-hidden="true">
      {!reducedMotion && (
        <source
          media="(prefers-reduced-motion: no-preference)"
          srcSet={assetUrl(`arcade/motion/${motion}.webp`)}
          type="image/webp"
        />
      )}
      <img src={fallback ? assetUrl(fallback) : undefined} alt="" draggable={false} />
    </picture>
  );
}
