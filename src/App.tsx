import { FilmRoom } from "@/features/film/FilmRoom";
import { CompareReads } from '@/features/film/compare/CompareReads';
import { useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { LoginPage } from '@/components/LoginPage';
import { HomePage } from '@/components/HomePage';
import { LessonPage } from '@/features/lesson/LessonPage';
import { ComparePage } from '@/features/compare/ComparePage';
import { ReleaseDrill } from '@/features/film/release/ReleaseDrill';
import { GeometryLabPage } from '@/features/geometry-lab/GeometryLabPage';
import { PrimerPage } from '@/components/PrimerPage';
import { GlossaryPage } from '@/components/GlossaryPage';
import { MeshDrill } from '@/features/film/mesh/MeshDrill';
import { MatchupPage } from '@/features/matchup/MatchupPage';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { useAuthStore } from '@/stores/authStore';
import { useUserStore } from '@/stores/userStore';
import { getUser } from '@/api/auth';

function AppInit() {
  const setUser = useAuthStore((s) => s.setUser);
  const setLoading = useAuthStore((s) => s.setLoading);
  const syncFromServer = useUserStore((s) => s.syncFromServer);

  useEffect(() => {
    // Try to restore authenticated session
    getUser()
      .then((user) => {
        setUser(user);
        syncFromServer();
      })
      .catch(() => {
        setUser(null);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [setUser, setLoading, syncFromServer]);

  return null;
}

export function App() {
  return (
    <BrowserRouter>
      <ErrorBoundary>
        <AppInit />
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<Layout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/lesson/:slug" element={<LessonPage />} />
            <Route path="/film-room" element={<FilmRoom />} />
            <Route path="/film-room/compare-reads" element={<CompareReads />} />
            <Route path="/compare" element={<ComparePage />} />
            <Route path="/film-room/release" element={<ReleaseDrill />} />
            <Route path="/geometry-lab" element={<GeometryLabPage />} />
            <Route path="/primer" element={<PrimerPage />} />
            <Route path="/glossary" element={<GlossaryPage />} />
            <Route path="/film-room/mesh" element={<MeshDrill />} />
            <Route path="/matchup" element={<MatchupPage />} />
          </Route>
        </Routes>
      </ErrorBoundary>
    </BrowserRouter>
  );
}
