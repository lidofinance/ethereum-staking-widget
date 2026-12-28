import { encodeFunctionData, maxUint256, zeroHash } from 'viem';

import { LEND_GENERAL_ADAPTER_ABI } from '../abi/general-adapter';
import { LEND_VAULT_ADAPTER_ABI } from '../abi/vault-adapter';

import type {
  AbiStateMutability,
  Address,
  ContractFunctionArgs,
  ContractFunctionName,
  EncodeFunctionDataParameters,
  Hex,
} from 'viem';

/** one call of a Bundler3 `multicall` */
export type LendBundleCall = {
  to: Address;
  data: Hex;
  value: bigint;
  skipRevert: boolean;
  callbackHash: Hex;
};

const EMPTY_CALLDATA = '0x';

// An adapter resolves this amount on-chain to its whole balance, and a repay
// to the whole debt, so interest accrued before the block leaves no dust.
export const LEND_MAX_AMOUNT = maxUint256;

// Share price limits that never bind. They are not interchangeable: the
// maximum as a minimum price reverts every time.
export const LEND_NO_MAX_SHARE_PRICE = maxUint256;
export const LEND_NO_MIN_SHARE_PRICE = 0n;

type GeneralAdapterFunctionName = ContractFunctionName<
  typeof LEND_GENERAL_ADAPTER_ABI
>;

type GeneralAdapterAction<FunctionName extends GeneralAdapterFunctionName> = {
  functionName: FunctionName;
  // checked against this function: transfer and transferFrom share a signature
  args: ContractFunctionArgs<
    typeof LEND_GENERAL_ADAPTER_ABI,
    AbiStateMutability,
    FunctionName
  >;
};

type BundleCallOptions = {
  // the bundle goes on when this call reverts
  skipRevert?: boolean;
};

export const generalAdapterCall = <
  FunctionName extends GeneralAdapterFunctionName,
>(
  adapter: Address,
  action: GeneralAdapterAction<FunctionName>,
  { skipRevert = false }: BundleCallOptions = {},
): LendBundleCall => ({
  to: adapter,
  data: encodeFunctionData({
    abi: LEND_GENERAL_ADAPTER_ABI,
    ...action,
  } as EncodeFunctionDataParameters<typeof LEND_GENERAL_ADAPTER_ABI>),
  value: 0n,
  skipRevert,
  callbackHash: zeroHash,
});

export const vaultAdapterFallbackExitCall = (
  vaultAdapter: Address,
  args: ContractFunctionArgs<
    typeof LEND_VAULT_ADAPTER_ABI,
    AbiStateMutability,
    'fallbackExit'
  >,
): LendBundleCall => ({
  to: vaultAdapter,
  data: encodeFunctionData({
    abi: LEND_VAULT_ADAPTER_ABI,
    functionName: 'fallbackExit',
    args,
  }),
  value: 0n,
  skipRevert: false,
  callbackHash: zeroHash,
});

// The wrap calls are not payable and spend the balance of the adapter, so
// native ETH reaches it as the value of a call with no data.
export const nativeFundCall = (
  adapter: Address,
  value: bigint,
): LendBundleCall => ({
  to: adapter,
  data: EMPTY_CALLDATA,
  value,
  skipRevert: false,
  callbackHash: zeroHash,
});

// An adapter holds tokens only between two calls of one bundle. What is left
// when the transaction ends belongs to the next bundle of any sender, so the
// remainder goes back to the account.
export const sweepCall = (
  adapter: Address,
  token: Address,
  account: Address,
): LendBundleCall =>
  generalAdapterCall(adapter, {
    functionName: 'erc20Transfer',
    args: [token, account, LEND_MAX_AMOUNT],
  });

// The remainder is wrapped but the account paid native ETH: unwrap it, then
// transfer what is still wrapped. The unwrap reverts on a zero balance, which
// is the usual case, so it must not stop the bundle.
export const sweepNativeCalls = (
  adapter: Address,
  wrappedNative: Address,
  account: Address,
): LendBundleCall[] => [
  generalAdapterCall(
    adapter,
    { functionName: 'unwrapNative', args: [LEND_MAX_AMOUNT, account] },
    { skipRevert: true },
  ),
  sweepCall(adapter, wrappedNative, account),
];

/** Bundler3 keeps the value its calls do not claim, so the total is their sum */
export const getBundleValue = (calls: LendBundleCall[]) =>
  calls.reduce((total, call) => total + call.value, 0n);
