import { BuyerIcon } from './BuyerUi.jsx';
import BuyerBottomNav from './BuyerBottomNav.jsx';
import '../../assets/css/BuyerApp.css';

const groups = [
  { title: 'AKUN', rows: [['person','Profil Saya','Nama, nomor WhatsApp, dan alamat','/buyer/profile'],['lock','Kulkas & Riwayat Botol','3 botol aktif tersimpan','/buyer/scan'],['store','Warung Sekitar Tersimpan','3 warung di area Sukasari','/buyer/nearby']] },
  { title: 'PREFERENSI & KEAMANAN', rows: [['spark','Pemberitahuan','Pengingat 08.00, H-1 basi, info stok','/buyer/notifications'],['shield','Keamanan Akun','Kata sandi, WhatsApp, perangkat','/buyer/security']] },
  { title: 'INFORMASI', rows: [['chat','Pusat Bantuan','Panduan pindai QR & tanya jawab','/buyer/help'],['spark','Tentang SegarTrack','Versi aplikasi 1.2.0','/buyer/about']] },
];

export default function BuyerSettingsPage({ onNavigate }) {
  return <main className="buyer-app-page settings-page">
    <header className="settings-top"><button onClick={() => onNavigate('/buyer')}>‹</button><b>Pengaturan</b></header>
    <button className="settings-profile" onClick={() => onNavigate('/buyer/profile')}><span>S</span><div><b>Sari Wulandari</b><small>sari.wulandari@email.com</small></div><i>›</i></button>
    {groups.map(group => <section className="settings-group" key={group.title}><h2>{group.title}</h2>{group.rows.map(([icon,title,description,path]) => <button className="settings-row" key={title} onClick={() => onNavigate(path)}><span className={`setting-icon ${icon}`}><BuyerIcon name={icon} size={13}/></span><div><b>{title}</b><small>{description}</small></div><i>›</i></button>)}</section>)}
    <button className="logout-button" onClick={() => onNavigate('/login')}>↪ Keluar Akun</button>
    <BuyerBottomNav active="settings" onNavigate={onNavigate}/>
  </main>;
}
