import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { assetUrl } from '../game/art';
import { ErrorState, Logo } from './components';

const HINTS = ['shot', 'defense', 'goal'] as const;
const STARTUP_SHARE = 80;

export function BootScreen({
  progress,
  stage = 'startup',
  onRetry,
}: {
  progress: number;
  stage?: 'startup' | 'lobby';
  onRetry?: () => void;
}) {
  const { t, i18n } = useTranslation();
  const [hint, setHint] = useState(0);
  useEffect(() => {
    if (onRetry) return;
    const timer = window.setInterval(() => setHint((current) => (current + 1) % HINTS.length), 3600);
    return () => window.clearInterval(timer);
  }, [onRetry]);
  const percent = Math.floor(
    stage === 'startup' ? progress * STARTUP_SHARE : STARTUP_SHARE + progress * (100 - STARTUP_SHARE),
  );
  const percentLabel = new Intl.NumberFormat(i18n.language, { style: 'percent' }).format(percent / 100);
  return createPortal(
    <div className="boot boot--stadium">
      <img className="boot__art" src={assetUrl('home/loading-stadium.webp')} alt="" fetchPriority="high" />
      <div className="boot__brand">
        <Logo big />
      </div>
      <div className="boot__panel">
        {onRetry ? (
          <ErrorState title={t('boot.failed')} onRetry={onRetry} />
        ) : (
          <>
            <div className="boot__meter">
              <progress className="boot__progress" value={percent} max={100} aria-label={t('boot.loading')} />
              <bdi aria-hidden="true">{percentLabel}</bdi>
            </div>
            <p className="boot__hint">{t(`boot.hints.${HINTS[hint]}`)}</p>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}

export function StudioIntro({ onDone }: { onDone: () => void }) {
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const timeout = window.setTimeout(onDone, 3200);
    return () => window.clearTimeout(timeout);
  }, [onDone]);

  return (
    <div className="studio-intro">
      <img
        className={loaded ? 'is-loaded' : undefined}
        src={assetUrl('brand/jolly-panda-studio.jpg')}
        alt="Jolly Panda Studio"
        fetchPriority="high"
        onLoad={() => setLoaded(true)}
        onError={onDone}
        onAnimationEnd={onDone}
      />
    </div>
  );
}
