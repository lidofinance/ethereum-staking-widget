import styled, { css } from 'styled-components';

const monospaceBlock = css`
  margin: 0;
  padding: var(--lido-app-ui-space-12);
  border-radius: var(--lido-app-ui-border-radius-md);
  background: var(--lido-app-ui-color-background-secondary);
  font-family: monospace;
  font-size: 11px;
  line-height: 1.45;
  overflow: auto;
  max-height: 320px;
`;

export const CodeBlock = styled.pre`
  ${monospaceBlock}
`;

export const LogList = styled.ol`
  ${monospaceBlock}
  display: flex;
  flex-direction: column;
  gap: var(--lido-app-ui-space-6);
  list-style: none;
  word-break: break-word;
`;
