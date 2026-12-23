import {
  createPublicClient,
  custom,
  encodeAbiParameters,
  isAddressEqual,
  toFunctionSelector,
  type Address,
  type Hex,
} from 'viem';
import invariant from 'tiny-invariant';

import { LEND_DEPLOYMENTS } from '../deployments';
import { readLendWallet } from '../reads/wallet';

const ACCOUNT: Address = '0x1111111111111111111111111111111111111111';
const BLOCK_NUMBER = 42n;

const market = LEND_DEPLOYMENTS['hoodi-testnet'].markets.find(
  ({ id }) => id === 'eth',
);
invariant(market, 'the deployment has an ETH market');

const encodeWord = (value: bigint) =>
  encodeAbiParameters([{ type: 'uint256' }], [value]);
const BALANCE_SELECTOR = toFunctionSelector('balanceOf(address)');
const MAX_WITHDRAW_SELECTOR = toFunctionSelector('maxWithdraw(address)');
const MAX_REDEEM_SELECTOR = toFunctionSelector('maxRedeem(address)');

type Call = { to: Address; data: Hex };

// `failing` names the calls that fail: selectors, or the native balance
const createClient = (failing: readonly string[] = []) => {
  // every answer is distinct, so a swapped field shows
  const answers: [Address, string, bigint][] = [
    [market.loanToken, BALANCE_SELECTOR, 1n],
    [market.vault, MAX_WITHDRAW_SELECTOR, 6n],
    [market.vault, MAX_REDEEM_SELECTOR, 7n],
  ];
  const blockTags = new Set<string>();
  const request = vi.fn(async ({ method, params }) => {
    if (method === 'eth_getBalance') {
      blockTags.add(params[1]);
      if (failing.includes('native')) throw new Error('call failed');
      return '0x64';
    }
    if (method !== 'eth_call') throw new Error(`unexpected ${method}`);
    const [{ to, data }, blockTag] = params as [Call, string];
    blockTags.add(blockTag);
    if (failing.some((start) => data.startsWith(start)))
      throw new Error('call failed');
    const answer = answers.find(
      ([address, start]) =>
        isAddressEqual(address, to) && data.startsWith(start),
    );
    if (!answer) throw new Error(`unexpected call ${to} ${data}`);
    return encodeWord(answer[2]);
  });
  const publicClient = createPublicClient({
    transport: custom({ request }, { retryCount: 0 }),
  });
  const read = () =>
    readLendWallet({
      publicClient,
      market,
      account: ACCOUNT,
      blockNumber: BLOCK_NUMBER,
    });
  return { read, blockTags, request };
};

describe('readLendWallet', () => {
  it('reads the balances and the vault limits at the given block', async () => {
    const { read, blockTags, request } = createClient();

    expect(await read()).toEqual({
      blockNumber: BLOCK_NUMBER,
      balances: { native: 100n, loanToken: 1n },
      maxWithdraw: 6n,
      maxRedeem: 7n,
    });
    expect([...blockTags]).toEqual(['0x2a']);
    expect(request).toHaveBeenCalledTimes(4);
  });

  it('keeps the other figures when one cannot be read', async () => {
    expect(await createClient([MAX_WITHDRAW_SELECTOR]).read()).toMatchObject({
      maxWithdraw: undefined,
      maxRedeem: 7n,
      balances: { native: 100n, loanToken: 1n },
    });
    expect(await createClient([BALANCE_SELECTOR]).read()).toMatchObject({
      balances: { native: 100n, loanToken: undefined },
      maxWithdraw: 6n,
    });
    expect(await createClient(['native']).read()).toMatchObject({
      balances: { native: undefined, loanToken: 1n },
    });
  });

  it('fails as a whole when nothing can be read', async () => {
    await expect(
      createClient([
        'native',
        BALANCE_SELECTOR,
        MAX_WITHDRAW_SELECTOR,
        MAX_REDEEM_SELECTOR,
      ]).read(),
    ).rejects.toThrow();
  });
});
