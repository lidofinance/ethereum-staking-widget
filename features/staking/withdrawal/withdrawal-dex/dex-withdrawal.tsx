import { CowswapDex } from 'modules/dexes/cowswap';

import {
  WITHDRAWALS_COWSWAP_PROFILE,
  WITHDRAWALS_WIDGET_STYLE,
} from './cowswap-profile';
import { useWithdrawalDex } from './use-withdrawal-dex';

export const DexWithdrawal = () => {
  const { integration } = useWithdrawalDex();
  if (integration !== 'cowswap') return null;

  return (
    <CowswapDex
      profile={WITHDRAWALS_COWSWAP_PROFILE}
      // the page card pads it
      consumeBottomSpace={false}
      widgetStyle={WITHDRAWALS_WIDGET_STYLE}
    />
  );
};
