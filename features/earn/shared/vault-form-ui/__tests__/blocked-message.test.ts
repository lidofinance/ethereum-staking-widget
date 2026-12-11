import { getDepositBlockedMessage } from '../blocked-message';

const available = { isVaultAvailable: true, isDepositEnabled: true };
const paused = { ...available, isDepositEnabled: false };
const depositPauseReasonText = 'Deposits will resume after maintenance.';

describe('getDepositBlockedMessage', () => {
  it('omits the pause reason when the user has to switch chains', () => {
    expect(
      getDepositBlockedMessage({
        ...paused,
        isVaultAvailable: false,
        depositPauseReasonText,
      }),
    ).toBeUndefined();
  });

  it('omits the pause reason while deposits are enabled', () => {
    expect(
      getDepositBlockedMessage({ ...available, depositPauseReasonText }),
    ).toBeUndefined();
  });

  it('prefers the configured reason when a deprecated vault is paused', () => {
    expect(
      getDepositBlockedMessage({
        ...paused,
        isVaultDeprecated: true,
        depositPauseReasonText,
      }),
    ).toBe(depositPauseReasonText);
  });

  it('explains why a deprecated vault no longer accepts new deposits', () => {
    expect(
      getDepositBlockedMessage({ ...paused, isVaultDeprecated: true }),
    ).toBe('This vault is no longer accepting new deposits.');
  });

  it('uses the default message for a pause without a reason', () => {
    expect(getDepositBlockedMessage(paused)).toBe(
      'Deposits are currently paused. Please try again later.',
    );
  });
});
