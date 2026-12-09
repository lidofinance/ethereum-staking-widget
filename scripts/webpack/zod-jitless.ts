/* eslint-disable import/export */
// Webpack alias target for 'zod' (next.config.mjs): turns off zod's eval-based
// JIT on first import, before any schema parses, so the CSP needs no unsafe-eval
import { z } from 'zod/v4';

z.config({ jitless: true });

export * from 'zod/v4';
export { z };
export default z;
