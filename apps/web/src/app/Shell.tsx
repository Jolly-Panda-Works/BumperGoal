import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Outlet, useLocation, useNavigate } from 'react-router';
import { useLocalProfile } from '../services/localProfile';
import { formatNumber } from '../i18n';
import { useLocalInventory } from '../services/localInventory';
import { useOnline } from '../services/online';
import { rakhtkan } from '../services/gameVariant';
import { PageHeading } from '../ui/PageHeading';
import { ResourceMeters } from '../ui/ResourceMeters';
import { Avatar, CurrencyPill } from '../ui/components';
import { IconHome, IconOffline, IconShop, IconLocker, IconTrophy, IconUser } from '../ui/icons';
import { ArcadeIcon, type ArcadeIconName } from '../ui/ArcadeIcon';

const pageIcons: Partial<Record<string, ArcadeIconName>> = {
  'nav.shop': 'shop',
  'nav.inventory': 'garage',
  'nav.league': 'league',
  'nav.leaderboard': 'standings',
  'nav.rewards': 'reward',
  'nav.home': 'stadium',
  'profile.title': 'helmet',
  'profile.history': 'clock',
  'settings.title': 'settings',
  'home.chooseMode': 'match',
  'rewards.levelRewards': 'xp',
};

function useNetwork(): boolean {
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  return online;
}

export function Shell() {
  const { t } = useTranslation();
  const profile = useLocalProfile();
  const location = useLocation();
  const navigate = useNavigate();
  const settingsPage = location.pathname === '/settings';
  useEffect(() => {
    if (!rakhtkan && profile.pendingLevelUps.length && location.pathname !== '/level-up') navigate('/level-up');
  }, [profile.pendingLevelUps.length, location.pathname, navigate]);
  const online = useNetwork();
  const server = useOnline();
  const inventory = useLocalInventory();
  const wallet = server.status === 'online' ? server.profile?.wallet : inventory;
  const nav = [
    { to: '/home', label: t('nav.home'), icon: rakhtkan ? <IconHome /> : <ArcadeIcon name="stadium" /> },
    { to: '/shop', label: t('nav.shop'), icon: rakhtkan ? <IconShop /> : <ArcadeIcon name="shop" /> },
    { to: '/league', label: t('nav.league'), icon: rakhtkan ? <IconTrophy /> : <ArcadeIcon name="league" /> },
    { to: '/locker', label: t('nav.inventory'), icon: rakhtkan ? <IconLocker /> : <ArcadeIcon name="garage" /> },
    { to: '/profile', label: t('nav.profile'), icon: rakhtkan ? <IconUser /> : <ArcadeIcon name="helmet" /> },
  ].filter((item) => !rakhtkan || item.to === '/home' || item.to === '/shop');

  const owner =
    location.pathname.startsWith('/rewards/levels') ||
    location.pathname === '/level-up' ||
    location.pathname === '/tutorial'
      ? '/profile'
      : location.pathname.startsWith('/leaderboard')
        ? '/league'
        : location.pathname;

  const pageTitle =
    location.pathname === '/profile'
      ? 'profile.title'
      : location.pathname.startsWith('/rewards/levels')
        ? 'rewards.levelRewards'
        : location.pathname.startsWith('/profile/history')
          ? 'profile.history'
          : location.pathname.startsWith('/settings')
            ? 'settings.title'
            : location.pathname.startsWith('/shop')
              ? 'nav.shop'
              : location.pathname.startsWith('/locker')
                ? 'nav.inventory'
                : location.pathname.startsWith('/league')
                  ? 'nav.league'
                  : location.pathname.startsWith('/leaderboard')
                    ? 'nav.leaderboard'
                    : location.pathname.startsWith('/rewards')
                      ? 'rewards.daily'
                      : location.pathname.startsWith('/play')
                        ? 'home.chooseMode'
                        : 'nav.home';
  const backTo =
    location.pathname.startsWith('/profile/') || location.pathname.startsWith('/rewards/levels') ? '/profile' : '/home';

  return (
    <div
      className={`shell ${settingsPage ? 'shell--settings' : ''} ${!rakhtkan ? `shell--unified-header ${['/shop', '/locker'].includes(location.pathname) ? 'shell--catalog-art' : ''}` : ''} ${location.pathname === '/home' ? `shell--lobby ${!rakhtkan ? 'shell--stadium' : ''}` : !rakhtkan && location.pathname === '/profile' ? 'shell--profile-art' : ''}`}
    >
      {rakhtkan ? (
        <header className="topbar">
          <div className="topbar__right">
            <div className="topbar__wallet">
              <Link to={rakhtkan ? '/shop' : '/shop?tab=currency&group=coins'} aria-label={t('common.coins')}>
                <CurrencyPill currency="coins" amount={wallet ? (wallet.coins ?? 0) : null} />
              </Link>
              <Link to={rakhtkan ? '/shop' : '/shop?tab=currency&group=gems'} aria-label={t('common.gems')}>
                <CurrencyPill currency="gems" amount={wallet ? (wallet.gems ?? 0) : null} />
              </Link>
            </div>
            <Link to={rakhtkan ? '/welcome' : '/profile'} className="profile-chip" aria-label={t('nav.profile')}>
              <Avatar id={profile.avatarId} size={34} />
              <span className="profile-chip__copy">
                <span className="profile-chip__name">
                  <bdi>{profile.displayName}</bdi>
                </span>
                <small>{t('common.levelLong', { level: formatNumber(profile.knownLevel) })}</small>
              </span>
            </Link>
          </div>
        </header>
      ) : location.pathname !== '/home' ? (
        <header className="topbar unified-topbar">
          <PageHeading title={t(pageTitle)} to={backTo} icon={pageIcons[pageTitle]} replace={settingsPage} />
          {!settingsPage && <ResourceMeters />}
        </header>
      ) : null}
      {!online && (
        <div className="offline-banner" role="status">
          <IconOffline size={18} /> {t('common.offline')}
        </div>
      )}
      {!settingsPage && (
        <nav
          style={
            {
              '--nav-selected': Math.max(
                0,
                nav.findIndex((item) => owner.startsWith(item.to)),
              ),
            } as React.CSSProperties
          }
          className={`navbar ${rakhtkan ? 'navbar--rakhtkan' : ''}`}
          aria-label={t('nav.main')}
        >
          {nav.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              aria-current={owner.startsWith(item.to) ? 'page' : undefined}
              className={`navbar__item ${owner.startsWith(item.to) ? 'is-active' : ''}`}
            >
              {item.icon}
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
      )}
      <main className="shell__main" key={location.pathname}>
        <Outlet />
      </main>
    </div>
  );
}
