import { createHash } from 'crypto';

import { THEME_SCRIPT, THEME_SCRIPT_HASH } from '../theme-script.mjs';

describe('theme script', () => {
  it('is hashed for the CSP as served', () => {
    const hash = createHash('sha256').update(THEME_SCRIPT).digest('base64');
    expect(THEME_SCRIPT_HASH).toBe(`'sha256-${hash}'`);
  });
});
