import type { RequestFormInputType } from './types';

type RequestMode = RequestFormInputType['mode'];

// DEX is the default mode, but a disabled DEX integration always means Lido
export const getEffectiveRequestMode = (
  mode: RequestMode,
  isWithdrawalDexEnabled: boolean,
): RequestMode => (isWithdrawalDexEnabled ? mode : 'lido');
