import { act, render, screen, waitFor } from '@testing-library/react';
import { stashPendingReturnTo } from '@utils/returnTo';
import React from 'react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthProvider, useAuth } from './AuthContext';

vi.mock('@apis/authApi', () => ({
  fetchMe: vi.fn(),
  logout: vi.fn(),
}));
vi.mock('@apis/userApi', () => ({ fetchUserById: vi.fn() }));

const { fetchMe, logout } = await import('@apis/authApi');
const { fetchUserById } = await import('@apis/userApi');

function AddressProbe() {
  const { pathname, search } = useLocation();
  return <div>{pathname + search}</div>;
}

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <Routes>
          <Route path="/users" element={<div>목록</div>} />
          <Route path="/posts/:postId/edit" element={<div>편집기</div>} />
          <Route path="/login" element={<AddressProbe />} />
          <Route path="/signup" element={<AddressProbe />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('AuthProvider의 로그인 후 복귀', () => {
  beforeEach(() => {
    vi.mocked(fetchMe).mockReset();
    vi.mocked(fetchUserById).mockReset();
  });

  afterEach(() => {
    window.sessionStorage.clear();
  });

  it('로그인 상태로 돌아오면 저장된 경로로 이동한다', async () => {
    vi.mocked(fetchMe).mockResolvedValue({ id: 1 });
    vi.mocked(fetchUserById).mockResolvedValue({ id: 1 });
    stashPendingReturnTo('/posts/1/edit');

    renderAt('/users');

    expect(await screen.findByText('편집기')).toBeInTheDocument();
    expect(window.sessionStorage.length).toBe(0);
  });

  it('비로그인 상태면 이동하지 않고 저장값만 지운다', async () => {
    vi.mocked(fetchMe).mockResolvedValue(null);
    stashPendingReturnTo('/posts/1/edit');

    renderAt('/users');

    await waitFor(() => expect(fetchMe).toHaveBeenCalled());
    expect(screen.getByText('목록')).toBeInTheDocument();
    expect(window.sessionStorage.length).toBe(0);
  });

  it.each([
    [
      '로그인에 실패해 로그인 페이지로',
      '/login?error=login_failed',
      '/login?error=login_failed&returnTo=%2Fposts%2F1%2Fedit%3Ftab%3Da',
    ],
    [
      '계정이 없어 가입 페이지로',
      '/signup',
      '/signup?returnTo=%2Fposts%2F1%2Fedit%3Ftab%3Da',
    ],
  ])(
    '%s 돌아오면 저장된 경로를 주소에 남긴다',
    async (_, landedAt, expected) => {
      vi.mocked(fetchMe).mockResolvedValue(null);
      stashPendingReturnTo('/posts/1/edit?tab=a');

      renderAt(landedAt);

      expect(await screen.findByText(expected)).toBeInTheDocument();
      expect(window.sessionStorage.length).toBe(0);
    }
  );

  it('로그인 페이지 주소에 returnTo가 이미 있으면 저장된 경로로 바꾸지 않는다', async () => {
    vi.mocked(fetchMe).mockResolvedValue(null);
    stashPendingReturnTo('/posts/1/edit');

    renderAt('/login?returnTo=%2Fusers');

    await waitFor(() => expect(fetchMe).toHaveBeenCalled());
    expect(screen.getByText('/login?returnTo=%2Fusers')).toBeInTheDocument();
  });

  it('복원 여부가 정해질 때까지 restoringReturnTo가 true다', async () => {
    vi.mocked(fetchMe).mockResolvedValue({ id: 1 });
    vi.mocked(fetchUserById).mockResolvedValue({ id: 1 });
    stashPendingReturnTo('/posts/1/edit');
    const seen = [];
    function Probe() {
      seen.push(useAuth().restoringReturnTo);
      return null;
    }

    render(
      <MemoryRouter initialEntries={['/']}>
        <AuthProvider>
          <Probe />
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => expect(seen.at(-1)).toBe(false));
    expect(seen[0]).toBe(true);
  });

  it('저장된 경로가 없으면 처음부터 restoringReturnTo가 false다', async () => {
    vi.mocked(fetchMe).mockResolvedValue(null);
    const seen = [];
    function Probe() {
      seen.push(useAuth().restoringReturnTo);
      return null;
    }

    render(
      <MemoryRouter initialEntries={['/']}>
        <AuthProvider>
          <Probe />
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => expect(fetchMe).toHaveBeenCalled());
    expect(seen.every((v) => v === false)).toBe(true);
  });
});

describe('AuthProvider의 로그아웃', () => {
  const assign = vi.fn();

  beforeEach(() => {
    assign.mockReset();
    vi.stubGlobal('location', { ...window.location, assign });
    vi.mocked(fetchMe).mockResolvedValue({ id: 1 });
    vi.mocked(fetchUserById).mockResolvedValue({ id: 1 });
  });

  afterEach(() => vi.unstubAllGlobals());

  // Signs in, logs out and returns who the app then thinks is signed in
  async function logOut() {
    let auth;
    function Probe() {
      auth = useAuth();
      return null;
    }
    render(
      <MemoryRouter>
        <AuthProvider>
          <Probe />
        </AuthProvider>
      </MemoryRouter>
    );
    await waitFor(() => expect(auth.user).not.toBeNull());
    await act(() => auth.logout());
    return auth.user;
  }

  it('identity에서도 로그아웃하도록 API가 알려 준 주소로 떠난다', async () => {
    vi.mocked(logout).mockResolvedValue('https://identity.example.com/logout');

    // 편집 화면이 비로그인 상태로 바뀌면 /login으로 가서 곧바로 다시 로그인된다
    expect(await logOut()).not.toBeNull();
    expect(assign).toHaveBeenCalledExactlyOnceWith(
      'https://identity.example.com/logout'
    );
  });

  it.each([
    ['이미 세션이 끝났으면', () => Promise.resolve(null)],
    ['로그아웃 요청이 실패하면', () => Promise.reject(new Error('Network'))],
  ])('%s 첫 화면을 새로 열어 실제 상태를 보여 준다', async (_, answer) => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(logout).mockImplementation(answer);

    await logOut();

    expect(assign).toHaveBeenCalledExactlyOnceWith('/');
  });
});
