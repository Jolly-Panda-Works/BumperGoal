import { useDragScroll } from '../ui/useDragScroll';
import { assetUrl } from '../game/art';
import { useCatalogMotion } from '../ui/useCatalogMotion';
import { rakhtkan } from '../services/gameVariant';
import { activateEquipment, equipmentState } from '../services/equipment';
import { useLocalProfile } from '../services/localProfile';
import { useCollectibleReaction } from '../ui/collectibleReaction';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { formatNumber } from '../i18n';
import { carModelForTeam, cosmetics } from '@flickkick/config';
import { IconCar, IconPacks, IconBall, IconFormation } from '../ui/icons';
import { CurrencyPackArt } from '../ui/CurrencyPackArt';
import { claimLocalPack, ownsLocal, purchaseLocal, useLocalInventory } from '../services/localInventory';
import {
  ArtImage,
  Avatar,
  Badge,
  BallPreview,
  Button,
  Card,
  Dialog,
  CurrencyIcon,
  PriceTag,
  ScreenHeader,
  Tabs,
} from '../ui/components';
import { TeamAttributes } from '../ui/TeamAttributes';
import { ItemPreview } from './Profile';
import { claimPack, getOnline, purchaseItem, useOnline } from '../services/online';
import { toast } from '../ui/toast';
import { ArcadeCatalogIcon } from '../ui/ArcadeCatalogFeature';
type Tab = 'teams' | 'balls' | 'avatars' | 'formations' | 'currency';
export function ShopScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const reaction = useCollectibleReaction();
  const inventory = useLocalInventory();
  useLocalProfile();
  const [activating, setActivating] = useState<string | null>(null);
  const activate = async (kind: Exclude<Tab, 'currency'>, id: string) => {
    if (activating) return;
    setActivating(id);
    try {
      await activateEquipment(kind, id);
      reaction.play(id);
    } catch {
      toast(t('friends.failed'), 'error');
    } finally {
      setActivating(null);
    }
  };
  useOnline();
  const [buying, setBuying] = useState<string | null>(null);
  const [purchase, setPurchase] = useState<{ kind: Tab; id: string } | null>(null);
  const purchaseLock = useRef(false);
  const selected = purchase
    ? (purchase.kind === 'currency' ? cosmetics.currencyPacks : cosmetics[purchase.kind]).find(
        (item) => item.id === purchase.id,
      )
    : undefined;
  const closePurchase = () => {
    if (!purchaseLock.current) setPurchase(null);
  };
  const confirmPurchase = async () => {
    if (!purchase || !selected || purchaseLock.current) return;
    purchaseLock.current = true;
    setBuying(purchase.id);
    try {
      let success = true;
      const online = getOnline().status === 'online';
      if (purchase.kind === 'currency') {
        if (online) await claimPack(purchase.id);
        else success = claimLocalPack(purchase.id);
      } else if (online) await purchaseItem(purchase.kind, purchase.id);
      else success = purchaseLocal(purchase.kind, purchase.id);
      toast(t(success ? 'shop.purchased' : 'shop.notEnough'), success ? 'success' : 'error');
      if (success) {
        reaction.play(purchase.id, 'purchase');
        setPurchase(null);
      }
    } catch {
      toast(t('shop.notEnough'), 'error');
    } finally {
      purchaseLock.current = false;
      setBuying(null);
    }
  };
  const motion = useCatalogMotion();
  const drag = useDragScroll('vertical');
  const { ref: dragRef, ...dragEvents } = drag;
  const Product = rakhtkan ? Card : 'article';
  const listRef = motion.listRef;
  const changeCategory = motion.switchCategory;
  const [params] = useSearchParams();
  const [tab, setTab] = useState<Tab>(!rakhtkan && params.get('tab') === 'currency' ? 'currency' : 'teams');
  useEffect(() => {
    if (rakhtkan || params.get('tab') !== 'currency') return;
    setTab('currency');
  }, [params]);
  useEffect(() => {
    if (!rakhtkan) dragRef.current?.scrollTo({ top: 0 });
  }, [tab, dragRef]);
  const items =
    tab === 'currency'
      ? []
      : tab === 'avatars'
        ? Array.from({ length: 30 }, (_, i) => [
            cosmetics.avatars.filter(
              (a) => !a.dailyReward && !a.id.startsWith('avatar_animal_') && !a.id.startsWith('avatar_human_'),
            )[i],
            cosmetics.avatars.filter((a) => a.id.startsWith('avatar_animal_'))[i],
            cosmetics.avatars.filter((a) => a.id.startsWith('avatar_human_'))[i],
          ])
            .flat()
            .filter((item): item is (typeof cosmetics.avatars)[number] => !!item)
        : tab === 'teams'
          ? cosmetics.teams.filter((team) => !team.dailyReward)
          : cosmetics[tab];
  return (
    <div
      className={`screen shop-screen ${!rakhtkan ? 'catalog-art arcade-shop-rail' : ''} ${rakhtkan ? 'rakhtkan-shop' : ''} ${tab === 'currency' ? 'shop-screen--packs' : ''}`}
    >
      <div className="shop-heading">
        <div className="section-heading">
          <ScreenHeader
            title={t('shop.title')}
            arcadeIcon="shop"
            onBack={!rakhtkan ? () => navigate('/home') : undefined}
          />
          <Link className="btn btn--ghost" to="/locker">
            {t('nav.inventory')}
          </Link>
        </div>
        <p className="section-note">{t('shop.purchaseOnly')}</p>
        <Tabs
          animate={rakhtkan}
          value={tab}
          onChange={(value) => {
            if (value === tab) {
              (rakhtkan ? listRef : dragRef).current?.scrollTo({ top: 0 });
              return;
            }
            const selectTab = () => {
              setTab(value);
            };
            if (rakhtkan) void changeCategory(selectTab);
            else selectTab();
          }}
          tabs={(['teams', 'balls', 'avatars', 'formations', 'currency'] as const)
            .filter((id) => !rakhtkan || id !== 'currency')
            .map((id) => ({
              id,
              label: t(`shop.tabs.${id}`),
              icon: !rakhtkan ? (
                <ArcadeCatalogIcon category={id} />
              ) : (
                {
                  teams: <IconCar />,
                  balls: <IconBall />,
                  avatars: <Avatar id="avatar_fox" size={48} />,
                  formations: <IconFormation />,
                  currency: <IconPacks />,
                }[id]
              ),
            }))}
        />
      </div>
      {rakhtkan && <div className="shop-tools" />}
      {tab === 'currency' ? (
        <div className="shop-packs">
          {(['coins', 'gems'] as const).map((currency) => (
            <section
              key={currency}
              className="shop-packs__group"
              data-requested={params.get('group') === currency || undefined}
              aria-labelledby={`shop-packs-${currency}`}
            >
              <h2 id={`shop-packs-${currency}`}>
                <CurrencyIcon currency={currency} size={18} />
                {t(`common.${currency}`)}
              </h2>
              <div className="shop-packs__grid">
                {cosmetics.currencyPacks
                  .filter((pack) => !!pack.grant[currency])
                  .map((pack) => (
                    <article key={pack.id} className="shop-packs__card" data-catalog-id={pack.id}>
                      {reaction.render(pack.id)}
                      <strong>{formatNumber(pack.grant[currency] ?? 0)}</strong>
                      <CurrencyPackArt id={pack.id} />
                      <Button
                        className="shop-buy-button"
                        size="sm"
                        disabled={buying !== null || (!!pack.oneTime && inventory.packs.includes(pack.id))}
                        aria-label={`${t('shop.getPack')} · ${formatNumber(pack.grant[currency] ?? 0)} ${t(`common.${currency}`)}`}
                        onClick={() => setPurchase({ kind: 'currency', id: pack.id })}
                      >
                        <span className="shop-buy-button__label">{t('shop.getPack')}</span>
                      </Button>
                    </article>
                  ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="catalog-viewport">
          <div
            {...(!rakhtkan ? dragEvents : {})}
            ref={rakhtkan ? listRef : dragRef}
            className={rakhtkan ? 'shop-products' : 'shop-products shop-catalog-grid'}
            tabIndex={rakhtkan ? undefined : 0}
            role={rakhtkan ? undefined : 'region'}
            aria-label={rakhtkan ? undefined : t(`shop.tabs.${tab}`)}
            onScroll={(event) => {
              event.currentTarget.dataset.scrolled = String(event.currentTarget.scrollTop > 1);
            }}
          >
            {items.map((item) => (
              <Product
                className={`shop-product ${!rakhtkan ? 'shop-catalog-card' : ''} ${tab === 'teams' ? 'shop-product--team' : ''} ${ownsLocal(tab, item.id) ? 'is-owned' : ''} ${rakhtkan && equipmentState(tab, item.id) === 'active' ? 'is-equipped' : ''}`}
                data-item-state={equipmentState(tab, item.id)}
                key={item.id}
                data-catalog-id={item.id}
              >
                {reaction.render(item.id)}
                {!rakhtkan && <strong>{t(`${tab}.${item.id}`)}</strong>}
                {rakhtkan ? <ItemPreview kind={tab} id={item.id} /> : <CatalogItemArt kind={tab} id={item.id} />}
                {rakhtkan && <strong>{t(`${tab}.${item.id}`)}</strong>}
                {tab === 'teams' && <TeamAttributes id={item.id} />}
                {rakhtkan && <PriceTag price={item.price} />}
                <ShopActions>
                  {rakhtkan && equipmentState(tab, item.id) === 'active' ? (
                    <Badge tone="success">{t('locker.equipped')}</Badge>
                  ) : ownsLocal(tab, item.id) ? (
                    <>
                      <Badge tone="success">{t('shop.owned')}</Badge>
                      {rakhtkan && (
                        <Button size="sm" disabled={activating !== null} onClick={() => void activate(tab, item.id)}>
                          {t('locker.equip')}
                        </Button>
                      )}
                    </>
                  ) : (
                    <>
                      {rakhtkan && <Badge>{t('shop.locked')}</Badge>}
                      <Button
                        size="sm"
                        className={!rakhtkan ? 'shop-buy-button' : ''}
                        disabled={buying !== null}
                        onClick={() => setPurchase({ kind: tab, id: item.id })}
                      >
                        {!rakhtkan && <PriceTag price={item.price} />}
                        <span className="shop-buy-button__label">{t('shop.buy')}</span>
                      </Button>
                    </>
                  )}
                </ShopActions>
              </Product>
            ))}
          </div>
        </div>
      )}
      {tab !== 'currency' && items.length === 0 && <p role="status">{t('shop.noResults')}</p>}
      {!rakhtkan && (
        <footer className="shop-rail-footer">
          <Button variant="ghost" size="sm" onClick={() => navigate('/home')}>
            {t('common.back')}
          </Button>
          <Link className="btn btn--ghost btn--sm" to="/locker">
            {t('nav.inventory')}
          </Link>
        </footer>
      )}
      <Dialog
        open={!!purchase && !!selected}
        title={t(purchase?.kind === 'currency' ? 'shop.confirmPack' : 'shop.confirmPurchase')}
        onClose={closePurchase}
        dismissible={buying === null}
        actions={
          <>
            <Button variant="ghost" disabled={buying !== null} onClick={closePurchase}>
              {t('common.cancel')}
            </Button>
            <Button disabled={buying !== null} onClick={() => void confirmPurchase()}>
              {t('common.confirm')}
            </Button>
          </>
        }
      >
        {purchase && selected && (
          <div className="purchase-preview">
            {purchase.kind === 'currency' && 'grant' in selected ? (
              <CurrencyPackArt id={purchase.id} />
            ) : purchase.kind !== 'currency' ? (
              rakhtkan ? (
                <ItemPreview kind={purchase.kind} id={purchase.id} />
              ) : (
                <CatalogItemArt kind={purchase.kind} id={purchase.id} />
              )
            ) : null}
            <h3>{t(`${purchase.kind === 'currency' ? 'packs' : purchase.kind}.${purchase.id}`)}</h3>
            {purchase.kind === 'teams' && <TeamAttributes id={purchase.id} />}
            <PriceTag price={'grant' in selected ? selected.grant : selected.price} />
          </div>
        )}
      </Dialog>
    </div>
  );
}

function ShopActions({ children }: { children: ReactNode }) {
  return rakhtkan ? <div className="shop-product__actions">{children}</div> : <>{children}</>;
}

function CatalogItemArt({ kind, id }: { kind: Exclude<Tab, 'currency'>; id: string }) {
  return (
    <div className={`shop-catalog-art shop-catalog-art--${kind}`}>
      {kind === 'teams' ? (
        <ArtImage
          src={assetUrl(`arcade/catalog/${carModelForTeam(id)}.webp`)}
          fallback={<ItemPreview kind={kind} id={id} />}
        />
      ) : kind === 'balls' ? (
        <ArtImage src={assetUrl(`arcade/catalog/${id}.webp`)} fallback={<BallPreview ballId={id} size={160} />} />
      ) : kind === 'avatars' ? (
        <Avatar id={id} size={160} />
      ) : (
        <ItemPreview kind={kind} id={id} />
      )}
    </div>
  );
}
