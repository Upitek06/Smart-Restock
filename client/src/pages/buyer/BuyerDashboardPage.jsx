import { useEffect, useState } from 'react';
import { get } from '../../api.js';
import { BuyerIcon } from './BuyerUi.jsx';
import BuyerBottomNav from './BuyerBottomNav.jsx';
import '../../assets/css/BuyerApp.css';

export default function BuyerDashboardPage({ onNavigate, user }) {
  const [scans, setScans] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => {
    get('/buyer/scans').then(({ scans: rows }) => setScans(rows)).catch(requestError => setError(requestError.message || 'Riwayat gagal dimuat.'));
  }, []);
  const latest = scans[0];
  const name = user?.full_name?.split(' ')[0] || 'teman';
  return <main className="buyer-app-page buyer-home-page">
    <header className="buyer-home-header"><div><b>SegarTrack</b><small>Halo, {name}</small></div><button className="header-round" aria-label="Notifikasi" onClick={()=>onNavigate('/buyer/notifications')}>♧</button><button className="profile-dot" aria-label="Profil" onClick={()=>onNavigate('/buyer/settings')}>{name[0]?.toUpperCase()}</button></header>
    <section className="buyer-hero"><span className="hero-tag"><BuyerIcon name="check" size={10}/> Cek Produk</span><h1>Cek kesegaran produk dengan QR</h1><p>Pindai kode batch untuk melihat masa simpan dan toko yang mencatat stoknya.</p><button onClick={()=>onNavigate('/buyer/scan')}><BuyerIcon name="spark" size={12}/> Pindai QR Sekarang</button><span className="hero-decoration">✳</span></section>
    <section className="buyer-summary-grid"><button onClick={()=>onNavigate('/buyer/scan')}><span className="summary-icon green"><BuyerIcon name="milk" size={12}/></span><small>{scans.length} scan</small><b>Riwayat Produk</b><em>Data akunmu</em></button><button onClick={()=>onNavigate('/buyer/nearby')}><span className="summary-icon orange"><BuyerIcon name="store" size={12}/></span><small>Lokasi</small><b>Warung Terdekat</b><em>Gunakan lokasi perangkat</em></button></section>
    <section className="buyer-home-section"><div className="home-section-title"><b>Riwayat Scan Terakhir</b><button onClick={()=>onNavigate('/buyer/scan')}>Pindai lagi</button></div>{latest?<article className="history-row"><span className="history-icon green"><BuyerIcon name="milk" size={13}/></span><div><b>{latest.product}</b><small>{latest.store_name || 'Batch'} · baik s/d {new Date(`${latest.expired_at}T12:00:00`).toLocaleDateString('id-ID')}</small></div><strong className={new Date(`${latest.expired_at}T12:00:00`) < new Date()?'soon-badge':'fresh-badge'}>{new Date(`${latest.expired_at}T12:00:00`) < new Date()?'Lewat':'Dicek'}</strong></article>:<p>{error||'Belum ada produk dipindai.'}</p>}</section>
    <section className="buyer-home-section stock-section"><div className="home-section-title"><b>Temukan toko</b></div><button className="stock-row" onClick={()=>onNavigate('/buyer/nearby')}><i className="green"/><span><b>Toko di sekitar lokasimu</b><small>Jarak dan stok dibaca dari database</small></span><em>Buka</em></button></section>
    <BuyerBottomNav active="home" onNavigate={onNavigate}/>
  </main>;
}
