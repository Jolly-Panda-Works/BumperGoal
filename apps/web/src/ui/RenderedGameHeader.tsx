import { Link } from 'react-router';
import { assetUrl } from '../game/art';
import './rendered-game-header.css';

const number = new Intl.NumberFormat('en-US');
const compact = new Intl.NumberFormat('en-US', { notation: 'compact' });
const art = (name: string) => assetUrl(`redesign/home/${name}.webp`) + '?revision=3';

export function RenderedGameHeader({ coins, gems, settingsState }: {
  coins: number;
  gems: number;
  settingsState?: unknown;
}) {
  return (
    <div className="rendered-game-header" aria-label="Wallet and settings">
      {(['coins', 'gems'] as const).map((currency) => {
        const value = currency === 'coins' ? coins : gems;
        return (
          <Link className={`rendered-game-header__wallet rendered-game-header__${currency}`}
            to={`/shop?tab=currency&group=${currency}`} key={currency}
            aria-label={`${number.format(value)} ${currency}`}>
            <img src={art(currency)} alt="" />
            <bdi>{(value >= 100000 ? compact : number).format(value)}</bdi>
          </Link>
        );
      })}
      <Link className="rendered-game-header__settings" to="/settings" state={settingsState}
        aria-label="Settings" aria-haspopup={settingsState ? 'dialog' : undefined}>
        <img src={art('settings')} alt="" />
      </Link>
    </div>
  );
}
