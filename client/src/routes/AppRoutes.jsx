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
import BuyerRegisterRoute from './BuyerRegisterRoute.jsx';
import BuyerForgotPasswordRoute from './BuyerForgotPasswordRoute.jsx';
import BuyerResetPasswordRoute from './BuyerResetPasswordRoute.jsx';
import BuyerFridgeRoute from './buyer/BuyerFridgeRoute.jsx';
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
import BuyerPublicQrRoute from './buyer/BuyerPublicQrRoute.jsx';
import OAuthCallbackRoute from './OAuthCallbackRoute.jsx';
import FactoryDashboardPage from '../pages/factory/FactoryDashboardPage.jsx';
import FactoryMapPage from '../pages/factory/FactoryMapPage.jsx';
import FactoryQrPage from '../pages/factory/FactoryQrPage.jsx';
import FactorySchedulePage from '../pages/factory/FactorySchedulePage.jsx';
import SellerDashboardPage from '../pages/seller/SellerDashboardPage.jsx';
import SellerReceivePage from '../pages/seller/SellerReceivePage.jsx';
import SellerOrderPage from '../pages/seller/SellerOrderPage.jsx';
import SellerProfilePage from '../pages/seller/SellerProfilePage.jsx';
import OnboardingPage from '../pages/OnboardingPage.jsx';
import FactoryHistoryPage from '../pages/factory/FactoryHistoryPage.jsx';
import FactoryFeedbackPage from '../pages/factory/FactoryFeedbackPage.jsx';
import FactoryReceiptReportsPage from '../pages/factory/FactoryReceiptReportsPage.jsx';
import PublicBatchQrPage from '../pages/PublicBatchQrPage.jsx';
import { get, post } from '../api.js';

export const appRoutes = {
  login: '/login',
  factoryLogin: '/login/factory',
  factoryRegister: '/register/factory',
  factoryForgotPassword: '/forgot-password/factory',
  factoryResetPassword: '/reset-password/factory',
  publicBatchQr: '/scan',
  sellerLogin: '/login/seller',
  sellerRegister: '/seller/register',
  sellerForgotPassword: '/seller/forgot-password',
  buyerLogin: '/login/buyer',
  buyerRegister: '/register/buyer',
  buyerForgotPassword: '/forgot-password/buyer',
  buyerResetPassword: '/reset-password/buyer',
  register: '/register',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
  factoryDashboard: '/factory',
  factoryMap: '/factory/map',
  factoryBatches: '/factory/batches',
  factorySchedule: '/factory/schedule',
  factoryHistory: '/factory/history',
  factoryFeedback: '/factory/feedback',
  factoryReceiptReports: '/factory/receipts',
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
  buyerFridge: '/buyer/fridge',
  buyerPublicQr: '/qr/:token',
  oauthCallback: '/oauth-callback',
};
const roleLoginRoutes = [appRoutes.factoryLogin, appRoutes.sellerLogin, appRoutes.buyerLogin];
const publicRoutes = [appRoutes.login, ...roleLoginRoutes, appRoutes.register, appRoutes.forgotPassword, appRoutes.resetPassword, appRoutes.buyerRegister, appRoutes.buyerForgotPassword, appRoutes.buyerResetPassword, appRoutes.factoryRegister, appRoutes.factoryForgotPassword, appRoutes.factoryResetPassword, appRoutes.sellerRegister, appRoutes.sellerForgotPassword, appRoutes.publicBatchQr, appRoutes.buyerPublicQr, appRoutes.oauthCallback];
const authRoutes = new Set(publicRoutes);
const isPublicPath = (path) => authRoutes.has(path) || path.startsWith('/qr/');
const isKnownPath = (path) => Object.values(appRoutes).includes(path) || path.startsWith('/qr/');
const privateRoleForPath = (path) => path.startsWith('/buyer') ? 'buyer' : path.startsWith('/seller') ? 'seller' : path.startsWith('/factory') ? 'factory' : null;
const homeForRole = (role) => role === 'seller' ? appRoutes.sellerDashboard : role === 'buyer' ? appRoutes.buyerDashboard : appRoutes.factoryDashboard;

export default function AppRoutes() {
  const [path, setPath] = useState(() => window.location.pathname === '/' ? appRoutes.login : window.location.pathname);
  const [authenticated, setAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState('factory');
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(() => {
    try {
      return !window.localStorage.getItem('jalurstok-onboarding-complete');
    } catch {
      return false;
    }
  });

  function navigate(destination, { replace = false } = {}) {
    const target = new URL(destination, window.location.origin);
    const address = `${target.pathname}${target.search}${target.hash}`;
    if (replace) window.history.replaceState({}, '', address);
    else if (`${window.location.pathname}${window.location.search}${window.location.hash}` !== address) window.history.pushState({}, '', address);
    setPath(target.pathname);
  }

  useEffect(() => {
    let active = true;
    get('/auth/me').then(({ user: restored }) => {
      if (!active) return;
      setUser(restored);
      setAuthenticated(true);
      setUserRole(restored.role === 'TOKO' ? 'seller' : restored.role === 'PEMBELI' ? 'buyer' : 'factory');
    }).catch(() => {
      if (active) { setUser(null); setAuthenticated(false); }
    }).finally(() => { if (active) setAuthLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const syncPath = () => setPath(window.location.pathname === '/' ? appRoutes.login : window.location.pathname);
    window.addEventListener('popstate', syncPath);
    if (window.location.pathname === '/') navigate(appRoutes.login, { replace: true });
    return () => window.removeEventListener('popstate', syncPath);
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!authenticated && !isPublicPath(path)) {
      navigate(appRoutes.login, { replace: true });
      return;
    }
    if (authenticated && authRoutes.has(path) && path !== appRoutes.publicBatchQr && !path.startsWith('/qr/')) {
      navigate(homeForRole(userRole), { replace: true });
      return;
    }
    if (authenticated) {
      const requiredRole = privateRoleForPath(path);
      if ((requiredRole && requiredRole !== userRole) || !isKnownPath(path)) {
        navigate(homeForRole(userRole), { replace: true });
      }
    }
  }, [authenticated, authLoading, path, userRole]);

  async function login(credentials) {
    const response = await post('/auth/login', credentials);
    setUser(response.user);
    setAuthenticated(true);
    setUserRole(response.user.role === 'TOKO' ? 'seller' : response.user.role === 'PEMBELI' ? 'buyer' : 'factory');
    navigate(response.user.role === 'TOKO' ? appRoutes.sellerDashboard : response.user.role === 'PEMBELI' ? appRoutes.buyerDashboard : appRoutes.factoryDashboard, { replace: true });
  }

  async function logout() {
    try { await post('/auth/logout', {}); } catch { /* Clear the local view even if the network is down. */ }
    setAuthenticated(false);
    setUser(null);
    setUserRole('factory');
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
  if (showOnboarding && !authenticated && path === appRoutes.login) return <OnboardingPage onSkip={() => finishOnboarding(appRoutes.login)} onChooseRole={(role) => finishOnboarding(role === 'seller' ? appRoutes.sellerLogin : role === 'buyer' ? appRoutes.buyerLogin : appRoutes.factoryLogin)} />;
  if (path === appRoutes.publicBatchQr) return <PublicBatchQrPage token={new URLSearchParams(window.location.search).get('token')} />;

  if (path === appRoutes.buyerDashboard) return <BuyerDashboardRoute onNavigate={navigate} onLogout={logout} user={user} />;
  if (path === appRoutes.buyerScan) return <BuyerScanRoute onNavigate={navigate} onLogout={logout} user={user} />;
  if (path === appRoutes.buyerNearby) return <BuyerNearbyRoute onNavigate={navigate} onLogout={logout} user={user} />;
  if (path === appRoutes.buyerSettings) return <BuyerSettingsRoute onNavigate={navigate} onLogout={logout} user={user} />;
  if (path === appRoutes.buyerProfile) return <BuyerProfileRoute onNavigate={navigate} onLogout={logout} user={user} />;
  if (path === appRoutes.buyerNotifications) return <BuyerNotificationsRoute onNavigate={navigate} onLogout={logout} user={user} />;
  if (path === appRoutes.buyerHelp) return <BuyerHelpRoute onNavigate={navigate} onLogout={logout} user={user} />;
  if (path === appRoutes.buyerAbout) return <BuyerAboutRoute onNavigate={navigate} onLogout={logout} user={user} />;
  if (path === appRoutes.buyerSecurity) return <BuyerSecurityRoute onNavigate={navigate} onLogout={logout} user={user} />;
  if (path === appRoutes.buyerAssistant) return <BuyerAssistantRoute onNavigate={navigate} onLogout={logout} user={user} />;
  if (path === appRoutes.buyerFridge) return <BuyerFridgeRoute onNavigate={navigate} onLogout={logout} user={user} />;
  if (path.startsWith('/qr/')) return <BuyerPublicQrRoute onNavigate={navigate} />;
  if (path === appRoutes.oauthCallback) return <OAuthCallbackRoute onNavigate={navigate} onAuthenticated={(restored) => {
    setUser(restored);
    setAuthenticated(true);
    setUserRole(restored.role === 'TOKO' ? 'seller' : restored.role === 'PEMBELI' ? 'buyer' : 'factory');
  }} />;

  if (path === appRoutes.factoryLogin) return <FactoryLoginRoute onNavigate={navigate} onLogin={login} />;
  if (path === appRoutes.factoryRegister) return <FactoryRegisterRoute onNavigate={navigate} onRegister={async (input) => {
    const response = await post('/auth/factory/register', input);
    setUser(response.user);
    setAuthenticated(true);
    setUserRole('factory');
    navigate(appRoutes.factoryDashboard, { replace: true });
  }}/>;
  if (path === appRoutes.factoryForgotPassword) return <FactoryForgotPasswordRoute onNavigate={navigate}/>;
  if (path === appRoutes.factoryResetPassword) return <FactoryResetPasswordRoute onNavigate={navigate}/>;
  if (path === appRoutes.sellerLogin) return <SellerLoginRoute onNavigate={navigate} onLogin={login} />;
  if (path === appRoutes.sellerRegister) return <SellerRegisterRoute onNavigate={navigate} onRegister={async (input) => {
    const response = await post('/auth/register', { ...input, role: 'TOKO' });
    setUser(response.user);
    setAuthenticated(true);
    setUserRole('seller');
    navigate(appRoutes.sellerDashboard, { replace: true });
  }} onLogin={login} />;
  if (path === appRoutes.sellerForgotPassword) return <SellerForgotPasswordRoute onNavigate={navigate}/>;
  if (path === appRoutes.buyerLogin) return <BuyerLoginRoute onNavigate={navigate} onLogin={(credentials) => login({ ...credentials, role: 'PEMBELI' })} />;
  if (path === appRoutes.buyerRegister) return <BuyerRegisterRoute onNavigate={navigate} onRegister={async (input) => {
    const response = await post('/auth/buyer/register', input);
    setUser(response.user);
    setAuthenticated(true);
    setUserRole('buyer');
    navigate(appRoutes.buyerDashboard, { replace: true });
  }} />;
  if (path === appRoutes.buyerForgotPassword) return <BuyerForgotPasswordRoute onNavigate={navigate}/>;
  if (path === appRoutes.buyerResetPassword) return <BuyerResetPasswordRoute onNavigate={navigate}/>;

  if (path === appRoutes.login) return <LoginRoute onNavigate={navigate}/>;
  if (path === appRoutes.register) return <RegisterRoute onNavigate={navigate} onRegister={async (input) => {
    const response = await post('/auth/register', { ...input, role: 'TOKO' });
    setUser(response.user);
    setAuthenticated(true);
    setUserRole('seller');
    navigate(appRoutes.sellerDashboard, { replace: true });
  }} onLogin={login} />;
  if (path === appRoutes.forgotPassword) return <ForgotPasswordRoute onNavigate={navigate} onLogin={login} />;
  if (path === appRoutes.resetPassword) return <ResetPasswordRoute onNavigate={navigate} />;

  if (path === appRoutes.factoryDashboard) return <FactoryDashboardPage onNavigate={navigate} onLogout={logout} user={user} />;
  if (path === appRoutes.factoryMap) return <FactoryMapPage onNavigate={navigate} onLogout={logout} user={user} />;
  if (path === appRoutes.factoryBatches) return <FactoryQrPage onNavigate={navigate} onLogout={logout} user={user} />;
  if (path === appRoutes.factorySchedule) return <FactorySchedulePage onNavigate={navigate} onLogout={logout} user={user} />;
  if (path === appRoutes.factoryHistory) return <FactoryHistoryPage onNavigate={navigate} onLogout={logout} user={user} />;
  if (path === appRoutes.factoryFeedback) return <FactoryFeedbackPage onNavigate={navigate} onLogout={logout} user={user} />;
  if (path === appRoutes.factoryReceiptReports) return <FactoryReceiptReportsPage onNavigate={navigate} onLogout={logout} user={user} />;
  if (path === appRoutes.sellerDashboard) return <SellerDashboardPage onNavigate={navigate} onLogout={logout} user={user} />;
  if (path === appRoutes.sellerReceive) return <SellerReceivePage onNavigate={navigate} user={user} />;
  if (path === appRoutes.sellerOrder) return <SellerOrderPage onNavigate={navigate} user={user} />;
  if (path === appRoutes.sellerProfile) return <SellerProfilePage onNavigate={navigate} onLogout={logout} user={user} onUserUpdate={setUser} />;

  return <FactoryDashboardPage onNavigate={navigate} onLogout={logout} />;
}
