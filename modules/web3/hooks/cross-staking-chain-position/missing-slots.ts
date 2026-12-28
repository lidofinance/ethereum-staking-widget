import type { PositionSlot } from './token-list';

/** the balances never read: a total over them is not known */
export const getMissingSlots = (
  chainReads: readonly { data?: readonly (bigint | undefined)[] }[],
  chainSlots: readonly { slots: readonly PositionSlot[] }[],
): PositionSlot[] =>
  chainSlots.flatMap(({ slots }, chainIndex) =>
    slots.filter(
      (_, slotIndex) => chainReads[chainIndex]?.data?.[slotIndex] === undefined,
    ),
  );
