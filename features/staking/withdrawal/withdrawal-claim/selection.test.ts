import { describe, expect, it } from 'vitest';

import {
  keepPresent,
  pickSelected,
  selectFirst,
  toggleSelected,
} from './selection';

const requests = ['1', '2', '3'].map((stringId) => ({ stringId }));

describe('selectFirst', () => {
  it('takes the first requests up to the max', () => {
    expect([...selectFirst(requests, 2)]).toEqual(['1', '2']);
    expect([...selectFirst(requests, 10)]).toEqual(['1', '2', '3']);
  });
});

describe('toggleSelected', () => {
  it('adds and drops a request', () => {
    const added = toggleSelected(new Set(['1']), '2', 3);
    expect([...added]).toEqual(['1', '2']);
    expect([...toggleSelected(added, '1', 3)]).toEqual(['2']);
  });

  it('adds nothing past the max, still drops', () => {
    const full = new Set(['1', '2']);
    expect([...toggleSelected(full, '3', 2)]).toEqual(['1', '2']);
    expect([...toggleSelected(full, '2', 2)]).toEqual(['1']);
  });
});

describe('pickSelected', () => {
  it('keeps the order of the requests, not of the picks', () => {
    expect(pickSelected(requests, new Set(['3', '1']))).toEqual([
      { stringId: '1' },
      { stringId: '3' },
    ]);
  });

  it('drops picks that are no longer there', () => {
    expect(pickSelected(requests, new Set(['9', '2']))).toEqual([
      { stringId: '2' },
    ]);
  });
});

describe('keepPresent', () => {
  it('frees the places of picks that are no longer there', () => {
    const kept = keepPresent(requests, new Set(['9', '2']));
    expect([...kept]).toEqual(['2']);
    // a max of 2 had room for one more only once the gone pick dropped
    expect([...toggleSelected(kept, '3', 2)]).toEqual(['2', '3']);
  });
});
