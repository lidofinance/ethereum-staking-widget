import styled from 'styled-components';

import GlowSrc from 'assets/banners/amount-banner-glow.svg';

// dark in both themes: lido-app-ui's dark tokens apply inside (data-lido-theme)
export const Root = styled.div`
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--lido-app-ui-space-20);
  padding: var(--lido-app-ui-space-12) var(--lido-app-ui-space-16);
  overflow: hidden;
  border: 1px solid var(--lido-app-ui-color-border-default);
  border-radius: var(--lido-app-ui-border-radius-lg);
  background:
    linear-gradient(
      99.5deg,
      rgba(0, 163, 255, 0) 2.36%,
      rgba(0, 163, 255, 0.03) 45.76%,
      rgba(0, 163, 255, 0.24) 96.7%
    ),
    var(--lido-app-ui-color-background-surface);
  color: var(--lido-app-ui-color-text-default);
`;

// centered 25px in from the right edge, 91px down, as drawn
export const Glow = styled.img.attrs({ src: GlowSrc, alt: '' })`
  position: absolute;
  top: -283px;
  right: -341px;
  width: 732.5px;
  height: 747.5px;
  max-width: none;
  transform: rotate(-16.58deg);
  pointer-events: none;
`;

export const Head = styled.div`
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: var(--lido-app-ui-space-8);
`;

export const Text = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--lido-app-ui-space-4);
  min-width: 0;
`;

export const Actions = styled.div`
  position: relative;
  display: flex;
  flex-wrap: wrap;
  gap: var(--lido-app-ui-space-8);
`;
