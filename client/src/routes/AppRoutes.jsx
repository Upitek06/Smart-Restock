import { useEffect, useState } from 'react';
import LoginPage from '../pages/LoginPage.jsx';
import FactoryDashboardPage from '../pages/factory/FactoryDashboardPage.jsx';
import FactoryMapPage from '../pages/factory/FactoryMapPage.jsx';
import FactoryQrPage from '../pages/factory/FactoryQrPage.jsx';
import FactorySchedulePage from '../pages/factory/FactorySchedulePage.jsx';
import SellerDashboardPage from '../pages/seller/SellerDashboardPage.jsx';
import SellerReceivePage from '../pages/seller/SellerReceivePage.jsx';
import SellerOrderPage from '../pages/seller/SellerOrderPage.jsx';
import BuyerDashboardPage from '../pages/buyer/BuyerDashboardPage.jsx';
import BuyerAssistantPage from '../pages/buyer/BuyerAssistantPage.jsx';

export const appRoutes = {
  login: '/login',
  factoryDashboard: '/factory',
  factoryMap: '/factory/map',
  factoryBatches: '/factory/batches',
  factorySchedule: '/factory/schedule',
  sellerDashboard: '/seller',
  sellerReceive: '/seller/receive',
  sellerOrder: '/seller/order',
  buyerDashboard: '/buyer',
  buyerAssistant: '/buyer/assistant',
};
const publicRoutes = [appRoutes.login, appRoutes.buyerDashboard, appRoutes.buyerAssistant];

export default function AppRoutes() {
  const [path, setPath] = useState(() => window.location.pathname === '/' ? appRoutes.login : window.location.pathname);
  const [authenticated, setAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState('factory');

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
    else if (authenticated && path === appRoutes.login) navigate(userRole === 'seller' ? appRoutes.sellerDashboard : appRoutes.factoryDashboard, { replace: true });
    else if (authenticated && !Object.values(appRoutes).includes(path)) navigate(userRole === 'seller' ? appRoutes.sellerDashboard : appRoutes.factoryDashboard, { replace: true });
    else if (authenticated && userRole === 'factory' && path.startsWith('/seller')) navigate(appRoutes.factoryDashboard, { replace: true });
    else if (authenticated && userRole === 'seller' && path.startsWith('/factory')) navigate(appRoutes.sellerDashboard, { replace: true });
  }, [authenticated, path, userRole]);

  function logout() {
    setAuthenticated(false);
    setUserRole('factory');
    navigate(appRoutes.login, { replace: true });
  }

  if (path === appRoutes.buyerDashboard) return <BuyerDashboardPage onNavigate={navigate} />;
  if (path === appRoutes.buyerAssistant) return <BuyerAssistantPage onNavigate={navigate} />;

  if (!authenticated || path === appRoutes.login) {
    return <LoginPage onLogin={(role) => { setAuthenticated(true); setUserRole(role); navigate(role === 'seller' ? appRoutes.sellerDashboard : appRoutes.factoryDashboard); }} />;
  }

  if (path === appRoutes.factoryDashboard) return <FactoryDashboardPage onNavigate={navigate} onLogout={logout} />;
  if (path === appRoutes.factoryMap) return <FactoryMapPage onNavigate={navigate} onLogout={logout} />;
  if (path === appRoutes.factoryBatches) return <FactoryQrPage onNavigate={navigate} onLogout={logout} />;
  if (path === appRoutes.factorySchedule) return <FactorySchedulePage onNavigate={navigate} onLogout={logout} />;
  if (path === appRoutes.sellerDashboard) return <SellerDashboardPage onNavigate={navigate} onLogout={logout} />;
  if (path === appRoutes.sellerReceive) return <SellerReceivePage onNavigate={navigate} onLogout={logout} />;
  if (path === appRoutes.sellerOrder) return <SellerOrderPage onNavigate={navigate} onLogout={logout} />;

  return <FactoryDashboardPage onNavigate={navigate} onLogout={logout} />;
}
