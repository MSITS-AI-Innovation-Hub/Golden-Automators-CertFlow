import { Route, Routes } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { Dashboard } from './components/pages/Dashboard'
import { RequestForm } from './components/pages/RequestForm'
import { ConfirmationScreen } from './components/pages/ConfirmationScreen'
import { CertDetail } from './components/pages/CertDetail'
import { ITSAdminPanel } from './components/pages/ITSAdminPanel'
import { ActivityLog } from './components/pages/ActivityLog'
import { AdminTenants } from './components/pages/AdminTenants'
import { AdminIntegrations } from './components/pages/AdminIntegrations'
import { AdminReports } from './components/pages/AdminReports'
import { LegalPage } from './components/pages/LegalPage'
import { NotFound } from './components/pages/NotFound'

function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Dashboard />} />
        <Route path="request/new" element={<RequestForm />} />
        <Route
          path="request/confirmation/:trackingId"
          element={<ConfirmationScreen />}
        />
        <Route path="certificates/:id" element={<CertDetail />} />
        <Route path="admin" element={<ITSAdminPanel />} />
        <Route path="admin/tenants" element={<AdminTenants />} />
        <Route path="admin/integrations" element={<AdminIntegrations />} />
        <Route path="admin/reports" element={<AdminReports />} />
        <Route path="activity" element={<ActivityLog />} />
        <Route path="privacy" element={<LegalPage kind="privacy" />} />
        <Route path="terms" element={<LegalPage kind="terms" />} />
        <Route path="security" element={<LegalPage kind="security" />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

export default App
