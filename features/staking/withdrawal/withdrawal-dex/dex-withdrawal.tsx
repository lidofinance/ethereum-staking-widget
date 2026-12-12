import { CowswapDex } from 'modules/dexes/cowswap';

import { WITHDRAWALS_COWSWAP_PROFILE } from './cowswap-profile';
import { useWithdrawalDex } from './use-withdrawal-dex';

export const DexWithdrawal = () => {
  const { integration } = useWithdrawalDex();
  if (integration !== 'cowswap') return null;

  return <CowswapDex profile={WITHDRAWALS_COWSWAP_PROFILE} />;
};
