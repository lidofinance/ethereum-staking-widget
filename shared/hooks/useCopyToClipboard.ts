import { useCallback } from 'react';
import copy from 'copy-to-clipboard';
import { toast } from '@lidofinance/lido-app-ui';

export const useCopyToClipboard = (text: string): (() => void) => {
  return useCallback(() => {
    // copy-to-clipboard 4 resolves after the clipboard write, with whether it
    // took: the toast waits for that instead of claiming a copy up front
    void copy(text).then((copied) => {
      if (copied) toast('Copied to clipboard');
    });
  }, [text]);
};
