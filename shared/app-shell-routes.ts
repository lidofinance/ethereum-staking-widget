// App pages without own HTML → the prerendered page served for them
import { lendAppShellPaths } from '../features/lend/seo';
import { EARN_VAULT_ACTIONS } from './seo';

const LEND_SHELL = '/lend';

export type AppShellRoute = {
  // `:name` matches one path segment
  pattern: string;
  shell: string;
};

const EARN_ACTIONS = [...new Set(Object.values(EARN_VAULT_ACTIONS).flat())];

// `/earn/<vault>` and the actions a vault lacks; the app redirects them client-side
const earnAppShellRoutes = (): AppShellRoute[] =>
  Object.entries(EARN_VAULT_ACTIONS).flatMap(([vault, actions]) => [
    { pattern: `/earn/${vault}`, shell: '/earn' },
    ...EARN_ACTIONS.filter(
      (action) => !(actions as readonly string[]).includes(action),
    ).map((action) => ({
      pattern: `/earn/${vault}/${action}`,
      shell: `/earn/${vault}/${actions[0]}`,
    })),
  ]);

export const APP_SHELL_ROUTES: readonly AppShellRoute[] = [
  { pattern: '/settings', shell: '/' },
  { pattern: '/portfolio/activity', shell: '/portfolio' },
  { pattern: '/portfolio/token/:id', shell: '/portfolio' },
  ...lendAppShellPaths.map((pattern) => ({ pattern, shell: LEND_SHELL })),
  ...earnAppShellRoutes(),
];
