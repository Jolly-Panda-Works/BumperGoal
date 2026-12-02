import { ArtImage } from './components';
import { cosmetics } from '@flickkick/config';
import { assetUrl, currencyPackFile, PACK_TIERS } from '../game/art';

export function CurrencyPackArt({ id }: { id: string }) {
  const uploaded = cosmetics.currencyPacks.find((pack) => pack.id === id)?.image;
  const currency = id.startsWith('pack_gems_') ? 'gems' : 'coins';
  const tier = PACK_TIERS.find((number) => id.endsWith(`_${number}`)) ?? 1;
  return (
    <div className="currency-pack-art currency-pack-art--illustrated" aria-hidden="true">
      <ArtImage src={uploaded ?? assetUrl(currencyPackFile(currency, tier))} size={160} />
    </div>
  );
}
