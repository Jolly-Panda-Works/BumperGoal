import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { assetUrl, avatarUrl } from '../game/art';
import { carModelForTeam, progressionConfig } from '@flickkick/config';
import { levelProgress } from '@flickkick/rules';
import { useLocalProfile } from '../services/localProfile';
import { formatNumber } from '../i18n';
import { CurrencyIcon, Dialog } from '../ui/components';
import { useLocalInventory } from '../services/localInventory';
import { useOnline } from '../services/online';
import { BootScreen } from '../ui/BootScreen';
import { ArcadeIcon, type ArcadeIconName } from '../ui/ArcadeIcon';
import { DailyRewardContent } from './Rewards';
import { popupState } from '../app/popupRoutes';
import HomeCar from '../ui/HomeCar';
import { friendlyOnly } from '../services/gameVariant';
/** Live controls over independent art layers; no text is baked into the scenery. */
export function HomeScreen() {
  const { t } = useTranslation();
  const location = useLocation();
  const profile = useLocalProfile();
  const [friendly, setFriendly] = useState(false);
  const [daily, setDaily] = useState(false);
  const inventory = useLocalInventory();
  const server = useOnline();
  const wallet = server.status === 'online' ? server.profile?.wallet : inventory;
  const xp = levelProgress(server.profile?.xp ?? profile.knownXP, progressionConfig);
  const dailyReady = inventory.lastDaily !== new Date().toDateString();
  const model = carModelForTeam(profile.teamId);
  const [carReady, setCarReady] = useState('');
  const [stadiumReady, setStadiumReady] = useState(false);
  const [shown, setShown] = useState('');
  const progress = (Number(carReady === model) + Number(stadiumReady)) / 2;
  const loading = progress < 1 || shown !== model;
  useEffect(() => {
    if (progress < 1) return;
    const timer = window.setTimeout(() => setShown(model), 180);
    return () => window.clearTimeout(timer);
  }, [model, progress]);
  const friendlyModes: { to: string; icon: ArcadeIconName; title: string; desc: string }[] = [
    { to: '/play/local', icon: 'friendly', title: t('friends.sameDevice'), desc: t('home.local2pDesc') },
    { to: '/play/local?tab=invite', icon: 'invite', title: t('friends.invite'), desc: t('home.inviteDesc') },
  ];
  return (
    <div className="screen home stadium-home toy-menu arcade-lobby">
      {loading && <BootScreen stage="lobby" progress={progress} />}
      <div className="toy-menu__stage" inert={loading} data-loading={loading}>
        <img
          className="toy-menu__backdrop"
          src={assetUrl('arcade/lobby-art.webp')}
          alt=""
          onLoad={() => setStadiumReady(true)}
          onError={() => setStadiumReady(true)}
        />
        <header className="toy-menu__header">
          <Link to="/profile" className="toy-profile" aria-label={t('nav.profile')}>
            <span className="toy-profile__portrait">
              <img src={avatarUrl(profile.avatarId)} alt="" />
              <span
                className="toy-profile__level"
                title={t('common.levelLong', { level: formatNumber(profile.knownLevel) })}
              >
                {formatNumber(profile.knownLevel)}
              </span>
            </span>
            <span className="toy-profile__details">
              <bdi className="toy-profile__name">{profile.displayName}</bdi>
              <progress
                className="toy-profile__xp"
                aria-label={t('match.xp')}
                max={xp.needed || 1}
                value={xp.needed ? xp.current : 1}
              />
            </span>
          </Link>
          <div className="arcade-lobby-wallet">
            {(['coins', 'gems'] as const).map((currency) => {
              const amount = formatNumber(wallet?.[currency] ?? 0);
              return (
                <Link
                  key={currency}
                  className="arcade-lobby-wallet__meter"
                  to={`/shop?tab=currency&group=${currency}`}
                  aria-label={`${t(`common.${currency}`)} ${amount}`}
                >
                  <span className="arcade-lobby-wallet__icon">
                    <CurrencyIcon currency={currency} />
                  </span>
                  <bdi>{amount}</bdi>
                </Link>
              );
            })}
          </div>
        </header>
        <div className="toy-menu__hero" aria-hidden="true">
          <div className="toy-menu__car">
            <img className="stadium-hero__fallback" src={assetUrl(`cars/${model}-preview.webp`)} alt="" />
            <HomeCar model={model} onReady={setCarReady} lobbyLighting />
          </div>
        </div>
        <nav className="toy-menu__bottom" aria-label={t('nav.main')}>
          <div className="arcade-lobby__primary-actions">
            <div className="arcade-lobby__quick-modes">
              <button
                className="toy-control arcade-lobby__quick-mode"
                type="button"
                aria-label={t('home.friendlyMode')}
                aria-haspopup="dialog"
                onClick={() => setFriendly(true)}
              >
                <ArcadeIcon name="friendly" />
              </button>
              <Link
                className="toy-control arcade-lobby__quick-mode"
                to="/play/ai"
                state={popupState(location)}
                aria-disabled={friendlyOnly || undefined}
                onClick={friendlyOnly ? (event) => event.preventDefault() : undefined}
                aria-label={t('home.practiceMode')}
                aria-haspopup="dialog"
              >
                <ArcadeIcon name="practice" />
              </Link>
            </div>
            <Link
              className="toy-control toy-play"
              to={friendlyOnly ? '/play/local' : '/league'}
              aria-label={t('home.startMatch')}
            >
              <ArcadeIcon name="lobby-play" />
            </Link>
            <Link className="toy-control toy-bottom-button toy-garage" to="/locker" aria-label={t('nav.inventory')}>
              <ArcadeIcon name="lobby-garage" />
            </Link>
          </div>
          <div className="arcade-lobby__side-actions">
            <Link className="toy-control toy-bottom-button toy-shop" to="/shop" aria-label={t('nav.shop')}>
              <ArcadeIcon name="lobby-shop" />
            </Link>
            <Link
              className="toy-control toy-bottom-button"
              to="/league"
              aria-label={t('nav.league')}
              aria-disabled={friendlyOnly || undefined}
              onClick={friendlyOnly ? (event) => event.preventDefault() : undefined}
            >
              <ArcadeIcon name="lobby-league" />
            </Link>
            <button
              className="toy-control toy-bottom-button arcade-daily-shortcut"
              type="button"
              aria-label={t('home.rewards')}
              aria-haspopup="dialog"
              onClick={() => setDaily(true)}
            >
              <ArcadeIcon name="lobby-reward" />
              {dailyReady && <span className="arcade-reward-dot" aria-label={t('rewards.claim')} />}
            </button>
            <Link
              className="toy-control toy-bottom-button"
              to="/settings"
              aria-label={t('nav.settings')}
              state={popupState(location)}
              aria-haspopup="dialog"
            >
              <ArcadeIcon name="lobby-settings" />
            </Link>
          </div>
        </nav>
      </div>
      <Dialog
        open={friendly}
        title={t('friends.title')}
        closeLabel={t('common.back')}
        className="arcade-mode-dialog"
        onClose={() => setFriendly(false)}
      >
        <div className="arcade-mode-grid" data-count={friendlyModes.length}>
          {friendlyModes.map((mode, index) => (
            <Link
              key={mode.to}
              className={`arcade-mode-tile ${index === 0 ? 'arcade-mode-tile--featured' : ''}`}
              to={mode.to}
            >
              <ArcadeIcon name={mode.icon} />
              <strong>{mode.title}</strong>
              <small>{mode.desc}</small>
            </Link>
          ))}
        </div>
      </Dialog>
      <Dialog
        open={daily}
        title={t('rewards.daily')}
        closeLabel={t('common.back')}
        className="arcade-daily-dialog daily-calendar-dialog"
        onClose={() => setDaily(false)}
      >
        <DailyRewardContent />
      </Dialog>
    </div>
  );
}
