import { Dialog, PanelScreen } from '../ui/components';
import { useDragScroll } from '../ui/useDragScroll';
import { useState, type ReactNode } from 'react';
import { rakhtkan } from '../services/gameVariant';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { isValidDisplayName, useLocalProfile } from '../services/localProfile';
import { matchSession } from '../services/matchSession';
import { cosmetics } from '@flickkick/config';
import { ownsLocal, useLocalInventory } from '../services/localInventory';
import { TeamSwatch } from '../ui/components';
import { Button, Card, ScreenHeader } from '../ui/components';

/** F-18: pass-and-play on one device. */
export function LocalSetupScreen({ controls, onClose }: { controls?: ReactNode; onClose?: () => void } = {}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const profile = useLocalProfile();
  const [names, setNames] = useState<[string, string]>([profile.displayName, t('local.player2')]);
  useLocalInventory();
  const available = cosmetics.teams.filter((item) =>
    rakhtkan || item.dailyReward ? ownsLocal('teams', item.id) : item.group === 'original',
  );
  const firstTeam = available.some((item) => item.id === profile.teamId) ? profile.teamId : available[0]!.id;
  const topScroll = useDragScroll();
  const bottomScroll = useDragScroll();
  const [teams, setTeams] = useState<[string, string]>([
    firstTeam,
    available.find((item) => item.id !== firstTeam)!.id,
  ]);
  const valid = names.every((n) => isValidDisplayName(n)) && teams[0] !== teams[1];

  const selectTeam = (player: 0 | 1, id: string) => {
    setTeams((previous) => (player === 0 ? [id, previous[1]] : [previous[0], id]));
  };

  const start = () => {
    if (!valid) return;
    matchSession.setSetup({ mode: 'local_pvp', names: [names[0].trim(), names[1].trim()], teams });
    navigate('/match');
  };

  const fields = (
    <Card className="form-card">
      {(onClose ? ([0, 1] as const) : ([1, 0] as const)).map((i) => (
        <div className="field" key={i}>
          <label className="field__label" htmlFor={`p${i}`}>
            {t(i === 0 ? 'local.player1' : 'local.player2')}
          </label>
          <input
            id={`p${i}`}
            className="input"
            value={names[i]}
            maxLength={16}
            aria-invalid={!isValidDisplayName(names[i])}
            onChange={(e) => setNames((prev) => (i === 0 ? [e.target.value, prev[1]] : [prev[0], e.target.value]))}
          />
          {!onClose && (
            <div
              {...(i === 1 ? topScroll : bottomScroll)}
              className="local-team"
              role="radiogroup"
              aria-label={t('local.team', { n: i + 1 })}
            >
              {available.map((item) => (
                <button
                  type="button"
                  role="radio"
                  aria-checked={teams[i] === item.id}
                  disabled={teams[i === 0 ? 1 : 0] === item.id}
                  aria-label={t(`teams.${item.id}`)}
                  className={teams[i] === item.id ? 'is-active' : ''}
                  key={item.id}
                  onClick={() => selectTeam(i, item.id)}
                >
                  <TeamSwatch teamId={item.id} size={52} />
                </button>
              ))}
            </div>
          )}
          {!isValidDisplayName(names[i]) && <small className="field__error">{t('welcome.nameInvalid')}</small>}
        </div>
      ))}
    </Card>
  );
  const startButton = (
    <Button size="lg" onClick={start} disabled={!valid}>
      {t('local.start')}
    </Button>
  );
  if (onClose) {
    return (
      <Dialog
        open
        title={t('friends.title')}
        className="arcade-friendly-dialog"
        onClose={onClose}
        actions={startButton}
      >
        {controls}
        <div className="arcade-friendly-setup">{fields}</div>
      </Dialog>
    );
  }
  return (
    <PanelScreen className="local-setup">
      <ScreenHeader title={t(rakhtkan ? 'friends.title' : 'local.title')} onBack={() => navigate('/home')} />
      {controls}
      {fields}
      {startButton}
    </PanelScreen>
  );
}
