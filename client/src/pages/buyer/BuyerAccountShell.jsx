import BuyerBottomNav from './BuyerBottomNav.jsx';

export default function BuyerAccountShell({ title, subtitle, onNavigate, children }) {
  return <main className="buyer-app-page account-page">
    <header className="account-page-header"><button onClick={() => onNavigate('/buyer/settings')}>‹</button><b>{title}</b></header>
    {subtitle&&<p className="account-subtitle">{subtitle}</p>}
    <div className="account-content">{children}</div>
    <BuyerBottomNav active="settings" onNavigate={onNavigate}/>
  </main>;
}
