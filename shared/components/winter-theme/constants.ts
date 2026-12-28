export const WINTER_STORAGE_KEY = 'lido-winter-theme';

// Elements opt in to a snow drift with data-snow-surface="card" | "block" | "button"
export const SNOW_SURFACE_ATTR = 'data-snow-surface';
// Text that sits right on the scene, not in a card, opts in to a veil under
// it with data-winter-veil, so it stays readable over the landscape
export const WINTER_VEIL_ATTR = 'data-winter-veil';
// On a list (FAQ): every item of its content gets a drift of this kind
export const SNOW_ITEMS_ATTR = 'data-snow-items';
// No drifts inside (collapsible content: hidden cards would carry snow)
export const SNOW_SKIP_ATTR = 'data-snow-skip';

// The stake cards Lido-man and the icicles hang on. The wallet card sits
// above the form when shown, so Lido-man peeks over whichever is on top.
export const WINTER_ANCHOR_ATTR = 'data-winter-anchor';
export const ANCHOR_TOP = 'stake-top';
export const ANCHOR_FORM = 'stake-form';

// The manifest flag featureFlags.holidayDecorEnabled switches the theme.
// Known on the server too: decides the space reserved for the theme,
// so the page does not jump when it mounts
export const isWinterThemeRequested = (flag: boolean | undefined): boolean =>
  !!flag;

type WinterThemeContextInput = {
  requested: boolean;
  isIframe: boolean;
  appFlag: string | undefined;
};

// The theme itself: never inside an iframe (Safe) or Ledger Live
export const isWinterThemeAllowed = ({
  requested,
  isIframe,
  appFlag,
}: WinterThemeContextInput): boolean =>
  requested && !isIframe && appFlag !== 'ledger-live';

// Next.js service pages: they have no app layout to decorate
const SERVICE_PAGES = ['/404', '/500', '/_error'];

export const isServicePage = (pathname: string): boolean =>
  SERVICE_PAGES.includes(pathname);

export const LIDO_MAN_PHRASES = [
  'GM, and Happy New Year!',
  'Stake ETH, not snowballs.',
  'Ho-ho-HODL!',
] as const;
