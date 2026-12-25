import { erc20Abi, type Address, type Abi } from 'viem';

import { CHAINS } from '@lidofinance/lido-ethereum-sdk/common';

// LIDO SDK ABIs
import { LidoLocatorAbi } from '@lidofinance/lido-ethereum-sdk/core';
import { StethAbi } from '@lidofinance/lido-ethereum-sdk/stake';
import { WithdrawalQueueAbi } from '@lidofinance/lido-ethereum-sdk/withdraw';
import {
  WstethABI,
  WstethReferralStakerABI,
} from '@lidofinance/lido-ethereum-sdk/wrap';
import {
  bridgedWstethAbi,
  rebasableL2StethAbi,
} from '@lidofinance/lido-ethereum-sdk/l2';

import {
  escrowAbi,
  emergencyProtectedTimelockAbi,
  dualGovernanceAbi,
  dgConfigProviderAbi,
} from '@lidofinance/lido-ethereum-sdk/dual-governance';

// Side contracts ABIs
import { AggregatorAbi } from 'abi/aggregator-abi';
import { ENSRegistryAbi } from 'abi/ens-registry-abi';
import { ENSPublicResolverAbi } from 'abi/ens-public-resolver-abi';
import { ENSUniversalResolverAbi } from 'abi/ens-universal-resolver-abi';
import { PartialCurveAbi } from 'abi/partial-curve-abi';
import { PartialStakingRouterAbi } from 'abi/partial-staking-router';
// Concrete abi module, NOT the cowswap feature barrel (which exports React
// components) — this file must stay importable by the api server.
import {
  CowEthFlowAbi,
  CowSettlementAbi,
  CowVaultRelayerAbi,
} from 'modules/dexes/cowswap/abi';
import { opGasPriceOracleAbi } from 'abi/op-gas-price-oracle-abi';
// Tokens ABIs
import { wethABI } from 'abi/weth-abi';
import { usdtABI } from 'abi/usdt-abi';
import { usdcABI } from 'abi/usdc-abi';
import { usdsABI } from 'abi/usds-abi';
import { usdeABI } from 'abi/usde-abi';
import { wbtcABI } from 'abi/wbtc-abi';

// Earn contracts ABIs
// GGV
import {
  GGV_ACCOUNTANT_ABI,
  GGV_LENS_ABI,
  GGV_TELLER_ABI,
  GGV_VAULT_ABI,
  GGV_QUEUE_ABI,
  GGV_AUTHORITY_ABI,
} from 'features/earn/vault-ggv/contracts/abi';
// DVV
import {
  DVV_VAULT_ABI,
  DVV_DEPOSIT_WRAPPER_ABI,
} from 'features/earn/vault-dvv/contracts/abi';
import {
  STG_COLLECTOR_ABI,
  STG_DEPOSIT_QUEUE_ETH_ABI,
  STG_DEPOSIT_QUEUE_WETH_ABI,
  STG_DEPOSIT_QUEUE_WSTETH_ABI,
  STG_REDEEM_QUEUE_WSTETH_ABI,
  STG_SHARE_MANAGER_STRETH_ABI,
  STG_VAULT_ABI,
} from 'features/earn/vault-stg/contracts/abi';
import {
  ASYNC_REDEEM_QUEUE_ABI,
  COLLECTOR_ABI,
  DEPOSIT_QUEUE_ABI,
  FEE_MANAGER_ABI,
  ORACLE_ABI,
  SHARE_MANAGER_ABI,
  SYNC_DEPOSIT_QUEUE_ABI,
  SYNC_REDEEM_QUEUE_ABI,
  VAULT_ABI,
} from 'modules/mellow-meta-vaults/abi';

// Framework-neutral env (NOT the `config` barrel): this module feeds the
// api server's RPC allowlists AND its eth_call metrics decoding. Formerly
// `utilsApi/contractAddressesMetricsMap.ts`.
import dynamics from 'config/dynamics';
import { CONTRACT_NAMES } from 'config/networks/networks-map';
import { getContractAddress } from 'config/networks/contract-address';
import {
  L2_STAKING_ORACLE_FEED_ABI,
  L2_STAKING_ORACLE_POOL_ABI,
  L2_STAKING_RECEIVER_ABI,
} from 'modules/l2-staking/l2-staking-abi';
import {
  LEND_CONTRACT_ABIS,
  getLendContractNames,
  getLendEventContractNames,
} from 'modules/lend/rpc-contracts';

export const METRIC_CONTRACT_ABIS = {
  ...LEND_CONTRACT_ABIS,
  // Lido
  [CONTRACT_NAMES.lidoLocator]: LidoLocatorAbi,
  [CONTRACT_NAMES.lido]: StethAbi,
  [CONTRACT_NAMES.wsteth]: WstethABI,
  [CONTRACT_NAMES.daoAgent]: [],
  [CONTRACT_NAMES.withdrawalQueue]: WithdrawalQueueAbi,
  // Lido L2
  [CONTRACT_NAMES.L2stETH]: rebasableL2StethAbi,
  [CONTRACT_NAMES.L2wstETH]: bridgedWstethAbi,
  [CONTRACT_NAMES.L2stakingReceiver]: L2_STAKING_RECEIVER_ABI,
  [CONTRACT_NAMES.L2FastStakeOraclePool]: L2_STAKING_ORACLE_POOL_ABI,
  [CONTRACT_NAMES.L2FastStakeOracleFeed]: L2_STAKING_ORACLE_FEED_ABI,
  [CONTRACT_NAMES.L2GasPriceOracle]: opGasPriceOracleAbi,
  // SI contracts
  [CONTRACT_NAMES.wstethReferralStaker]: WstethReferralStakerABI,
  // Dual Governance
  [CONTRACT_NAMES.dualGovernance]: dualGovernanceAbi,
  [CONTRACT_NAMES.escrow]: escrowAbi,
  [CONTRACT_NAMES.emergencyProtectedTimelock]: emergencyProtectedTimelockAbi,
  [CONTRACT_NAMES.dgConfigProvider]: dgConfigProviderAbi,
  // Side contracts ABIs
  [CONTRACT_NAMES.aggregatorEthUsdPriceFeed]: AggregatorAbi,
  [CONTRACT_NAMES.aggregatorStEthUsdPriceFeed]: AggregatorAbi,
  [CONTRACT_NAMES.aggregatorUsdcUsdPriceFeed]: AggregatorAbi,
  [CONTRACT_NAMES.aggregatorUsdtUsdPriceFeed]: AggregatorAbi,
  [CONTRACT_NAMES.aggregatorDaiUsdPriceFeed]: AggregatorAbi,
  [CONTRACT_NAMES.aggregatorBtcUsdPriceFeed]: AggregatorAbi,
  [CONTRACT_NAMES.aggregatorUsdeUsdPriceFeed]: AggregatorAbi,
  [CONTRACT_NAMES.aggregatorUsdsUsdPriceFeed]: AggregatorAbi,
  [CONTRACT_NAMES.aggregatorPyusdUsdPriceFeed]: AggregatorAbi,
  [CONTRACT_NAMES.aggregatorCbbtcUsdPriceFeed]: AggregatorAbi,
  [CONTRACT_NAMES.aggregatorLdoEthPriceFeed]: AggregatorAbi,
  [CONTRACT_NAMES.aggregatorWbtcBtcPriceFeed]: AggregatorAbi,
  [CONTRACT_NAMES.aggregatorLinkUsdPriceFeed]: AggregatorAbi,
  [CONTRACT_NAMES.aggregatorUniUsdPriceFeed]: AggregatorAbi,
  [CONTRACT_NAMES.aggregatorAaveUsdPriceFeed]: AggregatorAbi,
  [CONTRACT_NAMES.aggregatorRlusdUsdPriceFeed]: AggregatorAbi,
  [CONTRACT_NAMES.aggregatorUsdgUsdPriceFeed]: AggregatorAbi,
  [CONTRACT_NAMES.aggregatorEurcUsdPriceFeed]: AggregatorAbi,
  [CONTRACT_NAMES.aggregatorGhoUsdPriceFeed]: AggregatorAbi,
  [CONTRACT_NAMES.aggregatorPaxgUsdPriceFeed]: AggregatorAbi,
  [CONTRACT_NAMES.aggregatorTbtcUsdPriceFeed]: AggregatorAbi,
  [CONTRACT_NAMES.aggregatorLbtcBtcPriceFeed]: AggregatorAbi,
  [CONTRACT_NAMES.aggregatorCbethEthPriceFeed]: AggregatorAbi,
  [CONTRACT_NAMES.aggregatorSusdeUsdPriceFeed]: AggregatorAbi,
  [CONTRACT_NAMES.aggregatorRethEthPriceFeed]: AggregatorAbi,
  [CONTRACT_NAMES.aggregatorWeethEthPriceFeed]: AggregatorAbi,
  [CONTRACT_NAMES.aggregatorMethEthPriceFeed]: AggregatorAbi,
  [CONTRACT_NAMES.stakingRouter]: PartialStakingRouterAbi,
  [CONTRACT_NAMES.stethCurve]: PartialCurveAbi,
  [CONTRACT_NAMES.ensPublicResolver]: ENSPublicResolverAbi,
  [CONTRACT_NAMES.ensUniversalResolver]: ENSUniversalResolverAbi,
  [CONTRACT_NAMES.ensRegistry]: ENSRegistryAbi,
  [CONTRACT_NAMES.cowVaultRelayer]: CowVaultRelayerAbi,
  [CONTRACT_NAMES.cowSettlement]: CowSettlementAbi,
  [CONTRACT_NAMES.cowEthFlow]: CowEthFlowAbi,
  // 3rd party tokens
  [CONTRACT_NAMES.weth]: wethABI,
  [CONTRACT_NAMES.usdc]: usdcABI,
  [CONTRACT_NAMES.usdt]: usdtABI,
  [CONTRACT_NAMES.usds]: usdsABI,
  [CONTRACT_NAMES.wbtc]: wbtcABI,
  [CONTRACT_NAMES.usde]: usdeABI,
  [CONTRACT_NAMES.ldo]: erc20Abi,
  [CONTRACT_NAMES.dai]: erc20Abi,
  [CONTRACT_NAMES.pyusd]: erc20Abi,
  [CONTRACT_NAMES.cbbtc]: erc20Abi,
  [CONTRACT_NAMES.link]: erc20Abi,
  [CONTRACT_NAMES.uni]: erc20Abi,
  [CONTRACT_NAMES.aave]: erc20Abi,
  [CONTRACT_NAMES.rlusd]: erc20Abi,
  [CONTRACT_NAMES.usdg]: erc20Abi,
  [CONTRACT_NAMES.eurc]: erc20Abi,
  [CONTRACT_NAMES.gho]: erc20Abi,
  [CONTRACT_NAMES.paxg]: erc20Abi,
  [CONTRACT_NAMES.tbtc]: erc20Abi,
  [CONTRACT_NAMES.lbtc]: erc20Abi,
  [CONTRACT_NAMES.cbeth]: erc20Abi,
  [CONTRACT_NAMES.susde]: erc20Abi,
  [CONTRACT_NAMES.reth]: erc20Abi,
  [CONTRACT_NAMES.weeth]: erc20Abi,
  [CONTRACT_NAMES.meth]: erc20Abi,
  // GGV
  [CONTRACT_NAMES.ggvVault]: GGV_VAULT_ABI,
  [CONTRACT_NAMES.ggvTeller]: GGV_TELLER_ABI,
  [CONTRACT_NAMES.ggvAccountant]: GGV_ACCOUNTANT_ABI,
  [CONTRACT_NAMES.ggvLens]: GGV_LENS_ABI,
  [CONTRACT_NAMES.ggvQueue]: GGV_QUEUE_ABI,
  [CONTRACT_NAMES.ggvAuthority]: GGV_AUTHORITY_ABI,
  // DVV
  [CONTRACT_NAMES.dvvVault]: DVV_VAULT_ABI,
  [CONTRACT_NAMES.dvvDepositWrapper]: DVV_DEPOSIT_WRAPPER_ABI,
  // STG
  [CONTRACT_NAMES.stgVault]: STG_VAULT_ABI,
  [CONTRACT_NAMES.stgDepositQueueETH]: STG_DEPOSIT_QUEUE_ETH_ABI,
  [CONTRACT_NAMES.stgDepositQueueWETH]: STG_DEPOSIT_QUEUE_WETH_ABI,
  [CONTRACT_NAMES.stgDepositQueueWSTETH]: STG_DEPOSIT_QUEUE_WSTETH_ABI,
  [CONTRACT_NAMES.stgRedeemQueueWSTETH]: STG_REDEEM_QUEUE_WSTETH_ABI,
  [CONTRACT_NAMES.stgShareManagerSTRETH]: STG_SHARE_MANAGER_STRETH_ABI,
  [CONTRACT_NAMES.stgCollector]: STG_COLLECTOR_ABI,
  // Lido ETH
  [CONTRACT_NAMES.ethVault]: VAULT_ABI,
  [CONTRACT_NAMES.ethDepositQueueETH]: DEPOSIT_QUEUE_ABI,
  [CONTRACT_NAMES.ethDepositQueueWETH]: DEPOSIT_QUEUE_ABI,
  [CONTRACT_NAMES.ethDepositQueueWSTETH]: DEPOSIT_QUEUE_ABI,
  [CONTRACT_NAMES.ethDepositQueueGG]: DEPOSIT_QUEUE_ABI,
  [CONTRACT_NAMES.ethDepositQueueSTRETH]: DEPOSIT_QUEUE_ABI,
  [CONTRACT_NAMES.ethDepositQueueDVSTETH]: DEPOSIT_QUEUE_ABI,
  [CONTRACT_NAMES.ethShareManagerEARNETH]: SHARE_MANAGER_ABI,
  [CONTRACT_NAMES.ethFeeManager]: FEE_MANAGER_ABI,
  [CONTRACT_NAMES.ethRedeemQueueWSTETH]: ASYNC_REDEEM_QUEUE_ABI,
  [CONTRACT_NAMES.ethSyncRedeemQueueWSTETH]: SYNC_REDEEM_QUEUE_ABI,
  [CONTRACT_NAMES.ethSyncDepositQueueETH]: SYNC_DEPOSIT_QUEUE_ABI,
  [CONTRACT_NAMES.ethSyncDepositQueueWETH]: SYNC_DEPOSIT_QUEUE_ABI,
  [CONTRACT_NAMES.ethSyncDepositQueueWSTETH]: SYNC_DEPOSIT_QUEUE_ABI,
  [CONTRACT_NAMES.ethSyncDepositQueueGG]: SYNC_DEPOSIT_QUEUE_ABI,
  [CONTRACT_NAMES.ethSyncDepositQueueSTRETH]: SYNC_DEPOSIT_QUEUE_ABI,
  [CONTRACT_NAMES.ethSyncDepositQueueDVSTETH]: SYNC_DEPOSIT_QUEUE_ABI,
  [CONTRACT_NAMES.ethCollector]: COLLECTOR_ABI,
  [CONTRACT_NAMES.ethOracle]: ORACLE_ABI,
  // Lido USD
  [CONTRACT_NAMES.usdVault]: VAULT_ABI,
  [CONTRACT_NAMES.usdDepositQueueUSDC]: DEPOSIT_QUEUE_ABI,
  [CONTRACT_NAMES.usdDepositQueueUSDT]: DEPOSIT_QUEUE_ABI,
  [CONTRACT_NAMES.usdDepositQueueUSDE]: DEPOSIT_QUEUE_ABI,
  [CONTRACT_NAMES.usdShareManagerEARNUSD]: SHARE_MANAGER_ABI,
  [CONTRACT_NAMES.usdFeeManager]: FEE_MANAGER_ABI,
  [CONTRACT_NAMES.usdRedeemQueueUSDC]: ASYNC_REDEEM_QUEUE_ABI,
  [CONTRACT_NAMES.usdRedeemQueueUSDT]: ASYNC_REDEEM_QUEUE_ABI,
  [CONTRACT_NAMES.usdSyncRedeemQueueUSDC]: SYNC_REDEEM_QUEUE_ABI,
  [CONTRACT_NAMES.usdSyncDepositQueueUSDC]: SYNC_DEPOSIT_QUEUE_ABI,
  [CONTRACT_NAMES.usdSyncDepositQueueUSDT]: SYNC_DEPOSIT_QUEUE_ABI,
  [CONTRACT_NAMES.usdCollector]: COLLECTOR_ABI,
  [CONTRACT_NAMES.usdOracle]: ORACLE_ABI,
} as const;

export type MetricContractName = keyof typeof METRIC_CONTRACT_ABIS;

export const getMetricContractAbi = (contractName: MetricContractName): Abi => {
  return METRIC_CONTRACT_ABIS[contractName];
};

const supportedChainsWithMainnet: CHAINS[] = dynamics.supportedChains.includes(
  CHAINS.Mainnet,
)
  ? dynamics.supportedChains
  : [...dynamics.supportedChains, CHAINS.Mainnet];

const CONTRACTS_WITH_EVENTS = [
  CONTRACT_NAMES.withdrawalQueue,
  CONTRACT_NAMES.lido,
  CONTRACT_NAMES.wsteth,
  CONTRACT_NAMES.L2stETH,
  CONTRACT_NAMES.L2wstETH,
  CONTRACT_NAMES.weth,
  CONTRACT_NAMES.usde,
  // vaults are tokens, have transfer/approval events
  CONTRACT_NAMES.dvvVault,
  CONTRACT_NAMES.ggvVault,
  // in case of stRATEGY the token is share manager contract
  CONTRACT_NAMES.stgShareManagerSTRETH,
];

const invertContractsNamesToAddress = (
  contractNames: CONTRACT_NAMES[],
  chainId: CHAINS,
) =>
  contractNames.reduce(
    (acc, contractName) => {
      const address = getContractAddress(chainId, contractName);
      if (address) {
        acc[address] = contractName;
      }
      return acc;
    },
    {} as Record<Address, CONTRACT_NAMES>,
  );

// a contract that another product already calls keeps its name and ABI
const withLendContracts = (
  contracts: Record<Address, CONTRACT_NAMES>,
  chainId: CHAINS,
): Record<Address, MetricContractName> => {
  const knownAddresses = new Set(
    Object.keys(contracts).map((address) => address.toLowerCase()),
  );
  const lendContracts = Object.entries(
    getLendContractNames(chainId, dynamics.lendDeployment),
  ).filter(([address]) => !knownAddresses.has(address.toLowerCase()));
  return { ...contracts, ...Object.fromEntries(lendContracts) };
};

export const METRIC_CONTRACT_ADDRESSES = supportedChainsWithMainnet.reduce(
  (mapped, chainId) => {
    return {
      ...mapped,
      [chainId]: withLendContracts(
        invertContractsNamesToAddress(Object.values(CONTRACT_NAMES), chainId),
        chainId,
      ),
    };
  },
  {} as Record<CHAINS, Record<Address, MetricContractName>>,
);

export const METRIC_CONTRACT_EVENT_ADDRESSES =
  supportedChainsWithMainnet.reduce(
    (mapped, chainId) => {
      return {
        ...mapped,
        [chainId]: {
          ...invertContractsNamesToAddress(
            Object.values(CONTRACTS_WITH_EVENTS),
            chainId,
          ),
          ...getLendEventContractNames(chainId, dynamics.lendDeployment),
        },
      };
    },
    {} as Record<CHAINS, Record<Address, MetricContractName>>,
  );
