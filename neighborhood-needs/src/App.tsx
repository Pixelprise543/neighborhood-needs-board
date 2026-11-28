import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './hooks/useAuth'
import { ToastProvider } from './components/common/ToastProvider'
import { RequireAuth, RequireProfile } from './components/layout/AuthGate'
import { AppShell } from './components/layout/AppShell'
import { LoginPage } from './pages/Login'
import { ProfileSetupPage } from './pages/ProfileSetup'
import { HomePage } from './pages/Home'
import { PostNeedPage } from './pages/PostNeed'
import { NeedDetailPage } from './pages/NeedDetailPage'
import { ClaimDetailPage } from './pages/ClaimDetail'
import { NotificationsPage } from './pages/Notifications'

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/welcome" element={<LoginPage />} />
            <Route element={<RequireAuth />}>
              <Route path="/profile-setup" element={<ProfileSetupPage />} />
              <Route element={<RequireProfile />}>
                <Route element={<AppShell />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/post-need" element={<PostNeedPage />} />
                  <Route path="/needs/:id" element={<NeedDetailPage />} />
                  <Route path="/claim/:claimId" element={<ClaimDetailPage />} />
                  <Route path="/notifications" element={<NotificationsPage />} />
                </Route>
              </Route>
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  )
}
