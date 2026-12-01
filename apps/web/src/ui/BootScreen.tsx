import { useTranslation } from 'react-i18next';
import { ErrorState, Logo, Spinner } from './components';

export function BootScreen({ progress, onRetry }: { progress?: number; onRetry?: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="boot">
      <div aria-label={t('app.name')}>
        <Logo big />
      </div>
      {onRetry ? (
        <ErrorState title={t('boot.failed')} onRetry={onRetry} />
      ) : (
        <>
          <Spinner label={t('boot.loading')} />
          <progress className="boot__progress" value={progress} max={1} aria-hidden="true" />
        </>
      )}
    </div>
  );
}
