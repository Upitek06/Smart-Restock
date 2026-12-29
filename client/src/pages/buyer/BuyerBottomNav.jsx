import { BuyerIcon } from './BuyerUi.jsx';

export default function BuyerBottomNav({ active, onNavigate }) {
  return <nav className="buyer-bottom-nav" aria-label="Navigasi pembeli">
    <button className={active === 'home' ? 'active' : ''} onClick={() => onNavigate('/buyer')}><span>⌂</span>Beranda</button>
    <button className={active === 'scan' ? 'active' : ''} onClick={() => onNavigate('/buyer/scan')}><BuyerIcon name="spark" size={12}/>Pindai QR</button>
    <button className={active === 'fridge' ? 'active' : ''} onClick={() => onNavigate('/buyer/fridge')}><BuyerIcon name="snow" size={12}/>Kulkas</button>
    <button className={active === 'settings' ? 'active' : ''} onClick={() => onNavigate('/buyer/settings')}><BuyerIcon name="person" size={13}/>Profil</button>
  </nav>;
}
