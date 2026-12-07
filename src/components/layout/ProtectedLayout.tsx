import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '~/components/auth/AuthProvider';
import { Header } from './Header';
import { MobileNav } from './MobileNav';
import { Sidebar } from './Sidebar';

export function ProtectedLayout() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-cream-50 flex items-center justify-center">
        <p className="text-gray-400">იტვირთება...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <>
      <div className="flex min-h-screen bg-cream-50">
        <Sidebar />
        <div className="flex-1 min-w-0 flex flex-col min-h-screen">
          <Header />
          <main className="flex-1 p-4 md:p-6 pb-20 md:pb-6">
            <Outlet />
          </main>
        </div>
      </div>
      <MobileNav />
    </>
  );
}
