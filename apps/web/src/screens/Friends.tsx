import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { usePopupReturn } from '../app/popupRoutes';
import { CarSelect } from './CarSelect';
import { activateEquipment } from '../services/equipment';
import { LocalSetupScreen } from './LocalSetup';
import { Button, Card, Dialog, PanelScreen, ScreenHeader, Segmented } from '../ui/components';
import { ArcadeIcon } from '../ui/ArcadeIcon';
import { rakhtkan } from '../services/gameVariant';
import { useOnline } from '../services/online';
import { friendRequest, localFriendsAvailable, type Invitation } from '../services/friends';
import { Notice, toast } from '../ui/toast';
import { matchSession } from '../services/matchSession';
import { carModelForTeam } from '@flickkick/config';
import { assetUrl } from '../game/art';
import { useLocalProfile } from '../services/localProfile';

export function FriendsScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { close, overPage } = usePopupReturn('/home');
  const [params, setParams] = useSearchParams();
  const mode = params.get('tab') === 'invite' ? 'invite' : 'local';
  const controls = (
    <Segmented
      label={t('friends.title')}
      value={mode}
      onChange={(next) =>
        setParams(next === 'invite' ? { tab: 'invite' } : {}, { replace: true, state: location.state })
      }
      options={[
        { value: 'local', label: t('friends.sameDevice') },
        { value: 'invite', label: t('friends.invite') },
      ]}
    />
  );
  if (!rakhtkan) {
    return (
      <>
        {!overPage && <div className="arcade-matchmaking-scene" aria-hidden="true" />}
        {mode === 'local' ? (
          <LocalSetupScreen controls={controls} onClose={close} />
        ) : (
          <Dialog open title={t('friends.title')} className="arcade-friendly-dialog" onClose={close}>
            {controls}
            <div className="arcade-friendly-invite">
              <InviteLobby />
            </div>
          </Dialog>
        )}
      </>
    );
  }
  return mode === 'local' ? (
    <LocalSetupScreen controls={controls} />
  ) : (
    <PanelScreen className="friends-screen">
      <ScreenHeader title={t('friends.title')} onBack={() => navigate('/home')} />
      {controls}
      <InviteLobby />
    </PanelScreen>
  );
}

function InviteLobby() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const online = useOnline();
  const profile = useLocalProfile();
  const model = carModelForTeam(profile.teamId);
  const [selectFor, setSelectFor] = useState<'create' | 'join' | null>(null);
  const [invitation, setInvitation] = useState<Invitation | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const warned = useRef(false);
  const notifyFailure = useCallback(
    (error: unknown, warning = false) => {
      const code = error instanceof Error ? error.message : 'unavailable';
      const known = [
        'expired',
        'selfJoin',
        'used',
        'rateLimited',
        'unauthorized',
        'unavailable',
        'started',
        'busy',
      ].includes(code);
      toast(known ? t(`friends.errors.${code}`) : t('friends.failed'), warning ? 'warning' : 'error');
    },
    [t],
  );
  const [copied, setCopied] = useState(false);
  const mounted = useRef(false);
  const owned = useRef<string | null>(null);
  const ownedLocal = useRef(false);
  const entered = useRef(false);
  const cancelling = useRef(false);
  const locked = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (owned.current && !entered.current)
        void friendRequest('cancel', owned.current, ownedLocal.current).catch(() => undefined);
    };
  }, []);

  const enter = (value: Invitation) => {
    if (!value.matchId || !mounted.current || entered.current || cancelling.current) return;
    entered.current = true;
    matchSession.setSetup({
      mode: 'online',
      matchId: value.matchId,
      arena: 'park',
      friendMatch: true,
      localFriend: value.local,
    });
    navigate('/match', { replace: true });
  };
  const enterRef = useRef(enter);
  enterRef.current = enter;
  useEffect(() => {
    if (!invitation) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const value = await friendRequest('status', invitation.code, invitation.local);
        if (cancelled) return;
        if (value.matchId && !cancelling.current) {
          enterRef.current(value);
          return;
        }
        if (Date.now() >= value.expiresAt * 1000) throw new Error('expired');
        warned.current = false;
      } catch (error) {
        if (cancelled) return;
        if (!warned.current) {
          warned.current = true;
          notifyFailure(error, true);
        }
        if (Date.now() >= invitation.expiresAt * 1000) {
          owned.current = null;
          setInvitation(null);
          return;
        }
      }
      if (!cancelled) timer = setTimeout(() => void poll(), 1500);
    };
    void poll();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [invitation, t, notifyFailure]);

  const request = async (join: boolean) => {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    warned.current = false;
    try {
      const value = await friendRequest(join ? 'join' : 'create', join ? code : undefined);
      if (!mounted.current) {
        if (!join) void friendRequest('cancel', value.code, value.local).catch(() => undefined);
        return;
      }
      if (join) enter(value);
      else {
        owned.current = value.code;
        ownedLocal.current = !!value.local;
        setInvitation(value);
      }
    } catch (error) {
      if (mounted.current) notifyFailure(error);
    } finally {
      locked.current = false;
      if (mounted.current) setBusy(false);
    }
  };
  const chooseCar = (join: boolean) => {
    if (rakhtkan) void request(join);
    else setSelectFor(join ? 'join' : 'create');
  };

  const cancelInvitation = async () => {
    if (!invitation || cancelling.current) return;
    cancelling.current = true;
    setBusy(true);
    try {
      await friendRequest('cancel', invitation.code, invitation.local);
      owned.current = null;
      setInvitation(null);
    } catch (error) {
      notifyFailure(error);
    } finally {
      cancelling.current = false;
      if (mounted.current) setBusy(false);
    }
  };
  const invitationTicket = invitation && (
    <Card className="friend-invitation arcade-invite-ticket">
      {!rakhtkan && <ArcadeIcon name="invite" />}
      <h2>{t('friends.yourCode')}</h2>
      <strong className="friend-code" dir="ltr">
        {invitation.code}
      </strong>
      <Button
        onClick={() => {
          void navigator.clipboard
            ?.writeText(invitation.code)
            .then(() => {
              setCopied(true);
              toast(t('friends.copied'), 'success');
            })
            .catch(() => {
              setCopied(false);
              toast(t('friends.copyFailed'), 'warning');
            });
        }}
      >
        {t(copied ? 'friends.copied' : 'friends.copy')}
      </Button>
      <p>{t('friends.waiting')}</p>
      <small>{t('friends.expires')}</small>
      {rakhtkan && (
        <Button variant="secondary" disabled={busy} onClick={() => void cancelInvitation()}>
          {t('common.cancel')}
        </Button>
      )}
    </Card>
  );
  return (
    <>
      {selectFor && (
        <CarSelect
          onClose={() => setSelectFor(null)}
          onConfirm={async ([team]) => {
            if (team !== profile.teamId) await activateEquipment('teams', team);
            if (!mounted.current) return;
            setSelectFor(null);
            void request(selectFor === 'join');
          }}
        />
      )}
      {!localFriendsAvailable && online.status !== 'online' && (
        <Notice text={t('friends.needsConnection')} tone="warning" />
      )}
      {rakhtkan && invitation ? (
        invitationTicket
      ) : (
        <>
          <Card className="friend-invitation">
            <h2>{t('friends.invite')}</h2>
            <p>{t('friends.createHint')}</p>
            <Button disabled={busy} onClick={() => chooseCar(false)}>
              {t('friends.create')}
            </Button>
          </Card>
          <Card className="friend-invitation">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                chooseCar(true);
              }}
            >
              <label className="field">
                <span>{t('friends.enterCode')}</span>
                <input
                  className="input"
                  value={code}
                  dir="ltr"
                  maxLength={12}
                  autoComplete="off"
                  onChange={(event) => setCode(event.target.value.toUpperCase().replace(/[^0-9A-F]/g, ''))}
                />
              </label>
              <Button type="submit" disabled={busy || !/^[0-9A-F]{12}$/.test(code)}>
                {t('friends.join')}
              </Button>
            </form>
          </Card>
        </>
      )}
      {!rakhtkan && (
        <Dialog
          open={!!invitation}
          title={t('friends.invite')}
          className="arcade-invite-dialog"
          onClose={() => void cancelInvitation()}
        >
          <div className="arcade-invite-layout">
            <div className="arcade-invite-scene">
              <img src={assetUrl(`cars/${model}-preview.webp`)} alt="" />
            </div>
            {invitationTicket}
          </div>
        </Dialog>
      )}
    </>
  );
}
