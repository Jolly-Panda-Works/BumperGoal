import type { MatchSetup } from '../services/matchSession';
import { MatchScreen } from './Match';

const tutorialSetup: MatchSetup = { mode: 'tutorial', aiProfileId: 'rookie' };

export function TutorialScreen() {
  return <MatchScreen initialSetup={tutorialSetup} />;
}
