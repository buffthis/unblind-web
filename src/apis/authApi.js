import client from '@apis/client';
import { ENDPOINTS } from '@apis/endpoints';

// The login page shows this text as it is. The response body is not used: it is a JSON
// object, or an HTML page when the server in front of the API answers.
function loginErrorMessage(error) {
  const status = error.response?.status;
  // 400 is a username or password of nothing but spaces
  if (status === 401 || status === 400)
    return '아이디 또는 비밀번호가 올바르지 않습니다.';
  return '로그인하지 못했습니다. 잠시 후 다시 시도해 주세요.';
}

export async function login(username, password) {
  try {
    await client.post(ENDPOINTS.SESSIONS, { username, password });
  } catch (error) {
    throw new Error(loginErrorMessage(error));
  }
}

export async function logout() {
  await client.delete(ENDPOINTS.SESSIONS);
}

// 401/403만 "비로그인" 상태(null)로 취급하고, 네트워크 오류·5xx는 호출자가
// 일시 장애로 구분할 수 있도록 그대로 던진다.
export async function fetchMe() {
  try {
    const response = await client.get(ENDPOINTS.ME);
    return response.data;
  } catch (error) {
    const status = error.response?.status;
    if (status === 401 || status === 403) return null;
    throw error;
  }
}
