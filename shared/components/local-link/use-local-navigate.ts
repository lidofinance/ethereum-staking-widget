import { useCallback } from 'react';
import { createSearchParams, useNavigate } from 'react-router';

import { useKeptQuery } from 'shared/hooks/use-kept-query';

type LocalNavigateOptions = {
  /** false keeps the scroll position */
  scroll?: boolean;
};

// navigation from code with the same params as LocalLink
export const useLocalNavigate = () => {
  const navigate = useNavigate();
  const keptQuery = useKeptQuery();

  return useCallback(
    (href: string, options?: LocalNavigateOptions) =>
      navigate(
        { pathname: href, search: createSearchParams(keptQuery).toString() },
        { preventScrollReset: options?.scroll === false },
      ),
    [navigate, keptQuery],
  );
};
