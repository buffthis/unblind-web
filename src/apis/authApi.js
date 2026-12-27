import client from '@apis/client';
import { ENDPOINTS } from '@apis/endpoints';

// The sign-up page shows this text as it is. The API explains in Korean what is wrong with a
// field. Everything else in the response stays hidden: it can be an HTML page from the server
// in front of the API.
function signUpErrorMessage(error) {
  const { status, data } = error.response ?? {};
  if (status === 409) {
    return '이미 쓰고 있는 사용자 이름입니다. 다른 이름을 입력해 주세요.';
  }
  const fieldError =
    status === 400 && (data?.errors?.username ?? data?.errors?.name);
  return fieldError || '가입하지 못했습니다. 잠시 후 다시 시도해 주세요.';
}

export async function signUp({ username, name }) {
  try {
    await client.post(ENDPOINTS.USERS.ROOT, { username, name });
  } catch (error) {
    throw new Error(signUpErrorMessage(error));
  }
}

// Returns the address where the browser signs out of identity as well, or null when the API
// had nobody signed in
export async function logout() {
  const response = await client.delete(ENDPOINTS.SESSIONS);
  return response.data.logoutUrl;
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
