import styled from 'styled-components';
import { glassEffect } from '../../themes';

export const HeaderWrapper = styled.div`
  ${glassEffect}
  border-radius: ${(props) => props.theme.borderRadius}px;
  padding: 15px 20px;
  margin: 15px 20px;
  display: flex;
  flex-flow: row nowrap;
  justify-content: space-between;
  align-items: center;
  position: relative;
  
  /* Title Text */
  & > div:first-child {
    display: flex;
    flex-direction: column;
    
    span {
      font-size: 22px;
      font-weight: 800;
      background: linear-gradient(135deg, ${(props) => props.theme.white} 0%, ${(props) => props.theme.primary} 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      letter-spacing: -0.5px;
    }

    sup {
      font-size: 9px;
      margin-top: 2px;
      color: ${(props) => props.theme.textSecondary};
      font-weight: 600;
      letter-spacing: 0.5px;
      text-transform: uppercase;
      opacity: 0.8;
    }
  }
`;
