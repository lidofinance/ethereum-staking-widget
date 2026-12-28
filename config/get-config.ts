import { KNOWN_CHAIN_IDS } from './chains';
import { getPreConfig, PreConfigType } from './get-preconfig';
import * as app from './groups/app';
import * as cache from './groups/cache';
import * as ipfs from './groups/ipfs';
import * as locale from './groups/locale';
import * as stake from './groups/stake';
import * as web3 from './groups/web3';
import * as withdrawalQueueEstimate from './groups/withdrawal-queue-estimate';

export type ConfigType = typeof app &
  typeof cache &
  typeof ipfs &
  typeof web3 &
  typeof locale &
  typeof stake &
  typeof withdrawalQueueEstimate &
  PreConfigType;

export const getConfig = (): ConfigType => {
  const preConfig = getPreConfig();

  if (!KNOWN_CHAIN_IDS.has(preConfig.defaultChain)) {
    throw new Error(
      `DEFAULT_CHAIN ${preConfig.defaultChain} is not a known chain`,
    );
  }
  return {
    ...app,
    ...cache,
    ...web3,
    ...ipfs,
    ...locale,
    ...stake,
    ...withdrawalQueueEstimate,

    // highest priority
    ...preConfig,
    // env-dynamics put the default chain first, each chain once; a known
    // default (above) keeps that through the filter
    supportedChains: preConfig.supportedChains.filter((id) =>
      KNOWN_CHAIN_IDS.has(id),
    ),
  };
};

export const config = getConfig();
