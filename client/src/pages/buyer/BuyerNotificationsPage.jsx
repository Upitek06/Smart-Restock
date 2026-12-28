import { useEffect, useState } from 'react';
import { patch } from '../../api.js';
import BuyerAccountShell from './BuyerAccountShell.jsx';
import '../../assets/css/BuyerApp.css';

const items = [['♧','Pengingat Kulkas Harian','Setiap pukul 08.00 WIB','fridge'],['◷','Pengingat H-1 Kedaluwarsa','Tandai sebelum batas minum','expiry'],['⌁','Info Stok Warung Terdekat','Kabar saat susu baru tiba','nearby']];
export default function BuyerNotificationsPage({ onNavigate, user, onUserUpdate }) {
  const [enabled, setEnabled] = useState(user?.notification_preferences || { fridge: true, expiry: true, nearby: false });
  const [message, setMessage] = useState('');
  useEffect(() => setEnabled(user?.notification_preferences || { fridge: true, expiry: true, nearby: false }), [user]);
  async function toggle(key) {
    const next = { ...enabled, [key]: !enabled[key] };
    setEnabled(next); setMessage('');
    try { const { preferences, user: updated } = await patch('/account/preferences', next); setEnabled(preferences); onUserUpdate?.(updated); }
    catch (error) { setEnabled(enabled); setMessage(error.message || 'Preferensi gagal disimpan.'); }
  }
  return <BuyerAccountShell title="Pemberitahuan" subtitle="Preferensi akun tersimpan di server" onNavigate={onNavigate}>
    <section className="account-detail-card">{items.map(([icon,title,detail,key],index)=><div className="notification-row" key={key}><span className={`account-detail-icon tone-${index}`}>{icon}</span><span><b>{title}</b><small>{detail}</small></span><button className={`toggle-switch ${enabled[key]?'on':''}`} aria-label={`${enabled[key]?'Matikan':'Nyalakan'} ${title}`} aria-pressed={Boolean(enabled[key])} onClick={()=>toggle(key)}><i/></button></div>)}</section>
    {message&&<p role="alert">{message}</p>}
  </BuyerAccountShell>;
}
