import { useState } from 'react';
import { isAddress } from 'viem';
import {
  Input,
  Spinner,
  Tag,
  trimHex,
  useCopy,
} from '@lidofinance/lido-app-ui';

import { MOBILE_QUERY } from 'styles/constants';

import { useMediaQuery } from '../utils';

import { useRewards } from './rewards-context';
import { AddressCardStyled } from './styles';

/** Copy shares a link to these rewards; Paste fills an empty field */
const AddressAction = () => {
  const { address } = useRewards();
  const { copy, copied } = useCopy(address.shareLink ?? '');

  if (address.isResolving) return <Spinner size="sm" label="Resolving" />;
  if (address.shareLink) {
    return (
      <Tag
        onClick={() => void copy()}
        aria-label={copied ? 'Link copied' : 'Copy a link to these rewards'}
        data-testid="copyAddressButton"
      >
        {copied ? 'Copied' : 'Copy'}
      </Tag>
    );
  }
  if (address.input) return null;
  return (
    <Tag
      onClick={() => {
        navigator.clipboard
          .readText()
          .then(address.enterAddress)
          // no clipboard permission: the user pastes by hand
          .catch(() => {});
      }}
    >
      Paste
    </Tag>
  );
};

// a phone cuts a long address in the middle while it is not being edited
const ADDRESS_SYMBOLS_ON_PHONE = 8;

export const AddressCard = () => {
  const { address } = useRewards();
  const isMobile = useMediaQuery(MOBILE_QUERY);
  const [isFocused, setIsFocused] = useState(false);
  const shown =
    isMobile && !isFocused && isAddress(address.input)
      ? trimHex(address.input, ADDRESS_SYMBOLS_ON_PHONE)
      : address.input;

  return (
    <AddressCardStyled data-testid="inputSection">
      <Input
        value={shown}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        onChange={(event) => address.enterAddress(event.target.value)}
        placeholder="Ethereum address or ENS"
        aria-label="Ethereum address or ENS"
        spellCheck={false}
        autoComplete="off"
        error={address.error ?? undefined}
        trailing={<AddressAction />}
      />
    </AddressCardStyled>
  );
};
