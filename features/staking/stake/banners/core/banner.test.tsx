import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import {
  BANNER_PENDING,
  defineBanner,
  defineBannerRouter,
  type BannerDecision,
} from './banner';

type Props = { decision: BannerDecision<{ text: string }> };

const View = ({ text }: { text: string }) => <b>{text}</b>;

const banner = (name: string, onDecide = () => {}) =>
  defineBanner(name, {
    useDecision: ({ decision }: Props) => {
      onDecide();
      return decision;
    },
    View,
  });

const render = (node: React.ReactElement) => renderToStaticMarkup(node);

describe('defineBanner', () => {
  const Banner = banner('Test');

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
});

describe('defineBannerRouter', () => {
  type RouterProps = { first: Props['decision']; second: Props['decision'] };

  const secondDecides = vi.fn();
  const First = defineBanner('First', {
    useDecision: ({ first }: RouterProps) => first,
    View,
  });
  const Second = defineBanner('Second', {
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
