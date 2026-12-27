import ErrorBoundary from '@components/common/ErrorBoundary';
import Loading from '@components/common/Loading';
import ScrollToTop from '@components/common/ScrollToTop';
import SearchProvider from '@components/search/SearchProvider';
import { AuthProvider, useAuth } from '@contexts/AuthContext';
import GlobalStyle from '@styles/GlobalStyle';
import theme from '@styles/theme/theme';
import { QueryClientProvider } from '@tanstack/react-query';
import React, { lazy, Suspense } from 'react';
import { HelmetProvider } from 'react-helmet-async';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from 'styled-components';

import { POST_EDITOR_ENABLED, SERIES_ENABLED } from '@/config';
import { queryClient } from '@/queryClient';

// Every page is its own chunk, so the entry holds only the app shell and a first visit
// downloads just the page it opens. framer-motion stays out of the entry this way: only
// UserPage and the post article import it.
const LoginPage = lazy(() => import('@pages/LoginPage'));
const NotFoundPage = lazy(() => import('@pages/NotFoundPage'));
const PostListPage = lazy(() => import('@pages/PostListPage'));
const UserListPage = lazy(() => import('@pages/UserListPage'));
const UserPage = lazy(() => import('@pages/UserPage'));
const PostPage = lazy(() => import('@pages/PostPage'));
const PostEditorPage = lazy(() => import('@pages/PostEditorPage'));
const WipDemoPage = lazy(() => import('@pages/WipDemoPage'));
const SeriesPage = lazy(() => import('@pages/SeriesPage'));
const SeriesEditorPage = lazy(() => import('@pages/SeriesEditorPage'));
const SignupPage = lazy(() => import('@pages/SignupPage'));
const SeriesPreviewPage = import.meta.env.DEV
  ? lazy(() => import('@pages/SeriesPreviewPage'))
  : null;

// A login always lands on '/'. While a stashed page is being restored, hold
// here instead of redirecting, or /users would flash before the restore.
function RootRedirect() {
  const { restoringReturnTo } = useAuth();
  if (restoringReturnTo) return <Loading />;
  return <Navigate to="/users" replace />;
}

function App() {
  return (
    <HelmetProvider>
      <ThemeProvider theme={theme}>
        <GlobalStyle />
        <ErrorBoundary>
          <QueryClientProvider client={queryClient}>
            <BrowserRouter>
              <AuthProvider>
                <SearchProvider>
                  <ScrollToTop />
                  <Suspense fallback={<Loading />}>
                    <Routes>
                      <Route path="/" element={<RootRedirect />} />
                      <Route path="/login" element={<LoginPage />} />
                      <Route path="/signup" element={<SignupPage />} />
                      <Route path="/users" element={<UserListPage />} />
                      <Route path="/posts" element={<PostListPage />} />
                      {SERIES_ENABLED && (
                        <Route
                          path="/series/:seriesId"
                          element={<SeriesPage />}
                        />
                      )}
                      {SERIES_ENABLED && POST_EDITOR_ENABLED && (
                        <Route
                          path="/series/new"
                          element={<SeriesEditorPage />}
                        />
                      )}
                      {SERIES_ENABLED && POST_EDITOR_ENABLED && (
                        <Route
                          path="/series/:seriesId/edit"
                          element={<SeriesEditorPage />}
                        />
                      )}
                      {SeriesPreviewPage && (
                        <Route
                          path="/__preview/series"
                          element={<SeriesPreviewPage />}
                        />
                      )}
                      {POST_EDITOR_ENABLED && (
                        <Route path="/posts/new" element={<PostEditorPage />} />
                      )}
                      {POST_EDITOR_ENABLED && (
                        <Route
                          path="/posts/:postId/edit"
                          element={<PostEditorPage />}
                        />
                      )}
                      {import.meta.env.DEV && (
                        <Route path="/wip-demo" element={<WipDemoPage />} />
                      )}
                      <Route path="/posts/:postId" element={<PostPage />} />
                      <Route path="/:username" element={<UserPage />} />
                      <Route path="*" element={<NotFoundPage />} />
                    </Routes>
                  </Suspense>
                </SearchProvider>
              </AuthProvider>
            </BrowserRouter>
          </QueryClientProvider>
        </ErrorBoundary>
      </ThemeProvider>
    </HelmetProvider>
  );
}

export default App;
