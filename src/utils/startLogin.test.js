import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { stashPendingReturnTo, takePendingReturnTo } from './returnTo';
import { startLogin } from './startLogin';

const replace = vi.fn();

beforeEach(() => {
  replace.mockReset();
  vi.stubEnv('VITE_API_BASE_URL', 'https://api.example.com');
  vi.stubGlobal('location', { origin: 'https://example.com', replace });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  window.sessionStorage.clear();
});

describe('startLogin', () => {
  it('sends the browser to the login of the API and remembers where to return', () => {
    startLogin('/posts/new');

    expect(replace).toHaveBeenCalledExactlyOnceWith(
      'https://api.example.com/oauth2/authorization/buffthis'
    );
    expect(takePendingReturnTo()).toBe('/posts/new');
  });

  it('forgets the page of an earlier login that was never finished', () => {
    stashPendingReturnTo('/posts/new');

    startLogin('/');

    expect(takePendingReturnTo()).toBeNull();
  });
});
