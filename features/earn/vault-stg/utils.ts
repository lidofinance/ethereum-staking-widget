import { z } from 'zod';
import { CHAINS } from 'consts/chains';
import { getContractAddress } from 'config/networks/contract-address';
import { standardFetcher } from 'utils/standardFetcher';
import { APY_SCHEMA } from 'utils/zod';
import { STG_STATS_ORIGIN } from './consts';

export const STG_APY_SCHEMA = z.object({
  apy: APY_SCHEMA,
});
export type STGApyFetchedData = z.infer<typeof STG_APY_SCHEMA>;

export const fetchSTGStatsApr = async () => {
  const stgVaultAddress = getContractAddress(CHAINS.Mainnet, 'stgVault');
  const STG_APY_ENDPOINT = `${STG_STATS_ORIGIN}/v1/chain/${CHAINS.Mainnet}/core-vaults/${stgVaultAddress}/apy`;

  const data = await standardFetcher<STGApyFetchedData>(STG_APY_ENDPOINT);
  const apy = STG_APY_SCHEMA.parse(data).apy;
  return apy;
};
