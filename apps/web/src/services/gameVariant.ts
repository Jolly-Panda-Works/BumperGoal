/** Bumper Goal exposes the complete game by default; the legacy compact UI is opt-in. */
export const rakhtkan = import.meta.env.VITE_GAME_VARIANT === 'rakhtkan';

export const restrictedDebugModes = !rakhtkan && import.meta.env.VITE_RESTRICTED_DEBUG_MODES === 'true';
