import { useMemo, useState } from 'react';
import '../../assets/css/FactoryDashboard.css';

const stores = [
  { name: 'Toko Sumber Makmur', place: 'Cibinong · Scan 10 menit lalu', stock: '3 Dus', status: 'Kritis', tone: 'critical', action: 'Kirim 50 Dus' },
  { name: 'Toko Jaya Abadi', place: 'Bogor Barat · Scan 20 menit lalu', stock: '6 Dus', status: 'Kritis', tone: 'critical', action: 'Kirim 40 Dus' },
  { name: 'Toko Berkah Sentosa', place: 'Sentul · Scan 1 jam lalu', stock: '11 Dus', status: 'Menipis', tone: 'warning', action: 'Jadwalkan' },
  { name: 'Warung Grosir Maju', place: 'Depok · Scan 2 jam lalu', stock: '14 Dus', status: 'Menipis', tone: 'warning', action: 'Jadwalkan' },
  { name: 'Toko Sinar Baru', place: 'Bekasi Timur · Scan 3 jam lalu', stock: '16 Dus', status: 'Menipis', tone: 'warning', action: 'Jadwalkan' },
];

function Glyph({ name, size = 16 }) {
  const p = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></>, bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>, qr: <><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM19 14h2v2h-2zM19 19h2v2h-2zM17 19v2"/></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6"/></>, pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
    map: <><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z"/><path d="M9 3v15m6-12v15"/></>,
    truck: <><path d="M3 6h11v11H3zM14 10h4l3 3v4h-7z"/><circle cx="7.5" cy="18" r="1.5"/><circle cx="17.5" cy="18" r="1.5"/></>,
    package: <><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="M3 8v9l9 5 9-5V8M12 13v9M7.5 5.5l9 5"/></>,
    chevron: <path d="m9 18 6-6-6-6"/>, plus: <path d="M12 5v14M5 12h14"/>,
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{p[name]}</svg>;
}

export default function FactoryDashboardPage({ onNavigate, onLogout }) {
  const [filter, setFilter] = useState('Semua (5)');
  const [toast, setToast] = useState('');
  const visibleStores = useMemo(() => filter.startsWith('Kritis') ? stores.filter(s => s.tone === 'critical') : filter.startsWith('Menipis') ? stores.filter(s => s.tone === 'warning') : stores, [filter]);

  function announce(message) {
    setToast(message);
    window.clearTimeout(window.__dashboardToast);
    window.__dashboardToast = window.setTimeout(() => setToast(''), 2800);
  }

  return <main className="factory-app">
    <header className="dash-topbar">
      <a className="dash-brand" href="#dashboard" aria-label="JalurStok"><span className="dash-brand-mark"><Glyph name="grid" size={14}/></span><span>JalurStok</span><span className="role-tag">Pabrik</span></a>
      <nav className="dash-nav" aria-label="Navigasi utama">
        {['Ringkasan', 'Peta Toko', 'Buat Batch & QR', 'Jadwalkan Kirim'].map((item, i) => <button key={item} className={i === 0 ? 'dash-nav-item selected' : 'dash-nav-item'} onClick={() => { if (i === 1) onNavigate('/factory/map'); else if (i === 2) onNavigate('/factory/batches'); else if (i === 3) onNavigate('/factory/schedule'); else onNavigate('/factory'); }}>{item}{i === 1 && <span className="nav-count">7</span>}</button>)}
      </nav>
      <div className="dash-actions"><button className="circle-action" aria-label="Cari" onClick={() => announce('Pencarian toko siap')}><Glyph name="search" size={15}/></button><button className="circle-action notification-action" aria-label="Notifikasi" onClick={() => announce('Tidak ada notifikasi baru')}><Glyph name="bell" size={15}/><i/></button><button className="avatar" aria-label="Keluar" title="Keluar" onClick={onLogout}>BS</button></div>
    </header>

    <section className="dash-heading"><div><h1>Ringkasan Stok Toko</h1><p>Pantau toko yang kehabisan stok dari hasil pindai QR dus.</p></div><div className="heading-actions"><button className="date-button" onClick={() => announce('Menampilkan data hari ini · Jabotabek')}><Glyph name="calendar" size={14}/> Hari Ini · Jabotabek</button><button className="dark-button" onClick={() => onNavigate('/factory/batches')}><Glyph name="qr" size={14}/> Batch QR</button></div></section>

    <section className="overview-grid">
      <article className="metric-card"><div className="metric-top"><span>Kebutuhan Pasokan Aktif</span><span>Stok Gudang Pabrik</span></div><div className="metric-main"><strong>19 Toko</strong><span className="due-pill desktop-due">7 Kiriman Hari Ini</span><span className="due-pill mobile-due">7 Kritis</span><strong className="warehouse-amount">1.480 Dus</strong></div><div className="stock-meter"><i/><i/><i/></div><div className="legend-grid"><div><span className="legend-dot critical-dot"/><span>Stok Kritis</span><b>7 Toko</b></div><div><span className="legend-dot warning-dot"/><span>Menipis</span><b>12 Toko</b></div><div><span className="legend-dot safe-dot"/><span>Stok Aman</span><b>24 Toko</b></div></div></article>
      <article className="priority-card"><div className="priority-top"><span>↗&nbsp; Rute Prioritas</span><small>BCH-2612-A</small></div><strong>90 Dus</strong><p>Siap dikirim ke Cibinong dan Bogor Barat untuk menjangkau toko yang stoknya di bawah 8 dus.</p><button onClick={() => onNavigate('/factory/map')}>Buka Peta Rute Toko <Glyph name="arrow" size={15}/></button></article>
    </section>

    <section className="dashboard-columns">
      <article className="panel store-panel"><div className="panel-heading"><div><h2>Daftar Toko Butuh Kiriman</h2><p>Diurutkan dari sisa stok paling sedikit berdasarkan scan QR terakhir.</p></div><div className="filter-pills">{['Semua (5)', 'Kritis (2)', 'Menipis (3)'].map(x => <button key={x} className={filter === x ? 'filter-pill active' : 'filter-pill'} onClick={() => setFilter(x)}>{x}</button>)}</div></div><div className="store-table-wrap"><table className="store-table"><thead><tr><th>Toko & Wilayah</th><th>Sisa Stok</th><th>Status</th><th>Aksi Pabrik</th></tr></thead><tbody>{visibleStores.map(s => <tr key={s.name}><td><b>{s.name}</b><small>{s.place}</small></td><td>{s.stock}</td><td><span className={`status-badge ${s.tone}`}><i/> {s.status}</span></td><td><button className="row-action" onClick={() => announce(`${s.action} · ${s.name}`)}>{s.action}</button></td></tr>)}</tbody></table></div></article>

      <div className="right-stack"><article className="panel map-panel"><div className="panel-heading compact"><div><h2>Peta Toko Kehabisan Stok</h2><p>Sebaran titik kritis di sekitar pabrik Cibinong</p></div><button className="panel-link" onClick={() => onNavigate('/factory/map')}>Perbesar</button></div><div className="map-canvas"><svg className="route-svg" viewBox="0 0 520 170" preserveAspectRatio="none" aria-label="Peta rute distribusi"><path className="road road-main" d="M38 133 C110 105 126 84 197 101 S301 133 370 82 S445 49 494 32"/><path className="road road-side" d="M92 18 C144 63 195 43 232 87 S300 119 329 157"/><path className="route route-hot" d="M102 112 C154 106 201 84 269 84 S340 60 403 41"/><path className="route route-warm" d="M102 112 C164 117 235 131 315 136 S388 143 439 130"/><path className="route route-soft" d="M102 112 C160 75 194 58 257 47"/><circle cx="102" cy="112" r="12" className="factory-ring"/><circle cx="102" cy="112" r="5" className="factory-center"/><circle cx="269" cy="84" r="7" className="map-pin pin-critical"/><circle cx="403" cy="41" r="7" className="map-pin pin-critical"/><circle cx="439" cy="130" r="7" className="map-pin pin-warning"/><circle cx="257" cy="47" r="6" className="map-pin pin-safe"/></svg><span className="map-label factory-label">Pabrik</span><span className="map-label label-one">Jaya Abadi</span><span className="map-label label-two">Sumber Makmur</span><span className="map-label label-three">Toko Sentosa</span></div></article>

      <article className="panel batch-panel"><div className="panel-heading compact"><div><h2>Batch QR Siap Kirim</h2></div><button className="panel-link" onClick={() => onNavigate('/factory/batches')}>Kelola</button></div><div className="batch-row"><div><b>BCH-2612-A</b><small>400 Dus · Rute Bogor & Depok</small></div><button className="batch-status blue" onClick={() => announce('312 dari 400 QR telah dipindai')}>312 / 400 Scan</button></div><div className="batch-row"><div><b>BCH-2612-B</b><small>250 Dus · Rute Bekasi</small></div><button className="batch-status green" onClick={() => announce('Batch siap dengan QR tervalidasi')}>Siap Cetak QR</button></div></article></div>
    </section>
    <nav className="mobile-factory-nav" aria-label="Navigasi pabrik">
      <button className="active" onClick={() => onNavigate('/factory')}><Glyph name="grid" size={17}/><span>Ringkas</span></button>
      <button onClick={() => onNavigate('/factory/map')}><Glyph name="map" size={17}/><span>Peta <i>7</i></span></button>
      <button onClick={() => onNavigate('/factory/batches')}><Glyph name="qr" size={17}/><span>Batch QR</span></button>
      <button onClick={() => onNavigate('/factory/schedule')}><Glyph name="truck" size={17}/><span>Jadwal</span></button>
    </nav>
    {toast && <div className="dash-toast" role="status">{toast}</div>}
  </main>;
}
