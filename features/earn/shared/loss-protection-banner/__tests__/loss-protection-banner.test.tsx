import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';

import { LossProtectionBanner } from '../loss-protection-banner';

const state = vi.hoisted(() => ({ isDismissed: false }));

vi.mock('config', async (importOriginal) => ({
  ...(await importOriginal<typeof import('config')>()),
  useConfig: () => ({ externalConfig: { products: {} } }),
}));
vi.mock('shared/hooks/useSsrMode', () => ({ useSsrMode: () => false }));
vi.mock('shared/hooks/use-local-storage', () => ({
  useLocalStorage: () => [state.isDismissed, vi.fn()],
}));
// SVG imports are not transformed in unit tests
vi.mock('assets/earn', () => ({
  LossProtectionIllustration: () => <svg data-testid="illustration" />,
}));

const render = () =>
  renderToStaticMarkup(
    <MemoryRouter initialEntries={['/earn/eth']}>
      <LossProtectionBanner />
    </MemoryRouter>,
  );

describe('LossProtectionBanner', () => {
  beforeEach(() => {
    state.isDismissed = false;
  });

  it('renders the illustration, the title and a link to the FAQ item', () => {
    const html = render();
    expect(html).toContain('data-testid="loss-protection-banner"');
    expect(html).toContain('data-testid="illustration"');
    expect(html).toContain('Two layers of loss protection');
    // on the vault page the link opens the FAQ in place
    expect(html).toContain('Learn more</button>');
  });

  it('renders nothing after a dismiss', () => {
    state.isDismissed = true;
    expect(render()).toBe('');
  });
});
