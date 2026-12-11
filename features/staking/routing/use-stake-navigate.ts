import { useCallback } from 'react';

import { useLocalNavigate } from 'shared/components/local-link';

import type { StakePath } from './stake-path';
import { useStakePath } from './stake-path-context';

/** opens another /stake page with the params links keep; a no-op for the open one */
export const useStakeNavigate = () => {
  const navigate = useLocalNavigate();
  const currentPath = useStakePath();

  return useCallback(
    (path: StakePath) => {
      if (path === currentPath) return;
      void navigate(path, { scroll: false });
    },
    [navigate, currentPath],
  );
};
