import { erc20Abi, parseAbi } from 'viem';

// Fastify also uses these getters to restrict new RPC permissions.
export const LEND_ABIS = {
  lendCore: parseAbi([
    'function idToMarketParams(bytes32) view returns (address,address,address,address,uint256)',
    'function market(bytes32) view returns (uint128,uint128,uint128,uint128,uint128,uint128)',
    'function position(bytes32,address) view returns (uint256,uint128,uint128)',
    'function marketController(bytes32) view returns (address)',
  ]),
  lendController: parseAbi([
    'function maxDeposit() view returns (uint256)',
    'function isFrozen() view returns (bool)',
    'function isPaused() view returns (bool)',
    'function hasBadDebt() view returns (bool)',
    'function hasInstantActivation(address) view returns (bool)',
    'function collateralActivationConfig() view returns ((uint40 minActivationDelay,uint40 maxActivationDelay,uint128 maxDelayInflow,uint128 minDepositAmount,uint40 activatingLockDuration,uint128 minActivationAmount,uint40 maxGuardiansQuorumDelay,uint40 delayPerStrike,uint40 delayPerSuspect))',
    'function positionOf(address) view returns ((uint256 active,uint256 activating,uint256 dust,uint256 unlockTime,uint256 flagCount,bool banned,uint256 debtAssets,uint256 settlementLtv,bool isNextToSettle,uint256 personalSliceAssets,uint256 queueRootSliceAssets))',
    'function guardianSignals() view returns (address)',
    'function marketId() view returns (bytes32)',
    'function LIDO_LEND() view returns (address)',
  ]),
  lendVault: parseAbi([
    'function symbol() view returns (string)',
    'function balanceOf(address) view returns (uint256)',
    'function convertToAssets(uint256) view returns (uint256)',
    'function asset() view returns (address)',
    'function controller() view returns (address)',
    'function marketId() view returns (bytes32)',
    'function LIDO_LEND() view returns (address)',
    'function decimals() view returns (uint8)',
  ]),
  lendAdapter: parseAbi([
    'function MORPHO() view returns (address)',
    'function WRAPPED_NATIVE() view returns (address)',
    'function WST_ETH() view returns (address)',
    'function ST_ETH() view returns (address)',
    'function BUNDLER3() view returns (address)',
  ]),
  lendVaultAdapter: parseAbi(['function BUNDLER3() view returns (address)']),
  lendOracle: parseAbi(['function price() view returns (uint256)']),
  lendGuardian: parseAbi([
    'function getQuorumFrontier() view returns (uint40)',
    'function isBanned(bytes32,address) view returns (bool)',
  ]),
  lendIrm: parseAbi([
    'function borrowRateView((address,address,address,address,uint256),(uint128,uint128,uint128,uint128,uint128,uint128)) view returns (uint256)',
    'function marketIrm(bytes32) view returns (address)',
  ]),
  lendAdaptive: parseAbi([
    'function marketCurveConfig(bytes32) view returns (address)',
    'function rateAtTarget(bytes32) view returns (int256)',
  ]),
  lendCurveConfig: parseAbi([
    'function getCurveParams() view returns ((int256 curveSteepness,int256 adjustmentSpeed,int256 targetUtilization,int256 initialRateAtTarget,int256 minRateAtTarget,int256 maxRateAtTarget,uint256 maxBorrowRate))',
  ]),
  lendLinearKink: parseAbi([
    'function marketKinkParams(bytes32) view returns (uint64,uint64,uint64,uint64)',
  ]),
  lendWstEth: parseAbi([
    'function decimals() view returns (uint8)',
    'function balanceOf(address) view returns (uint256)',
    'function getWstETHByStETH(uint256) view returns (uint256)',
    'function getStETHByWstETH(uint256) view returns (uint256)',
    'function stEthPerToken() view returns (uint256)',
  ]),
  lendToken: erc20Abi.filter(
    (item) =>
      item.type === 'function' &&
      (item.name === 'decimals' || item.name === 'balanceOf'),
  ),
};

export type LendContract = keyof typeof LEND_ABIS;
