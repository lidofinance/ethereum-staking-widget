const tracked = vi.hoisted(() => ({ calls: [] as unknown[][] }));
vi.mock('@lidofinance/analytics-matomo', () => ({
  callMatomo: (_method: string, ...args: unknown[]) => tracked.calls.push(args),
}));
vi.mock('../tracked-chain', () => ({
  DISCONNECTED_CHAIN_ID: 0,
  getTrackedChain: () => 1,
}));

// no DOM in unit tests: an element with attributes and a parent is enough
class FakeElement {
  constructor(
    private readonly attributes: Record<string, string>,
    private readonly parent?: FakeElement,
  ) {}
  getAttribute(name: string) {
    return this.attributes[name] ?? null;
  }
  closest(selector: string): FakeElement | null {
    const attribute = selector.slice(1, -1);
    return attribute in this.attributes
      ? this
      : (this.parent?.closest(selector) ?? null);
  }
}
vi.stubGlobal('Element', FakeElement);

import { MATOMO_EVENTS } from 'consts/matomo';
import { trackMatomoClick } from '../track-matomo-event';

const WRAP_LINK = MATOMO_EVENTS.faqHowCanIGetWstethWrapLink;

const clickOn = (target: FakeElement) =>
  trackMatomoClick({
    target,
  } as unknown as React.MouseEvent<HTMLElement>);

describe('trackMatomoClick', () => {
  beforeEach(() => {
    tracked.calls.length = 0;
  });

  it('tracks the key of the clicked element or its tracked parent', () => {
    const link = new FakeElement({
      'data-matomo': 'faqHowCanIGetWstethWrapLink',
    });
    clickOn(new FakeElement({}, link));
    expect(tracked.calls).toEqual([
      [...WRAP_LINK, undefined, { dimension4: 'mainnet-1' }],
    ]);
  });

  it('reports the chain the element names', () => {
    clickOn(
      new FakeElement({
        'data-matomo': 'faqHowCanIGetWstethWrapLink',
        'data-matomo-chain': '10',
      }),
    );
    expect(tracked.calls).toEqual([
      [...WRAP_LINK, undefined, { dimension4: 'optimism-10' }],
    ]);
  });

  it('ignores an unknown key', () => {
    clickOn(new FakeElement({ 'data-matomo': 'notAnEvent' }));
    expect(tracked.calls).toEqual([]);
  });
});
