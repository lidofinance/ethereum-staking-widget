import { ethereumFeeModel } from './ethereum';
import { arbitrumFeeModel } from './arbitrum';
import { opStackFeeModel } from './op-stack';
import { lineaFeeModel } from './linea';

import type { GasFeeModel } from '../model';
import type { FeeModelDefinition } from '../types';

export const FEE_MODELS: Record<GasFeeModel, FeeModelDefinition> = {
  ethereum: ethereumFeeModel,
  arbitrum: arbitrumFeeModel,
  'op-stack': opStackFeeModel,
  linea: lineaFeeModel,
};
