import { Body, Stack, TextLink } from '@lidofinance/lido-app-ui';

import { DATA_UNAVAILABLE } from 'consts/text';
import { FormatToken } from 'shared/formatters';

import { STAKE_PATH } from '../../routing';
// the file, not the barrel: the request tab renders this FAQ
import { useRequestLimits } from '../withdrawal-request/use-request-limits';
import { FaqEntryLink, FaqItem, FaqList } from '../../faq';

import { WITHDRAW_FAQ_ID } from './ids';

// the claim lives on the withdraw page too: no page of its own
const CLAIM_PATH = STAKE_PATH.withdraw;

export const HowWithdrawalsWorkFaq = () => (
  <FaqItem
    id="how-withdrawals-work"
    title="How does the Lido withdrawal process work?"
  >
    <Stack gap={12}>
      <Body>The withdrawal process is simple and has two steps:</Body>
      <FaqList as="ol">
        <Body as="li">
          <Body as="span" weight="semibold">
            Request withdrawal
          </Body>
          : Lock your stETH/wstETH by issuing a withdrawal request. ETH is
          sourced to fulfill the request, and then locked stETH is burned, which
          marks the withdrawal request as claimable. Under normal circumstances,
          this can take anywhere between 1&#8209;5&nbsp;days.
        </Body>
        <Body as="li">
          <Body as="span" weight="semibold">
            Claim
          </Body>
          : Claim your ETH after the withdrawal request has been processed.
        </Body>
      </FaqList>
    </Stack>
  </FaqItem>
);

export const HowToWithdrawFaq = () => (
  <FaqItem id="how-to-withdraw" title="How do I withdraw?">
    <Body>
      Press the{' '}
      <TextLink size="inherit" href={STAKE_PATH.withdraw}>
        Request tab
      </TextLink>
      , choose an amount of stETH/wstETH to withdraw, then press ‘Request
      withdrawal’. Confirm the transaction using your wallet and press ‘Claim’
      on the{' '}
      <TextLink size="inherit" href={CLAIM_PATH}>
        Claim tab
      </TextLink>{' '}
      once it is ready.
    </Body>
  </FaqItem>
);

export const StethToEthFaq = () => (
  <FaqItem id="steth-to-eth" title="Can I transform my stETH to ETH?">
    <Stack gap={12}>
      <Body>Yes, stakers can:</Body>
      <FaqList as="ol">
        <Body as="li">
          transform their stETH to ETH 1:1 using the{' '}
          <TextLink size="inherit" href={STAKE_PATH.withdraw}>
            Request
          </TextLink>{' '}
          and{' '}
          <TextLink size="inherit" href={CLAIM_PATH}>
            Claim
          </TextLink>{' '}
          tabs.
        </Body>
        <Body as="li">swap stETH to ETH instantly via CowSwap</Body>
      </FaqList>
    </Stack>
  </FaqItem>
);

export const WstethToEthFaq = () => (
  <FaqItem id="wsteth-to-eth" title="Can I transform my wstETH to ETH?">
    <Stack gap={12}>
      <Body>Yes, you can:</Body>
      <FaqList as="ol">
        <Body as="li">
          transform your wstETH to ETH using the{' '}
          <TextLink size="inherit" href={STAKE_PATH.withdraw}>
            Request
          </TextLink>{' '}
          and{' '}
          <TextLink size="inherit" href={CLAIM_PATH}>
            Claim
          </TextLink>{' '}
          tabs. In that case note that, under the hood, wstETH will unwrap to
          stETH first, so your request or swap will be denominated in stETH
        </Body>
        <Body as="li">swap wstETH via CowSwap</Body>
      </FaqList>
    </Stack>
  </FaqItem>
);

export const WhyStethAmountFaq = () => (
  <FaqItem
    id="why-steth-amount"
    title="When I try to withdraw wstETH via Lido, why do I see the stETH amount in my request?"
  >
    <Body>
      When you request to withdraw wstETH, it is automatically unwrapped into
      stETH, which then gets transformed into ETH. The main withdrawal period is
      when stETH is transformed into ETH. That&apos;s why you see the amount
      pending denominated in stETH.
    </Body>
  </FaqItem>
);

export const WithdrawalTimeFaq = () => (
  <FaqItem
    id="withdrawal-time"
    title="How long does it take to withdraw via Lido?"
  >
    <Body>
      On{' '}
      <TextLink size="inherit" href={STAKE_PATH.withdraw}>
        Request&nbsp;tab
      </TextLink>{' '}
      interface, you can see the current estimation of the withdrawal waiting
      time for new requests. The withdrawal request time depends on the
      requested amount, the overall amount of stETH in the queue, and{' '}
      <FaqEntryLink entry={WITHDRAW_FAQ_ID.withdrawalTimeFactors}>
        other&nbsp;factors
      </FaqEntryLink>
      .
    </Body>
  </FaqItem>
);

export const WithdrawalTimeFactorsFaq = () => (
  <FaqItem
    id={WITHDRAW_FAQ_ID.withdrawalTimeFactors}
    title="What are the factors affecting the withdrawal time?"
  >
    <FaqList>
      <Body as="li">Demand for staking and unstaking.</Body>
      <Body as="li">The amount of stETH in the queue.</Body>
      <Body as="li">Protocols rules of finalization of requests.</Body>
      <Body as="li">Exit queue on the Beacon chain.</Body>
      <Body as="li">Performance of the validator poolside.</Body>
      <Body as="li">
        The protocol mode (
        <FaqEntryLink entry={WITHDRAW_FAQ_ID.turboMode}>
          Turbo&nbsp;mode
        </FaqEntryLink>{' '}
        or{' '}
        <FaqEntryLink entry={WITHDRAW_FAQ_ID.bunkerMode}>
          Bunker&nbsp;mode
        </FaqEntryLink>
        )
      </Body>
    </FaqList>
  </FaqItem>
);

export const WaitingTimeChangedFaq = () => (
  <FaqItem
    id="waiting-time-changed"
    title="Why my waiting time changed after I submitted the withdrawal request via Lido?"
  >
    <Body>
      The waiting time could be changed due to{' '}
      <FaqEntryLink entry={WITHDRAW_FAQ_ID.withdrawalTimeFactors}>
        several&nbsp;factors
      </FaqEntryLink>{' '}
      affecting waiting time. That&apos;s why it may either increase or
      decrease.
    </Body>
  </FaqItem>
);

export const ClaimableAmountDifferenceFaq = () => (
  <FaqItem
    id={WITHDRAW_FAQ_ID.claimableAmountDifference}
    title="Why is the claimable amount may differ from my requested amount via Lido?"
  >
    <Body>
      The amount you can claim may differ from your initial request due to a
      slashing occurrence and penalties. For these reasons, the total claimable
      reward amount could be reduced.
    </Body>
  </FaqItem>
);

const RequestLimits = () => {
  const { data } = useRequestLimits();
  const min = data ? data.min.toString() : DATA_UNAVAILABLE;
  const max = data ? (
    <FormatToken
      showAmountTip={false}
      maxDecimalDigits={0}
      amount={data.max}
      symbol="stETH"
    />
  ) : (
    DATA_UNAVAILABLE
  );

  return (
    <Stack gap={12}>
      <Body>
        Request size should be at least {min} wei (in stETH), and at most {max}.
      </Body>
      <Body>
        If you want to withdraw more than {max}, your withdrawal request will be
        split into several requests, but you will still only pay one transaction
        fee.
      </Body>
    </Stack>
  );
};

export const RequestLimitsFaq = () => (
  <FaqItem
    id="request-limits"
    title="Is there any minimum or maximum amount of stETH/wstETH I can withdraw via Lido?"
  >
    <RequestLimits />
  </FaqItem>
);
