import { Input, Spinner, Tag, useCopy } from '@lidofinance/lido-app-ui';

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

export const AddressCard = () => {
  const { address } = useRewards();

  return (
    <AddressCardStyled data-testid="inputSection">
      <Input
        value={address.input}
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
