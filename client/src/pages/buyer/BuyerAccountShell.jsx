import BuyerBottomNav from './BuyerBottomNav.jsx';
import BuyerDesktopSidebar from './BuyerDesktopSidebar.jsx';

export default function BuyerAccountShell({ title, subtitle, onNavigate, onLogout, user, children }) {
  return <main className="buyer-app-page account-page">
    <BuyerDesktopSidebar active="settings" onNavigate={onNavigate} onLogout={onLogout} user={user}/>
    <div className="buyer-desktop-content buyer-account-content">
      <header className="buyer-desktop-topbar"><div><h1>{title}</h1>{subtitle&&<p>{subtitle}</p>}</div></header>
      <header className="account-page-header"><button onClick={() => onNavigate('/buyer/settings')}>‹</button><b>{title}</b></header>
      {subtitle&&<p className="account-subtitle">{subtitle}</p>}
      <div className="account-content">{children}</div>
    </div>
    <BuyerBottomNav active="settings" onNavigate={onNavigate}/>
  </main>;
}
