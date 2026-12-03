import { beforeEach, describe, expect, it } from 'vitest';
import {
  claimLocalDaily,
  dailyClaimedCount,
  claimLocalPack,
  localInventory,
  mirrorServerInventory,
  ownsLocal,
  purchaseLocal,
} from '../src/services/localInventory';
import {
  cosmetics,
  DAILY_REWARD_AVATAR_DAY,
  DAILY_REWARD_AVATAR_ID,
  DAILY_REWARD_CAR_ID,
  DAILY_REWARD_DAYS,
} from '@flickkick/config';
import type { ServerProfile } from '../src/services/online';
describe('device-only shop inventory', () => {
  beforeEach(() =>
    localInventory.set({ coins: 500, gems: 10, owned: [], packs: [], lastDaily: undefined, dailyIndex: 0 }),
  );
  it('deducts currency once, persists ownership and rejects unaffordable purchases', () => {
    expect(purchaseLocal('balls', 'ball_neon')).toBe(true);
    expect(localInventory.get().coins).toBe(200);
    expect(ownsLocal('balls', 'ball_neon')).toBe(true);
    expect(purchaseLocal('balls', 'ball_neon')).toBe(true);
    expect(localInventory.get().coins).toBe(200);
    expect(purchaseLocal('balls', 'ball_gold')).toBe(false);
    expect(localInventory.get().gems).toBe(10);
    expect(purchaseLocal('balls', 'unknown')).toBe(false);
  });
  it('claims each daily reward only once per local date', () => {
    expect(claimLocalDaily(new Date(2026, 9, 31))).toBe(true);
    const coins = localInventory.get().coins;
    expect(claimLocalDaily(new Date(2026, 9, 31))).toBe(false);
    expect(localInventory.get().coins).toBe(coins);
    expect(claimLocalDaily(new Date(2026, 10, 1))).toBe(true);
    expect(localInventory.get().dailyIndex).toBe(2);
  });
  it('unlocks the avatar on day seven and the car on day fourteen and keeps both', () => {
    const id = DAILY_REWARD_CAR_ID;
    expect(ownsLocal('teams', id)).toBe(false);
    expect(purchaseLocal('teams', id)).toBe(false);
    expect(ownsLocal('avatars', DAILY_REWARD_AVATAR_ID)).toBe(false);
    expect(purchaseLocal('avatars', DAILY_REWARD_AVATAR_ID)).toBe(false);
    for (let day = 1; day < DAILY_REWARD_DAYS; day++) {
      const now = new Date(2026, 10, day);
      expect(claimLocalDaily(now)).toBe(true);
      expect(claimLocalDaily(now)).toBe(false);
      expect(ownsLocal('teams', id)).toBe(false);
      expect(ownsLocal('avatars', DAILY_REWARD_AVATAR_ID)).toBe(day >= DAILY_REWARD_AVATAR_DAY);
    }
    const finalDay = new Date(2026, 10, DAILY_REWARD_DAYS);
    expect(claimLocalDaily(finalDay)).toBe(true);
    expect(ownsLocal('teams', id)).toBe(true);
    expect(purchaseLocal('teams', id)).toBe(false);
    expect(dailyClaimedCount(finalDay)).toBe(DAILY_REWARD_DAYS);
    expect(claimLocalDaily(finalDay)).toBe(false);
    expect(dailyClaimedCount(new Date(2026, 11, 1))).toBe(0);
    expect(claimLocalDaily(new Date(2026, 11, 1))).toBe(true);
    expect(localInventory.get().owned).toEqual([DAILY_REWARD_AVATAR_ID, id]);
  });
  it('grants the selected pack currency and rejects unknown pack IDs', () => {
    expect(claimLocalPack('pack_coins_1')).toBe(true);
    expect(localInventory.get().coins).toBe(1500);
    expect(claimLocalPack('pack_gems_1')).toBe(true);
    expect(localInventory.get().gems).toBe(60);
    expect(localInventory.get().coins).toBe(1500);
    expect(claimLocalPack('unknown')).toBe(false);
  });
});

it('mirrors the server wallet, ownership and daily cycle', () => {
  const team = cosmetics.teams.find((item) => item.price !== null)!.id;
  localInventory.set({ coins: 9999, gems: 99, owned: ['offline_item'], packs: [], dailyIndex: 1 });
  mirrorServerInventory({
    wallet: { coins: 1200, gems: 30 },
    ownedTeams: [team],
    daily: { index: 3, claimedToday: true },
  } as ServerProfile);
  const state = localInventory.get();
  expect([state.coins, state.gems, state.dailyIndex]).toEqual([1200, 30, 3]);
  expect(state.owned).toEqual(['offline_item', team]);
  expect(state.lastDaily).toBe(new Date().toDateString());
  mirrorServerInventory({ wallet: {}, daily: { index: 3, claimedToday: false } } as ServerProfile);
  expect([localInventory.get().coins, localInventory.get().lastDaily]).toEqual([0, undefined]);
});
