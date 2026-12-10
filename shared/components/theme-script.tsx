import { THEME_SCRIPT } from 'scripts/csp/theme-script.mjs';

// allowed by the CSP through THEME_SCRIPT_HASH
export const ThemeScript = () => (
  <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
);
