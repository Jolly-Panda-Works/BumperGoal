import type { CSSProperties } from 'react';
import { ArtImage } from './components';
import { cosmetics } from '@flickkick/config';
import { assetUrl, currencyPackFile } from '../game/art';

export function CurrencyPackArt({ id }: { id: string }) {
  const uploaded = cosmetics.currencyPacks.find((pack) => pack.id === id)?.image;
  const currency = id.startsWith('pack_gems_') ? 'gems' : 'coins';
  const tier = Math.max(1, Math.min(6, Number(id.split('_').at(-1)) || 1));
  return (
    <div
      className="currency-pack-art currency-pack-art--illustrated"
      aria-hidden="true"
      style={{ '--pack-scale': uploaded ? 1 : 0.7 + tier * 0.05 } as CSSProperties}
    >
      <ArtImage src={uploaded ?? assetUrl(currencyPackFile(currency))} size={160} />
    </div>
  );
}
