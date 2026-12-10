import {
  buildNetworkChartData,
  buildProtocolChartData,
  getAllocationProtocolKey,
  getNetworkLabel,
  getProtocolLabel,
  type ChartSummary,
} from './build-chart-data';

const summary = (
  key: ChartSummary['key'],
  allocation: number,
  byChain?: Record<string, number>,
): ChartSummary => ({
  key,
  label: key,
  allocation,
  ...(byChain && { byChain: new Map(Object.entries(byChain)) }),
});

describe('getAllocationProtocolKey', () => {
  it('maps the earnUSD Mellow vault to its own key', () => {
    expect(getAllocationProtocolKey('mellow-core-vault', 'earnUSD')).toBe(
      'mellow-earnusd',
    );
    expect(getAllocationProtocolKey('mellow-core-vault', 'other')).toBe(
      'mellow-core-vault',
    );
    expect(getAllocationProtocolKey(' Aave ')).toBe('aave');
    expect(getAllocationProtocolKey(undefined)).toBeUndefined();
  });
});

describe('labels', () => {
  it('uses known labels and makes a title from unknown keys', () => {
    expect(getProtocolLabel('mellow-earnusd')).toBe('earnUSD vault');
    expect(getProtocolLabel('new_protocol-x')).toBe('New protocol x');
    expect(getNetworkLabel('mega-eth')).toBe('MegaETH');
    expect(getNetworkLabel('toString')).toBe('ToString');
  });
});

describe('buildProtocolChartData', () => {
  it('repeats the palette after ten entries', () => {
    const positions = Array.from({ length: 11 }, (_, index) => ({
      protocol: `p${index}`,
      allocation: 20 - index,
    }));

    const items = buildProtocolChartData(positions, []);

    expect(items[0].color).toBe('var(--lido-app-ui-color-chart-01)');
    expect(items[9].color).toBe('var(--lido-app-ui-color-chart-10)');
    expect(items[10].color).toBe('var(--lido-app-ui-color-chart-01)');
  });

  it('adds positions without a protocol to Unattributed', () => {
    const items = buildProtocolChartData(
      [{ protocol: 'aave', allocation: 90 }, { allocation: 4 }],
      [summary('others', 6)],
    );

    expect(items.map(({ name, allocation }) => [name, allocation])).toEqual([
      ['Aave', 90],
      ['Unattributed', 10],
    ]);
  });

  it('skips empty summary entries', () => {
    const items = buildProtocolChartData(
      [{ protocol: 'aave', allocation: 100 }],
      [summary('available', 0), summary('pending', 0), summary('others', 0)],
    );

    expect(items.map(({ name }) => name)).toEqual(['Aave']);
  });
});

describe('buildNetworkChartData', () => {
  it('adds the part of a summary without a chain to Unattributed', () => {
    const items = buildNetworkChartData(
      [{ chain: 'ethereum', allocation: 90 }],
      [summary('available', 10, { base: 7 })],
    );

    expect(items.map(({ name, allocation }) => [name, allocation])).toEqual([
      ['Ethereum', 90],
      ['Base', 7],
      ['Unattributed', 3],
    ]);
  });

  it('does not add Unattributed for a float error', () => {
    const items = buildNetworkChartData(
      [],
      [summary('available', 0.3, { ethereum: 0.1, base: 0.2 })],
    );

    expect(items.map(({ name }) => name)).not.toContain('Unattributed');
  });

  it('adds summaries without chains to Unattributed', () => {
    const items = buildNetworkChartData(
      [{ chain: 'ethereum', allocation: 95 }],
      [summary('others', 5)],
    );

    expect(items.at(-1)).toMatchObject({
      name: 'Unattributed',
      allocation: 5,
      isSummary: true,
    });
  });
});
