import { useState } from 'react';
import BuyerAccountShell from './BuyerAccountShell.jsx';
import '../../assets/css/BuyerApp.css';

const items = [['♧','Pengingat Kulkas Harian','Setiap pukul 08.00 WIB'],['◷','Pengingat H-1 Kedaluwarsa','Tandai sebelum batas minum'],['⌁','Info Stok Warung Terdekat','Kabar saat susu baru tiba']];
export default function BuyerNotificationsPage({ onNavigate }) {
  const [enabled, setEnabled] = useState([true,true,false]);
  function toggle(index) { setEnabled(current => current.map((value,i) => i === index ? !value : value)); }
  return <BuyerAccountShell title="Pemberitahuan" subtitle="Notifikasi Kulkas & Warung" onNavigate={onNavigate}>
    <section className="account-detail-card">{items.map(([icon,title,detail],index) => <div className="notification-row" key={title}><span className={`account-detail-icon tone-${index}`}>{icon}</span><span><b>{title}</b><small>{detail}</small></span><button className={`toggle-switch ${enabled[index]?'on':''}`} aria-label={`${enabled[index]?'Matikan':'Nyalakan'} ${title}`} aria-pressed={enabled[index]} onClick={() => toggle(index)}><i/></button></div>)}</section>
  </BuyerAccountShell>;
}
