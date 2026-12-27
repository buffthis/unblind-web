import { signUp } from '@apis/authApi';
import { useAuth } from '@contexts/AuthContext';
import theme from '@styles/theme/theme';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { startLogin } from '@utils/startLogin';
import React from 'react';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from 'styled-components';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import SignupPage from './SignupPage';

vi.mock('@apis/authApi', () => ({ signUp: vi.fn() }));
vi.mock('@contexts/AuthContext', () => ({ useAuth: vi.fn() }));
vi.mock('@utils/startLogin', () => ({ startLogin: vi.fn() }));

function renderAt(path, auth) {
  useAuth.mockReturnValue({ user: null, loading: false, ...auth });
  return render(
    <HelmetProvider>
      <ThemeProvider theme={theme}>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/" element={<div>첫 화면</div>} />
          </Routes>
        </MemoryRouter>
      </ThemeProvider>
    </HelmetProvider>
  );
}

function submit(username, name) {
  fireEvent.change(screen.getByLabelText('사용자 이름'), {
    target: { value: username },
  });
  fireEvent.change(screen.getByLabelText('이름'), { target: { value: name } });
  fireEvent.click(screen.getByRole('button', { name: '시작하기' }));
}

beforeEach(() => vi.resetAllMocks());

describe('SignupPage', () => {
  it('creates the account, then logs in and opens the new profile', async () => {
    renderAt('/signup');

    submit('new-comer', '새 사람');

    await waitFor(() =>
      expect(startLogin).toHaveBeenCalledExactlyOnceWith('/new-comer')
    );
    expect(signUp).toHaveBeenCalledExactlyOnceWith({
      username: 'new-comer',
      name: '새 사람',
    });
    // The page is on its way out, so a second press must not send the form again
    expect(screen.getByRole('button', { name: '시작하기' })).toBeDisabled();
  });

  it('returns to the page the login was started from', async () => {
    renderAt('/signup?returnTo=%2Fposts%2Fnew');

    submit('new-comer', '새 사람');

    await waitFor(() =>
      expect(startLogin).toHaveBeenCalledExactlyOnceWith('/posts/new')
    );
  });

  it('shows why the account was not created and lets the person try again', async () => {
    vi.mocked(signUp).mockRejectedValueOnce(
      new Error('이미 쓰고 있는 사용자 이름입니다. 다른 이름을 입력해 주세요.')
    );
    renderAt('/signup');

    submit('taken', '새 사람');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      '이미 쓰고 있는 사용자 이름입니다. 다른 이름을 입력해 주세요.'
    );
    expect(startLogin).not.toHaveBeenCalled();

    submit('not-taken', '새 사람');

    await waitFor(() => expect(startLogin).toHaveBeenCalledWith('/not-taken'));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('lets somebody who used the wrong account log out', () => {
    const logout = vi.fn();
    renderAt('/signup', { logout });

    fireEvent.click(screen.getByRole('button', { name: '로그아웃' }));

    expect(logout).toHaveBeenCalledOnce();
    expect(signUp).not.toHaveBeenCalled();
  });

  it('has nothing to ask somebody who is signed in', () => {
    renderAt('/signup', { user: { id: 1 } });

    expect(screen.getByText('첫 화면')).toBeInTheDocument();
  });
});
