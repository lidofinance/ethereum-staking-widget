import { getMissingSlots } from './missing-slots';
import { getPositionSlots } from './token-list';

describe('getMissingSlots', () => {
  const [first, second] = getPositionSlots([1]);
  const [other] = getPositionSlots([10]);
  const chains = [{ slots: [first, second] }, { slots: [other] }];

  it('is empty once every balance is read, zeros included', () => {
    expect(
      getMissingSlots([{ data: [0n, 1n] }, { data: [0n] }], chains),
    ).toEqual([]);
  });

  it('names a whole chain or a single balance that was not read', () => {
    expect(
      getMissingSlots([{ data: [0n, 1n] }, { data: undefined }], chains),
    ).toEqual([other]);
    expect(
      getMissingSlots([{ data: [0n, undefined] }, { data: [0n] }], chains),
    ).toEqual([second]);
  });
});
