import { renderToStaticMarkup } from 'react-dom/server';
import { FormProvider, useForm } from 'react-hook-form';

import { VaultTokenChip, VaultTokenSelect } from '../vault-token-select';

type Values = { amount: bigint | null; token: string };

const render = (token: string, disabled = false) => {
  const Form = () => {
    const form = useForm<Values>({
      defaultValues: { amount: null, token },
      disabled,
    });
    return (
      <FormProvider {...form}>
        <VaultTokenSelect tokens={['ETH', 'WETH', 'wstETH', 'stETH']} />
      </FormProvider>
    );
  };
  return renderToStaticMarkup(<Form />);
};

const trigger = (html: string) =>
  html.match(/<button[^>]*data-testid="drop-down"[^>]*>/)?.[0];

describe('VaultTokenSelect', () => {
  it('shows the picked token on the shared chip', () => {
    const html = render('wstETH');
    expect(trigger(html)).toContain('aria-label="wstETH on Ethereum"');
    expect(html).toContain('>wstETH<');
  });

  it('locks the chip while the form is disabled', () => {
    expect(trigger(render('ETH'))).not.toContain('disabled');
    expect(trigger(render('ETH', true))).toContain('disabled');
  });
});

describe('VaultTokenChip', () => {
  it('shows the token without a picker', () => {
    const html = renderToStaticMarkup(<VaultTokenChip token="wstETH" />);
    expect(html).toContain('>wstETH<');
    expect(html).not.toContain('<button');
  });
});
