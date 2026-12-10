import styled from 'styled-components';

// data-winter-veil: the holiday theme lays a veil under the text
export const DisclaimerSectionStyled = styled.section.attrs({
  'data-winter-veil': true,
})`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spaceMap.lg}px;

  color: var(--lido-color-textSecondary);
  font-size: ${({ theme }) => theme.fontSizesMap.xxs}px;
  font-style: normal;
  font-weight: 400;
  line-height: ${({ theme }) => theme.spaceMap.lg}px;

  margin-top: ${({ theme }) => theme.spaceMap.xxl}px;
  margin-bottom: 60px;

  ${({ theme }) => theme.mediaQueries.md} {
    margin-bottom: 0px;
  }
`;
