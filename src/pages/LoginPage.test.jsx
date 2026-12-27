import { useAuth } from '@contexts/AuthContext';
import theme from '@styles/theme/theme';
import { fireEvent, render, screen } from '@testing-library/react';
import { startLogin } from '@utils/startLogin';
import React from 'react';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { ThemeProvider } from 'styled-components';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import LoginPage from './LoginPage';

vi.mock('@contexts/AuthContext', () => ({ useAuth: vi.fn() }));
vi.mock('@utils/startLogin', () => ({ startLogin: vi.fn() }));

function Elsewhere() {
  return <div>도착 {useLocation().pathname}</div>;
}

function renderAt(path, auth) {
  useAuth.mockReturnValue({ user: null, loading: false, ...auth });
  return render(
    <HelmetProvider>
      <ThemeProvider theme={theme}>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="*" element={<Elsewhere />} />
          </Routes>
        </MemoryRouter>
      </ThemeProvider>
    </HelmetProvider>
  );
}

beforeEach(() => vi.mocked(startLogin).mockReset());

describe('LoginPage', () => {
  it('starts the login by itself and passes on where to return', () => {
    renderAt('/login?returnTo=%2Fposts%2Fnew');

    expect(startLogin).toHaveBeenCalledExactlyOnceWith('/posts/new');
  });

  it('does not pass on an address outside the app', () => {
    renderAt('/login?returnTo=https%3A%2F%2Fevil.example');

    expect(startLogin).toHaveBeenCalledExactlyOnceWith('/');
  });

  it('waits until it knows whether somebody is signed in', () => {
    renderAt('/login', { loading: true });

    expect(startLogin).not.toHaveBeenCalled();
  });

  it('goes straight to the page when somebody is already signed in', () => {
    renderAt('/login?returnTo=%2Fposts%2Fnew', { user: { id: 1 } });

    expect(screen.getByText('도착 /posts/new')).toBeInTheDocument();
    expect(startLogin).not.toHaveBeenCalled();
  });

  it('stops after a failed login and starts the next one only on request', () => {
    renderAt('/login?error=login_failed&returnTo=%2Fposts%2Fnew');

    expect(screen.getByRole('alert')).toHaveTextContent(
      '로그인하지 못했습니다. 잠시 후 다시 시도해 주세요.'
    );
    expect(startLogin).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: '다시 로그인하기' }));

    expect(startLogin).toHaveBeenCalledExactlyOnceWith('/posts/new');
  });
});
