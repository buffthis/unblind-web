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
import React, { useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { Navigate, useSearchParams } from 'react-router-dom';

// People log in on the page of identity, so this page only sends them there. It stays on
// screen after a login that failed: the API sends the browser back with an error code, and
// starting over by itself could go around in circles.
function LoginPage() {
  const { user, loading } = useAuth();
  const [searchParams] = useSearchParams();
  const returnTo = sanitizeReturnTo(searchParams.get('returnTo')) || '/';
  const failed = searchParams.has('error');
  const shouldStart = !loading && !user && !failed;

  useEffect(() => {
    if (shouldStart) startLogin(returnTo);
  }, [shouldStart, returnTo]);

  // 이미 로그인된 상태에서는 로그인 페이지를 보여줄 이유가 없다.
  if (!loading && user) {
    return <Navigate to={returnTo} replace />;
  }

  return (
    <>
      <Helmet>
        <title>Login | Unblind</title>
      </Helmet>
      {failed ? (
        <AuthPage>
          <AuthCard>
            <LogoLink to="/" aria-label="홈으로">
              <Logo variant="black" size={48} />
            </LogoLink>
            <ErrorMessage role="alert">
              로그인하지 못했습니다. 잠시 후 다시 시도해 주세요.
            </ErrorMessage>
            <AuthButton type="button" onClick={() => startLogin(returnTo)}>
              다시 로그인하기
            </AuthButton>
          </AuthCard>
        </AuthPage>
      ) : (
        <Loading />
      )}
    </>
  );
}

export default LoginPage;
