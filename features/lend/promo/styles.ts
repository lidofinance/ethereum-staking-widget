import styled, { css } from 'styled-components';
import { Badge, breakpointWidths, Tooltip } from '@lidofinance/lido-app-ui';

import { backGlow, frontGlow } from 'assets/lend';

import { mobile, tablet } from '../styles';

export const Hint = styled(Tooltip)`
  position: relative;
  z-index: 1;
  cursor: help;
  border-radius: 8px;
  &:focus-visible {
    outline: 2px solid currentColor;
    outline-offset: 2px;
  }
`;

const compactHero = '(width < 440px)';
const narrow = `(width < ${breakpointWidths.xs}px)`;

type ArtProps = { $eth: boolean; $catalog: boolean };

export const LtvBadge = styled(Badge)`
  && {
    height: 24px;
    padding: 2px 8px;
    border: none;
    border-radius: 8px;
    color: #939eff;
    background: #1e2566;
    font-size: 12px;
    font-weight: 600;
    line-height: 20px;
    letter-spacing: -0.14px;
  }
  > span {
    display: inline-flex;
    gap: 4px;
    align-items: center;
    padding: 0;
  }
`;

export const Artwork = styled.div<ArtProps>`
  pointer-events: none;
  position: absolute;
  z-index: -1;
  top: ${({ $catalog }) => ($catalog ? 40 : 32)}px;
  right: ${({ $catalog }) => ($catalog ? -105 : -55)}px;
  width: 362px;
  aspect-ratio: ${({ $eth }) => ($eth ? '330 / 381' : '529 / 578')};
  img {
    display: block;
    width: 100%;
    height: 100%;
    max-width: none;
    object-fit: contain;
    object-position: top center;
    transform-origin: ${({ $catalog, $eth }) => ($catalog && $eth ? '575px 517px' : '572px 505px')};
  }
  ${({ $eth, $catalog }) =>
    !$eth &&
    css`
      top: ${$catalog ? -34.6 : -54.5}px;
      right: ${$catalog ? -205.8 : -168}px;
      width: ${$catalog ? 529 : 531}px;
      &::before,
      &::after {
        content: '';
        position: absolute;
      }
      &::before {
        z-index: -1;
        top: -0.08%;
        left: -61.7%;
        width: 163.17%;
        height: 79.18%;
        transform: rotate(-25.91deg);
        background: url('${backGlow}') center / 100% 100% no-repeat;
      }
      &::after {
        left: 14.09%;
        top: 4.45%;
        width: 113.42%;
        height: 102.59%;
        transform: rotate(-76.36deg) scaleY(-1);
        background: url('${frontGlow}') center / 100% 100% no-repeat;
      }
    `}
  @media ${tablet} {
    top: 25px;
    right: auto;
    left: 50%;
    width: 350px;
    transform: translateX(-50%);
    img {
      mask-image: linear-gradient(to bottom, #000 43%, transparent 70%);
    }
  }
  @media ${mobile} {
    width: 310px;
  }
  ${({ $catalog, $eth }) =>
    !$catalog &&
    css`
      @media ${tablet} {
        --art-top: ${$eth ? 36 : -43.5}px;
        top: var(--art-top);
        width: ${$eth ? 335 : 503}px;
        left: ${$eth ? '50%' : 'calc(50% + 26px)'};
        margin-left: clamp(-3px, calc(57px - 6.67vw), 17px);
        img {
          mask-image: linear-gradient(
            to bottom,
            #000 calc(214px - var(--art-top)),
            transparent calc(368px - var(--art-top))
          );
        }
      }
      @media ${compactHero} {
        --art-top: ${$eth ? 32 : -47.5}px;
        margin-left: 12px;
      }
    `}
`;

export const Banner = styled.article<ArtProps>`
  position: relative;
  isolation: isolate;
  overflow: clip;
  border-radius: 40px;
  font: 400 16px var(--lido-app-ui-font-family);
  color: #fff;
  background-color: ${({ $eth }) => ($eth ? '#000e22' : '#1c1c1c')};

  ${({ $eth }) =>
    $eth &&
    css`
      &::before {
        content: '';
        position: absolute;
        z-index: -2;
        inset: 0;
        transform-origin: 100% 100%;
        background:
          radial-gradient(
            62% 70% at 78% 30%,
            rgba(40, 110, 255, 0.45),
            transparent 70%
          ),
          radial-gradient(
            55% 80% at 88% 80%,
            rgba(0, 70, 200, 0.3),
            transparent 70%
          );
        @media ${tablet} {
          transform-origin: center;
          background:
            radial-gradient(
              70% 34% at 52% 16%,
              rgba(40, 110, 255, 0.45),
              transparent 72%
            ),
            radial-gradient(
              62% 26% at 66% 30%,
              rgba(0, 70, 200, 0.3),
              transparent 72%
            );
        }
      }
    `}
  ${({ $catalog }) =>
    $catalog &&
    css`
      @media (prefers-reduced-motion: no-preference) {
        transition: transform 200ms ease-out;
        &:active {
          transform: scale(0.97);
        }
        &::before,
        ${Artwork}, ${Artwork} img {
          transition: transform 400ms ease-out;
        }
        &:hover,
        &:has(a:focus-visible) {
          &::before,
          ${Artwork} img {
            transform: scale(1.043);
          }
          @media ${tablet} {
            ${Artwork} {
              transform: translateX(-50%) scale(1.043);
            }
            ${Artwork} img {
              transform: none;
            }
          }
        }
      }
    `}
`;

type Layout = { $catalog: boolean };

export const Content = styled.div<Layout>`
  display: flex;
  flex-direction: column;
  gap: 32px;
  padding: 32px;
  @media ${tablet} {
    padding-top: ${({ $catalog }) => ($catalog ? 264 : 292)}px;
    gap: 24px;
  }
  @media ${mobile} {
    padding-inline: min(32px, max(16px, (100% - 232px) / 2));
    padding-top: ${({ $catalog }) => ($catalog ? 232 : 292)}px;
  }
`;

export const Caption = styled.div<ArtProps>`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: space-between;
  gap: 24px;
  min-height: ${({ $catalog, $eth }) => ($catalog ? 320 : $eth ? 0 : 273)}px;
  > * {
    max-width: 60%;
  }
  @media ${tablet} {
    min-height: 0;
    justify-content: flex-start;
    > * {
      max-width: 100%;
    }
  }
  @media ${mobile} {
    display: ${({ $catalog }) => ($catalog ? 'contents' : 'flex')};
  }
`;

export const Label = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  > span:nth-child(2) {
    line-height: 24px;
    font-weight: 600;
    letter-spacing: -0.14px;
  }
  > span:first-child > :last-child {
    margin-left: -8px;
  }
  > span:nth-child(2) > span {
    display: inline-block;
    vertical-align: middle;
    width: 1px;
    height: 16px;
    margin: 0 6px;
    overflow: hidden;
    text-indent: -20px;
    opacity: 0.2;
    background: currentColor;
  }
`;

export const Headline = styled.h2<Layout>`
  margin: ${({ $catalog }) => ($catalog ? '0' : '-8px 0 0')};
  b {
    font-weight: 700;
  }
  font: 400 24px/34px var(--lido-app-ui-font-family);
  letter-spacing: -0.84px;
`;

export const Actions = styled.div`
  display: flex;
  gap: 12px;
  &:empty {
    display: none;
  }
  @media ${tablet} {
    align-self: stretch;
  }
  @media ${mobile} {
    > * {
      flex: 1 1 0;
    }
  }
  @media ${narrow} {
    flex-direction: column;
  }
`;

export const Exposure = styled.div<Layout>`
  display: flex;
  align-items: center;
  font-size: 16px;
  line-height: 22px;
  letter-spacing: -0.14px;
  gap: 6px;
  > span:first-child {
    font-weight: 600;
  }
  @media ${tablet} {
    > span:first-child {
      font-weight: 500;
    }
  }
  @media ${({ $catalog }) => ($catalog ? mobile : compactHero)} {
    order: 2;
    > span > span {
      display: none;
    }
    > span:last-child {
      margin-left: -10px;
    }
  }
  @media ${({ $catalog }) => ($catalog ? mobile : narrow)} {
    width: 100%;
    justify-content: ${({ $catalog }) => ($catalog ? 'flex-start' : 'center')};
    > span:first-child {
      opacity: 0.6;
    }
  }
`;

export const Bottom = styled.div`
  &:empty {
    display: none;
  }
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  background-color: rgba(0, 0, 0, 0.32);
  backdrop-filter: blur(22px);
`;
