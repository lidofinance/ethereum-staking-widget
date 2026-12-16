import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { getAddress, isAddress, type Address } from 'viem';
import { useConfig as useWagmiConfig } from 'wagmi';

import { useConfig } from 'config';
import { MATOMO_INPUT_EVENTS_TYPES } from 'consts/matomo';
import { useDappStatus } from 'modules/web3';
import { useDebouncedValue } from 'shared/hooks';
import { getSingleQueryParam } from 'utils/get-single-query-param';
import { trackMatomoEvent } from 'utils/track-matomo-event';

import { ensAddressQueryOptions } from './queries';
import { getRewardsShareLink } from './share-link';

const ENS_NAME = /^[-a-zA-Z0-9_.]+\.eth$/u;
const RESOLVE_DELAY_MS = 200;

const ADDRESS_ERRORS = {
  invalid: 'Enter a valid Ethereum address or ENS name',
  ensFailed: 'An error happened during ENS name resolving',
  ensNotFound: "The ENS name entered couldn't be found",
} as const;

export type RewardsAddressInput = {
  input: string;
  enterAddress: (value: string) => void;
  /** whose history shows: the input as an address, or its ENS name resolved */
  address: Address | null;
  error: string | null;
  isResolving: boolean;
  shareLink: string | null;
};

/**
 * Filled from `?address=`, else the wallet; a typed address or ENS name
 * resolves once typing pauses
 */
export const useRewardsAddressValue = (): RewardsAddressInput => {
  const [input, setInput] = useState('');
  const [isTyped, setIsTyped] = useState(false);
  const debounced = useDebouncedValue(input, RESOLVE_DELAY_MS);
  // a filled-in address counts at once, a typed one once typing pauses
  const settled = isTyped ? debounced : input;
  const ensName = ENS_NAME.test(settled) ? settled : null;
  const wagmiConfig = useWagmiConfig();
  // rewards off remotely: no reads
  const { disabled: isOff } = useConfig().externalConfig.products.stake.rewards;
  const ens = useQuery({
    ...ensAddressQueryOptions(wagmiConfig, ensName),
    enabled: !!ensName && !isOff,
  });

  const [searchParams] = useSearchParams();
  const { address: account } = useDappStatus();
  const queryAddress = getSingleQueryParam(searchParams, 'address');

  // a link's address wins over the wallet's; both replace what was typed
  useEffect(() => {
    if (queryAddress) {
      setInput(queryAddress.trim());
      setIsTyped(false);
    } else if (account) {
      setInput(account);
      setIsTyped(false);
      trackMatomoEvent(MATOMO_INPUT_EVENTS_TYPES.ethRewardsEnterAddressAuto);
    }
  }, [queryAddress, account]);

  const enterAddress = useCallback((value: string) => {
    const trimmed = value.trim();
    setInput(trimmed);
    setIsTyped(true);
    if (isAddress(trimmed))
      trackMatomoEvent(
        MATOMO_INPUT_EVENTS_TYPES.ethRewardsEnterAddressManually,
      );
  }, []);

  let address: Address | null = null;
  let error: string | null = null;
  if (isAddress(settled)) {
    address = getAddress(settled);
  } else if (ensName) {
    address = ens.data ?? null;
    if (ens.isError) error = ADDRESS_ERRORS.ensFailed;
    else if (ens.isSuccess && !ens.data) error = ADDRESS_ERRORS.ensNotFound;
  } else if (settled) {
    error = ADDRESS_ERRORS.invalid;
  }

  const isResolving = !!ensName && ens.isFetching;
  return useMemo(
    () => ({
      input,
      enterAddress,
      address,
      error,
      isResolving,
      // an address only exists after mount: the link reads window.location
      shareLink: address ? getRewardsShareLink(address) : null,
    }),
    [input, enterAddress, address, error, isResolving],
  );
};
