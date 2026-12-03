/** Bumper Goal exposes the complete game by default; the legacy compact UI is opt-in. */
export const rakhtkan = import.meta.env.VITE_GAME_VARIANT === 'rakhtkan';

export const friendlyOnly = !rakhtkan && import.meta.env.VITE_FRIENDLY_ONLY === 'true';
