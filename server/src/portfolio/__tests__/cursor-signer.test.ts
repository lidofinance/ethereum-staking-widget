import { createCursorSigner } from '../cursor-signer.js';

const TEST_SIGNING_SEED = 'test-seed';
const OTHER_SIGNING_SEED = 'other-seed';
const ADDRESS = '0xAbCdEf0123456789aBcDeF0123456789AbCdEf01';
const OTHER_ADDRESS = `0x${'1'.repeat(40)}`;

describe('createCursorSigner', () => {
  const signer = createCursorSigner(TEST_SIGNING_SEED);

  it.each(['next', 'a.b.c', 'eyJhIjoxfQ==', 'x'.repeat(512)])(
    'gives back the cursor it signed: %s',
    (cursor) => {
      const signed = signer.sign(ADDRESS, cursor);
      expect(signer.verify(ADDRESS, signed)).toBe(cursor);
      expect(signer.verify(ADDRESS.toLowerCase(), signed)).toBe(cursor);
    },
  );

  it('accepts a cursor signed by another process with the same secret', () => {
    const signed = createCursorSigner(TEST_SIGNING_SEED).sign(ADDRESS, 'next');
    expect(signer.verify(ADDRESS, signed)).toBe('next');
  });

  it('refuses a cursor it did not sign for this address', () => {
    const signed = signer.sign(ADDRESS, 'next');
    const foreign = createCursorSigner(OTHER_SIGNING_SEED).sign(
      ADDRESS,
      'next',
    );
    for (const cursor of ['', '.', 'next', '.next', `${signed}x`, foreign]) {
      expect(signer.verify(ADDRESS, cursor), cursor).toBeNull();
    }
    expect(signer.verify(OTHER_ADDRESS, signed)).toBeNull();
  });
});
