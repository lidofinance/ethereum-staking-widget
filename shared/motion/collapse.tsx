import {
  useEffect,
  useRef,
  type PropsWithChildren,
  type ReactNode,
} from 'react';
import styled, { css } from 'styled-components';

import { motionCollapse } from './motion';
import { useCollapseMotion } from './use-collapse-motion';

type CollapseProps = PropsWithChildren<{
  open: boolean;
  /** the container's gap after it (a flex / grid gap): taken over, so a
   * closed collapse leaves none */
  gapAfter?: string;
}>;

const Root = styled.div<{ $gapAfter?: string }>`
  ${motionCollapse()}
  ${({ $gapAfter }) =>
    $gapAfter &&
    css`
      margin-bottom: calc(-1 * ${$gapAfter});
    `}
`;

// inside the clip (motionCollapse's single child): it closes with the height
const Content = styled.div<{ $gapAfter?: string }>`
  display: flex;
  flex-direction: column;
  padding-bottom: ${({ $gapAfter }) => $gapAfter ?? 0};
`;

/** shows and hides its content with a height and fade transition */
export const Collapse = ({ open, gapAfter, children }: CollapseProps) => {
  const motion = useCollapseMotion(open);
  // what was last shown stays while it closes: the height closes over it
  const shownChildren = useRef<ReactNode>(children);
  useEffect(() => {
    if (open) shownChildren.current = children;
  });
  return (
    <Root
      {...motion}
      aria-hidden={open ? undefined : true}
      $gapAfter={gapAfter}
    >
      <div>
        <Content $gapAfter={gapAfter}>
          {open ? children : shownChildren.current}
        </Content>
      </div>
    </Root>
  );
};
