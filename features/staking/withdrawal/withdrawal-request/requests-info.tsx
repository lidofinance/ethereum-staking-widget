import { useWatch } from 'react-hook-form';

import { FormatToken } from 'shared/formatters';
import { getTokenSymbol } from 'utils/get-token-symbol';

import {
  useWithdrawalFormContext,
  useWithdrawalRouteState,
} from './withdrawal-form-context';

/** a large amount goes as several requests, in one transaction; null for one */
export const useRequestsWarning = () => {
  const { control } = useWithdrawalFormContext();
  const tokenIn = useWatch({ control, name: 'tokenIn' });
  const { info } = useWithdrawalRouteState();

  if (!info || info.requestCount <= 1) return null;
  const { requestCount, maxPerRequest } = info;

  return (
    <>
      Your amount will be split into {requestCount} requests because{' '}
      <FormatToken
        showAmountTip={false}
        amount={maxPerRequest}
        symbol={getTokenSymbol(tokenIn.token)}
      />{' '}
      is the maximum amount per one request. Although it will be {requestCount}{' '}
      requests, you will pay one transaction fee.
    </>
  );
};
