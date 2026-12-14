import { z } from 'zod';

import { requiredAmount, withinBalance } from 'shared/validation';

import { vaultRoundingMinimum } from './amount-checks';
import { buildVaultFormResolver } from './build-vault-form-resolver';

vi.mock('@lidofinance/lido-app-ui', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@lidofinance/lido-app-ui')>()),
  toast: vi.fn(),
}));

const resolver = buildVaultFormResolver({
  formName: 'TestVaultForm',
  schema: z.object({ amount: requiredAmount() }),
  amountChecks: ({ balance }: { balance: bigint }) => [
    vaultRoundingMinimum(),
    withinBalance(balance, 'earnETH'),
  ],
});

const resolve = (
  amount: bigint | null,
  readData: (() => Promise<{ balance: bigint }>) | null,
) =>
  resolver(
    { amount },
    { readData },
    {
      fields: {},
      shouldUseNativeValidation: false,
    },
  );

const withBalance = (balance: bigint) => async () => ({ balance });

describe('buildVaultFormResolver', () => {
  it('passes an amount within the balance', async () => {
    const result = await resolve(1000n, withBalance(1000n));
    expect(result.errors).toEqual({});
    expect(result.values).toEqual({ amount: 1000n });
  });

  it('asks for an amount before it reads the wallet data', async () => {
    const readData = vi.fn(withBalance(1000n));
    const result = await resolve(null, readData);
    expect(result.errors.amount?.message).toBe('Enter amount');
    expect(readData).not.toHaveBeenCalled();
  });

  it('stops dust and an amount over the balance', async () => {
    expect(
      (await resolve(99n, withBalance(1000n))).errors.amount?.message,
    ).toBe('Amount too small');
    expect(
      (await resolve(1001n, withBalance(1000n))).errors.amount?.message,
    ).toBe('Insufficient earnETH balance');
  });

  it('blocks submit silently without a wallet', async () => {
    const result = await resolve(1000n, null);
    expect(result.errors.amount?.type).toBe('WALLET_NOT_CONNECTED');
  });

  it('reports unavailable data when the read fails', async () => {
    const consoleWarn = vi
      .spyOn(console, 'warn')
      .mockImplementation(() => undefined);
    const result = await resolve(1000n, async () => {
      throw new Error('rpc down');
    });
    expect(result.errors.amount?.type).toBe('DATA_UNAVAILABLE');
    consoleWarn.mockRestore();
  });
});
