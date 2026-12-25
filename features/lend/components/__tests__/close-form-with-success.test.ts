import { describe, expect, it } from 'vitest';

import { isSuccessScreenClosed } from '../close-form-with-success';

describe('isSuccessScreenClosed', () => {
  it('is true when the open success screen closes', () => {
    expect(
      isSuccessScreenClosed({ wasOpen: true, isOpen: false, type: 'success' }),
    ).toBe(true);
  });

  it.each(['error', 'loading', 'prompt'] as const)(
    'is false when the %s screen closes',
    (type) => {
      expect(
        isSuccessScreenClosed({ wasOpen: true, isOpen: false, type }),
      ).toBe(false);
    },
  );

  it('is false while the success screen is open', () => {
    expect(
      isSuccessScreenClosed({ wasOpen: true, isOpen: true, type: 'success' }),
    ).toBe(false);
    expect(
      isSuccessScreenClosed({ wasOpen: false, isOpen: true, type: 'success' }),
    ).toBe(false);
  });

  it('is false for a modal that stays closed after an earlier success', () => {
    expect(
      isSuccessScreenClosed({ wasOpen: false, isOpen: false, type: 'success' }),
    ).toBe(false);
  });
});
