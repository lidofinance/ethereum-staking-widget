import styled, { css } from 'styled-components';
import { PageContent, SectionTitle } from '@lidofinance/lido-app-ui';

import { MOBILE_MEDIA } from 'styles/constants';

export const TabsSizer = styled.div`
  width: 220px;

  ${MOBILE_MEDIA} {
    width: 100%;
  }
`;

// on a phone the tabs take their own row, full width
export const CardTitle = styled(SectionTitle)`
  ${MOBILE_MEDIA} {
    & > :last-child {
      flex-basis: 100%;
    }
  }
`;

// side by side, one under the other on a phone
export const LinkCards = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: var(--lido-app-ui-space-12);
`;

// the design's 520px app column; PageContent reads --local-max on its own root,
// && outranks its `narrow` class
export const PageContentStyled = styled(PageContent)`
  ${({ variant }) =>
    variant === 'narrow' &&
    css`
      && {
        --local-max: 520px;
        gap: var(--lido-app-ui-space-32);
        padding-top: var(--lido-app-ui-space-32);
      }
    `}
`;

// under the title: the position, then the tab
export const CardBody = styled.div`
  display: flex;
  width: 100%;
  flex-direction: column;
  gap: var(--lido-app-ui-space-16);
  margin-top: var(--lido-app-ui-space-12);

  ${MOBILE_MEDIA} {
    gap: var(--lido-app-ui-space-20);
    margin-top: var(--lido-app-ui-space-8);
  }
`;
