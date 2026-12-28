import { createGlobalStyle } from 'styled-components';

const GlobalStyle = createGlobalStyle`
  * {
    margin: 0;
    padding: 0;
  }
  *,
  *:before,
  *:after {
    box-sizing: border-box;
  }
  svg {
    box-sizing: content-box;
  }
  html,
  body {
    width: 100%;
  }
  html {
    // keeps the layout width when a page switches between fitting the window and scrolling
    scrollbar-gutter: stable;
  }
  body {
    background: var(--lido-app-ui-color-background-page);
    color: var(--lido-app-ui-color-text-default);
    position: relative;
    box-sizing: border-box;
    // for text outside the UI kit components that set their own font
    font-family: var(--lido-app-ui-font-family);
    font-size: var(--lido-app-ui-font-size-label);
    line-height: 1.5em;
    font-weight: 500;
    text-size-adjust: none;
  }
  a {
    cursor: pointer;
    text-decoration: none;
    color: var(--lido-app-ui-color-text-active);

    // ':where' keeps the specificity of a plain 'a'.
    // Then the link colours of components (one class, e.g. lido-app-ui Button) win.
    // No ':visited' rule: the 'a' rule above already colours visited links.
    &:where(:hover) {
      color: var(--lido-app-ui-color-text-active-hover);
    }
  }
`;

export default GlobalStyle;
