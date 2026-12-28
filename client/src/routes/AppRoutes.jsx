import { useEffect, useState } from 'react';
import LoginRoute from './LoginRoute.jsx';
import RegisterRoute from './RegisterRoute.jsx';
import ForgotPasswordRoute from './ForgotPasswordRoute.jsx';
import ResetPasswordRoute from './ResetPasswordRoute.jsx';
import FactoryLoginRoute from './FactoryLoginRoute.jsx';
import FactoryRegisterRoute from './FactoryRegisterRoute.jsx';
import FactoryForgotPasswordRoute from './FactoryForgotPasswordRoute.jsx';
import FactoryResetPasswordRoute from './FactoryResetPasswordRoute.jsx';
import SellerLoginRoute from './SellerLoginRoute.jsx';
import SellerRegisterRoute from './SellerRegisterRoute.jsx';
import SellerForgotPasswordRoute from './SellerForgotPasswordRoute.jsx';
import BuyerLoginRoute from './BuyerLoginRoute.jsx';
import BuyerDashboardRoute from './buyer/BuyerDashboardRoute.jsx';
import BuyerScanRoute from './buyer/BuyerScanRoute.jsx';
import BuyerNearbyRoute from './buyer/BuyerNearbyRoute.jsx';
import BuyerSettingsRoute from './buyer/BuyerSettingsRoute.jsx';
import BuyerProfileRoute from './buyer/BuyerProfileRoute.jsx';
import BuyerNotificationsRoute from './buyer/BuyerNotificationsRoute.jsx';
import BuyerHelpRoute from './buyer/BuyerHelpRoute.jsx';
import BuyerAboutRoute from './buyer/BuyerAboutRoute.jsx';
import BuyerSecurityRoute from './buyer/BuyerSecurityRoute.jsx';
import BuyerAssistantRoute from './buyer/BuyerAssistantRoute.jsx';
import FactoryDashboardPage from '../pages/factory/FactoryDashboardPage.jsx';
import FactoryMapPage from '../pages/factory/FactoryMapPage.jsx';
import FactoryQrPage from '../pages/factory/FactoryQrPage.jsx';
import FactorySchedulePage from '../pages/factory/FactorySchedulePage.jsx';
import FactoryHistoryPage from '../pages/factory/FactoryHistoryPage.jsx';
import SellerDashboardPage from '../pages/seller/SellerDashboardPage.jsx';
import SellerReceivePage from '../pages/seller/SellerReceivePage.jsx';
import SellerOrderPage from '../pages/seller/SellerOrderPage.jsx';
import SellerProfilePage from '../pages/seller/SellerProfilePage.jsx';
import OnboardingPage from '../pages/OnboardingPage.jsx';
import PublicQrPage from '../pages/PublicQrPage.jsx';
import { get, post } from '../api.js';

export const appRoutes = {
  login: '/login',
  factoryLogin: '/login/factory',
  factoryRegister: '/register/factory',
  factoryForgotPassword: '/forgot-password/factory',
  factoryResetPassword: '/reset-password/factory',
  sellerLogin: '/login/seller',
  sellerRegister: '/seller/register',
  sellerForgotPassword: '/seller/forgot-password',
  buyerLogin: '/login/buyer',
  buyerRegister: '/register/buyer',
  register: '/register',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
  factoryDashboard: '/factory',
  factoryMap: '/factory/map',
  factoryBatches: '/factory/batches',
  factorySchedule: '/factory/schedule',
  factoryHistory: '/factory/history',
  sellerDashboard: '/seller',
  sellerReceive: '/seller/receive',
  sellerOrder: '/seller/order',
  sellerProfile: '/seller/profile',
  buyerDashboard: '/buyer',
  buyerScan: '/buyer/scan',
  buyerNearby: '/buyer/nearby',
  buyerSettings: '/buyer/settings',
  buyerProfile: '/buyer/profile',
  buyerNotifications: '/buyer/notifications',
  buyerHelp: '/buyer/help',
  buyerAbout: '/buyer/about',
  buyerSecurity: '/buyer/security',
  buyerAssistant: '/buyer/assistant',
};
const roleLoginRoutes = [appRoutes.factoryLogin, appRoutes.sellerLogin, appRoutes.buyerLogin];
const publicRoutes = [appRoutes.login, ...roleLoginRoutes, appRoutes.register, appRoutes.buyerRegister, appRoutes.forgotPassword, appRoutes.resetPassword, appRoutes.factoryRegister, appRoutes.factoryForgotPassword, appRoutes.factoryResetPassword, appRoutes.sellerRegister, appRoutes.sellerForgotPassword];
const roleForUser = (role) => role === 'TOKO' ? 'seller' : role === 'PEMBELI' ? 'buyer' : 'factory';

export default function AppRoutes() {
  const [path, setPath] = useState(() => window.location.pathname === '/' ? appRoutes.login : window.location.pathname);
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const authenticated = Boolean(user);
  const userRole = user ? roleForUser(user.role) : 'factory';
  const [showOnboarding, setShowOnboarding] = useState(() => {
    try {
      return !window.localStorage.getItem('jalurstok-onboarding-complete');
    } catch {
      return false;
    }
  });

  function navigate(destination, { replace = false } = {}) {
    if (replace) window.history.replaceState({}, '', destination);
    else if (window.location.pathname !== destination) window.history.pushState({}, '', destination);
    setPath(destination);
  }

  useEffect(() => {
    let active = true;
    get('/auth/me').then(({ user: restored }) => {
      if (active) setUser(restored);
    }).catch(() => {
      if (active) setUser(null);
    }).finally(() => {
      if (active) setAuthLoading(false);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const syncPath = () => setPath(window.location.pathname === '/' ? appRoutes.login : window.location.pathname);
    window.addEventListener('popstate', syncPath);
    if (window.location.pathname === '/') navigate(appRoutes.login, { replace: true });
    return () => window.removeEventListener('popstate', syncPath);
  }, []);

  useEffect(() => {
  if (!authLoading && !authenticated && !publicRoutes.includes(path) && !path.startsWith('/qr/')) navigate(appRoutes.login, { replace: true });
    else if (authenticated && (path === appRoutes.login || roleLoginRoutes.includes(path))) navigate(userRole === 'seller' ? appRoutes.sellerDashboard : userRole === 'buyer' ? appRoutes.buyerDashboard : appRoutes.factoryDashboard, { replace: true });
    else if (authenticated && !Object.values(appRoutes).includes(path) && !path.startsWith('/qr/')) navigate(userRole === 'seller' ? appRoutes.sellerDashboard : userRole === 'buyer' ? appRoutes.buyerDashboard : appRoutes.factoryDashboard, { replace: true });
    else if (authenticated && userRole === 'factory' && path.startsWith('/seller')) navigate(appRoutes.factoryDashboard, { replace: true });
    else if (authenticated && userRole === 'factory' && path.startsWith('/buyer')) navigate(appRoutes.factoryDashboard, { replace: true });
    else if (authenticated && userRole === 'seller' && path.startsWith('/factory')) navigate(appRoutes.sellerDashboard, { replace: true });
    else if (authenticated && userRole === 'seller' && path.startsWith('/buyer')) navigate(appRoutes.sellerDashboard, { replace: true });
    else if (authenticated && userRole === 'buyer' && (path.startsWith('/factory') || path.startsWith('/seller'))) navigate(appRoutes.buyerDashboard, { replace: true });
  }, [authenticated, authLoading, path, userRole]);

  async function login(credentials) {
    const response = await post('/auth/login', credentials);
    setUser(response.user);
    const role = roleForUser(response.user.role);
    navigate(role === 'seller' ? appRoutes.sellerDashboard : role === 'buyer' ? appRoutes.buyerDashboard : appRoutes.factoryDashboard, { replace: true });
  }

  function registrationComplete(registeredUser) {
    setUser(registeredUser);
    const role = roleForUser(registeredUser.role);
    navigate(role === 'seller' ? appRoutes.sellerDashboard : role === 'buyer' ? appRoutes.buyerDashboard : appRoutes.factoryDashboard, { replace: true });
  }

  async function logout() {
    try { await post('/auth/logout', {}); } catch { /* Clear the local view even if the network is down. */ }
    setUser(null);
    navigate(appRoutes.login, { replace: true });
  }

  function finishOnboarding(destination) {
    try {
      window.localStorage.setItem('jalurstok-onboarding-complete', 'true');
    } catch {
      // Keep the flow usable if browser storage is unavailable.
    }
    setShowOnboarding(false);
    navigate(destination, { replace: true });
  }

  if (authLoading) return <main className="app-loading" aria-live="polite">Memeriksa sesi akun…</main>;
  if (showOnboarding && !authenticated && !path.startsWith('/qr/')) return <OnboardingPage onSkip={() => finishOnboarding(appRoutes.login)} onChooseRole={(role) => finishOnboarding(role === 'seller' ? appRoutes.sellerLogin : role === 'buyer' ? appRoutes.buyerLogin : appRoutes.factoryLogin)} />;

  if (path.startsWith('/qr/')) return <PublicQrPage token={decodeURIComponent(path.slice('/qr/'.length))}/>;

  if (path === appRoutes.buyerDashboard) return <BuyerDashboardRoute onNavigate={navigate} user={user} onLogout={logout} />;
  if (path === appRoutes.buyerScan) return <BuyerScanRoute onNavigate={navigate} user={user} />;
  if (path === appRoutes.buyerNearby) return <BuyerNearbyRoute onNavigate={navigate} user={user} />;
  if (path === appRoutes.buyerSettings) return <BuyerSettingsRoute onNavigate={navigate} user={user} onLogout={logout} />;
  if (path === appRoutes.buyerProfile) return <BuyerProfileRoute onNavigate={navigate} user={user} onUserUpdate={setUser} />;
  if (path === appRoutes.buyerNotifications) return <BuyerNotificationsRoute onNavigate={navigate} user={user} onUserUpdate={setUser} />;
  if (path === appRoutes.buyerHelp) return <BuyerHelpRoute onNavigate={navigate} />;
  if (path === appRoutes.buyerAbout) return <BuyerAboutRoute onNavigate={navigate} />;
  if (path === appRoutes.buyerSecurity) return <BuyerSecurityRoute onNavigate={navigate} />;
  if (path === appRoutes.buyerAssistant) return <BuyerAssistantRoute onNavigate={navigate} />;

  if (path === appRoutes.factoryLogin) return <FactoryLoginRoute onNavigate={navigate} onLogin={login} />;
  if (path === appRoutes.factoryRegister) return <FactoryRegisterRoute onNavigate={navigate} onRegistered={registrationComplete}/>;
  if (path === appRoutes.factoryForgotPassword) return <FactoryForgotPasswordRoute onNavigate={navigate}/>;
  if (path === appRoutes.factoryResetPassword) return <FactoryResetPasswordRoute onNavigate={navigate}/>;
  if (path === appRoutes.sellerLogin) return <SellerLoginRoute onNavigate={navigate} onLogin={login} />;
  if (path === appRoutes.sellerRegister) return <SellerRegisterRoute onNavigate={navigate} onRegistered={registrationComplete}/>;
  if (path === appRoutes.sellerForgotPassword) return <SellerForgotPasswordRoute onNavigate={navigate}/>;
  if (path === appRoutes.buyerLogin) return <BuyerLoginRoute onNavigate={navigate} onLogin={login} />;

  if (path === appRoutes.login) return <LoginRoute onNavigate={navigate} onLogin={login}/>;
  if (path === appRoutes.register) return <RegisterRoute onNavigate={navigate} onRegistered={registrationComplete}/>;
  if (path === appRoutes.buyerRegister) return <RegisterRoute onNavigate={navigate} onRegistered={registrationComplete} role="buyer"/>;
  if (path === appRoutes.forgotPassword) return <ForgotPasswordRoute onNavigate={navigate}/>;
  if (path === appRoutes.resetPassword) return <ResetPasswordRoute onNavigate={navigate}/>;

  if (path === appRoutes.factoryDashboard) return <FactoryDashboardPage onNavigate={navigate} onLogout={logout} user={user} />;
  if (path === appRoutes.factoryMap) return <FactoryMapPage onNavigate={navigate} onLogout={logout} user={user} />;
  if (path === appRoutes.factoryBatches) return <FactoryQrPage onNavigate={navigate} onLogout={logout} user={user} />;
  if (path === appRoutes.factorySchedule) return <FactorySchedulePage onNavigate={navigate} onLogout={logout} user={user} />;
  if (path === appRoutes.factoryHistory) return <FactoryHistoryPage onNavigate={navigate} onLogout={logout} user={user} />;
  if (path === appRoutes.sellerDashboard) return <SellerDashboardPage onNavigate={navigate} onLogout={logout} user={user} />;
  if (path === appRoutes.sellerReceive) return <SellerReceivePage onNavigate={navigate} onLogout={logout} user={user} />;
  if (path === appRoutes.sellerOrder) return <SellerOrderPage onNavigate={navigate} onLogout={logout} user={user} />;
  if (path === appRoutes.sellerProfile) return <SellerProfilePage onNavigate={navigate} onLogout={logout} user={user} onUserUpdate={setUser} />;

  return <FactoryDashboardPage onNavigate={navigate} onLogout={logout} />;
}
