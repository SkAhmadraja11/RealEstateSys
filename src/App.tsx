import { MotionConfig } from 'framer-motion';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { AuthProvider } from './context/AuthContext';
import { RouterProvider, useRouter } from './context/RouterContext';
import { ThemeProvider } from './context/ThemeContext';
import { AccountPage } from './pages/AccountPage';
import { AdminPage } from './pages/AdminPage';
import { AgentProfilePage } from './pages/AgentProfilePage';
import { AgentsPage } from './pages/AgentsPage';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { HomePage } from './pages/HomePage';
import { NewPropertyPage } from './pages/NewPropertyPage';
import { PropertyDetailPage } from './pages/PropertyDetailPage';
import { SearchPage } from './pages/SearchPage';

function AppRoutes() {
  const { pathname, navigate } = useRouter();

  if (pathname === '/') return <HomePage />;
  if (pathname === '/search') return <SearchPage />;
  if (pathname.startsWith('/property/')) {
    const slug = decodeURIComponent(pathname.replace('/property/', '').split('/')[0] || '');
    return <PropertyDetailPage slug={slug} />;
  }
  if (pathname === '/agents') return <AgentsPage />;
  if (pathname.startsWith('/agent/')) {
    const id = decodeURIComponent(pathname.replace('/agent/', '').split('/')[0] || '');
    return <AgentProfilePage id={id} />;
  }
  if (pathname === '/auth/login') return <AuthPage mode="login" />;
  if (pathname === '/auth/register') return <AuthPage mode="register" />;
  if (pathname === '/auth/forgot') return <AuthPage mode="forgot" />;
  if (pathname === '/account') return <AccountPage />;
  if (pathname === '/dashboard') return <DashboardPage />;
  if (pathname === '/dashboard/properties/new') return <NewPropertyPage />;
  if (pathname === '/admin') return <AdminPage />;

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-24 text-center">
      <p className="text-xs font-medium text-[#6E6A60] dark:text-[#A39D91]">404</p>
      <h1 className="mt-2 font-display text-4xl font-semibold text-[#0E1116] dark:text-[#F7F5F1]">
        Page not found
      </h1>
      <p className="mt-3 text-sm text-[#6E6A60] dark:text-[#A39D91]">
        The route you opened does not exist in PeacEstate.
      </p>
      <button
        type="button"
        onClick={() => navigate('/')}
        className="mt-6 rounded-full bg-[#C4622D] px-6 py-2.5 text-sm font-medium text-[#F7F5F1]"
      >
        Return home
      </button>
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <AuthProvider>
          <RouterProvider>
            <div className="flex min-h-screen flex-col bg-[#F7F5F1] text-[#0E1116] dark:bg-[#0E1116] dark:text-[#F7F5F1]">
              <Header />
              <main className="flex-1">
                <AppRoutes />
              </main>
              <Footer />
            </div>
          </RouterProvider>
        </AuthProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}
