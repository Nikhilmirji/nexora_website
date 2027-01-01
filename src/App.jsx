import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { ContentProvider } from './lib/content';
import SiteLayout from './components/SiteLayout';
import Home from './pages/Home';
import { Boot, LoadProblem, PageLoading } from './components/Boot';

// Only downloaded when somebody opens them.
const AdminApp = lazy(() => import('./admin/AdminApp'));
const EventsPage = lazy(() => import('./pages/EventsPage'));
const EventSite = lazy(() => import('./pages/EventSite'));
const GalleryPage = lazy(() => import('./pages/GalleryPage'));
const TeamPage = lazy(() => import('./pages/TeamPage'));
const SponsorsPage = lazy(() => import('./pages/SponsorsPage'));
const BlogPage = lazy(() => import('./pages/BlogPage'));
const PostPage = lazy(() => import('./pages/PostPage'));

const ADMIN = '/nexoraadmin';

function Pages() {
  const { pathname } = useLocation();
  if (/^\/nexora(%20|\+|-|_)?admin(\/|$)/i.test(pathname)) {
    if (!pathname.startsWith(ADMIN)) return <Navigate to={ADMIN} replace />;
    return (
      <Suspense fallback={<Boot />}>
        <AdminApp />
      </Suspense>
    );
  }
  return (
    <ContentProvider fallback={({ failed, retry }) => (failed ? <LoadProblem onRetry={retry} /> : <Boot />)}>
      <SiteLayout>
        <Suspense fallback={<PageLoading />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/events" element={<EventsPage />} />
            <Route path="/gallery" element={<GalleryPage />} />
            <Route path="/gallery/:slug" element={<GalleryPage />} />
            <Route path="/team" element={<TeamPage />} />
            <Route path="/team/:year" element={<TeamPage />} />
            <Route path="/sponsors" element={<SponsorsPage />} />
            <Route path="/blog" element={<BlogPage />} />
            <Route path="/blog/:slug" element={<PostPage />} />
            <Route path="/:slug" element={<EventSite />} />
            <Route path="*" element={<EventSite />} />
          </Routes>
        </Suspense>
      </SiteLayout>
    </ContentProvider>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <Pages />
      </BrowserRouter>
    </MotionConfig>
  );
}
