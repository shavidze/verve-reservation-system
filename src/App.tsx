import { Toaster } from 'react-hot-toast';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '~/components/auth/AuthProvider';
import { ProtectedLayout } from '~/components/layout/ProtectedLayout';
import { InstallPrompt } from '~/components/pwa/InstallPrompt';
import { RequireModule, TenantProvider } from '~/components/tenant/TenantProvider';
import { MODULES } from '~/lib/tenant';
import { AnalyticsPage } from '~/pages/AnalyticsPage';
import { AppointmentDetailPage } from '~/pages/AppointmentDetailPage';
import { AppointmentsListPage } from '~/pages/AppointmentsListPage';
import { AppointmentsPage } from '~/pages/AppointmentsPage';
import { ClientDetailPage } from '~/pages/ClientDetailPage';
import { ClientsPage } from '~/pages/ClientsPage';
import { DiscountsPage } from '~/pages/DiscountsPage';
import { EhrPage } from '~/pages/EhrPage';
import { EpilationRemindersPage } from '~/pages/EpilationRemindersPage';
import { LoginPage } from '~/pages/LoginPage';
import { NewAppointmentPage } from '~/pages/NewAppointmentPage';
import { PaymentsPage } from '~/pages/PaymentsPage';
import { ProductsPage } from '~/pages/ProductsPage';
import { PublicReviewPage } from '~/pages/PublicReviewPage';
import { ReportsPage } from '~/pages/ReportsPage';
import { ReviewsPage } from '~/pages/ReviewsPage';
import { ServicesPage } from '~/pages/ServicesPage';
import { SettingsPage } from '~/pages/SettingsPage';
import { SpecialistsPage } from '~/pages/SpecialistsPage';

export function App() {
  return (
    <BrowserRouter>
      <TenantProvider>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/review/:token" element={<PublicReviewPage />} />
            <Route path="/" element={<ProtectedLayout />}>
              <Route index element={<AppointmentsPage />} />
              <Route path="appointments" element={<AppointmentsPage />} />
              <Route path="appointments/list" element={<AppointmentsListPage />} />
              <Route path="appointments/new" element={<NewAppointmentPage />} />
              <Route path="appointments/:id" element={<AppointmentDetailPage />} />
              <Route path="clients" element={<ClientsPage />} />
              <Route path="clients/:id" element={<ClientDetailPage />} />
              <Route path="services" element={<ServicesPage />} />
              <Route
                path="epilation-reminders"
                element={
                  <RequireModule module={MODULES.recall}>
                    <EpilationRemindersPage />
                  </RequireModule>
                }
              />
              <Route
                path="ehr"
                element={
                  <RequireModule module={MODULES.medicalRecord}>
                    <EhrPage />
                  </RequireModule>
                }
              />
              <Route path="specialists" element={<SpecialistsPage />} />
              <Route
                path="products"
                element={
                  <RequireModule module={MODULES.products}>
                    <ProductsPage />
                  </RequireModule>
                }
              />
              <Route path="payments" element={<PaymentsPage />} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="analytics" element={<AnalyticsPage />} />
              <Route
                path="reviews"
                element={
                  <RequireModule module={MODULES.reviews}>
                    <ReviewsPage />
                  </RequireModule>
                }
              />
              <Route path="settings" element={<SettingsPage />} />
              <Route
                path="discounts"
                element={
                  <RequireModule module={MODULES.discounts}>
                    <DiscountsPage />
                  </RequireModule>
                }
              />
            </Route>
          </Routes>
          <InstallPrompt />
          <Toaster
            position="top-right"
            toastOptions={{
              className: 'text-sm',
              duration: 3000,
            }}
          />
        </AuthProvider>
      </TenantProvider>
    </BrowserRouter>
  );
}
