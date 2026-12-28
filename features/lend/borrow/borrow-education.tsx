import { useId, type ReactNode } from 'react';
import {
  Body,
  Button,
  MessageBox,
  ProgressBar,
  Stack,
  Tag,
  type TagVariant,
} from '@lidofinance/lido-app-ui';

import styles from './borrow.module.css';

const STEP_COUNT = 2;

const BORROW_STEPS = [
  {
    title: 'Supply collateral',
    text: 'Add supported assets as collateral to your account.',
  },
  {
    title: 'Collateral maturation',
    text: 'For security reasons, collateral needs to mature before it can be used for borrowing.',
  },
  {
    title: 'Borrow assets',
    text: 'Once your collateral is mature, you’ll be able to borrow assets against it.',
  },
];

type CollateralState = {
  title: string;
  tag: string;
  variant: TagVariant;
  text: string;
};

const COLLATERAL_STATES: CollateralState[] = [
  {
    title: 'Active collateral',
    tag: 'Active',
    variant: 'success',
    text: 'Matured collateral you can borrow against. Part of it secures your debt, and the rest can be withdrawn.',
  },
  {
    title: 'Maturing collateral',
    tag: 'Maturing',
    variant: 'warning',
    text: 'Collateral going through the maturation process.',
  },
  {
    title: 'Non-maturing collateral',
    tag: 'Non-maturing',
    variant: 'info',
    text: 'Deposits below the maturation threshold.',
  },
];

type EducationScreenProps = {
  /** 1-based */
  step: number;
  intro: string;
  actionLabel: string;
  footnote: string;
  actionTestId: string;
  onContinue: () => void;
  children: ReactNode;
};

const EducationScreen = ({
  step,
  intro,
  actionLabel,
  footnote,
  actionTestId,
  onContinue,
  children,
}: EducationScreenProps) => {
  const progressId = useId();

  return (
    <Stack gap={16}>
      <Stack gap={8}>
        <ProgressBar
          aria-labelledby={progressId}
          max={STEP_COUNT}
          value={step}
        />
        <Body as="span" color="secondary" id={progressId}>
          Step {step} of {STEP_COUNT}
        </Body>
      </Stack>
      <Body>{intro}</Body>
      {children}
      <Button fullWidth onClick={onContinue} data-testid={actionTestId}>
        {actionLabel}
      </Button>
      <Body as="span" color="tertiary" className={styles.footnote}>
        {footnote}
      </Body>
    </Stack>
  );
};

type EducationStepProps = { onContinue: () => void };

/** how a loan is taken: the first screen before the first loan */
export const BorrowEducation = ({ onContinue }: EducationStepProps) => (
  <EducationScreen
    step={1}
    intro="To borrow assets, you first need to supply collateral. Here is how the process works."
    actionLabel="Continue"
    footnote="Next: Collateral withdrawal"
    actionTestId="lend-borrow-education-continue"
    onContinue={onContinue}
  >
    <ol className={styles.list}>
      {BORROW_STEPS.map(({ title, text }, index) => (
        <li key={title}>
          <Stack gap={4}>
            <Body as="span" weight="bold">
              {index + 1}. {title}
            </Body>
            <Body as="span" color="secondary">
              {text}
            </Body>
          </Stack>
        </li>
      ))}
    </ol>
    <MessageBox variant="info" headline="Why mature?">
      The Security Council helps protect the protocol and all users by ensuring
      collateral remains secure and healthy.
    </MessageBox>
  </EducationScreen>
);

/** the states of the collateral: the second screen before the first loan */
export const CollateralWithdrawalEducation = ({
  onContinue,
}: EducationStepProps) => (
  <EducationScreen
    step={2}
    intro="Your collateral can be in three states. Each affects how much you can withdraw."
    actionLabel="I understand, continue"
    footnote="You will be taken to Manage Collateral next"
    actionTestId="lend-borrow-education-understand"
    onContinue={onContinue}
  >
    <ul className={styles.list}>
      {COLLATERAL_STATES.map(({ title, tag, variant, text }) => (
        <li key={tag}>
          <Stack gap={4}>
            <Stack direction="row" align="center" justify="between" gap={12}>
              <Body as="span" weight="bold">
                {title}
              </Body>
              <Tag variant={variant}>{tag}</Tag>
            </Stack>
            <Body as="span" color="secondary">
              {text}
            </Body>
          </Stack>
        </li>
      ))}
    </ul>
    <MessageBox
      icon={false}
      headline="Maturing and non-maturing collateral are withdrawn first"
    >
      Your minimum withdrawal includes all maturing and non-maturing collateral,
      as long as none of it is locked by debt. Any additional amount comes from
      active collateral.
    </MessageBox>
  </EducationScreen>
);
