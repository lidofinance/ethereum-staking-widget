import { z } from 'zod';

/** pass `as const` tuples, so ids stay literal */
export const tokenOnChain = <T extends readonly [string, ...string[]]>(
  tokens: T,
) =>
  z.object({
    // the token id, never the display symbol
    token: z.enum(tokens),
    chainId: z.number().int().positive(),
  });
