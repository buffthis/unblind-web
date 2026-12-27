import { signUp } from '@apis/authApi';
import Loading from '@components/common/Loading';
import Logo from '@components/common/Logo';
import { useAuth } from '@contexts/AuthContext';
import {
  AuthButton,
  AuthCard,
  AuthPage,
  ErrorMessage,
  LogoLink,
} from '@styles/compositions/Auth.styles';
import { sanitizeReturnTo } from '@utils/returnTo';
import { startLogin } from '@utils/startLogin';
import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Navigate, useSearchParams } from 'react-router-dom';
import styled from 'styled-components';

const Title = styled.h1`
  font-size: ${({ theme }) => theme.fontSizes.lg};
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  color: ${({ theme }) => theme.colors.primary};
  text-align: center;
  margin: 0 0 24px;
`;

const Field = styled.div`
  display: flex;
  flex-direction: column;
  margin-bottom: 16px;
`;

const Label = styled.label`
  font-size: ${({ theme }) => theme.fontSizes.sm};
  color: ${({ theme }) => theme.colors.secondary};
  margin-bottom: 4px;
`;

// 16px keeps iOS Safari from zooming in when the field gets the focus
const Input = styled.input`
  width: 100%;
  padding: 10px 12px;
  font-size: ${({ theme }) => theme.fontSizes.base};
  font-family: inherit;
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radius.md};
  box-sizing: border-box;

  &:focus {
    outline: 2px solid ${({ theme }) => theme.colors.accent};
    outline-offset: -1px;
  }
`;

const Hint = styled.p`
  font-size: ${({ theme }) => theme.fontSizes.sm};
  color: ${({ theme }) => theme.colors.secondary};
  margin: 4px 0 0;
  overflow-wrap: anywhere;
`;

const OtherAccount = styled.p`
  font-size: ${({ theme }) => theme.fontSizes.sm};
  color: ${({ theme }) => theme.colors.secondary};
  text-align: center;
  margin: 24px 0 0;
`;

const LogoutButton = styled.button`
  padding: 0;
  font: inherit;
  color: inherit;
  text-decoration: underline;
  background: none;
  border: none;
  cursor: pointer;
`;

// Somebody who logged in at identity for the first time picks a username here. The API knows
// from the session who it is and creates the account only now.
function SignupPage() {
  const { user, loading, logout } = useAuth();
  const [searchParams] = useSearchParams();
  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (loading) return <Loading />;
  if (user) return <Navigate to="/" replace />;

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await signUp({ username, name });
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
      return;
    }
    // identity still knows this person, so this login comes back without a question
    startLogin(
      sanitizeReturnTo(searchParams.get('returnTo')) || `/${username}`
    );
  };

  return (
    <AuthPage>
      <Helmet>
        <title>Sign up | Unblind</title>
      </Helmet>
      <AuthCard>
        <LogoLink to="/" aria-label="홈으로">
          <Logo variant="black" size={48} />
        </LogoLink>
        <Title>사용할 이름을 정해 주세요</Title>

        <form onSubmit={onSubmit}>
          <Field>
            <Label htmlFor="signup-username">사용자 이름</Label>
            <Input
              id="signup-username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              aria-describedby="signup-username-hint"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={20}
              required
            />
            <Hint id="signup-username-hint">
              프로필 주소가 됩니다: unblind.kr/{username || '사용자이름'}
              <br />
              영문 소문자, 숫자, -, _로 3~20자
            </Hint>
          </Field>
          <Field>
            <Label htmlFor="signup-name">이름</Label>
            <Input
              id="signup-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-describedby="signup-name-hint"
              autoComplete="name"
              maxLength={50}
              required
            />
            <Hint id="signup-name-hint">프로필과 글에 표시됩니다.</Hint>
          </Field>
          <AuthButton type="submit" disabled={submitting}>
            시작하기
          </AuthButton>
          {error && <ErrorMessage role="alert">{error}</ErrorMessage>}
        </form>
        {/* identity remembers the person for days, so logging in again would lead back here */}
        <OtherAccount>
          이미 계정이 있다면{' '}
          <LogoutButton type="button" onClick={logout}>
            로그아웃
          </LogoutButton>
          한 뒤 그 계정으로 로그인해 주세요.
        </OtherAccount>
      </AuthCard>
    </AuthPage>
  );
}

export default SignupPage;
