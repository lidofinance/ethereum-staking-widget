import { categorizePositions, toAllocationTableData } from '../utils';

// SVG imports are not transformed in unit tests
vi.mock('features/earn/shared/vault-allocation/protocol-icon', () => ({
  ALLOCATION_PROTOCOL_ICONS: {
    aave: () => null,
    spark: () => null,
    fluid: () => null,
  },
}));

const position = (id: string, label: string, sharePercent: number) => ({
  id,
  label,
  chain: 'ethereum',
  sharePercent,
  tvl: { amount: '1' },
});

describe('toAllocationTableData', () => {
  it('puts known protocols in one group and the rest in summary rows', () => {
    const categorized = categorizePositions(
      [
        position('spark-wsteth-weth', 'Spark', 20),
        position('aave-wsteth-weth', 'Aave', 50),
        position('weth', 'WETH', 10),
        position('pending-deposits', 'Pending', 5),
        position('new-protocol', 'New', 15),
      ],
      1000,
    );

    const data = toAllocationTableData(categorized);

    expect(data.groups).toHaveLength(1);
    expect(data.groups[0].items.map((item) => item.label)).toEqual([
      'Aave',
      'Spark',
    ]);
    expect(data.groups[0].allocation).toBe(70);
    expect(data.flatItems?.map((item) => item.name)).toEqual([
      'Available',
      'Pending',
      'Other allocation',
    ]);
    expect(data.chartData).toHaveLength(5);
  });

  it('returns no group and no available row without known protocols', () => {
    const data = toAllocationTableData(
      categorizePositions([position('new-protocol', 'New', 100)], 1000),
    );
    expect(data.groups).toEqual([]);
    expect(data.flatItems?.map((item) => item.name)).toEqual([
      'Other allocation',
    ]);
  });
});
