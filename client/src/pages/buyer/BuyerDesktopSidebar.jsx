import { BuyerIcon } from './BuyerUi.jsx';

const links = [
  ['home', 'Beranda', '/buyer', 'leaf'],
  ['scan', 'Pindai QR', '/buyer/scan', 'spark'],
  ['nearby', 'Warung Segar', '/buyer/nearby', 'store'],
  ['fridge', 'Kulkas & Riwayat', '/buyer/fridge', 'snow'],
  ['settings', 'Pengaturan', '/buyer/settings', 'person'],
];

export default function BuyerDesktopSidebar({ active, onNavigate, onLogout, user }) {
  const displayName = user?.full_name || user?.name || user?.email || 'Akun Pembeli';
  const location = user?.address || 'Lokasi belum diatur';
  return <aside className="buyer-desktop-sidebar">
    <div className="buyer-desktop-brand"><span><BuyerIcon name="leaf" size={13}/></span><div><b>SegarTrack</b><small>Web Pembeli</small></div></div>
    <nav aria-label="Navigasi pembeli">{links.map(([key, label, path, icon]) => <button type="button" key={key} className={active === key ? 'active' : ''} onClick={() => onNavigate(path)}><BuyerIcon name={icon} size={12}/>{label}</button>)}</nav>
    <button className="buyer-desktop-logout" type="button" onClick={onLogout}>↪ Keluar Akun</button>
    <button className="buyer-desktop-user" type="button" onClick={() => onNavigate('/buyer/settings')}><span>{displayName.slice(0, 1).toUpperCase()}</span><div><b>{displayName}</b><small>{location}</small></div><i>⇥</i></button>
  </aside>;
}
