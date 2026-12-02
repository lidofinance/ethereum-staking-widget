import { css } from 'styled-components';

// full-width card row rendered as a button
export const cardButton = css`
  all: unset;
  box-sizing: border-box;
  width: 100%;
  padding-inline: var(--lido-app-ui-space-16);
  padding-block: var(--lido-app-ui-space-12);

  &:focus-visible {
    outline: 2px solid var(--lido-app-ui-color-border-active);
    outline-offset: -2px;
  }
`;

export const cardButtonInteractive = css`
  cursor: pointer;

  &:hover {
    background-color: var(--lido-app-ui-color-background-default-hover);
  }

  &:active {
    background-color: var(--lido-app-ui-color-background-default-active);
  }
`;
