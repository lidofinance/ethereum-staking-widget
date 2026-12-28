import styled from 'styled-components';

export const ModalContent = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--lido-app-ui-space-16);
`;

// stays at the bottom of the modal's scrolling body, over its bottom padding
export const ClaimBar = styled.div`
  position: sticky;
  // sticky offsets count from the body's padding
  bottom: calc(var(--local-padding, 32px) * -1);
  z-index: 1;
  margin-bottom: calc(var(--local-padding, 32px) * -1);
  padding: var(--lido-app-ui-space-16) 0 var(--local-padding, 32px);
  background-color: var(--lido-app-ui-color-background-surface);
`;

export const Sections = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--lido-app-ui-space-24);
`;

export const Section = styled.section`
  display: flex;
  flex-direction: column;
  gap: var(--lido-app-ui-space-8);
`;

// stays in view while its section scrolls
export const SectionHeader = styled.div`
  position: sticky;
  // over the body's 4px top padding
  top: -4px;
  z-index: 1;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--lido-app-ui-space-8);
  padding: var(--lido-app-ui-space-4) 0;
  background-color: var(--lido-app-ui-color-background-surface);
`;

export const RowList = styled.ul`
  all: unset;
  display: flex;
  flex-direction: column;
  gap: var(--lido-app-ui-space-8);
`;

export const RowItem = styled.li`
  display: block;
`;

// a row of a ready request is a label (a click anywhere toggles it): its
// content is phrasing content, spans
export const Row = styled.div`
  display: flex;
  align-items: center;
  gap: var(--lido-app-ui-space-16);
  padding: var(--lido-app-ui-space-16);
  border: 1px solid transparent;
  border-radius: var(--lido-app-ui-border-radius-md);
  background-color: var(--lido-app-ui-color-background-default);

  &[data-selectable] {
    cursor: pointer;
    border-color: var(--lido-app-ui-color-border-default);
  }

  &[data-selectable]:hover {
    border-color: var(--lido-app-ui-color-border-hover);
  }

  &[data-selected] {
    border-color: var(--lido-app-ui-color-border-active);
    background-color: var(--lido-app-ui-color-background-surface-hover);
  }

  &[data-disabled] {
    cursor: not-allowed;
    opacity: 0.5;
  }

  // the keyboard on the checkbox: not a click, not the explorer link
  &:has(input:focus-visible) {
    outline: 2px solid var(--lido-app-ui-color-border-active);
    outline-offset: -2px;
  }
`;

export const RowMain = styled.span`
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  min-width: 0;
`;

export const RowAmount = styled.span`
  display: flex;
  align-items: center;
  gap: var(--lido-app-ui-space-8);
`;

export const RowMeta = styled.span`
  display: flex;
  align-items: center;
  gap: var(--lido-app-ui-space-12);
`;

export const EtherscanLink = styled.a`
  display: flex;
  color: var(--lido-app-ui-color-icons-secondary);

  &:hover {
    color: var(--lido-app-ui-color-icons-default);
  }
`;

// the visible circle; the input over it stays for keyboards and readers
export const SelectionIndicator = styled.span`
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-sizing: border-box;
  width: 24px;
  height: 24px;
  border: 1px solid var(--lido-app-ui-color-border-default);
  border-radius: var(--lido-app-ui-border-radius-full);
  color: var(--lido-app-ui-color-icons-inverse);

  &[data-checked] {
    border-color: var(--lido-app-ui-color-border-active);
    background-color: var(--lido-app-ui-color-border-active);
  }
`;

// the real checkbox over the indicator, invisible
export const SelectionInput = styled.input`
  position: absolute;
  inset: 0;
  margin: 0;
  opacity: 0;
  cursor: inherit;
`;
