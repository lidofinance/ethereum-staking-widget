import { useState } from 'react';
import { isAddress } from 'viem';
import {
  Input,
  Spinner,
  Tag,
  trimHex,
  useCopy,
} from '@lidofinance/lido-app-ui';

import { useIsMobile } from 'shared/hooks';

import { useRewardsAddress } from './rewards-context';
import { AddressCardStyled } from './styles';

/** Copy shares a link to these rewards; Paste fills an empty field */
const AddressAction = () => {
  const addressInput = useRewardsAddress();
  const { copy, copied } = useCopy(addressInput.shareLink ?? '');

  if (addressInput.isResolving) return <Spinner size="sm" label="Resolving" />;
  if (addressInput.shareLink) {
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
  if (addressInput.input) return null;
  return (
    <Tag
      onClick={() => {
        navigator.clipboard
          .readText()
          .then(addressInput.enterAddress)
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
  const addressInput = useRewardsAddress();
  const isMobile = useIsMobile();
  const [isFocused, setIsFocused] = useState(false);
  const shown =
    isMobile && !isFocused && isAddress(addressInput.input)
      ? trimHex(addressInput.input, ADDRESS_SYMBOLS_ON_PHONE)
      : addressInput.input;

  return (
    <AddressCardStyled padding={0} data-testid="inputSection">
      <Input
        value={shown}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        onChange={(event) => addressInput.enterAddress(event.target.value)}
        placeholder="Ethereum address or ENS"
        aria-label="Ethereum address or ENS"
        spellCheck={false}
        autoComplete="off"
        error={addressInput.error ?? undefined}
        trailing={<AddressAction />}
      />
    </AddressCardStyled>
  );
};
