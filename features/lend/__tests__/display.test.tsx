import { renderToStaticMarkup } from 'react-dom/server';
import {
  Amount,
  percent,
  ratePercent,
  usd,
  usdCompact,
  wadPercent,
} from '../display';
import { formatTokenAmount } from '../format';

vi.mock('modules/web3', () => ({ useEthUsd: vi.fn() }));

it('uses a dash for a zero spot rate but keeps zero spreads and chart values', () => {
  expect(percent(undefined)).toBe('—');
  expect(ratePercent(0)).toBe('—');
  expect(percent(0)).toBe('0.00%');
  expect(ratePercent(0.009)).toBe('<0.01%');
  expect(percent(-0.001)).toBe('>-0.01%');
  expect(percent(15, 0)).toBe('15%');
  expect(wadPercent(900000000000000000n)).toBe('90%');
  expect(wadPercent(955000000000000000n)).toBe('95.5%');
  expect(wadPercent(15999999999999999n)).toBe('1.59%');
  expect(wadPercent(15000000000000000n, true)).toBe('1.50%');
});

it.each([
  [0n, 18, '0.00000', undefined],
  [1n, 18, '<0.00001', '0.000000000000000001'],
  [10n ** 18n, 18, '1.00000', undefined],
  [10n ** 18n + 1n, 18, '1.00000', '1.000000000000000001'],
  [10_999_999_999_000_000_000n, 18, '10.9999', '10.999999999'],
  [9_999_999_999_999_999n, 18, '0.01000', undefined],
  [9_999_999_999_989_999n, 18, '0.00999', '0.009999999999989999'],
  [9_998n, 6, '0.01000', undefined],
  [9_997n, 6, '0.00999', '0.009997'],
  [999_999_999n, 6, '1000.00', undefined],
  [9007199254740993n * 10n ** 18n, 18, '9007199254740993', undefined],
] as const)(
  'formats %s with %i decimals and retains exact amounts only for truncation',
  (amount, decimals, value, full) => {
    expect(formatTokenAmount(amount, decimals)).toEqual({ value, full });
  },
);

it('limits the token symbol to the tooltip on truncated amounts', () => {
  const markup = (value: bigint) =>
    renderToStaticMarkup(<Amount value={value} decimals={18} symbol="wETH" />);
  expect(markup(10n ** 18n)).toBe('<span>1.00000</span>');
  expect(markup(10n ** 18n - 1n)).toBe('<span>1.00000</span>');
  expect(markup(10n ** 18n + 1n)).toContain('tabindex="0"');
});

it('keeps cents in position USD but compacts market and IRM figures', () => {
  expect(usd(1_500_000n, 6, 1)).toBe('$1.50');
  expect(usd(1n, 6, 1)).toBe('$0.00');
  expect(usd(1_500_000_000n, 6, 1)).toBe('$1,500.00');
  expect(usdCompact(1_500_000_000n, 6, 1)).toBe('$1.5K');
  expect(usdCompact(10n ** 18n, 18, 1_000_000)).toBe('$1M');
  expect(usd(0n, 18, undefined)).toBe('—');
});
