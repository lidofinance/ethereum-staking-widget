import { FC } from 'react';
import { Body, TextLink } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';

import { FAQ_IDS } from '../ids';

export const HowAreDepositsProtected: FC = () => {
  return (
    <FaqItem title="How are deposits protected?" id={FAQ_IDS.lossProtection}>
      <Body>
        EarnUSD has two layers of loss protection designed to absorb eligible
        losses before they affect user deposits:{' '}
        <TextLink
          size="inherit"
          target="_blank"
          href="https://docs.firelight.finance/resources/cover-scope"
        >
          Firelight protection
        </TextLink>{' '}
        and the{' '}
        <TextLink
          size="inherit"
          target="_blank"
          href="https://snapshot.box/#/s:lido-snapshot.eth/proposal/0xd32eab4ce41e2754d8a51fdf89bd9f4eb43ecbeb7b60d0e93ce84bc3e4d4c8a3"
        >
          Lido DAO&apos;s Loss Protection
        </TextLink>
        . Both layers apply to all depositors automatically, with no action
        needed. Deposits are not protected from any and all loss. Terms and
        conditions apply.
      </Body>
      <Body>
        <strong>Firelight provides the first layer.</strong> It can compensate
        for eligible and approved losses in participating vault positions,
        within limits set for each 30-day period and updated through an accepted
        renewal or amendment as the vault&apos;s value changes. Any payments
        reduce the protection remaining for that period. Current limits are
        shown in the Protected badge at the top of this page.
      </Body>
      <Body>
        <strong>Lido DAO puts its own capital behind the second layer.</strong>{' '}
        The DAO holds deposits alongside users. For losses that meet the
        governance conditions, its vault shares can be reduced to offset losses
        for other depositors, up to the value of its available position. The
        current position is reported quarterly.
      </Body>
      <Body>
        Together, these mechanisms provide a buffer against losses, not a
        guarantee of user deposits. Each has its own eligibility rules and
        limits. Losses may still affect depositors&apos; balances.
      </Body>
    </FaqItem>
  );
};
