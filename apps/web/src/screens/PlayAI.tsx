import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { aiProfiles, type AIProfile } from '@flickkick/config';
import { profileForLevel } from '@flickkick/rules';
import { matchSession } from '../services/matchSession';
import { useLocalProfile } from '../services/localProfile';
import { Button, Dialog } from '../ui/components';
import { usePopupReturn } from '../app/popupRoutes';
import { CatalogItemArt } from './Profile';

const opponentCars: Record<AIProfile['id'], string> = {
  rookie: 'team_ocean',
  amateur: 'team_tiny_1',
  pro: 'team_tiny_3',
  elite: 'team_tiny_6',
};
const difficulties = [...aiProfiles].sort((a, b) => a.minLevel - b.minLevel);

/** F-08: local match vs AI. Difficulty follows the player's level by default. */
export function PlayAIScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { overPage, close } = usePopupReturn('/home');
  const profile = useLocalProfile();
  const matched = profileForLevel(profile.knownLevel);
  const [choice, setChoice] = useState<AIProfile['id']>(matched.id);
  const preferred = opponentCars[choice];
  const opponent = preferred === profile.teamId ? 'team_tiny_7' : preferred;

  const start = () => {
    matchSession.setSetup({
      mode: 'local_ai',
      aiProfileId: choice,
      levelMatched: choice === matched.id,
      teams: [profile.teamId, opponent],
    });
    navigate('/match');
  };

  return (
    <>
      {!overPage && <div className="arcade-matchmaking-scene" aria-hidden="true" />}
      <Dialog
        open
        title={t('ai.title')}
        className="arcade-mode-dialog arcade-bot-dialog"
        onClose={close}
        actions={<Button onClick={start}>{t('ai.start')}</Button>}
      >
        <div className="arcade-bot-layout">
          <div className="arcade-bot-options" role="radiogroup" aria-label={t('ai.override')}>
            {difficulties.map((difficulty) => (
              <Button
                key={difficulty.id}
                type="button"
                role="radio"
                variant={choice === difficulty.id ? 'primary' : 'secondary'}
                aria-checked={choice === difficulty.id}
                onClick={() => setChoice(difficulty.id)}
              >
                {t(`ai.profiles.${difficulty.id}`)}
              </Button>
            ))}
          </div>
          <figure className="arcade-bot-preview">
            <CatalogItemArt kind="teams" id={opponent} />
            <figcaption aria-live="polite">{t(`teams.${opponent}`)}</figcaption>
          </figure>
        </div>
      </Dialog>
    </>
  );
}
