import { THEME_STORAGE_KEY } from './theme-key';

/**
 * Runs before the first paint (see app/layout.tsx), so the page never flashes the wrong theme.
 * Uses the saved choice when there is one, otherwise the system preference.
 */
export const THEME_SCRIPT = `(function(){try{var s=localStorage.getItem('${THEME_STORAGE_KEY}');var dark=s==='dark'||(s!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',dark);}catch(e){}})();`;
