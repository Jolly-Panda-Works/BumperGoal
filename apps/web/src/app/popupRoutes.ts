import { useCallback, useRef } from 'react';
import { useLocation, useNavigate, type Location } from 'react-router';

export function popupState(location: Location) {
  return { popupFrom: location };
}

export function popupFrom(location: Location): Location | undefined {
  return location.state?.popupFrom;
}

export function usePopupReturn(fallback: string) {
  const location = useLocation();
  const navigate = useNavigate();
  const overPage = !!popupFrom(location);
  const closing = useRef(false);
  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    if (overPage) navigate(-1);
    else navigate(fallback, { replace: true });
  }, [fallback, navigate, overPage]);
  return { overPage, close };
}
