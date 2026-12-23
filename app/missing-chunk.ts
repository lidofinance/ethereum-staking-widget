// What browsers say when a script of a dynamic import cannot be loaded:
// Chromium, Firefox and Safari in this order.
const MISSING_CHUNK_MESSAGES = [
  'Failed to fetch dynamically imported module',
  'error loading dynamically imported module',
  'Importing a module script failed',
];

/** true for the error of a page chunk that could not be loaded */
export const isMissingChunkError = (error: unknown) =>
  error instanceof Error &&
  MISSING_CHUNK_MESSAGES.some((message) => error.message.includes(message));

const RELOADED_AT_KEY = 'lido:missing-chunk-reloaded-at';
// A second failure this soon after a reload is not an old build in the tab:
// the chunk is not there, and another reload would not help.
const RELOAD_COOLDOWN_MS = 60_000;

type SessionStore = Pick<Storage, 'getItem' | 'setItem'>;

/**
 * Marks a reload for a missing chunk and says if it may run. False within
 * the cooldown of the last one, so a tab never reloads in a loop. A storage
 * that cannot be used gives false: without the mark the loop is possible.
 */
export const claimMissingChunkReload = (
  store: SessionStore,
  now: number,
): boolean => {
  try {
    const reloadedAt = Number(store.getItem(RELOADED_AT_KEY));
    if (reloadedAt && now - reloadedAt < RELOAD_COOLDOWN_MS) return false;
    store.setItem(RELOADED_AT_KEY, String(now));
    return true;
  } catch {
    return false;
  }
};
