import {
  BAD_DEBT_NOT_ACCEPTED,
  SUPPLY_CAP_REACHED,
  lendDepositFormResolver,
} from '../validation';

import type { LendDepositFormData, LendDepositFormValues } from '../types';

vi.mock('@lidofinance/lido-app-ui', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@lidofinance/lido-app-ui')>()),
  toast: vi.fn(),
}));

const ETHER = 10n ** 18n;
const GAS_COST = ETHER / 100n;

const formData: LendDepositFormData = {
  chainId: 1,
  etherBalance: 10n * ETHER,
  loanTokenBalance: 5n * ETHER,
  maxDeposit: 100n * ETHER,
  hasBadDebt: false,
  getGasCost: () => GAS_COST,
  isSmartAccount: false,
};

const resolve = (
  values: Partial<LendDepositFormValues>,
  data: Partial<LendDepositFormData> | null = {},
) =>
  lendDepositFormResolver(
    { amount: ETHER, token: 'ETH', isBadDebtAccepted: false, ...values },
    { readData: data && (async () => ({ ...formData, ...data })) },
    { fields: {}, shouldUseNativeValidation: false },
  );

const errorOf = async (...args: Parameters<typeof resolve>) => {
  const { errors } = await resolve(...args);
  return {
    amount: errors.amount?.message,
    consent: errors.isBadDebtAccepted?.message,
  };
};

describe('lendDepositFormResolver', () => {
  it('accepts an amount the wallet and the market can take', async () => {
    const { values, errors } = await resolve({});

    expect(errors).toEqual({});
    expect(values).toMatchObject({ amount: ETHER, token: 'ETH' });
  });

  it('keeps the gas cost out of a native ETH amount', async () => {
    expect((await errorOf({ amount: 10n * ETHER - GAS_COST })).amount).toBe(
      undefined,
    );
    expect(
      (await errorOf({ amount: 10n * ETHER - GAS_COST + 1n })).amount,
    ).toBeDefined();
  });

  it('lets a wallet with paid gas spend its whole ETH balance', async () => {
    expect(
      (await errorOf({ amount: 10n * ETHER }, { isSmartAccount: true })).amount,
    ).toBeUndefined();
  });

  it('checks a token amount against the token balance, not the ETH one', async () => {
    expect(
      (await errorOf({ token: 'WETH', amount: 5n * ETHER })).amount,
    ).toBeUndefined();
    expect(
      (await errorOf({ token: 'WETH', amount: 5n * ETHER + 1n })).amount,
    ).toBeDefined();
  });

  it('needs ETH for the gas of a token deposit', async () => {
    expect(
      (await errorOf({ token: 'WETH' }, { etherBalance: GAS_COST - 1n }))
        .amount,
    ).toBeDefined();
  });

  it('stops at the room of the market', async () => {
    expect((await errorOf({}, { maxDeposit: ETHER - 1n })).amount).toBe(
      SUPPLY_CAP_REACHED,
    );
    expect((await errorOf({}, { maxDeposit: ETHER })).amount).toBeUndefined();
  });

  it('names the supply cap, not the balance, for an amount over both', async () => {
    expect(
      (
        await errorOf(
          { amount: 20n * ETHER },
          { maxDeposit: 15n * ETHER, etherBalance: 10n * ETHER },
        )
      ).amount,
    ).toBe(SUPPLY_CAP_REACHED);
  });

  it('blocks when the balance of the chosen token is not read', async () => {
    expect(
      (await errorOf({}, { etherBalance: undefined })).amount,
    ).toBeDefined();
    expect(
      (await errorOf({ token: 'WETH' }, { loanTokenBalance: undefined }))
        .amount,
    ).toBeDefined();
  });

  it('takes a token amount when only the ETH balance is not read', async () => {
    expect(
      (await errorOf({ token: 'WETH' }, { etherBalance: undefined })).amount,
    ).toBeUndefined();
  });

  it('does not block on a room that is not read', async () => {
    expect(
      (await errorOf({}, { maxDeposit: undefined })).amount,
    ).toBeUndefined();
  });

  it('asks for the consent in a market with bad debt', async () => {
    expect((await errorOf({}, { hasBadDebt: true })).consent).toBe(
      BAD_DEBT_NOT_ACCEPTED,
    );
    expect(
      await errorOf({ isBadDebtAccepted: true }, { hasBadDebt: true }),
    ).toEqual({ amount: undefined, consent: undefined });
  });

  it('blocks when the bad debt flag is not read', async () => {
    expect((await errorOf({}, { hasBadDebt: undefined })).amount).toBeDefined();
  });

  it('blocks without a wallet', async () => {
    const { errors } = await resolve({}, null);

    expect(errors.amount).toBeDefined();
  });
});
