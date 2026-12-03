import { physicsConfig } from '@flickkick/config';
import { assetUrl } from '../game/art';

/** Illustrated surface with live, proportional positions from the formation. */
export function FormationArt({ positions, label }: { positions: readonly [number, number][]; label?: string }) {
  return (
    <div className="formation-preview" role={label ? 'img' : undefined} aria-label={label} aria-hidden={!label}>
      <img
        className="formation-preview__pitch"
        src={assetUrl('arcade/controls/formation-pitch.webp')}
        alt=""
        draggable={false}
      />
      {positions.map(([x, y], i) => (
        <span
          key={i}
          className="formation-preview__marker"
          aria-hidden="true"
          style={{
            left: (60 + y * 13) / 1.2 + '%',
            top: (11 - (x / physicsConfig.arena.halfWidth) * 118) / 1.4 + '%',
          }}
        />
      ))}
    </div>
  );
}
