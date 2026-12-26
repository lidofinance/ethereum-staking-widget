import { TextLink } from '@lidofinance/lido-app-ui';

export const ProtectedTooltip = () => {
  return (
    // one element: the tooltip lays out each child on its own line
    <span>
      Vault deposits are protected by two layers: Firelight absorbs eligible and
      approved losses first, up to 5.7% of TVL for each 30-day period, subject{' '}
      <TextLink
        size="inherit"
        href="https://docs.firelight.finance/resources/cover-scope"
      >
        to the applicable terms and conditions
      </TextLink>
      . Any remaining loss can then be absorbed by the Lido DAO&apos;s loss
      protection mechanism, applicable to this vault, and subject{' '}
      <TextLink
        size="inherit"
        href="https://snapshot.box/#/s:lido-snapshot.eth/proposal/0xd32eab4ce41e2754d8a51fdf89bd9f4eb43ecbeb7b60d0e93ce84bc3e4d4c8a3"
      >
        to the applicable terms and conditions
      </TextLink>{' '}
      (initial deposit of $3M in wstETH, currently ~1,388 ETH). Deposits are not
      protected from any and all loss.
    </span>
  );
};
