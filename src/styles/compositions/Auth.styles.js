import { Link } from 'react-router-dom';
import styled from 'styled-components';

// Shared by the login page and the sign-up page

export const AuthPage = styled.main`
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 32px 20px;
`;

export const AuthCard = styled.div`
  width: 100%;
  max-width: 400px;
  display: flex;
  flex-direction: column;
  align-items: stretch;
`;

export const LogoLink = styled(Link)`
  align-self: center;
  margin-bottom: 40px;
`;

export const AuthButton = styled.button`
  width: 100%;
  margin-top: 8px;
  padding: 10px 12px;
  font-size: 0.9rem;
  font-family: inherit;
  font-weight: 500;
  color: ${({ theme }) => theme.colors.textDark};
  background: ${({ theme }) => theme.colors.backgroundDark};
  border: none;
  border-radius: 8px;
  cursor: pointer;

  &:disabled {
    opacity: 0.5;
    cursor: default;
  }
`;

export const ErrorMessage = styled.div`
  color: #c62828;
  font-size: 0.85rem;
  margin-top: 12px;
  text-align: center;
`;
