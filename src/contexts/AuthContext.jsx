import { fetchMe, login, logout } from '@apis/authApi';
import { fetchUserById } from '@apis/userApi';
import { peekPendingReturnTo, takePendingReturnTo } from '@utils/returnTo';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  // True from the first render until the initial load decides whether to restore a
  // stashed page. The root route reads it so it does not flash /users first.
  const [restoringReturnTo, setRestoringReturnTo] = useState(
    () => peekPendingReturnTo() !== null
  );
  // 초기 세션 복원과 로그인/로그아웃이 겹칠 수 있으므로, 시퀀스 토큰으로
  // 항상 마지막 요청의 결과만 상태에 반영한다.
  const loadSeqRef = useRef(0);
  // useNavigate changes identity on every location change in a BrowserRouter, so it
  // is kept in a ref; listing it as an effect dependency would reload the user on
  // every navigation.
  const navigate = useNavigate();
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;
  const location = useLocation();
  const locationRef = useRef(location);
  locationRef.current = location;

  const loadCurrentUser = useCallback(async () => {
    const seq = ++loadSeqRef.current;
    let nextUser = null;
    try {
      const me = await fetchMe();
      if (me?.id) {
        nextUser = await fetchUserById(me.id);
      }
    } catch (error) {
      if (seq === loadSeqRef.current) {
        console.error('사용자 정보 로드 실패:', error);
      }
      return null;
    }
    if (seq === loadSeqRef.current) {
      setUser(nextUser);
    }
    return nextUser;
  }, []);

  useEffect(() => {
    // Google login ends in a full page load on a fixed URL, so this initial load is
    // where the page the user was headed to gets restored. The stash is taken on
    // every load so a stale one never outlives the visit it was made for.
    const pendingReturnTo = takePendingReturnTo();
    const { pathname, search } = locationRef.current;
    const params = new URLSearchParams(search);
    if (pendingReturnTo && pathname === '/login' && !params.has('returnTo')) {
      // The API sends a cancelled or failed Google login here. The next try needs the
      // page too, and the login page takes it from the URL.
      params.set('returnTo', pendingReturnTo);
      navigateRef.current(`/login?${params}`, { replace: true });
    }
    (async () => {
      let navigated = false;
      try {
        const restoredUser = await loadCurrentUser();
        if (restoredUser && pendingReturnTo) {
          navigateRef.current(pendingReturnTo, { replace: true });
          navigated = true;
        }
      } finally {
        setLoading(false);
        // After a navigate the flag is cleared by the location effect below instead.
        // The router applies location changes in a transition, so clearing it here
        // would render '/' with the flag off and redirect to /users after the restore.
        if (!navigated) setRestoringReturnTo(false);
      }
    })();
  }, [loadCurrentUser]);

  const { pathname } = location;
  useEffect(() => {
    // The stash never holds '/', so leaving it means the restore has landed.
    if (restoringReturnTo && pathname !== '/') setRestoringReturnTo(false);
  }, [restoringReturnTo, pathname]);

  const handleLogin = async (username, password) => {
    await login(username, password);
    // 세션 생성은 이미 성공했으므로, 이후 프로필 로드 실패를
    // 로그인 실패로 되돌려 보고하지 않는다.
    await loadCurrentUser();
  };

  const handleLogout = async () => {
    loadSeqRef.current += 1;
    try {
      await logout();
    } catch (error) {
      console.error('로그아웃 중 오류 발생:', error);
    } finally {
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        restoringReturnTo,
        login: handleLogin,
        logout: handleLogout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth는 AuthProvider 내부에서만 사용할 수 있습니다.');
  }
  return context;
}
