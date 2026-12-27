import { clearPendingReturnTo, stashPendingReturnTo } from '@utils/returnTo';

// Leaves the app. The API passes the browser on to identity, the login service of BUFFTHIS,
// and brings it back afterwards. Replacing this page keeps the back button from starting the
// login again.
export function startLogin(returnTo) {
  // A stash left by an abandoned login must not override this returnTo
  clearPendingReturnTo();
  stashPendingReturnTo(returnTo);
  window.location.replace(
    `${import.meta.env.VITE_API_BASE_URL}/oauth2/authorization/buffthis`
  );
}
