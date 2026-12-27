import { createHmac, timingSafeEqual } from 'node:crypto';

const KEY_LABEL = 'portfolio-history-cursor';
const SEPARATOR = '.';

export type CursorSigner = {
  sign: (address: string, upstreamCursor: string) => string;
  // the upstream cursor, or null when it was not signed for this address
  verify: (address: string, signedCursor: string) => string | null;
};

/**
 * Marks the history cursors this server gave out, so that only those are sent
 * back upstream. The key comes from a secret all pods share: a page read from
 * one pod continues on another.
 */
export const createCursorSigner = (secret: string): CursorSigner => {
  const signingKey = createHmac('sha256', secret).update(KEY_LABEL).digest();

  const getSignature = (address: string, upstreamCursor: string) =>
    createHmac('sha256', signingKey)
      .update(`${address.toLowerCase()} ${upstreamCursor}`)
      .digest('base64url');

  return {
    sign: (address, upstreamCursor) =>
      `${getSignature(address, upstreamCursor)}${SEPARATOR}${upstreamCursor}`,
    verify: (address, signedCursor) => {
      const separatorIndex = signedCursor.indexOf(SEPARATOR);
      if (separatorIndex < 0) return null;
      const upstreamCursor = signedCursor.slice(separatorIndex + 1);
      const received = Buffer.from(signedCursor.slice(0, separatorIndex));
      const expected = Buffer.from(getSignature(address, upstreamCursor));
      return received.length === expected.length &&
        timingSafeEqual(received, expected)
        ? upstreamCursor
        : null;
    },
  };
};
