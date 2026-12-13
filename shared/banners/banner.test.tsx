import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

const banners = vi.hoisted(() => ({ swapBanner: { enabled: true } }));

vi.mock('config', async (importOriginal) => ({
  ...(await importOriginal<typeof import('config')>()),
  useConfig: () => ({ externalConfig: { products: { stake: { banners } } } }),
}));

import {
  BANNER_PENDING,
  defineBanner,
  defineBannerRouter,
  type BannerDecision,
} from './banner';

type Props = { decision: BannerDecision<{ text: string }> };

const View = ({ text }: { text: string }) => <b>{text}</b>;

const render = (node: React.ReactElement) => renderToStaticMarkup(node);

describe('defineBanner', () => {
  const Banner = defineBanner('Test', {
    manifestSwitch: null,
    useDecision: ({ decision }: Props) => decision,
    View,
  });

  it('shows its view with the decided props', () => {
    expect(render(<Banner decision={{ text: 'hi' }} />)).toBe('<b>hi</b>');
  });

  it('gives the slot to the fallback when it stays out', () => {
    expect(render(<Banner decision={null} fallback="next" />)).toBe('next');
  });

  it('holds the slot empty while pending, fallback too', () => {
    expect(render(<Banner decision={BANNER_PENDING} fallback="next" />)).toBe(
      '',
    );
  });

  describe('switched off in the manifest', () => {
    const decides = vi.fn();
    const Switched = defineBanner('Switched', {
      manifestSwitch: { product: 'stake', banner: 'swapBanner' },
      useDecision: ({ decision }: Props) => {
        decides();
        return decision;
      },
      View,
    });

    it('gives the slot to the fallback without deciding', () => {
      banners.swapBanner.enabled = false;
      expect(
        render(<Switched decision={{ text: 'hi' }} fallback="next" />),
      ).toBe('next');
      expect(decides).not.toHaveBeenCalled();
      banners.swapBanner.enabled = true;
    });

    it('decides once switched on', () => {
      expect(render(<Switched decision={{ text: 'hi' }} />)).toBe('<b>hi</b>');
    });
  });
});

describe('defineBannerRouter', () => {
  type RouterProps = { first: Props['decision']; second: Props['decision'] };

  const secondDecides = vi.fn();
  const First = defineBanner('First', {
    manifestSwitch: null,
    useDecision: ({ first }: RouterProps) => first,
    View,
  });
  const Second = defineBanner('Second', {
    manifestSwitch: null,
    useDecision: ({ second }: RouterProps) => {
      secondDecides();
      return second;
    },
    View,
  });
  const Router = defineBannerRouter<RouterProps>('Router', [First, Second]);

  it('shows the first banner that shows, and does not mount the rest', () => {
    secondDecides.mockClear();
    expect(
      render(<Router first={{ text: 'one' }} second={{ text: 'two' }} />),
    ).toBe('<b>one</b>');
    expect(secondDecides).not.toHaveBeenCalled();
  });

  it('falls to the next one when the first stays out', () => {
    expect(render(<Router first={null} second={{ text: 'two' }} />)).toBe(
      '<b>two</b>',
    );
  });

  it('shows nothing below a pending one', () => {
    expect(
      render(<Router first={BANNER_PENDING} second={{ text: 'two' }} />),
    ).toBe('');
  });

  it('shows nothing when none shows', () => {
    expect(render(<Router first={null} second={null} />)).toBe('');
  });
});
