import { useEffect, useState } from 'react';
import { get } from '../../api.js';
import { BuyerIcon } from './BuyerUi.jsx';
import BuyerBottomNav from './BuyerBottomNav.jsx';
import BuyerDesktopSidebar from './BuyerDesktopSidebar.jsx';
import '../../assets/css/BuyerApp.css';

function shortDate(value) {
  return new Date(`${value}T12:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
}

export default function BuyerDashboardPage({ onNavigate, onLogout, user }) {
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    get('/buyer/dashboard').then((data) => { if (active) setDashboard(data); })
      .catch((reason) => { if (active) setError(reason.message); });
    return () => { active = false; };
  }, []);
  const name = dashboard?.profile?.name || user?.full_name || user?.email || 'Pembeli';
  const counts = dashboard?.counts;
  const bottles = dashboard?.recent || [];

  return <main className="buyer-app-page buyer-home-page">
    <BuyerDesktopSidebar active="home" onNavigate={onNavigate} onLogout={onLogout} user={user}/>
    <div className="buyer-desktop-content">
      <header className="buyer-desktop-topbar"><div><h1>Halo, {name}</h1><p>Ringkasan botol tersimpan dan informasi produk</p></div><button onClick={() => onNavigate('/buyer/scan')}><BuyerIcon name="spark" size={12}/> Pindai QR</button></header>
      <header className="buyer-home-header"><div><b>SegarTrack</b><small>Halo, {name.split(' ')[0]}</small></div><button className="header-round" aria-label="Notifikasi" onClick={() => onNavigate('/buyer/notifications')}>♧</button><button className="profile-dot" onClick={() => onNavigate('/buyer/settings')}>{name.slice(0, 1).toUpperCase()}</button></header>
      <div className="buyer-home-content-grid">
        <div className="buyer-home-primary">
          <section className="buyer-hero"><span className="hero-tag"><BuyerIcon name="check" size={10}/> Pindai Cepat</span><h1>Cek kesegaran susu sebelum minum</h1><p>Arahkan kamera ke kode QR pada tutup atau label botol.</p><button onClick={() => onNavigate('/buyer/scan')}><BuyerIcon name="spark" size={12}/> Pindai QR Sekarang</button><div className="hero-qr-card"><small>Botol tersimpan</small><b>{counts?.active ?? '—'}</b><button type="button" onClick={() => onNavigate('/buyer/fridge')}>Lihat Kulkas <span>→</span></button></div><span className="hero-decoration">✳</span></section>
          <section className="buyer-summary-grid"><button onClick={() => onNavigate('/buyer/fridge')}><span className="summary-icon green"><BuyerIcon name="milk" size={12}/></span><small>{counts?.fridge ?? '—'} botol</small><b>Di Kulkas</b><em>{counts ? `${counts.freezer} di freezer` : 'Memuat…'}</em></button><button onClick={() => onNavigate('/buyer/nearby')}><span className="summary-icon orange"><BuyerIcon name="store" size={12}/></span><small>Warung</small><b>Warung Terdekat</b><em>Lihat lokasi sekitar</em></button><button className="desktop-only" onClick={() => onNavigate('/buyer/fridge')}><span className="summary-icon coral"><BuyerIcon name="clock" size={12}/></span><small>{counts?.scanned ?? '—'} kali</small><b>Botol Dipindai</b><em>Semua pemindaian tersimpan</em></button></section>
          <section className="buyer-home-section buyer-history-section"><div className="home-section-title"><b>Pemindaian Terakhir</b><button onClick={() => onNavigate('/buyer/fridge')}>Semua</button></div>{error && <p role="alert">{error}</p>}{!error && bottles.length === 0 && <p className="buyer-empty-state">Belum ada botol. Pindai QR untuk menambahkan botol ke kulkas.</p>}{bottles.slice(0, 2).map((bottle) => { const status = bottle.status === 'CONSUMED' ? 'Diminum' : bottle.status === 'DISCARDED' ? 'Dibuang' : bottle.daysLeft < 0 ? 'Lewat' : bottle.daysLeft <= 1 ? 'Segera' : 'Segar'; return <article className="history-row" key={bottle.id}><span className="history-icon green"><BuyerIcon name="milk" size={13}/></span><div><b>{bottle.name}</b><small>Batch {bottle.batchCode} · Baik s/d {shortDate(bottle.expiredAt)}</small></div><strong className={status === 'Segar' ? 'fresh-badge' : 'soon-badge'}>{status}</strong></article>; })}</section>
        </div>
        <aside className="buyer-home-secondary">
          <button className="buyer-freezer-card" onClick={() => onNavigate('/buyer/fridge')}><span>Kulkas & Freezer</span><b>{counts?.active ?? '—'} Botol Tersimpan</b><i>♧</i><div><small>Botol di kulkas</small><strong>{counts?.fridge ?? '—'}</strong></div><div><small>Botol di freezer</small><strong>{counts?.freezer ?? '—'}</strong></div><em>Kelola Kulkas <span>›</span></em></button>
          <section className="buyer-home-section stock-section"><div className="home-section-title"><b>Warung Sekitar</b><span>Lihat lokasi</span></div><button className="home-nearby-map" onClick={() => onNavigate('/buyer/nearby')} aria-label="Lihat peta warung terdekat"><i className="map-mini-road one"/><i className="map-mini-road two"/><i className="map-mini-road three"/><span className="map-mini-pin pin-a">Warung</span><BuyerIcon name="pin" size={15}/></button><button className="stock-map-link" onClick={() => onNavigate('/buyer/nearby')}>Lihat warung terdekat</button></section>
        </aside>
      </div>
    </div>
    <BuyerBottomNav active="home" onNavigate={onNavigate}/>
  </main>;
}
