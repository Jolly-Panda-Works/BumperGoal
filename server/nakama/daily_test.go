package main

import (
	"context"
	"errors"
	"github.com/heroiclabs/nakama-common/api"
	"github.com/heroiclabs/nakama-common/runtime"
	"testing"
	"time"
)

func TestDailyDayAndStatus(t *testing.T) {
	// 21:00 UTC is already the next day in Iran.
	if got := dailyDay(time.Date(2026, 11, 3, 21, 0, 0, 0, time.UTC)); got != "2026-11-04" {
		t.Fatalf("day %s", got)
	}
	now := time.Date(2026, 11, 3, 12, 0, 0, 0, time.UTC)
	store := &identityStorage{values: map[string]string{identityKey(collectionPlayer, keyDaily, "p"): `{"day":"2026-11-03","index":3}`}}
	if s := dailyStatus(context.Background(), store, "p", now); s.Index != 3 || !s.ClaimedToday {
		t.Fatalf("status %+v", s)
	}
	if s := dailyStatus(context.Background(), store, "p", now.Add(24*time.Hour)); s.ClaimedToday {
		t.Fatal("yesterday's claim counted today")
	}
	if s := dailyStatus(context.Background(), store, "new", now); s.Index != 0 || s.ClaimedToday {
		t.Fatalf("new player %+v", s)
	}
}

type dailyTestStore struct {
	identityStorage
}

func (s *dailyTestStore) MultiUpdate(_ context.Context, _ []*runtime.AccountUpdate, writes []*runtime.StorageWrite, _ []*runtime.StorageDelete, _ []*runtime.WalletUpdate, _ bool) ([]*api.StorageObjectAck, []*runtime.WalletUpdateResult, error) {
	for _, w := range writes {
		key := identityKey(w.Collection, w.Key, w.UserID)
		if _, exists := s.values[key]; exists && w.Version == "*" {
			return nil, nil, errors.New("storage write rejected")
		}
	}
	for _, w := range writes {
		s.values[identityKey(w.Collection, w.Key, w.UserID)] = w.Value
	}
	return nil, nil, nil
}

func TestDailyExclusiveItems(t *testing.T) {
	useDefaultData(t)
	ctx := context.WithValue(context.Background(), runtime.RUNTIME_CTX_USER_ID, "player")
	store := &dailyTestStore{identityStorage{values: map[string]string{}}}
	if _, err := purchaseItem(ctx, store, "teams", dailyRewardCarID); err == nil {
		t.Fatal("reward-only car was purchasable")
	}
	if _, err := purchaseItem(ctx, store, "avatars", dailyRewardAvatarID); err == nil {
		t.Fatal("reward-only avatar was purchasable")
	}
	start := time.Date(2026, 11, 1, 12, 0, 0, 0, time.UTC)
	for day := 0; day < dailyRewardDays*2; day++ {
		now := start.AddDate(0, 0, day)
		if err := claimDailyReward(ctx, store, "player", now); err != nil {
			t.Fatalf("day %d: %v", day+1, err)
		}
		if err := claimDailyReward(ctx, store, "player", now); err == nil {
			t.Fatalf("duplicate claim on day %d", day+1)
		}
		if got := ownsItem(ctx, store, "player", "avatars", dailyRewardAvatarID); got != (day+1 >= dailyRewardAvatarDay) {
			t.Fatalf("day %d avatar ownership = %t", day+1, got)
		}
		if got := ownsItem(ctx, store, "player", "teams", dailyRewardCarID); got != (day+1 >= dailyRewardDays) {
			t.Fatalf("day %d ownership = %t", day+1, got)
		}
	}
}
