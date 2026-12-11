import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { PARTNER_FEE_PCT } from 'modules/dexes/cowswap/consts';

type Rate = { data?: bigint; isLoading: boolean; isError?: boolean };
type WaitingTime = {
  value: string;
  isLoading: boolean;
  isCongested: boolean;
};

const state = vi.hoisted((): { rate: Rate; waiting: WaitingTime } => ({
  rate: { data: undefined, isLoading: false },
  waiting: {
    value: '5 days',
    isLoading: false,
    isCongested: false,
  },
}));

vi.mock(
  'features/dex-withdrawals/cowswap/hooks/use-cowswap-steth-rate',
  () => ({
    useCowswapStethRate: () => state.rate,
  }),
);
vi.mock('features/withdrawals/hooks/useWaitingTime', () => ({
  useWaitingTime: () => state.waiting,
}));
vi.mock('react-hook-form', () => ({ useWatch: () => [null] }));
vi.mock('utils/track-matomo-event', () => ({ trackMatomoEvent: vi.fn() }));
vi.mock('@lidofinance/lido-ui', () => ({
  Tooltip: ({ children }: { children: ReactNode }) => (
    <span data-testid="congestionTooltip">{children}</span>
  ),
}));
// plain elements: styled-components need a theme
vi.mock('../styles', () => {
  const Plain =
    (Tag: 'div' | 'span' | 'button') =>
    ({
      $active,
      $variant,
      ...props
    }: {
      $active?: boolean;
      $variant?: string;
    } & Record<string, unknown>) => (
      <Tag
        {...props}
        data-active={$active === undefined ? undefined : String(!!$active)}
        data-variant={$variant}
      />
    );
  return {
    InlineLoaderSmall: () => <i data-testid="loader" />,
    InlineQuestion: () => <i data-testid="question" />,
    OptionsPickerBadge: Plain('span'),
    OptionsPickerButton: Plain('button'),
    OptionsPickerContainer: Plain('div'),
    OptionsPickerDetail: Plain('div'),
    OptionsPickerDetails: Plain('div'),
    OptionsPickerHeader: Plain('div'),
    OptionsPickerTitle: Plain('span'),
  };
});

import { OptionsPicker } from '../options-picker';

const render = (selectedOption: 'lido' | 'dex' = 'dex') =>
  renderToStaticMarkup(<OptionsPicker selectedOption={selectedOption} />);

const text = (html: string) =>
  html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;|\u00A0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

// Inner markup of the element with the given test id, nested same-name tags included
const row = (html: string, testId: string) => {
  const open = html.match(
    new RegExp(`<([a-zA-Z0-9]+)[^>]*data-testid="${testId}"[^>]*>`),
  );
  if (!open || open.index === undefined) return '';

  const tag = open[1];
  const start = open.index + open[0].length;
  const tagRe = new RegExp(`<(/?)${tag}(?:\\s[^>]*)?>`, 'g');
  tagRe.lastIndex = start;

  let depth = 1;
  for (let m = tagRe.exec(html); m; m = tagRe.exec(html)) {
    depth += m[1] ? -1 : 1;
    if (depth === 0) return html.slice(start, m.index);
  }
  return html.slice(start);
};

beforeEach(() => {
  state.rate = { data: undefined, isLoading: false };
  state.waiting = { value: '5 days', isLoading: false, isCongested: false };
});

describe('OptionsPicker layout', () => {
  it('renders Instant Swap first and Standard second', () => {
    const html = render();

    expect(html.indexOf('Instant Swap')).toBeGreaterThan(-1);
    expect(html.indexOf('Instant Swap')).toBeLessThan(html.indexOf('Standard'));
    expect(html.indexOf('dexOptions')).toBeLessThan(
      html.indexOf('lidoOption"'),
    );
  });

  it.each([
    ['dex', 'true', 'false'],
    ['lido', 'false', 'true'],
  ] as const)(
    'marks only the %s card active',
    (selected, dexActive, lidoActive) => {
      const html = render(selected);

      expect(html).toMatch(
        new RegExp(`data-testid="dexOptions"[^>]*data-active="${dexActive}"`),
      );
      expect(html).toMatch(
        new RegExp(`data-testid="lidoOption"[^>]*data-active="${lidoActive}"`),
      );
    },
  );

  it('shows the partner fee from the constant', () => {
    expect(text(row(render(), 'dexFee'))).toBe(`Fee ${PARTNER_FEE_PCT}%`);
  });
});

describe('OptionsPicker dex card', () => {
  it('shows a loader and no number while the rate loads', () => {
    state.rate = { data: undefined, isLoading: true };
    const dexRate = row(render(), 'dexRate');

    expect(dexRate).toContain('data-testid="loader"');
    expect(text(dexRate)).toBe('1 stETH =');
  });

  it('shows the formatted rate', () => {
    state.rate = { data: 999735575791234810n, isLoading: false };

    expect(text(row(render(), 'dexRate'))).toBe('1 stETH = ~ 0.9997 ETH');
  });

  it('shows market rate when the rate is unavailable', () => {
    state.rate = { data: undefined, isLoading: false };
    const dexRate = row(render(), 'dexRate');

    expect(text(dexRate)).toBe('1 stETH = market rate');
    expect(dexRate).not.toContain('loader');
  });

  it('hides a stale rate when the last refetch failed', () => {
    state.rate = { data: 999735575791234810n, isLoading: false, isError: true };
    const dexRate = row(render(), 'dexRate');

    expect(text(dexRate)).toBe('1 stETH = market rate');
    expect(dexRate).not.toContain('0.9997');
  });

  it('shows the fixed waiting time', () => {
    expect(text(row(render(), 'dexWaitingTime'))).toBe(
      'Waiting time ~ 30 seconds',
    );
  });
});

describe('OptionsPicker standard card', () => {
  it('shows a 1:1 rate and the waiting time value', () => {
    const html = render();

    expect(text(html)).toContain('1 stETH = 1 ETH');
    expect(text(row(html, 'lidoOptionWaitingTime'))).toBe(
      'Waiting time 5 days',
    );
  });

  it('shows a loader instead of the waiting time while loading', () => {
    state.waiting = { value: '5 days', isLoading: true, isCongested: false };
    const waiting = row(render(), 'lidoOptionWaitingTime');

    expect(waiting).toContain('data-testid="loader"');
    expect(text(waiting)).toBe('Waiting time');
  });

  it('shows the congestion tooltip only when congested', () => {
    expect(render()).not.toContain('congestionTooltip');

    state.waiting = { value: '9 days', isLoading: false, isCongested: true };
    expect(render()).toContain('congestionTooltip');
  });
});
