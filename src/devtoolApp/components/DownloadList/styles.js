import styled, { css, keyframes } from 'styled-components';
import { rgba } from 'polished';
import { ButtonWrapper } from '../Button/styles';
import { ImSpinner10 } from 'react-icons/im';
import React from 'react';
import { glassEffect } from '../../themes';

export const DownloadListWrapper = styled.div`
  padding-bottom: 80px;
`;

export const DownloadListHeader = styled.h2`
  font-size: 14px;
  text-transform: uppercase;
  letter-spacing: 1px;
  color: ${(props) => props.theme.textSecondary};
  padding: 10px 20px;
  margin-top: 20px;
  font-weight: 600;
  display: flex;
  justify-content: space-between;
  align-items: center;
`;

export const DownloadListContainer = styled.div`
  padding: 0 15px;
`;

export const DownloadListItemWrapper = styled.div`
  ${glassEffect}
  display: flex;
  flex-flow: row nowrap;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  padding: 12px 16px;
  border-radius: 12px;
  transition: all 0.3s ${(props) => props.theme.smoothBezier};
  position: relative;
  overflow: hidden;

  /* Hover Lift */
  &:hover {
    transform: translateY(-2px) scale(1.01);
    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.3);
    border-color: ${(props) => rgba(props.theme.primary, 0.4)};
  }

  /* Active/Highlight State (Downloading) */
  ${(props) =>
    props.highlighted
      ? css`
          border-color: ${(props) => props.theme.primary};
          box-shadow: 0 0 15px ${(props) => rgba(props.theme.primary, 0.2)};
          &::before {
            content: '';
            position: absolute;
            left: 0;
            top: 0;
            bottom: 0;
            width: 4px;
            background: ${(props) => props.theme.primary};
            box-shadow: 0 0 10px ${(props) => props.theme.primary};
          }
        `
      : ``};

  /* Done State */
  ${(props) =>
    props.done
      ? css`
          border-color: ${(props) => props.theme.success};
          &::before {
            content: '';
            position: absolute;
            left: 0;
            top: 0;
            bottom: 0;
            width: 4px;
            background: ${(props) => props.theme.success};
            box-shadow: 0 0 10px ${(props) => props.theme.success};
          }
        `
      : ``};

  ${ButtonWrapper} {
    padding: 6px 12px;
    font-size: 11px;
    margin-left: 8px;
    background: transparent;
    border: 1px solid ${(props) => rgba(props.theme.text, 0.2)};
    box-shadow: none;
    
    &:hover {
      background: ${(props) => rgba(props.theme.text, 0.1)};
      border-color: ${(props) => props.theme.text};
      transform: translateY(-1px);
    }
  }
`;

export const DownloadListButtonGroup = styled.div`
  display: flex;
  flex-flow: row nowrap;
  justify-content: flex-end;
  align-items: center;
`;

export const DownloadListItemUrl = styled.div`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
  color: ${(props) => props.theme.text};
  fex: 1;
  padding-right: 10px;
  font-weight: 500;
  max-width: 60%; 
  
  ${(props) =>
    props.active
      ? css`
          color: ${(props) => props.theme.primary};
          font-weight: 700;
          text-shadow: 0 0 10px ${(props) => rgba(props.theme.primary, 0.5)};
        `
      : ``};
`;

export const AddButtonWrapper = styled.div`
  display: flex;
  flex-flow: row nowrap;
  justify-content: center; /* Centered buttons */
  gap: 15px;
  margin: 30px 20px;
  
  ${ButtonWrapper} {
    flex: 1;
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 12px;
    font-size: 14px;
  }
`;

const SpinningAnimation = keyframes`
 0% { transform: rotate(0deg) }
 100% { transform: rotate(360deg) }
`;

export const Spinner = styled(({ className }) => {
  return (
    <div className={className}>
      <ImSpinner10 size={20} />
    </div>
  );
})`
  animation: ${SpinningAnimation};
  animation-iteration-count: infinite;
  animation-timing-function: linear;
  animation-duration: 1s;
  padding: 5px;
  transform-origin: center center;
  color: ${(props) => props.theme.primary};
  filter: drop-shadow(0 0 5px ${(props) => props.theme.primary});
`;
