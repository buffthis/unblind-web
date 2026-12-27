import client from '@apis/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { logout, signUp } from './authApi';

vi.mock('@apis/client', () => ({
  default: { get: vi.fn(), post: vi.fn(), delete: vi.fn() },
}));

function httpError(status, data) {
  return Object.assign(new Error(`HTTP ${status}`), {
    response: { status, data },
  });
}

function problem(status, title, rest) {
  return { type: 'about:blank', title, status, instance: '/users', ...rest };
}

const newcomer = { username: 'new-comer', name: '새 사람' };

beforeEach(() => vi.resetAllMocks());

describe('signUp', () => {
  it('성공하면 오류 없이 끝난다', async () => {
    client.post.mockResolvedValue({ data: { id: 1 } });

    await expect(signUp(newcomer)).resolves.toBeUndefined();
    expect(client.post).toHaveBeenCalledWith('/users', newcomer);
  });

  it.each([
    [
      '이미 있는 이름',
      httpError(
        409,
        problem(409, 'Conflict', { detail: 'Data integrity violation' })
      ),
      '이미 쓰고 있는 사용자 이름입니다. 다른 이름을 입력해 주세요.',
    ],
    [
      '쓸 수 없는 사용자 이름',
      httpError(
        400,
        problem(400, 'Bad Request', {
          errors: { username: '사용할 수 없는 사용자 이름입니다' },
        })
      ),
      '사용할 수 없는 사용자 이름입니다',
    ],
    [
      '너무 긴 이름',
      httpError(
        400,
        problem(400, 'Bad Request', {
          errors: { name: '이름은 50자까지 입력할 수 있습니다' },
        })
      ),
      '이름은 50자까지 입력할 수 있습니다',
    ],
  ])('입력을 고쳐야 하면 이유를 알린다: %s', async (_, error, message) => {
    client.post.mockRejectedValue(error);

    await expect(signUp(newcomer)).rejects.toMatchObject({ message });
  });

  it.each([
    ['JSON 오류', httpError(500, problem(500, 'Internal Server Error'))],
    ['HTML 오류 페이지', httpError(400, '<html>400 Bad Request</html>')],
    ['응답 없음', new Error('Network Error')],
  ])('그 밖의 실패에는 받은 내용을 보여주지 않는다: %s', async (_, error) => {
    client.post.mockRejectedValue(error);

    await expect(signUp(newcomer)).rejects.toMatchObject({
      message: '가입하지 못했습니다. 잠시 후 다시 시도해 주세요.',
    });
  });
});

describe('logout', () => {
  it.each([['https://identity.example.com/connect/logout?a=b'], [null]])(
    'identity에서 로그아웃할 주소를 그대로 돌려준다: %s',
    async (logoutUrl) => {
      client.delete.mockResolvedValue({ data: { logoutUrl } });

      await expect(logout()).resolves.toBe(logoutUrl);
      expect(client.delete).toHaveBeenCalledWith('/sessions');
    }
  );
});
