import { renderToStaticMarkup } from 'react-dom/server';
import type { ButtonHTMLAttributes, MouseEvent } from 'react';

import { CHAINS } from 'consts/chains';

import { ConnectButton } from './connect-button';

const { useDappStatus, requestChangeChain, renderedButton } = vi.hoisted(
  () => ({
    useDappStatus: vi.fn(),
    requestChangeChain: vi.fn(),
    renderedButton: vi.fn(),
  }),
);

vi.mock('@lidofinance/lido-app-ui', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@lidofinance/lido-app-ui')>()),
  Button: (props: ButtonHTMLAttributes<HTMLButtonElement>) => {
    renderedButton(props);
    return <button type={props.type}>{props.children}</button>;
  },
}));
vi.mock('modules/web3', async () => ({
  getPrettyChainName: (await import('modules/web3/consts/chains'))
    .getPrettyChainName,
  useDappStatus,
}));
vi.mock('../connect/use-connect-wallet', () => ({
  useConnectWallet: () => ({ handleConnect: vi.fn() }),
}));

const onWrongChain = {
  isWalletConnected: true,
  isChainMatched: false,
  canSwitchChain: true,
  isSwitchChainPending: false,
  chainId: CHAINS.Mainnet,
  requestChangeChain,
};

const renderSubmit = () =>
  renderToStaticMarkup(<ConnectButton type="submit">Stake</ConnectButton>);
const lastButtonProps = () =>
  renderedButton.mock.lastCall?.[0] as ButtonHTMLAttributes<HTMLButtonElement>;

describe('ConnectButton', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useDappStatus.mockReturnValue(onWrongChain);
  });

  it('asks for the chain instead of submitting on a wrong chain', () => {
    const html = renderSubmit();

    expect(html).toContain('Switch to Ethereum');
    expect(lastButtonProps().type).toBe('button');
  });

  it('keeps the click that switches the chain from submitting the form', () => {
    renderSubmit();
    const preventDefault = vi.fn();

    lastButtonProps().onClick?.({
      preventDefault,
    } as unknown as MouseEvent<HTMLButtonElement>);

    expect(preventDefault).toHaveBeenCalledOnce();
    expect(requestChangeChain).toHaveBeenCalledExactlyOnceWith(CHAINS.Mainnet);
  });

  it('has no click of its own while the chain is being switched', () => {
    useDappStatus.mockReturnValue({
      ...onWrongChain,
      isSwitchChainPending: true,
    });
    renderSubmit();

    expect(lastButtonProps().onClick).toBeUndefined();
  });

  it('submits on the required chain', () => {
    useDappStatus.mockReturnValue({ ...onWrongChain, isChainMatched: true });
    const html = renderSubmit();

    expect(html).toContain('Stake');
    expect(lastButtonProps().type).toBe('submit');
  });
});
