import React, { useCallback, useEffect, useState } from 'react';
import type {
  BeltRankId,
  PageId,
  PageNavigateOptions,
  PageProps,
} from './types/taekwondo';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { ErrorBoundary } from './components/layout/ErrorBoundary';
import { DojangHub } from './pages/DojangHub';
import { PoomsaeArena } from './pages/PoomsaeArena';
import { KyorugiArena } from './pages/KyorugiArena';
import { CodexPage } from './pages/CodexPage';
import { SimsaPage } from './pages/SimsaPage';

interface RouteState {
  page: PageId;
  initialFormId?: string;
  initialTab?: string;
  initialTechniqueId?: string;
  initialExamId?: string;
  initialDrillId?: string;
  initialBeltId?: BeltRankId;
}

function readInitialRoute(): RouteState {
  if (typeof window === 'undefined') return { page: 'hub' };
  const hash = window.location.hash.replace(/^#\/?/, '').trim();
  if (
    hash === 'hub' ||
    hash === 'poomsae' ||
    hash === 'kyorugi' ||
    hash === 'codex' ||
    hash === 'simsa'
  ) {
    return { page: hash };
  }
  return { page: 'hub' };
}

export function App() {
  const [route, setRoute] = useState<RouteState>(() => readInitialRoute());

  const handleNavigate = useCallback(
    (page: PageId, opts?: PageNavigateOptions) => {
      setRoute({
        page,
        initialFormId: opts?.formId,
        initialTab: opts?.tab,
        initialTechniqueId: opts?.techniqueId,
        initialExamId: opts?.examId,
        initialDrillId: opts?.drillId,
        initialBeltId: opts?.beltId,
      });
      if (typeof window !== 'undefined') {
        if (window.location.hash !== `#${page}`) {
          window.history.replaceState(null, '', `#${page}`);
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    []
  );

  useEffect(() => {
    const onHashChange = () => {
      setRoute(readInitialRoute());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const pageProps: PageProps = {
    onNavigate: handleNavigate,
    initialFormId: route.initialFormId,
    initialTab: route.initialTab,
    initialTechniqueId: route.initialTechniqueId,
    initialExamId: route.initialExamId,
    initialDrillId: route.initialDrillId,
    initialBeltId: route.initialBeltId,
  };

  const renderPage = () => {
    switch (route.page) {
      case 'poomsae':
        return <PoomsaeArena {...pageProps} />;
      case 'kyorugi':
        return <KyorugiArena {...pageProps} />;
      case 'codex':
        return <CodexPage {...pageProps} />;
      case 'simsa':
        return <SimsaPage {...pageProps} />;
      case 'hub':
      default:
        return <DojangHub {...pageProps} />;
    }
  };

  return (
    <div className="min-h-screen dojang-backdrop korean-lattice text-[#F5F2EB] flex flex-col">
      <Navbar activePage={route.page} onNavigate={handleNavigate} />
      <main className="flex-1">
        <ErrorBoundary key={route.page} onReset={() => handleNavigate('hub')}>
          {renderPage()}
        </ErrorBoundary>
      </main>
      <Footer onNavigate={handleNavigate} />
    </div>
  );
}

export default App;
