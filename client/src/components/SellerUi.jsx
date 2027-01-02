const paths = {
  shop: <><path d="M3 10V5h18v5M4 10v10h16V10"/><path d="M2 10a3 3 0 0 0 5 2 3 3 0 0 0 5 0 3 3 0 0 0 5 0 3 3 0 0 0 5-2"/><path d="M9 20v-5h6v5"/></>,
  bag: <><path d="M5 8h14l1 13H4L5 8Z"/><path d="M9 8a3 3 0 1 1 6 0"/></>,
  box: <><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="M3 8v9l9 5 9-5V8M12 13v9"/></>,
  cart: <><path d="M3 4h2l2.2 11h11l2-8H6"/><circle cx="9" cy="19" r="1.3"/><circle cx="17" cy="19" r="1.3"/></>,
  truck: <><path d="M3 6h11v11H3zM14 10h4l3 3v4h-7z"/><circle cx="7.5" cy="18" r="1.5"/><circle cx="17.5" cy="18" r="1.5"/></>,
  scan: <><path d="M4 8V5a1 1 0 0 1 1-1h3m8 0h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3m-8 0H5a1 1 0 0 1-1-1v-3"/><path d="M7 12h10"/></>,
  warning: <><path d="m12 3 10 18H2L12 3Z"/><path d="M12 9v5m0 3h.01"/></>,
  check: <path d="m5 12 4 4L19 6"/>,
  close: <><path d="m6 6 12 12M18 6 6 18"/></>,
  plus: <path d="M12 5v14M5 12h14"/>,
  minus: <path d="M5 12h14"/>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
  play: <path d="m8 5 11 7-11 7V5Z"/>,
  profile: <><circle cx="12" cy="8" r="3.2"/><path d="M5.5 20a6.5 6.5 0 0 1 13 0"/></>,
  lock: <><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3"/></>,
  arrow: <><path d="M5 12h14M13 6l6 6-6 6"/></>,
  search: <><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></>,
  clock: <><circle cx="12" cy="12" r="8"/><path d="M12 8v4l2.5 2"/></>,
  trend: <><path d="m4 16 5-5 3 3 6-7"/><path d="M14 7h4v4"/></>,
  qr: <><rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2v2h-2zm4 0h2v2h-2zm-4 4h2v2h-2zm4 0h2v2h-2z"/></>,
  chevronDown: <path d="m6 9 6 6 6-6"/>,
  milk: <><path d="M8 3h8v3l2 4v11H6V10l2-4V3Z"/><path d="M6 10h12M9 14h6"/></>,
  cup: <><path d="M6 8h12l-1.6 12H7.6L6 8Z"/><path d="M5 4h14v4H5z"/><path d="M9 12h6"/></>,
  cheese: <><path d="M3 17 15 7l6 4v6H3Z"/><path d="M15 7v5h6"/><path d="M8 15h.01M12 16h.01"/></>,
};

export function SellerIcon({ name, size = 14, ...props }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" {...props}>{paths[name]}</svg>;
}

export function SellerHeader({ onNavigate, onLogout, user, date = 'Hari ini' }) {
  const storeLabel = user?.store_name || user?.full_name || 'Toko Saya';
  const initials = storeLabel.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
  return <header className="seller-header"><div className="seller-shop-icon"><SellerIcon name="shop" size={16}/></div><div className="seller-shop-title"><b>{storeLabel}</b><small>{date}</small></div><div className="seller-profile-wrap"><button className="seller-profile" onClick={() => onNavigate('/seller/profile')}><span className="seller-avatar">{initials || 'T'}</span> Profil <span>⌄</span></button>{onLogout&&<button type="button" className="seller-logout" onClick={onLogout}>Keluar</button>}</div></header>;
}

export function SellerBottomNav({ active, onNavigate }) {
  const items = [
    { label: 'Jual', path: '/seller', icon: 'bag' },
    { label: 'Terima', path: '/seller/receive', icon: 'box' },
    { label: 'Pesan (1)', path: '/seller/order', icon: 'cart' },
  ];
  return <nav className="seller-bottom-nav" aria-label="Navigasi penjual">{items.map(item => <button key={item.path} className={active === item.path ? 'active' : ''} onClick={() => onNavigate(item.path)}><SellerIcon name={item.icon} size={14}/><span>{item.label}</span></button>)}</nav>;
}

