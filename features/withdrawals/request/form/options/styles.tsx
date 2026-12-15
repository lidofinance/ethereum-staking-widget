import styled, { css } from 'styled-components';
import { InlineLoader, Question, ThemeName } from '@lidofinance/lido-ui';
import { FormatToken } from 'shared/formatters';

export const OptionAmountRow = styled.div`
  display: flex;
  align-items: center;
`;

export const InlineQuestion = styled(Question)`
  width: 20px;
  height: 20px;
  vertical-align: top;
`;

// LIDO OPTION

export const InlineLoaderSmall = styled(InlineLoader)`
  max-width: 50px;
`;

export const LidoOptionContainer = styled.div`
  width: 100%;

  background-color: var(--custom-background-secondary);
  border-radius: ${({ theme }) => theme.borderRadiusesMap.lg}px;

  padding: 16px 20px;
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 16px;

  margin-bottom: 16px;

  color: var(--lido-color-text);
  font-weight: 400;
  font-size: 14px;
`;

export const LidoOptionValue = styled.div`
  display: flex;
  flex-direction: row;
  align-items: center;
  margin-left: auto;
`;

export const LidoOptionInlineLoader = styled(InlineLoader)`
  display: block;
  width: 100px;
`;

export const FormatTokenStyled = styled(FormatToken)`
  font-size: 14px;
  line-height: 24px;
  font-weight: 700;
  color: var(--lido-color-text);
`;

// OPTIONS PICKER

export const OptionsPickerContainer = styled.div`
  display: flex;
  gap: 16px;
  align-items: stretch;
  justify-content: space-between;
  margin-bottom: 16px;
`;

export const OptionsPickerButton = styled.button<{ $active?: boolean }>`
  flex: 1 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: flex-start;
  gap: 12px;
  position: relative;
  cursor: pointer;

  background-color: var(--custom-background-secondary);

  border-radius: ${({ theme }) => theme.borderRadiusesMap.lg}px;
  border: ${({ $active }) => ($active ? '2' : '1')}px solid
    var(--lido-color-border);
  border-color: ${({ $active }) =>
    $active ? '#00A3FF' : 'var(--lido-color-border)'};
  padding: ${({ $active }) => ($active ? '15px 19px' : '16px 20px')};

  font-size: 12px;
  line-height: 20px;
  font-family: inherit;
  text-align: left;
  color: var(--lido-color-text);

  /* safari outline workaround */
  ::before {
    content: '';
    pointer-events: none;
    position: absolute;
    opacity: 0;
    top: -3px;
    right: -3px;
    bottom: -3px;
    left: -3px;
  }

  &:focus {
    outline: none;
    ::before {
      opacity: 1;
      // to match with border change speed
      transition: opacity 0s linear 0.1s;
      border: 1px solid var(--lido-color-borderActive);
      border-radius: ${({ theme }) => theme.borderRadiusesMap.lg + 1}px;
    }
  }
`;

export const OptionsPickerHeader = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 4px 8px;
  width: 100%;
`;

export const OptionsPickerTitle = styled.span`
  color: var(--lido-color-text);
  font-weight: 700;
`;

const badgeSuccessColors = css`
  background-color: rgba(83, 186, 149, 0.2);
  color: ${({ theme }) =>
    theme.name === ThemeName.light ? '#095439' : 'var(--lido-color-success)'};
`;

const badgeNeutralColors = css`
  background-color: ${({ theme }) =>
    theme.name === ThemeName.light
      ? 'rgba(0, 10, 61, 0.06)'
      : 'rgba(255, 255, 255, 0.1)'};
  color: var(--lido-color-text);
`;

export const OptionsPickerBadge = styled.span<{
  $variant: 'neutral' | 'success';
}>`
  display: inline-flex;
  align-items: center;
  padding: 3px 6px;
  border-radius: 5px;
  font-size: 10px;
  font-weight: 600;
  line-height: normal;
  white-space: nowrap;
  ${({ $variant }) =>
    $variant === 'success' ? badgeSuccessColors : badgeNeutralColors}
`;

export const OptionsPickerDetails = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
  width: 100%;
  color: var(--lido-color-textSecondary);
  font-weight: 400;
`;

// plain inline text: spaces between parts are real spaces, as in a single-string row
export const OptionsPickerDetail = styled.div`
  display: block;
`;
