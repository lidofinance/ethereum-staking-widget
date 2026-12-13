import { describe, expect, it } from 'vitest';

import { parsePortfolioSlug } from 'features/portfolio/utils/route';
import { LEGACY_STAKE_ROUTES } from 'scripts/legacy-stake-routes.mjs';

import { APP_SHELL_ROUTES } from '../app-shell-routes';
import { EARN_VAULT_ACTIONS, ROUTE_META } from '../seo';

const patterns = APP_SHELL_ROUTES.map(({ pattern }) => pattern);
const EARN_ACTIONS = ['deposit', 'withdraw'];

describe('APP_SHELL_ROUTES', () => {
  it('serves every route from a prerendered page', () => {
    for (const { pattern, shell } of APP_SHELL_ROUTES) {
      expect(Object.keys(ROUTE_META), pattern).toContain(shell);
    }
  });

  it('has no pattern that is a prerendered page', () => {
    for (const pattern of patterns) {
      expect(ROUTE_META, pattern).not.toHaveProperty(pattern);
    }
  });

  it('has no pattern that is a legacy path', () => {
    for (const pattern of patterns) {
      expect(LEGACY_STAKE_ROUTES, pattern).not.toHaveProperty(pattern);
    }
  });

  it('has no duplicate pattern', () => {
    expect(new Set(patterns).size).toBe(patterns.length);
  });

  it('has the vault page for every earn vault', () => {
    for (const vault of Object.keys(EARN_VAULT_ACTIONS)) {
      expect(
        APP_SHELL_ROUTES.find(({ pattern }) => pattern === `/earn/${vault}`),
      ).toEqual({ pattern: `/earn/${vault}`, shell: '/earn' });
    }
  });

  it('has every earn vault action that is not prerendered, served by a prerendered action of the vault', () => {
    for (const [vault, actions] of Object.entries(EARN_VAULT_ACTIONS)) {
      for (const action of EARN_ACTIONS) {
        const route = APP_SHELL_ROUTES.find(
          ({ pattern }) => pattern === `/earn/${vault}/${action}`,
        );
        if ((actions as readonly string[]).includes(action)) {
          expect(route, `${vault}/${action}`).toBeUndefined();
        } else {
          expect(route?.shell, `${vault}/${action}`).toBe(
            `/earn/${vault}/${actions[0]}`,
          );
        }
      }
    }
  });

  it('has portfolio pages the portfolio route accepts', () => {
    const portfolioPatterns = patterns.filter((pattern) =>
      pattern.startsWith('/portfolio/'),
    );
    expect(portfolioPatterns.length).toBeGreaterThan(0);

    for (const pattern of portfolioPatterns) {
      const slug = pattern.replace(/:id\b/g, 'abc').split('/').slice(2);
      expect(parsePortfolioSlug(slug), pattern).not.toBeNull();
    }
  });
});
