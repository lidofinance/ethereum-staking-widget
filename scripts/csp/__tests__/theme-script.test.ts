import { createHash } from 'crypto';
import { THEME_SCRIPT, THEME_SCRIPT_HASH } from '@lidofinance/lido-app-ui';

import { THEME_SCRIPT_HASH as ENTRYPOINT_THEME_SCRIPT_HASH } from '../../../infra/nginx/entrypoint.mjs';

describe('theme script', () => {
  it('is hashed for the CSP as served', () => {
    const hash = createHash('sha256').update(THEME_SCRIPT).digest('base64');
    expect(THEME_SCRIPT_HASH).toBe(`'sha256-${hash}'`);
  });

  it('is allowed by the web pod CSP', () => {
    expect(`'${ENTRYPOINT_THEME_SCRIPT_HASH}'`).toBe(THEME_SCRIPT_HASH);
  });
});
