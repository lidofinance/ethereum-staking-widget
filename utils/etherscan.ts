import invariant from 'tiny-invariant';
import type { Address, Hash } from 'viem';

import { wagmiChainMap } from 'modules/web3';

/** what each explorer page takes */
type EtherscanTargets = {
  tx: Hash;
  token: Address;
  address: Address;
  block: bigint;
};

export type EtherscanEntity = keyof EtherscanTargets;

export const getEtherscanLink = <E extends EtherscanEntity>(
  chainId: number,
  target: EtherscanTargets[E],
  entity: E,
): string => {
  const explorerUrl = wagmiChainMap[chainId]?.blockExplorers?.default.url;
  invariant(explorerUrl, `chain ${chainId} has no block explorer`);
  return `${explorerUrl}/${entity}/${target}`;
};

export const getEtherscanTxLink = (chainId: number, hash: Hash): string =>
  getEtherscanLink(chainId, hash, 'tx');

export const getEtherscanTokenLink = (
  chainId: number,
  address: Address,
): string => getEtherscanLink(chainId, address, 'token');

export const getEtherscanAddressLink = (
  chainId: number,
  address: Address,
): string => getEtherscanLink(chainId, address, 'address');

export const getEtherscanBlockLink = (
  chainId: number,
  blockNumber: bigint,
): string => getEtherscanLink(chainId, blockNumber, 'block');
