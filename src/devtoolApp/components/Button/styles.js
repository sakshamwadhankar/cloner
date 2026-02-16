import styled, { css } from 'styled-components';
import { lighten } from 'polished';

export const ButtonWrapper = styled.button`
  border: 0;
  border-radius: 8px;
  background: ${(props) =>
    props.color === 'danger'
      ? `linear-gradient(135deg, ${props.theme.danger} 0%, ${lighten(0.1, props.theme.danger)} 100%)`
      : `linear-gradient(135deg, ${props.theme.secondary} 0%, ${props.theme.primary} 100%)`
  };
  color: #ffffff;
  padding: 8px 16px;
  font-weight: 600;
  font-size: 13px;
  outline: none;
  white-space: nowrap;
  cursor: pointer;
  transform: translateY(0);
  transition: all 0.2s ${(props) => props.theme.smoothBezier};
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.2);
  text-shadow: 0 1px 2px rgba(0,0,0,0.2);

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 12px rgba(0, 0, 0, 0.3), 
                0 0 10px ${(props) => props.color === 'danger' ? props.theme.danger : props.theme.primary};
  }

  &:active {
    transform: translateY(0);
  }

  ${(props) =>
    props.disabled
      ? css`
          background: ${(props) => props.theme.glass};
          border: 1px solid ${(props) => props.theme.glassBorder};
          color: ${(props) => props.theme.textSecondary};
          box-shadow: none;
          pointer-events: none;
          cursor: not-allowed;
        `
      : ``};
`;
