import client from '@apis/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { login } from './authApi';

vi.mock('@apis/client', () => ({
  default: { get: vi.fn(), post: vi.fn(), delete: vi.fn() },
}));

function httpError(status, data) {
  return Object.assign(new Error(`HTTP ${status}`), {
    response: { status, data },
  });
}

function problem(status, title, detail) {
  return { type: 'about:blank', title, status, detail, instance: '/sessions' };
}

beforeEach(() => vi.resetAllMocks());

describe('login', () => {
  it('성공하면 오류 없이 끝난다', async () => {
    client.post.mockResolvedValue({ data: '' });

    await expect(login('tester', 'right')).resolves.toBeUndefined();
    expect(client.post).toHaveBeenCalledWith('/sessions', {
      username: 'tester',
      password: 'right',
    });
  });

  it.each([
    [
      '틀린 비밀번호',
      httpError(
        401,
        problem(401, 'Unauthorized', 'Invalid username or password')
      ),
    ],
    [
      '공백뿐인 아이디',
      httpError(400, {
        ...problem(400, 'Bad Request', 'Request body validation failed'),
        errors: { username: 'must not be blank' },
      }),
    ],
  ])('입력이 잘못되면 그 사실을 문장으로 알린다: %s', async (_, error) => {
    client.post.mockRejectedValue(error);

    await expect(login('tester', 'wrong')).rejects.toMatchObject({
      message: '아이디 또는 비밀번호가 올바르지 않습니다.',
    });
  });

  it.each([
    ['JSON 오류', httpError(500, problem(500, 'Internal Server Error'))],
    ['HTML 오류 페이지', httpError(502, '<html>502 Bad Gateway</html>')],
    ['응답 없음', new Error('Network Error')],
  ])('그 밖의 실패에는 받은 내용을 보여주지 않는다: %s', async (_, error) => {
    client.post.mockRejectedValue(error);

    await expect(login('tester', 'right')).rejects.toMatchObject({
      message: '로그인하지 못했습니다. 잠시 후 다시 시도해 주세요.',
    });
  });
});
