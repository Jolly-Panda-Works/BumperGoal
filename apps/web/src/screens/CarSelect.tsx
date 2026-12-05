import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { cosmetics } from '@flickkick/config';
import { formatNumber } from '../i18n';
import { ownsLocal, useLocalInventory } from '../services/localInventory';
import { useLocalProfile } from '../services/localProfile';
import { useOnline } from '../services/online';
import { Button, IconButton } from '../ui/components';
import { IconClose, IconLock } from '../ui/icons';
import { CatalogItemArt } from './Profile';

type Teams = [string, string];
const duration = 5000;

export function CarSelect({
  initial,
  twoPlayers = false,
  opponent,
  onConfirm,
  onClose,
}: {
  initial?: Teams;
  twoPlayers?: boolean;
  opponent?: string;
  onConfirm: (teams: Teams) => void | Promise<void>;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const profile = useLocalProfile();
  useLocalInventory();
  useOnline();
  const owned = cosmetics.teams.filter((team) => ownsLocal('teams', team.id));
  const [teams, setTeams] = useState<Teams>(() => {
    const candidate = initial?.[0] ?? profile.teamId;
    const first = owned.some((team) => team.id === candidate) ? candidate : owned[0]!.id;
    const second = initial?.[1];
    return [
      first,
      second !== first && owned.some((team) => team.id === second)
        ? second!
        : owned.find((team) => team.id !== first)!.id,
    ];
  });
  const dialogRef = useRef<HTMLDialogElement>(null);
  const selectedRef = useRef(teams);
  const confirmRef = useRef(onConfirm);
  confirmRef.current = onConfirm;
  const [player, setPlayer] = useState<0 | 1>(0);
  const [seconds, setSeconds] = useState(5);
  const [error, setError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const ending = useRef(false);
  const active = useRef(true);
  const start = useRef(0);

  const rival = (left: string) =>
    opponent === left ? cosmetics.teams.find((team) => team.id !== left && !team.dailyReward)?.id : opponent;

  const confirm = useRef(() => {});
  confirm.current = () => {
    if (ending.current || !active.current) return;
    ending.current = true;
    setSubmitting(true);
    setError(false);
    const [left, right] = selectedRef.current;
    const next: Teams = [left, twoPlayers ? right : (rival(left) ?? right)];
    void Promise.resolve()
      .then(() => confirmRef.current(next))
      .catch(() => {
        if (!active.current) return;
        ending.current = false;
        setSubmitting(false);
        setError(true);
      });
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    active.current = true;
    start.current = performance.now();
    const update = () => {
      const remaining = Math.max(0, duration - (performance.now() - start.current));
      setSeconds(Math.ceil(remaining / 1000));
      if (!remaining) {
        window.clearInterval(timer);
        confirm.current();
      }
    };
    const timer = window.setInterval(update, 100);
    return () => {
      active.current = false;
      dialog?.close();
      window.clearInterval(timer);
    };
  }, []);

  const pick = (id: string) => {
    if (ending.current || performance.now() - start.current >= duration || !ownsLocal('teams', id)) return;
    const current = selectedRef.current;
    const next: Teams =
      current[1 - player] === id ? [current[1], current[0]] : player === 0 ? [id, current[1]] : [current[0], id];
    selectedRef.current = next;
    setTeams(next);
  };
  const previews = [teams[0], twoPlayers ? teams[1] : rival(teams[0])] as const;

  return createPortal(
    <dialog
      className="car-select"
      ref={dialogRef}
      aria-label={t('carSelect.title')}
      onKeyDown={(event) => {
        if (event.key === 'Escape') event.stopPropagation();
      }}
      onCancel={(event) => {
        event.preventDefault();
        if (!submitting) onClose();
      }}
    >
      <header className="car-select__header">
        <h1>{t('carSelect.title')}</h1>
        <strong className="car-select__timer" role="timer" aria-label={t('carSelect.seconds', { count: seconds })}>
          {formatNumber(seconds)}
        </strong>
        <IconButton label={t('common.close')} onClick={onClose} disabled={submitting}>
          <IconClose />
        </IconButton>
      </header>
      <div className="car-select__duel">
        {previews.map((id, i) => (
          <section className="car-select__preview" key={i}>
            {twoPlayers ? (
              <Button
                size="sm"
                variant={player === i ? 'primary' : 'secondary'}
                aria-pressed={player === i}
                onClick={() => setPlayer(i === 0 ? 0 : 1)}
              >
                {t(i === 0 ? 'local.player1' : 'local.player2')}
              </Button>
            ) : (
              <strong>{t(i === 0 ? 'local.player1' : 'carSelect.opponent')}</strong>
            )}
            {id ? (
              <CatalogItemArt kind="teams" id={id} />
            ) : (
              <span className="car-select__unknown" aria-hidden="true">
                ?
              </span>
            )}
            {id && <b>{t(`teams.${id}`)}</b>}
          </section>
        ))}
      </div>
      {error && (
        <div role="alert" className="car-select__error">
          {t('carSelect.failed')}{' '}
          <Button size="sm" onClick={() => confirm.current()}>
            {t('common.retry')}
          </Button>
        </div>
      )}
      <div className="car-select__roster" role="radiogroup" aria-label={t('local.team', { n: player + 1 })}>
        {cosmetics.teams.map((team) => {
          const locked = !owned.some((item) => item.id === team.id);
          const name = t(`teams.${team.id}`);
          const assigned = teams.indexOf(team.id);
          return (
            <button
              type="button"
              role="radio"
              key={team.id}
              disabled={locked || !seconds}
              data-locked={locked}
              aria-checked={teams[player] === team.id}
              aria-label={locked ? `${name} · ${t('carSelect.locked')}` : name}
              title={name}
              onClick={() => pick(team.id)}
            >
              <CatalogItemArt kind="teams" id={team.id} />
              {locked && (
                <span className="car-select__lock">
                  <IconLock size={19} />
                </span>
              )}
              {!locked && (assigned === 0 || (twoPlayers && assigned === 1)) && (
                <span className="car-select__badge">{formatNumber(assigned + 1)}</span>
              )}
            </button>
          );
        })}
      </div>
    </dialog>,
    document.body,
  );
}
