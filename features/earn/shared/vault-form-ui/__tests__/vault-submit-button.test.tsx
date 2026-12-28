import { renderToStaticMarkup } from 'react-dom/server';
import type { PropsWithChildren } from 'react';

import { VaultSubmitButton } from '../vault-form-submit';

vi.mock('shared/hook-form', () => ({
  FormSubmitButton: ({ children }: PropsWithChildren) => (
    <button>{children}</button>
  ),
}));

describe('VaultSubmitButton', () => {
  it('shows the security note by default', () => {
    const html = renderToStaticMarkup(
      <VaultSubmitButton action="deposit">Deposit ETH</VaultSubmitButton>,
    );

    expect(html).toContain('Depositor protection extended with Firelight');
  });

  it('hides the security note when the vault has no protection', () => {
    const html = renderToStaticMarkup(
      <VaultSubmitButton action="deposit" showSecurityNote={false}>
        Deposit ETH
      </VaultSubmitButton>,
    );

    expect(html).not.toContain('Firelight');
  });
});
