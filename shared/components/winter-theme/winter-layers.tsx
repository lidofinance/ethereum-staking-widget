import { useRouterPath } from 'shared/hooks/use-router-path';

import { SnowCanvas } from './snow-canvas';
import { WinterBackdrop } from './winter-backdrop';
import { WinterGlobalStyle } from './winter-global-style';
import { WinterStakeDecor } from './winter-stake-decor';

import type { FC } from 'react';

// The heavy part of the theme (canvases, landscape, Lido-man artwork).
// Loaded as its own chunk only when the theme is on.
export const WinterLayers: FC = () => {
  // without the query and hash: their changes keep the same page
  const [pagePath] = useRouterPath().split(/[?#]/);

  return (
    <>
      <WinterGlobalStyle />
      <WinterBackdrop />
      {/* tied to the cards of one page: the key resets it on the next page */}
      <WinterStakeDecor key={pagePath} />
      <SnowCanvas />
    </>
  );
};
