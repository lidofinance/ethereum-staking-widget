import { useState } from 'react';

/**
 * A 0-based page, back to 0 whenever `resetKey` changes (an earlier key
 * included); reset during render, so no frame asks for page N of a new list
 */
export const usePage = (resetKey: string) => {
  const [page, setPage] = useState(0);
  const [pageKey, setPageKey] = useState(resetKey);
  if (pageKey !== resetKey) {
    setPageKey(resetKey);
    setPage(0);
  }
  return { page: pageKey === resetKey ? page : 0, setPage };
};
