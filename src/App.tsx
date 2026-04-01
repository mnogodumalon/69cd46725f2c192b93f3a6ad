import { HashRouter, Routes, Route } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import { ActionsProvider } from '@/context/ActionsContext';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Layout } from '@/components/Layout';
import DashboardOverview from '@/pages/DashboardOverview';
import AdminPage from '@/pages/AdminPage';
import FirmenstammdatenPage from '@/pages/FirmenstammdatenPage';
import KundenPage from '@/pages/KundenPage';
import PumpenAnlagenPage from '@/pages/PumpenAnlagenPage';
import AuftraegePage from '@/pages/AuftraegePage';
import LeistungenPage from '@/pages/LeistungenPage';
import RechnungenPage from '@/pages/RechnungenPage';
import RechnungspositionenPage from '@/pages/RechnungspositionenPage';

const AuftragErfassenPage = lazy(() => import('@/pages/intents/AuftragErfassenPage'));
const LeistungsabrechnungPage = lazy(() => import('@/pages/intents/LeistungsabrechnungPage'));

export default function App() {
  return (
    <ErrorBoundary>
      <HashRouter>
        <ActionsProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<DashboardOverview />} />
              <Route path="firmenstammdaten" element={<FirmenstammdatenPage />} />
              <Route path="kunden" element={<KundenPage />} />
              <Route path="pumpen-&-anlagen" element={<PumpenAnlagenPage />} />
              <Route path="auftraege" element={<AuftraegePage />} />
              <Route path="leistungen" element={<LeistungenPage />} />
              <Route path="rechnungen" element={<RechnungenPage />} />
              <Route path="rechnungspositionen" element={<RechnungspositionenPage />} />
              <Route path="admin" element={<AdminPage />} />
              <Route path="intents/auftrag-erfassen" element={<Suspense fallback={null}><AuftragErfassenPage /></Suspense>} />
              <Route path="intents/leistungsabrechnung" element={<Suspense fallback={null}><LeistungsabrechnungPage /></Suspense>} />
            </Route>
          </Routes>
        </ActionsProvider>
      </HashRouter>
    </ErrorBoundary>
  );
}
