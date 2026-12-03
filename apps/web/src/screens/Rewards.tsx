import { PanelScreen } from '../ui/components';
import { useEffect, useState } from 'react';
import { useLocalProfile, acknowledgeLevelUp } from '../services/localProfile';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router';
import {
  carModelForTeam,
  DAILY_REWARD_AVATAR_DAY,
  DAILY_REWARD_AVATAR_ID,
  DAILY_REWARD_CAR_ID,
  DAILY_REWARD_DAYS,
  progressionConfig,
} from '@flickkick/config';
import { levelUpRewards } from '@flickkick/rules';
import { formatNumber } from '../i18n';
import { assetUrl, avatarUrl, currencyPackFile, dailyPackTier, uiUrl } from '../game/art';
import { ArtImage, Button, Dialog, PriceTag, ScreenHeader } from '../ui/components';
import { IconCheck } from '../ui/icons';
import {
  claimLocalDaily,
  dailyClaimedCount,
  dailyRewardAt,
  ownsLocal,
  useLocalInventory,
} from '../services/localInventory';
import { claimDaily, getOnline } from '../services/online';
import { toast } from '../ui/toast';
import { ArcadeIcon } from '../ui/ArcadeIcon';
import { RiveMotion } from '../ui/RiveMotion';
import { popupState, usePopupReturn } from '../app/popupRoutes';
import { rakhtkan } from '../services/gameVariant';

/** F-15: rewards. Online the server credits the daily grant; offline it is a local practice grant. */
export function RewardsScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <PanelScreen>
      <ScreenHeader title={t('rewards.daily')} onBack={() => navigate('/home')} />
      <DailyRewardContent />
    </PanelScreen>
  );
}

export function DailyRewardContent() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const inventory = useLocalInventory();
  const [claiming, setClaiming] = useState(false);
  const [reveal, setReveal] = useState<'crate' | 'car' | 'avatar' | null>(null);
  const claimed = dailyClaimedCount();
  const claimedToday = inventory.lastDaily === new Date().toDateString();
  const ownsCar = ownsLocal('teams', DAILY_REWARD_CAR_ID);
  const ownsAvatar = ownsLocal('avatars', DAILY_REWARD_AVATAR_ID);
  const avatarName = t(`avatars.${DAILY_REWARD_AVATAR_ID}`);
  const avatarArt = avatarUrl(DAILY_REWARD_AVATAR_ID);
  const carName = t(`teams.${DAILY_REWARD_CAR_ID}`);
  const carArt = assetUrl(`cars/${carModelForTeam(DAILY_REWARD_CAR_ID)}-preview.webp`);
  const claim = async () => {
    if (claimedToday || claiming) return;
    setClaiming(true);
    try {
      if (getOnline().status === 'online') await claimDaily();
      else if (!claimLocalDaily()) return;
      if (!ownsCar && ownsLocal('teams', DAILY_REWARD_CAR_ID)) setReveal('crate');
      else if (!ownsAvatar && ownsLocal('avatars', DAILY_REWARD_AVATAR_ID)) setReveal('avatar');
    } catch {
      toast(t('rewards.claimFailed'), 'error');
    } finally {
      setClaiming(false);
    }
  };

  if (reveal === 'avatar') {
    return (
      <section className="daily-reveal">
        <h2>{avatarName}</h2>
        <div className="daily-reveal__art">
          <RiveMotion motion="reveal" className="daily-reveal__effect" />
          <ArtImage className="daily-reveal__car" src={avatarArt} size={180} />
        </div>
        <p>{t('rewards.avatarUnlocked')}</p>
        <Button onClick={() => setReveal(null)}>{t('common.continue')}</Button>
      </section>
    );
  }

  if (reveal) {
    return (
      <section className="daily-reveal">
        <h2>{reveal === 'crate' ? t('rewards.finalDay', { n: formatNumber(DAILY_REWARD_DAYS) }) : carName}</h2>
        {reveal === 'crate' ? (
          <button type="button" className="daily-reveal__crate" onClick={() => setReveal('car')}>
            <span className="daily-reveal__art">
              <RiveMotion motion="reward" className="daily-reveal__effect" />
              <ArcadeIcon name="lobby-reward" />
            </span>
            <span>{t('rewards.openPrize')}</span>
          </button>
        ) : (
          <>
            <div className="daily-reveal__art">
              <RiveMotion motion="reveal" className="daily-reveal__effect" />
              <ArtImage className="daily-reveal__car" src={carArt} size={180} />
            </div>
            <p>{t('rewards.carUnlocked')}</p>
            <Button onClick={() => navigate('/locker')}>{t('nav.inventory')}</Button>
          </>
        )}
      </section>
    );
  }

  return (
    <div className="daily-calendar">
      <div className="daily-calendar__progress">
        <span>
          {t('rewards.calendarProgress', { done: formatNumber(claimed), total: formatNumber(DAILY_REWARD_DAYS) })}
        </span>
        <progress value={claimed} max={DAILY_REWARD_DAYS} aria-label={t('rewards.daily')} />
      </div>
      <ol className="daily-calendar__days">
        {Array.from({ length: DAILY_REWARD_DAYS }, (_, index) => {
          const day = index + 1;
          const finalDay = day === DAILY_REWARD_DAYS;
          const received = day <= claimed;
          const current = day === claimed + 1 && !claimedToday;
          const reward = dailyRewardAt(index);
          const dayLabel = t('rewards.day', { n: formatNumber(day) });
          const avatarDay = day === DAILY_REWARD_AVATAR_DAY;
          const showCar = finalDay && !ownsCar;
          const prizeName = avatarDay ? avatarName : showCar ? carName : null;
          const currency = reward.gems ? 'gems' : 'coins';
          const amount = reward[currency] ?? 0;
          const currencyArt = assetUrl(currencyPackFile(currency, dailyPackTier(currency, amount)));
          const label = [
            dayLabel,
            prizeName,
            `${formatNumber(amount)} ${t(`common.${currency}`)}`,
            received && t('rewards.received'),
          ]
            .filter(Boolean)
            .join(' · ');
          return (
            <li
              key={day}
              className={`daily-calendar__day ${finalDay || avatarDay ? 'is-prize' : ''} ${received ? 'is-claimed' : ''} ${current ? 'is-current' : ''}`}
              aria-label={label}
              aria-current={current ? 'step' : undefined}
            >
              <div className="daily-calendar__day-head">
                <span title={dayLabel}>{formatNumber(day)}</span>
                {prizeName && (
                  <span className="daily-calendar__extra">
                    <ArtImage src={currencyArt} size={16} />
                    {formatNumber(amount)}
                  </span>
                )}
                {received && <IconCheck className="daily-calendar__check" size={14} />}
              </div>
              <ArtImage
                className="daily-calendar__art"
                src={avatarDay ? avatarArt : showCar ? carArt : currencyArt}
                size={64}
              />
              <div className="daily-calendar__amount">
                {prizeName ? <strong>{prizeName}</strong> : <PriceTag price={reward} />}
              </div>
            </li>
          );
        })}
      </ol>
      <div className="daily-calendar__footer">
        <p>
          {!ownsAvatar && t('rewards.exclusiveAvatar', { n: formatNumber(DAILY_REWARD_AVATAR_DAY) }) + ' '}
          {t(ownsCar ? 'rewards.carUnlocked' : 'rewards.exclusiveCar', { n: formatNumber(DAILY_REWARD_DAYS) })}
        </p>
        <Button disabled={claimedToday || claiming} onClick={() => void claim()}>
          {t(claimedToday ? 'rewards.received' : 'rewards.claim')}
        </Button>
      </div>
    </div>
  );
}

/** Server match settlement already credits level rewards atomically. Claim acknowledges
 * that receipt; it must never credit the same reward a second time in the client. */
export function LevelRewardsScreen() {
  const location = useLocation();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const profile = useLocalProfile();
  return (
    <PanelScreen className="">
      <ScreenHeader title={t('rewards.levelRewards')} onBack={() => navigate('/profile')} />
      <ul className="level-rewards">
        {Array.from({ length: progressionConfig.maxLevel - 1 }, (_, i) => i + 2).map((level) => {
          const reward = levelUpRewards(level - 1, level, progressionConfig);
          return (
            <li
              key={level}
              className={level <= profile.knownLevel && !profile.pendingLevelUps.includes(level) ? 'is-received' : ''}
            >
              <span>{t('rewards.levelReward', { level: formatNumber(level) })}</span>
              <PriceTag price={reward} />
              {profile.pendingLevelUps.includes(level) ? (
                <Button size="sm" onClick={() => navigate('/level-up', { state: popupState(location) })}>
                  {t('rewards.claim')}
                </Button>
              ) : (
                <small>
                  {t(level <= profile.knownLevel ? 'rewards.received' : 'rewards.locked', {
                    level: formatNumber(level),
                  })}
                </small>
              )}
            </li>
          );
        })}
      </ul>
    </PanelScreen>
  );
}

export function LevelUpScreen() {
  const { t } = useTranslation();
  const { overPage, close } = usePopupReturn('/rewards/levels');
  const profile = useLocalProfile();
  const level = profile.pendingLevelUps[0];
  useEffect(() => {
    if (!level) close();
  }, [level, close]);
  if (!level) return null;
  const reward = levelUpRewards(level - 1, level, progressionConfig);
  const acknowledge = () => {
    acknowledgeLevelUp(level);
  };
  if (!rakhtkan) {
    return (
      <>
        {!overPage && <div className="arcade-matchmaking-scene" aria-hidden="true" />}
        <Dialog
          open
          title={t('rewards.levelUp')}
          className="arcade-daily-dialog"
          onClose={close}
          actions={<Button onClick={acknowledge}>{t('rewards.claim')}</Button>}
        >
          <div className="arcade-daily-content">
            <ArcadeIcon name="reward" className="arcade-reward-crate" />
            <h2>{t('rewards.levelReward', { level: formatNumber(level) })}</h2>
            <PriceTag price={reward} />
          </div>
        </Dialog>
      </>
    );
  }
  return (
    <PanelScreen className="level-up-screen" key={level}>
      <h1>{t('rewards.levelUp')}</h1>
      <div className="level-up-emblem">
        <ArtImage src={uiUrl('levelup')} size={180} />
        <strong className="level-up-number">{formatNumber(level)}</strong>
      </div>
      <h2>{t('rewards.levelReward', { level: formatNumber(level) })}</h2>
      <PriceTag price={reward} />
      <Button onClick={acknowledge}>{t('rewards.claim')}</Button>
    </PanelScreen>
  );
}
