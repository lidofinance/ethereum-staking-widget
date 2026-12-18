import { renderToStaticMarkup } from 'react-dom/server';

import { resolveLendDeployment } from 'modules/lend/deployments';
import { WAD } from 'modules/lend/math';
import { MarketOverview } from './index';
import { Position } from './position';
import type { PositionProps } from './types';

const account = '0x1111111111111111111111111111111111111111';
const connection = {
  address: account,
  isWalletConnected: true,
  walletChainId: 1,
  isDappActive: true,
};
vi.mock('assets/lend/lend-eth.svg?react', () => ({ default: () => null }));
vi.mock('assets/lend/lock-circle.svg?react', () => ({ default: () => null }));
vi.mock('modules/web3', () => ({
  useDappStatus: () => connection,
  useEthUsd: () => ({ price: { latestAnswer: 200000000000n, decimals: 8n } }),
}));
vi.mock('shared/wallet', () => ({
  useAddToWallet: () => ({ canAdd: true }),
}));
vi.mock('./use-vault-symbol', () => ({
  useVaultSymbol: () => ({ data: 'testShare' }),
}));
vi.mock('shared/hooks/useLidoApr', () => ({
  useLidoApr: () => ({
    isSuccess: true,
    apr: '3.1',
    data: { data: { smaApr: 3.149 } },
  }),
}));

const market = resolveLendDeployment(1, 'mainnet')?.markets[0];
if (!market) throw new Error('Missing market fixture');
const snapshot = {
  chainId: 1,
  market,
  deployment: 'mainnet',
  blockNumber: 1n,
  rates: { borrowApy: 4 },
} as PositionProps['snapshot'];
const empty = {
  account,
  supplyShares: 0n,
  borrowShares: 0n,
  collateral: 0n,
  debtAssets: 0n,
};
const render = (
  data?: Partial<NonNullable<PositionProps['position']['data']>>,
) => {
  const props: PositionProps = {
    price: 2000,
    id: 'eth',
    snapshot,
    position: {
      data: data && { ...empty, ...data },
    } as PositionProps['position'],
  };
  return renderToStaticMarkup(
    <>
      <MarketOverview {...props} />
      <Position {...props} />
    </>,
  )
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ');
};

it('does not report an empty position on errors or expose a previous account', () => {
  expect(render()).toContain('Try again');
  expect(render({})).not.toMatch(/Deposit,|Position health|Try again/);
  expect(
    render({
      account: '0x2222222222222222222222222222222222222222',
      supplyShares: WAD,
    }),
  ).not.toContain('Deposit, wETH');
});

it('shows both roles and uses the unrounded APR for the two different spreads', () => {
  const lender = { supplyShares: WAD, supplyAssets: 3n * WAD };
  const borrower = {
    collateral: WAD,
    buckets: { active: 0n, activating: WAD, dust: 0n, unlockTime: 1n },
    debtAssets: WAD / 2n,
    borrowShares: 1n,
    totalValue: WAD,
    currentLtv: WAD / 2n,
    healthFactorHundredths: 196n,
  };
  expect(render(lender)).not.toContain('Carry spread');
  expect(render(borrower)).not.toContain('Deposit, wETH');
  const both = render({ ...lender, ...borrower });
  expect(both).toContain('Deposit, wETH 3.00000 $6,000.00');
  expect(both).toContain('Debt, wETH 0.50000 $1,000.00');
  expect(both).toContain('Maturing 1.00000');
  expect(both).toMatch(/Net APY:? -0.80%/);
  expect(both).toContain('Carry spread 1.20%');
  expect(both).toContain('Health factor 1.96 Current LTV 50%');
});

it('keeps debt and health unknown when only borrow shares are known', () => {
  const text = render({ borrowShares: 1n, debtAssets: undefined });
  expect(text).toContain('Debt, wETH —');
  expect(text).toContain('Health factor —');
  expect(text).not.toContain('Safe');
});

it('hides the position before the account and network are ready', () => {
  const lender = { supplyShares: WAD };
  try {
    connection.isWalletConnected = false;
    expect(render(lender)).not.toContain('Deposit, wETH');
    connection.isWalletConnected = true;
    connection.walletChainId = 560048;
    expect(render(lender)).not.toContain('Deposit, wETH');
  } finally {
    connection.isWalletConnected = true;
    connection.walletChainId = 1;
  }
});

it('truncates the visible debt and LTV independently from on-chain rounding', () => {
  const result = render({
    borrowShares: 1n,
    debtAssets: WAD / 2n - 1n,
    totalValue: WAD,
    currentLtv: WAD / 2n,
  });
  expect(result).toContain('Current LTV 49.99%');
  expect(
    render({ borrowShares: 1n, debtAssets: WAD / 2n + 10n ** 10n }),
  ).toContain('Debt, wETH 0.50000');
});
