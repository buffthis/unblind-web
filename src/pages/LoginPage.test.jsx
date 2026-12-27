import { useAuth } from '@contexts/AuthContext';
import theme from '@styles/theme/theme';
import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from 'styled-components';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import LoginPage from './LoginPage';

vi.mock('@contexts/AuthContext', () => ({ useAuth: vi.fn() }));

const login = vi.fn();

function renderAt(path) {
  return render(
    <HelmetProvider>
      <ThemeProvider theme={theme}>
        <MemoryRouter initialEntries={[path]}>
          <LoginPage />
        </MemoryRouter>
      </ThemeProvider>
    </HelmetProvider>
  );
}

beforeEach(() => {
  login.mockReset();
  useAuth.mockReturnValue({ user: null, loading: false, login });
});

describe('LoginPage', () => {
  it('says that the Google login failed when the API sends the browser back with the error', () => {
    renderAt('/login?error=google_login_failed');
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Google로 로그인하지 못했습니다. 잠시 후 다시 시도해 주세요.'
    );
  });

  it('shows no error after a cancelled Google login or for an unknown code', () => {
    const { unmount } = renderAt('/login');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    unmount();

    renderAt('/login?error=something_else');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('replaces the Google error with the answer to the password login', async () => {
    login.mockRejectedValue(
      new Error('아이디 또는 비밀번호가 올바르지 않습니다.')
    );
    renderAt('/login?error=google_login_failed');

    fireEvent.change(screen.getByLabelText('Username'), {
      target: { value: 'someone' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'wrong' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Login' }));

    expect(
      await screen.findByText('아이디 또는 비밀번호가 올바르지 않습니다.')
    ).toBeInTheDocument();
    expect(screen.getAllByRole('alert')).toHaveLength(1);
  });
});
