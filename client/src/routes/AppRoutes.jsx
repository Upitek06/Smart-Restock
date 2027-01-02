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
  register: '/register',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
  factoryDashboard: '/factory',
  factoryMap: '/factory/map',
  factoryBatches: '/factory/batches',
  factorySchedule: '/factory/schedule',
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
  buyerPublicQr: '/qr/:token',
  oauthCallback: '/oauth-callback',
};
const roleLoginRoutes = [appRoutes.factoryLogin, appRoutes.sellerLogin, appRoutes.buyerLogin];
const publicRoutes = [appRoutes.login, ...roleLoginRoutes, appRoutes.register, appRoutes.forgotPassword, appRoutes.resetPassword, appRoutes.factoryRegister, appRoutes.factoryForgotPassword, appRoutes.factoryResetPassword, appRoutes.sellerRegister, appRoutes.sellerForgotPassword, appRoutes.buyerDashboard, appRoutes.buyerScan, appRoutes.buyerNearby, appRoutes.buyerSettings, appRoutes.buyerProfile, appRoutes.buyerNotifications, appRoutes.buyerHelp, appRoutes.buyerAbout, appRoutes.buyerSecurity, appRoutes.buyerAssistant, appRoutes.buyerPublicQr, appRoutes.oauthCallback];

export default function AppRoutes() {
  const [path, setPath] = useState(() => window.location.pathname === '/' ? appRoutes.login : window.location.pathname);
  const [authenticated, setAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState('factory');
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
    const syncPath = () => setPath(window.location.pathname === '/' ? appRoutes.login : window.location.pathname);
    window.addEventListener('popstate', syncPath);
    if (window.location.pathname === '/') navigate(appRoutes.login, { replace: true });
    return () => window.removeEventListener('popstate', syncPath);
  }, []);

  useEffect(() => {
  if (!authenticated && !publicRoutes.includes(path)) navigate(appRoutes.login, { replace: true });
    else if (authenticated && (path === appRoutes.login || roleLoginRoutes.includes(path))) navigate(userRole === 'seller' ? appRoutes.sellerDashboard : userRole === 'buyer' ? appRoutes.buyerDashboard : appRoutes.factoryDashboard, { replace: true });
    else if (authenticated && !Object.values(appRoutes).includes(path)) navigate(userRole === 'seller' ? appRoutes.sellerDashboard : appRoutes.factoryDashboard, { replace: true });
    else if (authenticated && userRole === 'factory' && path.startsWith('/seller')) navigate(appRoutes.factoryDashboard, { replace: true });
    else if (authenticated && userRole === 'seller' && path.startsWith('/factory')) navigate(appRoutes.sellerDashboard, { replace: true });
  }, [authenticated, path, userRole]);

  function logout() {
    setAuthenticated(false);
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

  if (showOnboarding) return <OnboardingPage onSkip={() => finishOnboarding(appRoutes.login)} onChooseRole={(role) => finishOnboarding(role === 'seller' ? appRoutes.sellerLogin : role === 'buyer' ? appRoutes.buyerLogin : appRoutes.factoryLogin)} />;

  if (path === appRoutes.buyerDashboard) return <BuyerDashboardRoute onNavigate={navigate} />;
  if (path === appRoutes.buyerScan) return <BuyerScanRoute onNavigate={navigate} />;
  if (path === appRoutes.buyerNearby) return <BuyerNearbyRoute onNavigate={navigate} />;
  if (path === appRoutes.buyerSettings) return <BuyerSettingsRoute onNavigate={navigate} />;
  if (path === appRoutes.buyerProfile) return <BuyerProfileRoute onNavigate={navigate} />;
  if (path === appRoutes.buyerNotifications) return <BuyerNotificationsRoute onNavigate={navigate} />;
  if (path === appRoutes.buyerHelp) return <BuyerHelpRoute onNavigate={navigate} />;
  if (path === appRoutes.buyerAbout) return <BuyerAboutRoute onNavigate={navigate} />;
  if (path === appRoutes.buyerSecurity) return <BuyerSecurityRoute onNavigate={navigate} />;
  if (path === appRoutes.buyerAssistant) return <BuyerAssistantRoute onNavigate={navigate} />;
  if (path.startsWith('/qr/')) return <BuyerPublicQrRoute onNavigate={navigate} />;

  if (path === appRoutes.factoryLogin) return <FactoryLoginRoute onNavigate={navigate} onLogin={(role) => { setAuthenticated(true); setUserRole(role); navigate(appRoutes.factoryDashboard); }} />;
  if (path === appRoutes.factoryRegister) return <FactoryRegisterRoute onNavigate={navigate}/>;
  if (path === appRoutes.factoryForgotPassword) return <FactoryForgotPasswordRoute onNavigate={navigate}/>;
  if (path === appRoutes.factoryResetPassword) return <FactoryResetPasswordRoute onNavigate={navigate}/>;
  if (path === appRoutes.sellerLogin) return <SellerLoginRoute onNavigate={navigate} onLogin={(role) => { setAuthenticated(true); setUserRole(role); navigate(appRoutes.sellerDashboard); }} />;
  if (path === appRoutes.sellerRegister) return <SellerRegisterRoute onNavigate={navigate}/>;
  if (path === appRoutes.sellerForgotPassword) return <SellerForgotPasswordRoute onNavigate={navigate}/>;
  if (path === appRoutes.buyerLogin) return <BuyerLoginRoute onNavigate={navigate} onLogin={(role) => { setAuthenticated(true); setUserRole(role); navigate(appRoutes.buyerDashboard); }} />;

  if (path === appRoutes.login) return <LoginRoute onNavigate={navigate}/>;
  if (path === appRoutes.register) return <RegisterRoute onNavigate={navigate}/>;
  if (path === appRoutes.forgotPassword) return <ForgotPasswordRoute onNavigate={navigate}/>;
  if (path === appRoutes.resetPassword) return <ResetPasswordRoute onNavigate={navigate}/>;
  if (path === appRoutes.oauthCallback) return <OAuthCallbackRoute onNavigate={navigate}/>;

  if (path === appRoutes.factoryDashboard) return <FactoryDashboardPage onNavigate={navigate} onLogout={logout} />;
  if (path === appRoutes.factoryMap) return <FactoryMapPage onNavigate={navigate} onLogout={logout} />;
  if (path === appRoutes.factoryBatches) return <FactoryQrPage onNavigate={navigate} onLogout={logout} />;
  if (path === appRoutes.factorySchedule) return <FactorySchedulePage onNavigate={navigate} onLogout={logout} />;
  if (path === appRoutes.sellerDashboard) return <SellerDashboardPage onNavigate={navigate} onLogout={logout} />;
  if (path === appRoutes.sellerReceive) return <SellerReceivePage onNavigate={navigate} onLogout={logout} />;
  if (path === appRoutes.sellerOrder) return <SellerOrderPage onNavigate={navigate} onLogout={logout} />;
  if (path === appRoutes.sellerProfile) return <SellerProfilePage onNavigate={navigate} onLogout={logout} />;

  return <FactoryDashboardPage onNavigate={navigate} onLogout={logout} />;
}
