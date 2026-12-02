import { useEffect, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { Routes, useLocation, type Location } from 'react-router';
import { popupFrom } from '../app/popupRoutes';
import { useSettings } from '../services/settings';

function locationStack(location: Location): Location[] {
  const opener = popupFrom(location);
  return opener ? [...locationStack(opener), location] : [location];
}

/** Keep the opener mounted for popups and snapshot ordinary screen transitions. */
export function AnimatedRoutes({ children, overlays }: { children: ReactNode; overlays?: ReactNode }) {
  const location = useLocation();
  const [displayed, setDisplayed] = useState(location);
  const displayedRef = useRef(location);
  const { reducedMotion } = useSettings();

  useEffect(() => {
    const previous = displayedRef.current;
    if (previous === location) return;
    const commit = () => {
      displayedRef.current = location;
      setDisplayed(location);
    };
    let cancelled = false;
    const reduce = reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const changesScreen = locationStack(previous)[0]!.pathname !== locationStack(location)[0]!.pathname;
    if (reduce || !changesScreen) {
      commit();
      return;
    }
    if (typeof document.startViewTransition === 'function') {
      const transition = document.startViewTransition(() => {
        if (!cancelled) flushSync(commit);
      });
      // Background tabs can skip transitions; navigation must still complete.
      void transition.ready.catch(() => undefined);
      return () => {
        cancelled = true;
        transition.skipTransition();
      };
    }
    commit();
    const frame = requestAnimationFrame(() => {
      document
        .querySelector<HTMLElement>('.shell__main, .result-screen, .panel-screen, .dev-gallery')
        ?.animate?.([{ transform: 'translateY(6px)' }, { transform: 'none' }], { duration: 180, easing: 'ease-out' });
    });
    return () => cancelAnimationFrame(frame);
  }, [location, reducedMotion]);

  const [page, ...popups] = locationStack(displayed);
  return (
    <>
      <Routes location={page}>{children}</Routes>
      {popups.map((popup) => (
        <Routes key={popup.key} location={popup}>
          {overlays}
        </Routes>
      ))}
    </>
  );
}
