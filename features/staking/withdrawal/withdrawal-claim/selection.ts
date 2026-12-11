/** a request is picked by its id: requests are new objects on every read */
export type RequestSelection = ReadonlySet<string>;

type SelectableRequest = { stringId: string };

/** the first `max` requests, in the queue's order */
export const selectFirst = (
  requests: readonly SelectableRequest[],
  max: number,
): RequestSelection =>
  new Set(requests.slice(0, max).map(({ stringId }) => stringId));

/** adds or drops one request; never past `max` */
export const toggleSelected = (
  selection: RequestSelection,
  stringId: string,
  max: number,
): RequestSelection => {
  const next = new Set(selection);
  if (next.has(stringId)) next.delete(stringId);
  else if (next.size < max) next.add(stringId);
  return next;
};

/** the selected `requests` in their order (the queue claims sorted ids);
 * ids no longer among them drop out */
export const pickSelected = <T extends SelectableRequest>(
  requests: readonly T[],
  selection: RequestSelection,
): T[] => requests.filter(({ stringId }) => selection.has(stringId));

/** the selection without ids no longer among `requests`: they count for nothing */
export const keepPresent = (
  requests: readonly SelectableRequest[],
  selection: RequestSelection,
): RequestSelection =>
  new Set(pickSelected(requests, selection).map(({ stringId }) => stringId));
