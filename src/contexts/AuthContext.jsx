import { fetchMe, logout } from '@apis/authApi';
import { fetchUserById } from '@apis/userApi';
import {
  AUTH_PATHS,
  peekPendingReturnTo,
  takePendingReturnTo,
} from '@utils/returnTo';
import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

const AuthContext = createContext(null);

async function fetchCurrentUser() {
  const me = await fetchMe();
  return me?.id ? fetchUserById(me.id) : null;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  // True from the first render until the initial load decides whether to restore a
  // stashed page. The root route reads it so it does not flash /users first.
  const [restoringReturnTo, setRestoringReturnTo] = useState(
    () => peekPendingReturnTo() !== null
  );
  // useNavigate changes identity on every location change in a BrowserRouter, so it
  // is kept in a ref; listing it as an effect dependency would reload the user on
  // every navigation.
  const navigate = useNavigate();
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;
  const location = useLocation();
  const locationRef = useRef(location);
  locationRef.current = location;

  useEffect(() => {
    // A login ends in a full page load on a fixed URL, so this initial load is where
    // the page the user was headed to gets restored. The stash is taken on every load
    // so a stale one never outlives the visit it was made for.
    const pendingReturnTo = takePendingReturnTo();
    const { pathname, search } = locationRef.current;
    const params = new URLSearchParams(search);
    if (
      pendingReturnTo &&
      AUTH_PATHS.includes(pathname) &&
      !params.has('returnTo')
    ) {
      // The API sends a failed login to /login and a newcomer to /signup. Both start
      // another login that needs the page too, and they take it from the URL.
      params.set('returnTo', pendingReturnTo);
      navigateRef.current(`${pathname}?${params}`, { replace: true });
    }
    (async () => {
      let restoredUser = null;
      try {
        restoredUser = await fetchCurrentUser();
      } catch (error) {
        console.error('사용자 정보 로드 실패:', error);
      }
      setUser(restoredUser);
      setLoading(false);
      if (restoredUser && pendingReturnTo) {
        // The flag is cleared by the location effect below instead. The router applies
        // location changes in a transition, so clearing it here would render '/' with
        // the flag off and redirect to /users after the restore.
        navigateRef.current(pendingReturnTo, { replace: true });
      } else {
        setRestoringReturnTo(false);
      }
    })();
  }, []);

  const { pathname } = location;
  useEffect(() => {
    // The stash never holds '/', so leaving it means the restore has landed.
    if (restoringReturnTo && pathname !== '/') setRestoringReturnTo(false);
  }, [restoringReturnTo, pathname]);

  // Leaves the page in every case. Clearing the user here instead would send an editor
  // page to /login, which would sign the same person in again.
  const handleLogout = async () => {
    let next = null;
    try {
      next = await logout();
    } catch (error) {
      console.error('로그아웃 중 오류 발생:', error);
    }
    window.location.assign(next ?? '/');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        restoringReturnTo,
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
