// What a failed dynamic import says: Chromium, Firefox and Safari in this
// order, then the preload helper of Vite for a style sheet of the chunk.
const MISSING_CHUNK_MESSAGES = [
  'Failed to fetch dynamically imported module',
  'error loading dynamically imported module',
  'Importing a module script failed',
  'Unable to preload CSS',
];

/** true for the error of a chunk of the app that could not be loaded */
export const isMissingChunkError = (error: unknown) =>
  error instanceof Error &&
  MISSING_CHUNK_MESSAGES.some((message) => error.message.includes(message));

const RELOADED_AT_KEY = 'lido:missing-chunk-reloaded-at';
// A second failure this soon after a reload is not an old build in the tab:
// the chunk is not there, and another reload would not help.
const RELOAD_COOLDOWN_MS = 60_000;

type SessionStore = Pick<Storage, 'getItem' | 'setItem'>;
/** a getter: reading `sessionStorage` itself throws when storage is blocked */
type GetSessionStore = () => SessionStore;

type ReloadCheckArgs = {
  error: unknown;
  /** false without a network: a reload would lose the app, not fix the page */
  isOnline: boolean;
  getStore: GetSessionStore;
  now: number;
};

/**
 * True when a reload can help: the error is a missing chunk, the tab is
 * online and it has not reloaded for one within the cooldown, so it never
 * reloads in a loop. A storage that cannot be used gives false: without the
 * mark the loop is possible.
 */
export const canReloadForMissingChunk = ({
  error,
  isOnline,
  getStore,
  now,
}: ReloadCheckArgs): boolean => {
  if (!isOnline || !isMissingChunkError(error)) return false;
  try {
    const reloadedAt = Number(getStore().getItem(RELOADED_AT_KEY));
    return !reloadedAt || now - reloadedAt >= RELOAD_COOLDOWN_MS;
  } catch {
    return false;
  }
};

/** marks the reload; false when the mark cannot be kept, so no reload */
export const markMissingChunkReload = (
  getStore: GetSessionStore,
  now: number,
): boolean => {
  try {
    getStore().setItem(RELOADED_AT_KEY, String(now));
    return true;
  } catch {
    return false;
  }
};
