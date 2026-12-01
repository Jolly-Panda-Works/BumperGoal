import { ShieldAvatar } from '../ui/ShieldAvatar';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { assetUrl } from '../game/art';
import { carModelForTeam } from '@flickkick/config';
import { useLocalProfile } from '../services/localProfile';
import { formatNumber } from '../i18n';
import { Dialog } from '../ui/components';
import { useLocalInventory } from '../services/localInventory';
import { useOnline } from '../services/online';
import { BootScreen } from '../ui/BootScreen';
import { ArcadeIcon, type ArcadeIconName } from '../ui/ArcadeIcon';
import { DailyRewardContent } from './Rewards';
import HomeCar from '../ui/HomeCar';
/** Live controls over independent art layers; no text is baked into the scenery. */
export function HomeScreen() {
  const { t } = useTranslation();
  const profile = useLocalProfile();
  const [play, setPlay] = useState<'mode' | 'friendly' | null>(null);
  const [daily, setDaily] = useState(false);
  const inventory = useLocalInventory();
  const server = useOnline();
  const coins = server.status === 'online' ? (server.profile?.wallet.coins ?? 0) : inventory.coins;
  const dailyReady = inventory.lastDaily !== new Date().toDateString();
  const model = carModelForTeam(profile.teamId);
  const ball = `ball:${profile.ballId}`;
  const [carReady, setCarReady] = useState('');
  const [ballReady, setBallReady] = useState('');
  const [stadiumReady, setStadiumReady] = useState(false);
  const [shown, setShown] = useState<{ model: string; ball: string }>();
  const progress = (Number(carReady === model) + Number(ballReady === ball) + Number(stadiumReady)) / 3;
  const loading = progress < 1 || shown?.model !== model || shown?.ball !== ball;
  useEffect(() => {
    if (progress < 1) return;
    const timer = window.setTimeout(() => setShown({ model, ball }), 180);
    return () => window.clearTimeout(timer);
  }, [ball, model, progress]);
  const modes: { to: string; icon: ArcadeIconName; title: string; desc: string }[] =
    play === 'friendly'
      ? [
          { to: '/play/local', icon: 'friendly', title: t('friends.sameDevice'), desc: t('home.local2pDesc') },
          { to: '/play/local?tab=invite', icon: 'invite', title: t('friends.invite'), desc: t('home.inviteDesc') },
        ]
      : [
          { to: '/league', icon: 'league', title: t('nav.league'), desc: t('home.leagueModeDesc') },
          { to: '/play/local', icon: 'friendly', title: t('home.friendlyMode'), desc: t('home.friendlyModeDesc') },
          { to: '/play/ai', icon: 'practice', title: t('home.practiceMode'), desc: t('home.practiceModeDesc') },
        ];
  return (
    <div className="screen home stadium-home toy-menu">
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
            <ShieldAvatar id={profile.avatarId} />
            <span className="toy-profile__name">
              <bdi>{profile.displayName}</bdi>
            </span>
            <span
              className="toy-profile__level"
              aria-label={t('common.levelLong', { level: formatNumber(profile.knownLevel) })}
            >
              <small>{t('home.levelLabel')}</small>
              <b>{formatNumber(profile.knownLevel)}</b>
            </span>
          </Link>
          <Link className="toy-control toy-settings" to="/settings" aria-label={t('nav.settings')}>
            <ArcadeIcon name="settings" />
          </Link>
          <Link
            className="toy-control arcade-lobby-wallet"
            to="/shop?tab=currency&group=coins"
            aria-label={t('common.coins')}
          >
            <ArcadeIcon name="coins" />
            <bdi>{formatNumber(coins)}</bdi>
            <span>{t('common.coins')}</span>
          </Link>
        </header>
        <aside className="toy-menu__left">
          <Link className="toy-shortcut" to="/league" aria-label={t('nav.league')}>
            <span className="toy-control toy-shortcut__face">
              <ArcadeIcon name="league" />
            </span>
          </Link>
          <button
            className="toy-shortcut arcade-daily-shortcut"
            type="button"
            onClick={() => setDaily(true)}
            aria-label={t('rewards.daily')}
          >
            <span className="toy-control toy-shortcut__face">
              <ArcadeIcon name="reward" />
            </span>
            {dailyReady && (
              <span className="toy-badge" aria-label={t('rewards.claim')}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 5v9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                  <circle cx="12" cy="19" r="1.6" fill="currentColor" />
                </svg>
              </span>
            )}
          </button>
        </aside>
        <div className="toy-menu__hero" aria-hidden="true">
          <div className="toy-menu__car">
            <img className="stadium-hero__fallback" src={assetUrl(`cars/${model}-preview.png`)} alt="" />
            <HomeCar model={model} onReady={setCarReady} />
          </div>
          <div className="toy-menu__ball">
            <HomeCar model={ball} onReady={setBallReady} />
          </div>
        </div>
        <nav className="toy-menu__bottom" aria-label={t('nav.main')}>
          <Link className="toy-control toy-bottom-button toy-shop" to="/shop" aria-label={t('nav.shop')}>
            <ArcadeIcon name="shop" />
            <span>{t('nav.shop')}</span>
          </Link>
          <Link className="toy-control toy-bottom-button toy-garage" to="/locker" aria-label={t('nav.inventory')}>
            <ArcadeIcon name="garage" />
          </Link>
          <button
            className="toy-control toy-play"
            aria-label={t('home.startMatch')}
            type="button"
            onClick={() => setPlay('mode')}
          >
            <ArcadeIcon name="match" />
            <span>{t('home.startMatch')}</span>
          </button>
        </nav>
      </div>
      <Dialog
        open={play !== null}
        title={t(play === 'friendly' ? 'friends.title' : 'home.chooseMode')}
        closeLabel={t('common.back')}
        className="arcade-mode-dialog"
        onClose={() => setPlay(play === 'friendly' ? 'mode' : null)}
      >
        <div className="arcade-mode-grid" data-count={modes.length}>
          {modes.map((mode, index) => {
            const className = `arcade-mode-tile ${index === 0 ? 'arcade-mode-tile--featured' : ''}`;
            const content = (
              <>
                <ArcadeIcon name={mode.icon} />
                <strong>{mode.title}</strong>
                <small>{mode.desc}</small>
              </>
            );
            return play === 'mode' && mode.icon === 'friendly' ? (
              <button key={mode.to} className={className} type="button" onClick={() => setPlay('friendly')}>
                {content}
              </button>
            ) : (
              <Link key={mode.to} className={className} to={mode.to} onClick={() => setPlay(null)}>
                {content}
              </Link>
            );
          })}
        </div>
      </Dialog>
      <Dialog
        open={daily}
        title={t('rewards.daily')}
        closeLabel={t('common.back')}
        className="arcade-daily-dialog"
        onClose={() => setDaily(false)}
      >
        <DailyRewardContent illustrated />
      </Dialog>
    </div>
  );
}
